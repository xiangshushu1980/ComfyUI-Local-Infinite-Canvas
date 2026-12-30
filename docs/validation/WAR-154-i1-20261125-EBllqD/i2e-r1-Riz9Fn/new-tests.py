    def test_link_audit_ignores_project_checker_config_and_waivers(self):
        lychee = Path("/tmp/war152-r1a-fx1VAC/lychee")
        if not lychee.exists(): self.skipTest("approved Lychee binary unavailable")
        (self.repo / "docs/a.md").write_text("[bad](missing.md) [waived](skip.md)\n")
        (self.repo / "lychee.toml").write_text('cache = true\noutput = "report.json"\nexclude_path = ["a.md"]\n')
        (self.repo / ".lycheeignore").write_text("skip\\.md\n")
        (self.repo / "report.json").write_text("sentinel\n")
        with patch.dict(os.environ, {"LYCHEE_BIN": str(lychee)}):
            result = pdocs.audit_links(self.repo, ["docs"])
        self.assertEqual((result["status"], result["checked_files"], result["broken_count"]), ("COMPLETE", 1, 2), result)
        self.assertEqual((self.repo / "report.json").read_text(), "sentinel\n")
        self.assertFalse((self.repo / ".lycheecache").exists())

    def test_link_audit_invalid_utf8_is_incomplete_but_valid_sources_checked(self):
        lychee = Path("/tmp/war152-r1a-fx1VAC/lychee")
        if not lychee.exists(): self.skipTest("approved Lychee binary unavailable")
        (self.repo / "docs/invalid.md").write_bytes(b"[bad](missing.md)\n\xff")
        (self.repo / "docs/.hidden.MD").write_text("[bad](missing.md)\n")
        (self.repo / "docs/other.markdown").write_text("# Empty links\n")
        with patch.dict(os.environ, {"LYCHEE_BIN": str(lychee)}):
            result = pdocs.audit_links(self.repo, ["docs"])
        self.assertEqual(result["status"], "INCOMPLETE", result)
        self.assertEqual((result["eligible_files"], result["checked_files"], result["broken_count"]), (4, 3, 1), result)
        self.assertTrue(any(x.get("path") == "docs/invalid.md" for x in result["checker_errors"]))

    def test_link_audit_report_schema_counts_source_and_timeout(self):
        row = {"root": str(self.repo), "path": "docs/a.md", "source_id": "source", "sha256": "a"*64}
        path = str(self.repo / row["path"])
        ref = {"url": "file:///missing.md", "status": {"text": "missing"}, "span": {"line": 1, "column": 1}}
        valid = {"total": 1, "unique": 1, "successful": 0, "unknown": 0, "unsupported": 0,
                 "timeouts": 0, "excludes": 0, "errors": 1, "error_map": {path: [ref]}, "timeout_map": {}, "excluded_map": {}}
        bad = [[], {}, {**valid, "error_map": None}, {**valid, "error_map": {}},
               {**valid, "error_map": {"/unknown": [ref]}}, {**valid, "total": 2}]
        for report in bad:
            with self.subTest(report=report), self.assertRaises(ValueError):
                pdocs._audit_report(report, 2, {path: row})
        with self.assertRaises(ValueError): pdocs._audit_report(valid, 0, {path: row})
        f, e, o = pdocs._audit_report(valid, 2, {path: row})
        self.assertEqual(f[0]["source_sha256"], row["sha256"])
        self.assertEqual(f[0]["source_id"], row["source_id"])
        timeout = {**valid, "errors": 0, "timeouts": 1, "error_map": {}, "timeout_map": {path: [ref]}}
        self.assertEqual(pdocs._audit_report(timeout, 2, {path: row})[0][0]["kind"], "timeout")
        excluded = {**valid, "errors": 0, "excludes": 1, "error_map": {}, "excluded_map": {path: [ref]}}
        f, e, o = pdocs._audit_report(excluded, 0, {path: row})
        self.assertEqual((len(f), len(e), len(o)), (0, 0, 1))

    def test_link_audit_pagination_budget_and_skipped_source_provenance(self):
        lychee = Path("/tmp/war152-r1a-fx1VAC/lychee")
        if not lychee.exists(): self.skipTest("approved Lychee binary unavailable")
        (self.repo / "docs/a.md").write_text("\n".join([f"[bad{i}](missing-{i}.md)" for i in range(32)] +
                                     [f"[web{i}](https://example.invalid/{'x'*120}/{i})" for i in range(45)]))
        second = self.base / "audit-second"
        run("git", "-C", str(self.repo), "worktree", "add", "--detach", str(second), "HEAD")
        (second / "docs/a.md").write_text("[web](https://example.invalid/" + "x"*120 + "/0)")
        seen = set(); offset = 0
        with patch.dict(os.environ, {"LYCHEE_BIN": str(lychee)}):
            while True:
                r = pdocs.audit_links(self.repo, ["docs"], offset=offset)
                self.assertEqual(r["status"], "COMPLETE", r)
                self.assertEqual((r["broken_count"], r["skipped_external_count"]), (32, 46))
                self.assertLessEqual(len(pdocs.encoded(r)), pdocs.MAX_OUTPUT)
                for x in r["findings"] + r["skipped_external"]:
                    key = (x["root"], x["path"], x["url"], x["line"], x["column"])
                    self.assertNotIn(key, seen)
                    seen.add(key)
                    self.assertTrue(x["source_id"] and x["source_sha256"])
                if r["next_offset"] is None: break
                self.assertGreater(r["next_offset"], offset)
                offset = r["next_offset"]
        self.assertEqual(len(seen), 78)

