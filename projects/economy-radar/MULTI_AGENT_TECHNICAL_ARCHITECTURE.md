# ECONOMY RADAR — Multi-Agent Technical Architecture
**Project ID:** PLB-STRATEGOS-001  
**Architecture version:** 1.0  
**Status:** Proposed design for review; not merged or deployed  
**Decision authority:** Founder  
**Review model:** Dual Review + specialist quality gates

## 1. Purpose and scope
ECONOMY RADAR is a local-first economic and retail intelligence system. V1 covers Türkiye as the primary data universe, monthly analysis where the source series is monthly, Retail Intelligence, and international comparisons only when definitions, frequency, adjustment status and units are compatible.

V1 excludes forecasting, automated investment recommendations, fabricated/synthetic values presented as observed data, and forced monthly conversion of quarterly or annual series. Revenue, profit and volume remain separate concepts. Nominal and real measures remain separate.

The ten PLURIBUS agents contribute specialist design/review perspectives. Unless separately implemented as executable services, these roles are governance and review roles—not claims of autonomous background agents.

## 2. Ten-agent responsibility matrix
| Agent | Primary ownership | Required outputs / quality gate |
|---|---|---|
| AURA | Human interaction and communication | User journeys, terminology, accessibility, explanation of uncertainty |
| NEXUS | Integration and interoperability | Module contracts, data-flow interfaces, source adapters, dependency boundaries |
| LOGOS | Mathematics and software engineering | Canonical data model, calculations, validation rules, tests, architecture consistency |
| SENTINEL | Security and resilience | Secret handling, least privilege, input validation, dependency and threat review |
| ARCHIVE | Memory, provenance and audit trail | Immutable source snapshots/metadata, lineage, versioning, decision and change logs |
| SCIENCE | Scientific/statistical validity | Frequency, units, seasonal/calendar adjustment, comparability and statistical quality review |
| STRATEGOS | Economy and strategy | Indicator taxonomy, retail analysis framework, interpretation and report logic |
| OBSERVER | Independent verification | Independent source and calculation check; contradiction and unsupported-claim register |
| ETHOS | Ethics and responsible use | Transparency, neutrality, limitations, non-advisory boundaries, harm review |
| GENESIS | Product and innovation | Dashboard composition, product requirements, usability and release acceptance criteria |

## 3. System context and data flow
```mermaid
flowchart TD
  S[Official sources: TÜİK / TCMB / aligned international sources] --> A[Source adapters]
  A --> R[Raw immutable observations + source metadata]
  R --> V[Validation and normalization]
  V --> C[Canonical indicator store: SQLite]
  C --> M[Metrics and comparison engine]
  M --> Q[Quality and Dual Review gates]
  Q --> D[Streamlit dashboard and report layer]
  D --> U[Founder / analyst]
  Q --> L[ARCHIVE: lineage, decisions, audit log]
  V --> L
  M --> L
  D --> L
```

No source is considered verified merely because it is ingestible. Every observation must retain its source, retrieval time, source period, unit, geography, frequency, adjustment status and transformation history.

## 4. Logical modules
1. **Source Registry** — authoritative source catalogue, publisher, dataset identifier, access method, licence/terms, update cadence and verification status.
2. **Source Adapters** — TÜİK SDMX/API and approved file imports; TCMB EVDS adapter when credentials are configured; international adapters only after comparability approval.
3. **Raw Data Vault** — append-only source payloads or file snapshots with checksum, retrieval timestamp and source metadata. Secrets are never stored here.
4. **Validation & Normalization** — schema checks, duplicate detection, period validation, numeric parsing, unit and geography normalization; missing values remain missing.
5. **Canonical Indicator Store** — SQLite tables for indicators, series definitions, observations, source records, transformations and review decisions.
6. **Metrics Engine** — MoM, YoY and explicitly defined comparisons; calculations require exact prior-period matches and compatible series metadata.
7. **Comparability Engine** — blocks or flags comparisons when units, base years, geography, frequency, seasonal/calendar adjustment or definitions differ.
8. **Review & Evidence Engine** — specialist checks, Dual Review, discrepancy register, evidence links and release decision.
9. **Presentation Layer** — Streamlit dashboard, tables, charts, methodology notes, source links and export.
10. **Audit & Configuration** — versioned configuration, run logs, data lineage and local environment settings.

## 5. Canonical data contract
Each observation should carry at least:
- `series_id`, `period`, `value`, `unit`, `currency` (nullable), `price_basis` (nominal/real/not-applicable)
- `geography`, `frequency`, `seasonal_adjustment`, `calendar_adjustment`
- `source_id`, `source_dataset_id`, `source_url`, `retrieved_at`, `source_release_date`
- `base_year` (nullable), `definition_version`, `status` (observed/revised/missing/estimated; estimated is excluded from observed reporting)
- `raw_value`, `normalized_value`, `transformation_id`, `verification_status`

