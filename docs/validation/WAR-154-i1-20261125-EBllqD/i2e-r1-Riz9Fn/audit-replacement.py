def _audit_report(report, rc, row_by_abs):
    """Validate the pinned checker report before publishing any of its counts."""
    if not isinstance(report, dict):
        raise ValueError("checker report is not an object")
    counters = ("total", "unique", "successful", "unknown", "unsupported", "timeouts", "excludes", "errors")
    for key in counters:
        if type(report.get(key)) is not int or report[key] < 0:
            raise ValueError(f"invalid checker counter: {key}")
    if report["unique"] > report["total"] or sum(report[k] for k in counters[2:]) != report["total"]:
        raise ValueError("inconsistent checker totals")
    if report["unknown"] or report["unsupported"]:
        raise ValueError("checker reported unknown or unsupported links")
    if (rc == 0) != (report["errors"] == 0 and report["timeouts"] == 0):
        raise ValueError("checker exit code disagrees with report")
    findings, external, other = [], [], []
    for map_key, count_key in (("error_map", "errors"), ("timeout_map", "timeouts"), ("excluded_map", "excludes")):
        mapping = report.get(map_key)
        if not isinstance(mapping, dict):
            raise ValueError(f"invalid checker map: {map_key}")
        count = 0
        for source, refs in mapping.items():
            row = row_by_abs.get(source)
            if row is None or not isinstance(refs, list):
                raise ValueError(f"unknown checker source or invalid references: {source}")
            for ref in refs:
                if not isinstance(ref, dict) or not isinstance(ref.get("url"), str):
                    raise ValueError("invalid checker reference")
                status = ref.get("status")
                span = ref.get("span")
                if not isinstance(status, dict) or not isinstance(status.get("text"), str):
                    raise ValueError("invalid checker reference status")
                if span is not None and (not isinstance(span, dict) or
                        any(type(span.get(k)) is not int or span[k] < 1 for k in ("line", "column"))):
                    raise ValueError("invalid checker reference span")
                url = ref["url"]
                kind = "broken" if map_key == "error_map" else "timeout" if map_key == "timeout_map" else (
                    "skipped_external" if url.lower().startswith(("http:", "https:", "ftp:", "mailto:")) else "skipped_other")
                item = {"kind": kind, "root": row["root"], "path": row["path"],
                        "source_id": row["source_id"], "source_sha256": row["sha256"],
                        "url": url, "line": span.get("line") if span else None,
                        "column": span.get("column") if span else None, "reason": status["text"]}
                (findings if kind in ("broken", "timeout") else external if kind == "skipped_external" else other).append(item)
                count += 1
        if count != report[count_key]:
            raise ValueError(f"checker {map_key} count disagrees with {count_key}")
    return findings, external, other


def _audit_page(summary, lists, limit, offset):
    """One cursor across ordered categories, including diagnostics; budget actual JSON bytes."""
    entries = [(key, item) for key, items in lists.items() for item in items]
    total = len(entries)
    page = {**summary, **{k: [] for k in lists}, "offset": offset, "limit": limit,
            "total_entries": total, "returned": 0, "next_offset": None, "has_more": False}
    def metadata():
        end = offset + page["returned"]
        page["has_more"] = end < total
        page["next_offset"] = end if page["has_more"] else None
        start = 0
        for key, items in lists.items():
            page[key + "_omitted"] = max(0, start + len(items) - max(start, end))
            start += len(items)
    metadata()
    for key, item in entries[offset:offset + limit]:
        page[key].append(item)
        page["returned"] += 1
        metadata()
        if len(encoded(page)) <= MAX_OUTPUT:
            continue
        page[key].pop()
        page["returned"] -= 1
        metadata()
        if page["returned"]:
            page["output_truncated"] = True
            break
        # Do not silently skip an oversized record or loop a cursor indefinitely.
        page.update(status="INCOMPLETE", oversized_entry={"category": key, "offset": offset},
                    message="single audit entry exceeds output budget; narrow scope or inspect the original source",
                    next_offset=None, has_more=False, output_truncated=True)
        break
    # Reserve metadata space when adding the truncation flag.
    while len(encoded(page)) > MAX_OUTPUT and page["returned"]:
        key = next(k for k in reversed(lists) if page[k])
        page[key].pop()
        page["returned"] -= 1
        metadata()
    if page["returned"] == 0 and offset < total and page["has_more"]:
        page.update(status="INCOMPLETE", oversized_entry={"category": entries[offset][0], "offset": offset},
                    message="audit entry exceeds output budget", next_offset=None, has_more=False)
    return page


