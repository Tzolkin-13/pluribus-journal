# Economy Radar — Implementation Plan

## Phase 1 — Indicator and source inventory
Deliverables: exact TÜİK and TCMB datasets, source registry, selected international datasets and retail comparability matrix.
Exit gate: every V1 indicator has an authoritative source, documented definition, unit and frequency; unresolved series are deferred.

## Phase 2 — Data model and validation
Deliverables: SQLite schema, typed ingestion records, duplicate/missing/unit/frequency checks, revision append mechanism and automated tests.
Exit gate: fixtures demonstrate correct handling of missing values, revisions, quarterly series and nominal/real distinctions.

## Phase 3 — Türkiye data ingestion
Deliverables: official-data adapters, raw source snapshots or stable references, reproducible normalized observations.
Exit gate: sample periods reconcile with official publications.

## Phase 4 — Retail Intelligence
Deliverables: retail volume dashboard, turnover/value shown separately, food/non-food splits only where supported.
Exit gate: no revenue/profit/volume conflation; methodology documented.

## Phase 5 — International comparison
Deliverables: country-indicator mapping, aligned period/unit handling and comparability caveats.
Exit gate: no invalid ranking or false equivalence.

## Phase 6 — Dashboard and reporting
Deliverables: Türkiye macro dashboard, retail dashboard, international comparison and source-aware monthly report.
Exit gate: every chart exposes period, unit, source and data status.

## Phase 7 — Dual Review
LOGOS: calculations, data types, schema, reproducibility and tests.
OBSERVER: source integrity, comparability, revisions, missingness and interpretation risks.
SENTINEL: secrets handling, local security and dependency review.
ARCHIVE: provenance and historical record preservation.

## Delivery policy
Work on a feature branch. Do not merge into main, deploy, publish or introduce paid services without separate founder approval. Phases are not complete until evidence exists.