Series metadata must describe indicator definition, population/coverage, unit, frequency, base year, adjustment method, start/end periods and revision policy. Never infer missing metadata silently.

## 6. Calculation and comparison rules
- MoM: compare with the immediately preceding calendar month only when both observations exist and the series definition/adjustment state is compatible.
- YoY: compare with the same calendar month in the previous year only when both observations exist and are compatible.
- Do not interpolate, extrapolate, backfill or convert frequencies to manufacture a comparison.
- Seasonal/calendar-adjusted monthly changes and calendar-adjusted annual changes must be labelled exactly as published.
- Index points, percentage changes, nominal turnover, real volume and profit must never share an ambiguous label.
- International comparison is allowed only after SCIENCE signs off on definitions, coverage, units, frequency, base-year treatment and adjustment status. Otherwise show “not comparable” with the reason.
- Revisions must preserve prior vintages or record the source's revision date and changed values.

## 7. Dual Review and specialist workflow
```mermaid
flowchart TD
  I[New source or analysis request] --> S[STRATEGOS defines question and indicator intent]
  S --> C[SCIENCE checks statistical meaning and comparability]
  C --> L[LOGOS implements data contract and calculations]
  L --> N[NEXUS checks integration contracts]
  N --> T[SENTINEL security review]
  T --> A[ARCHIVE checks lineage and reproducibility]
  A --> D[Dual Review: LOGOS calculation review]
  D --> O[OBSERVER independent source and result review]
  O --> E[ETHOS responsible-use review]
  E --> G[GENESIS product and dashboard acceptance]
  G --> U[AURA clarity and usability review]
  U --> F[Founder release decision]
  O --> X[Discrepancy register / return for correction]
  X --> L
```

**Dual Review minimum:** LOGOS verifies the data transformation and calculation; OBSERVER independently verifies the source evidence, period, units, adjustment status and reported result. They must not rely solely on the same derived output. Any unresolved discrepancy blocks publication.

## 8. Quality gates
- **G0 — Source:** official/approved publisher identified; dataset and release metadata captured.
- **G1 — Data:** schema, period, duplicate, missingness, unit and provenance checks pass.
- **G2 — Statistics:** SCIENCE confirms frequency and adjustment semantics; no invalid comparison.
- **G3 — Computation:** LOGOS tests formulas, exact period matching and edge cases.
- **G4 — Independent review:** OBSERVER confirms evidence and recalculates/independently checks key results.
- **G5 — Security:** SENTINEL confirms secrets are external to source control and inputs/dependencies are reviewed.
- **G6 — Governance:** ARCHIVE records lineage and decisions; ETHOS confirms caveats and non-advisory presentation.
- **G7 — Product:** GENESIS and AURA confirm dashboard labels, source visibility and understandable limitations.
- **G8 — Release:** Founder approves. No merge, deployment or public release without explicit approval.

## 9. Security and local-first operation
- API keys are read from local environment variables or an approved local secret store; never hardcoded, committed, logged or pasted into chat.
- Initial prototype remains local. SQLite is the default local store.
- Imported files are treated as untrusted input and validated before use.
- Pin dependencies and run automated tests before accepting a change.
- Do not add paid infrastructure or services to V1 without a separate founder decision.

## 10. Suggested repository layout
```text
projects/economy-radar/
  README.md
  TECHNICAL_DESIGN.md
  MULTI_AGENT_TECHNICAL_ARCHITECTURE.md
  DATA_DICTIONARY.md
  DATA_SOURCES.md
  SOURCE_VERIFICATION.md
  TUIK_SDMX_INTEGRATION.md
  IMPLEMENTATION_PLAN.md
src/economy_radar/
  sources/
  ingestion/
  validation/
  storage/
  metrics/
  comparability/
  review/
  reporting/
tests/
  unit/
  integration/
  fixtures/
```

This is a target architecture; directories and adapters are not claimed to exist until implemented.

## 11. V1 implementation sequence
1. Confirm canonical data contract and source registry.
2. Complete authenticated TÜİK metadata discovery; record exact dataflow, DSD and series keys from official metadata rather than guessing.
3. Implement and test one TÜİK retail-volume series end to end.
4. Add provenance, revision and missing-data handling.
5. Implement calculation and comparability gates.
6. Complete LOGOS + OBSERVER Dual Review on a real-data sample.
7. Add the remaining approved indicators and dashboard views.
8. Run all tests and specialist quality gates; submit evidence to the Founder for release decision.

## 12. Open decisions / not yet implemented
- Exact TÜİK dataflow ID, DSD and dimension keys remain pending authenticated metadata discovery.
- TCMB EVDS integration remains pending local API-key configuration.
- International source list and indicator-by-indicator comparability matrix require SCIENCE approval.
- Agent perspectives are currently documented governance roles; executable agent orchestration is a separate future implementation decision.
- This document does not authorize merge, deployment, paid services or automated investment advice.
