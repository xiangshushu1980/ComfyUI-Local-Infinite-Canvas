#!/usr/bin/env bash
set -eu
role=$1
effort=$2
e=$(cd "$(dirname "$0")" && pwd)
d=$(mktemp -d /tmp/director-audit.XXXXXX)
trap 'rmdir "$d" 2>/dev/null || true' EXIT
cd "$d"
args=(exec --ignore-user-config --ignore-rules --ephemeral --skip-git-repo-check --json -s read-only -m gpt-6.2-sol -c "model_reasoning_effort=\"$effort\"" -c 'web_search="disabled"' -o "$e/$role.answer.md" -)
{
  codex --version
  printf 'codex %q ' "${args[@]}"
  printf '\n'
  sha256sum "$e/$role.prompt.md"
} > "$e/$role.invocation.txt"
env -u CODEX_THREAD_ID -u PI_SESSION_ID -u HIVE_CONVERSATION_ID codex "${args[@]}" < "$e/$role.prompt.md" > "$e/$role.events.jsonl" 2> "$e/$role.stderr.log"
