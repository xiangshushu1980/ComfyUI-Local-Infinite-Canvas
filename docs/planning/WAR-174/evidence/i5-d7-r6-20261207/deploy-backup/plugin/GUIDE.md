# AI Director · SDK compatibility and read-only resume
Official SDK project-scoped list/resolve/inspect tools and Story tab. Explicit local service endpoint and separate read-only token in plugin storage. The current SDK project ID is the Director canvas ID; the server resolves only an explicitly registered runtime, never creates a story from a query. No approval, writes, real model, GPU or media dispatch. Service composition and installation are not production-enabled.

Dedicated integration: build this plugin first; from packages/workbench run node --import tsx --test tests/director-plugin.integration.ts in an isolated network namespace with DIRECTOR_TEST_FIXTURES (frozen historical fixture tree) and DIRECTOR_TEST_RUNNER (pinned offline workflow.py). Not part of the ordinary upstream unit suite.

## I4e-S1b-1

The project-scoped read-only Agent tools now include:
- `skill`: explicitly allowlisted `SKILL.md` and seven stage/reference Markdown files. The bundled snapshot is the WAR-89 candidate including its original Resume method, with source SHA256. The host note maps the previous workspace discovery to native SDK tools. It does not execute scripts or grant authority.
- `context`: `resume` (no ref), `source` (manifest-allowed exact source file), `version` (exact Plan/Shot/Segment reference), `gate` (Plan ref), `take` (Take ref). Requires an explicitly configured bound Story context reader; no new write/approval/dispatch route. Resume returns missing/available/stale, and distinguishes historical comparison from current applicability.

`StoryReadView` is the isolated read-only service composition for an explicitly registered existing schema-11 Story and pinned Resume manifest. No DirectorRuntime is started. The SQLite and blob store are read-only, not a migration mechanism. The Resume fixture is not evidence of automatic save or a confirmed current user request. The existing owner/reviewer UI contracts remain separate.

Dedicated test: from packages/workbench run `node --import tsx --test tests/director-resume.integration.ts` in an isolated network namespace, with DIRECTOR_RESUME_FIXTURE pointing at an operator-prepared copy of the historical Story, registry and Resume package. This test uses the actual plugin and native SDK tool loop without an LLM; actual browser/user conversation requires separate verification.