def audit_links(root, scopes, limit=50, offset=0):
    """Offline audit with controlled checker configuration and original source paths."""
    candidate = os.environ.get("LYCHEE_BIN") or "lychee"
    binary = str(Path(candidate).resolve()) if Path(candidate).is_file() else shutil.which(candidate)
    if not binary:
        return {"status": "MISSING", "error": "Lychee executable unavailable; set LYCHEE_BIN or PATH", "scope": scopes, "findings": [], "offset": offset, "limit": limit}
    try:
        version = subprocess.run([binary, "--version"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=10)
    except (OSError, subprocess.TimeoutExpired, UnicodeError) as exc:
        return {"status": "ERROR", "error": f"Lychee version check failed: {exc}", "scope": scopes, "findings": [], "offset": offset, "limit": limit}
    if version.returncode or version.stdout.strip() != f"lychee {LYCHEE_VERSION}":
        return {"status": "ERROR", "error": f"Lychee {LYCHEE_VERSION} required; found {version.stdout.strip()[:100]}", "scope": scopes, "findings": [], "offset": offset, "limit": limit}
    try:
        snap = scan(root, scopes)
    except Exception as exc:
        return {"status": "INCOMPLETE", "error": f"scope scan failed: {exc}", "scope": scopes, "findings": [], "offset": offset, "limit": limit}
    failures, findings, external, other, checker_errors = [], [], [], [], []
    groups = {}
    for row in snap["rows"]:
        if row.get("status") not in ("ignored", "symlink", "UNREADABLE") and "sha256" in row:
            groups.setdefault(row["root"], []).append(row)
    for tree in snap["trees"]:
        if tree.get("state") in ("MISSING", "PRUNABLE", "ERROR"):
            failures.append({"root": tree["root"], "error": f"registered tree is {tree['state'].lower()}"})
    eligible_files = sum(len(rows) for rows in groups.values())
    submitted_files = checked_files = 0
    # Private cwd prevents project lychee.toml/.lycheeignore from changing policy or writing project files.
    # Absolute original inputs still preserve relative link resolution.
    with tempfile.TemporaryDirectory(prefix="pdocs-lychee-", dir="/tmp") as scratch:
        config = Path(scratch) / "empty.toml"
        config.write_text("", encoding="utf-8")
        cmd = [binary, "--config", str(config), "--cache=false", "--offline", "--hidden",
               "--no-ignore", "--default-extension", "md", "--include-fragments=anchor-only",
               "--no-progress", "--format", "json", "--files-from", "-"]
        for root_path, rows in sorted(groups.items()):
            valid = {}
            for row in sorted(rows, key=lambda x: x["path"]):
                path = str(Path(root_path) / row["path"])
                try:
                    data = Path(path).read_bytes()
                    data.decode("utf-8")
                    if sha(data) != row["sha256"]:
                        raise ValueError("source changed since scope scan")
                    if "\n" in path or "\r" in path:
                        raise ValueError("filename cannot be represented by checker input format")
                    valid[path] = row
                except (OSError, UnicodeError, ValueError) as exc:
                    checker_errors.append({"root": root_path, "path": row["path"], "source_id": row["source_id"],
                                           "error": str(exc)[:300]})
            if not valid:
                continue
            payload = ("\n".join(valid) + "\n").encode()
            try:
                # Verify actual selected input set, including zero-link documents.
                selection = subprocess.run(cmd + ["--dump-inputs"], cwd=scratch, input=payload,
                                           stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=300)
                selected = selection.stdout.decode("utf-8").splitlines()
                if selection.returncode or selection.stderr.strip() or sorted(selected) != sorted(valid):
                    raise ValueError("checker input coverage mismatch: " + selection.stderr.decode("utf-8", "replace")[:250])
                submitted_files += len(valid)
                proc = subprocess.run(cmd, cwd=scratch, input=payload,
                                      stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=300)
                if proc.returncode not in (0, 2) or proc.stderr.strip():
                    raise ValueError(f"checker exit {proc.returncode} or diagnostic: " + proc.stderr.decode("utf-8", "replace")[:250])
                report = json.loads(proc.stdout.decode("utf-8"))
                f, e, o = _audit_report(report, proc.returncode, valid)
                if any(sha(Path(path).read_bytes()) != row["sha256"] for path, row in valid.items()):
                    raise ValueError("source changed during link check")
                checked_files += len(valid)
                findings.extend(f); external.extend(e); other.extend(o)
                if report["timeouts"]:
                    checker_errors.append({"root": root_path, "error": f"{report['timeouts']} checker timeouts"})
            except (OSError, subprocess.TimeoutExpired, UnicodeError, ValueError) as exc:
                checker_errors.append({"root": root_path, "error": str(exc)[:300], "source_count": len(valid)})
    def order(x):
        return (x["root"], x["path"], x.get("line") or 0, x.get("column") or 0, x["url"])
    for items in (findings, external, other):
        items.sort(key=order)
    scope_gaps = [{"root": tree["root"], "scope": scope, "reason": "scope exists but was not observable"}
                  for tree in snap["trees"] if tree.get("state") == "AVAILABLE"
                  for scope in scopes if (Path(tree["root"]) / scope).exists()
                  and scope not in snap.get("visible_scopes", {}).get(str(Path(tree["root"]).resolve()), [])]
    partial = bool(snap.get("errors") or failures or checker_errors or scope_gaps or other)
    lists = {"findings": findings, "skipped_external": external, "skipped_other": other,
             "scope_gaps": scope_gaps, "scan_errors": snap.get("errors", []),
             "tree_errors": failures, "checker_errors": checker_errors}
    summary = {"status": "INCOMPLETE" if partial else "COMPLETE", "scope": scopes,
               "checker": "Lychee", "version": version.stdout.strip(), "offline": True,
               "anchor_mode": "anchor-only", "read_only": True, "eligible_files": eligible_files,
               "submitted_files": submitted_files, "checked_files": checked_files,
               "broken_count": sum(x["kind"] == "broken" for x in findings),
               "timeout_count": sum(x["kind"] == "timeout" for x in findings),
               "skipped_external_count": len(external), "skipped_other_count": len(other),
               "diagnostic_counts": {k: len(lists[k]) for k in ("scope_gaps", "scan_errors", "tree_errors", "checker_errors")}}
    return _audit_page(summary, lists, limit, offset)


