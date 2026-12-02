# AI Director (P5d-3 read-only)
Official SDK project-scoped list/resolve/inspect tools and Story tab. Explicit local service endpoint and separate read-only token in plugin storage. The current SDK project ID is the Director canvas ID; the server resolves only an explicitly registered runtime, never creates a story from a query. No approval, writes, real model, GPU or media dispatch. Service composition and installation are not production-enabled.

Dedicated integration: build this plugin first; from packages/workbench run node --import tsx --test tests/director-plugin.integration.ts in an isolated network namespace with DIRECTOR_TEST_FIXTURES (frozen historical fixture tree) and DIRECTOR_TEST_RUNNER (pinned offline workflow.py). Not part of the ordinary upstream unit suite.
