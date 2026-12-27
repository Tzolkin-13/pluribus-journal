# Library Records Registry

The authoritative index of active records is `../catalog.json`. Each record entry must include a stable ID, title, domain, record type, status, repository-relative path, and owner. Keep the catalog entry synchronized whenever a record is created, moved, renamed, or changes status.

## ID conventions
Use a stable, unique prefix by record family:
- `PJ-KNOW-####` — Knowledge Core
- `PJ-RES-####` — Research dossier
- `PJ-EXP-####` — Experiment
- `PJ-CAP-####` — Capability evaluation
- `PJ-TECH-####` — Technical project
- `PJ-EDIT-####` — Editorial asset

Never reuse an ID, including after archival.

## Record lifecycle
Use only the status values defined in `catalog.json`. Follow its allowed transitions. If work needs to move backward, record why in the record's revision history.

## Folder conventions
Store records under the folder matching their primary work type:
- `knowledge/`
- `research/`
- `experiments/`
- `capabilities/`
- `technology/`
- `editorial/`

Templates live under `templates/` and are not themselves records.

## Quality and governance
- Keep one record per coherent research, experiment, capability, project, or editorial asset.
- Link related records by stable IDs rather than duplicating their content.
- Preserve negative, failed, and inconclusive results.
- Do not infer validation from a record's presence or status.
- A public-facing record requires source and accuracy review plus explicit human publication approval.
