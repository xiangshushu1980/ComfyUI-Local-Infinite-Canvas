#!/usr/bin/env bash
set -eu
e=$(cd "$(dirname "$0")" && pwd)
for case_id do
  (
    run="$e/runs/$case_id"
    mkdir "$run"
    sandbox=$(mktemp -d /tmp/director-blind.XXXXXX)
    trap 'rmdir "$sandbox" 2>/dev/null || true' EXIT
    cd "$sandbox"
    args=(exec --ignore-user-config --ignore-rules --ephemeral --skip-git-repo-check --json -s read-only -m gpt-6-luna -c 'model_reasoning_effort="high"' -c 'web_search="disabled"' -o "$run/answer.md" -)
    {
      codex --version
      printf 'codex %q ' "${args[@]}"
      printf '\n'
      sha256sum "$e/../inputs/${case_id%%-retry}.prompt.md"
    } > "$run/invocation.txt"
    set +e
    env -u CODEX_THREAD_ID -u PI_SESSION_ID -u HIVE_CONVERSATION_ID codex "${args[@]}" < "$e/../inputs/${case_id%%-retry}.prompt.md" > "$run/events.jsonl" 2> "$run/stderr.log"
    status=$?
    printf '%s\n' "$status" > "$run/exit-code.txt"
    exit "$status"
  ) &
done
status=0
for pid in $(jobs -p); do
  wait "$pid" || status=1
done
exit "$status"
