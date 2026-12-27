# Repository layout

- `apps/`: executable web and exhibition applications.
- `packages/`: reusable implementation.
- `collections/`: catalog classification and approved exhibit metadata.
- `exhibitions/`: curatorial structure and gallery plans.
- `research/`: research classification and approved references.
- `films/`: episode metadata and approved delivery references.
- `brand/`: identity governance and approved narrative metadata.
- `assets/`: approved runtime assets, not original masters.
- `commerce/`: commercial application scope.
- `integrations/`: shared platform interface contracts only.
- `deploy/`, `tests/`, `.github/workflows/`: deployment and verification placeholders.

Keep one authoritative copy of each asset. Collection and exhibition records should reference asset IDs rather than duplicate files. Public repository: no private records, unpublished research, personal images, credentials, original masters or unreleased media. No workflow or deployment activated by this scaffold.
