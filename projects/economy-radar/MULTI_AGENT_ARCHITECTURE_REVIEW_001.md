# PLURIBUS MULTI-AGENT ARCHITECTURE REVIEW 001
**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Reviewed artifact:** `MULTI_AGENT_TECHNICAL_ARCHITECTURE.md` v1.0  
**Review status:** Completed as a structured specialist-perspective review; proposed changes only  
**Decision authority:** Founder  
**Execution boundary:** No code changes, merge, deployment or release authorized by this review

## 1. Executive assessment
The v1.0 architecture establishes a sound local-first data pipeline, a canonical observation contract, statistical safeguards, provenance requirements, and a LOGOS–OBSERVER Dual Review gate. It correctly separates nominal/real measures and revenue/profit/volume, prohibits manufactured comparisons, and keeps release authority with the Founder.

The principal weakness is not the data pipeline. It is the multi-agent operating model: responsibilities are listed, but agent input/output contracts, task state, hand-offs, disagreement handling, retry rules, authority boundaries, and audit events are not yet specified at implementation level.

**Overall assessment:** strong conceptual foundation; multi-agent orchestration design is not yet implementation-ready.

## 2. Specialist reviews

### 2.1 AURA — Human interaction and communication
**Positive:** Dashboard labels, uncertainty communication, source visibility and usability are explicitly included in the quality gates.

**Gaps:**
- No defined user journey for source failure, stale data, partial data, failed review or blocked comparison.
- No standard visual distinction between verified, provisional, revised, missing and non-comparable values.
- No report-level explanation of why an indicator is unavailable or blocked.

**Recommendations:**
- Define standard status vocabulary and visual semantics.
- Every chart/table should expose source, period, unit, adjustment status and verification status.
- Add a “why unavailable / why not comparable” explanation component.

**Priority:** High.

### 2.2 NEXUS — Integration and interoperability
**Positive:** Source adapters and module boundaries are identified.

**Gaps:**
- No machine-readable input/output schema between modules or agents.
- No standard error envelope, correlation/task ID, idempotency rule or timeout/retry policy.
- Adapter version compatibility and source schema changes are not governed.

**Recommendations:**
- Define versioned JSON contracts for agent tasks and module interfaces.
- Standardize `task_id`, `run_id`, `parent_task_id`, `agent_id`, `status`, `input_refs`, `output_refs`, `evidence_refs`, `warnings`, `created_at`.
- Make ingestion idempotent and record adapter/schema versions.
- Keep external source adapters behind a stable internal interface.

**Priority:** Critical.

### 2.3 LOGOS — Mathematics and software engineering
**Positive:** Exact-period matching, no interpolation, explicit metadata compatibility and tests are correctly required.

**Gaps:**
- Canonical data contract lacks explicit numeric precision, timezone conventions, observation-vintage identity and treatment of suppressed/confidential values.
- Formula definitions and rounding policy are not versioned.
- Review state transitions are not formalized; “passed” and “blocked” are not machine-enforceable states.

**Recommendations:**
- Version formulas and calculation specifications.
- Define decimal precision, rounding, null semantics and period encoding.
- Add a state machine: `DRAFT → VALIDATED → STATISTICALLY_CHECKED → CALCULATED → DUAL_REVIEW → APPROVED`; allow `REJECTED` and `BLOCKED` from applicable stages.
- Preserve raw values and transformations; never overwrite source observations.

**Priority:** Critical.

### 2.4 SENTINEL — Security and resilience
**Positive:** API keys are explicitly excluded from source control, logs and chat; local-first and untrusted-file validation are stated.

**Gaps:**
- No threat model for malicious CSV/SDMX payloads, prompt injection in retrieved source text, compromised dependencies, path traversal or local database tampering.
- Agent permissions and tool access are not separated.
- No secret rotation, redaction, backup or recovery procedure.

**Recommendations:**
- Apply least privilege per agent and per connector.
- Treat source content as data, never executable instructions.
- Validate file size, type, encoding, schema and path; use safe parsing.
- Redact secrets from logs; document rotation and local backup/recovery.
- Pin dependencies and include dependency vulnerability checks.

**Priority:** Critical.

### 2.5 ARCHIVE — Provenance and audit
**Positive:** Immutable source snapshots, lineage, versioning and decision logs are recognized.

**Gaps:**
- No event schema for agent actions, review decisions, overrides and reruns.
- No content hash/checksum requirement in the canonical record.
- No policy for source revisions, superseded observations and retention.

**Recommendations:**
- Add append-only event records with actor/agent, timestamp, action, object reference, prior/new state, rationale and evidence references.
- Store source payload checksum and adapter version.
- Preserve data vintages and link revised observations to the superseded version.
- Record Founder overrides with reason; do not erase earlier dissent.

**Priority:** High.

### 2.6 SCIENCE — Statistical validity
**Positive:** Frequency, units, base year, seasonal/calendar adjustment and comparability are treated as first-class metadata.

**Gaps:**
- No formal comparability matrix or explicit “hard block / warning / allowed” rule.
- Rebased indices and methodological breaks are not described in detail.
- No distinction between preliminary, revised, provisional and final observations beyond a broad status field.

**Recommendations:**
- Maintain a series-level comparability profile and version it.
- Define mandatory comparability dimensions: definition, population/coverage, geography, unit, frequency, price basis, base year, adjustment, currency/conversion and vintage.
- Record structural breaks and rebasing events; do not splice series without an explicit approved method.
- Separate source publication status from internal verification status.

**Priority:** Critical.

### 2.7 STRATEGOS — Economic and retail strategy
**Positive:** Retail Intelligence is in scope, and the document correctly distinguishes sales revenue, profit and volume.

**Gaps:**
- Indicator taxonomy and decision questions are not yet enumerated.
- No explicit retail KPI hierarchy or rules for interpreting indicators together.
- Risk of overinterpreting volume indices as company revenue or profitability.

**Recommendations:**
- Create an indicator catalogue grouped by macroeconomy, retail volume, nominal turnover, prices, consumer demand and company financials.
- For each KPI define business question, unit, source, frequency, interpretation limits and related indicators.
- Keep company-reported revenue/profit separate from national retail volume indicators.
- Use narrative conclusions only when the evidence supports them; label inference separately.

**Priority:** High.

### 2.8 OBSERVER — Independent verification
**Positive:** OBSERVER is assigned independent source and calculation review; unresolved discrepancies block publication.

**Gaps:**
- Independence is described as a principle but not operationally enforced.
- No minimum evidence package or sampling strategy.
- No severity classification or closure rule for discrepancies.

**Recommendations:**
- Require OBSERVER to inspect source evidence and independently recompute key values from raw observations, not merely approve LOGOS output.
- Use a review checklist covering source, period, unit, adjustment, formula, arithmetic and labels.
- Classify findings as Critical/Major/Minor/Note; Critical and Major findings block release until resolved.
- Preserve reviewer dissent and link each finding to evidence.

**Priority:** Critical.

### 2.9 ETHOS — Responsible use
**Positive:** Transparency, neutrality, limitations and non-advisory boundaries are included.

**Gaps:**
- No explicit policy for uncertain or conflicting evidence.
- No guardrail against presenting descriptive indicators as causal explanations.
- No governance for human override and accountability.

**Recommendations:**
- Distinguish observed fact, calculated result, interpretation and hypothesis in reports.
- Prohibit causal language unless supported by an appropriate causal design.
- Show uncertainty and limitations where source coverage or comparability is incomplete.
- Log human overrides and retain the underlying evidence and dissent.

**Priority:** High.

### 2.10 GENESIS — Product and innovation
**Positive:** Streamlit, local-first operation and a staged V1 sequence are appropriate for a low-cost prototype.

**Gaps:**
- No explicit V1 acceptance criteria, user stories or minimum viable report definition.
- No separation of prototype, internal pilot and production readiness.
- No product telemetry/privacy boundary (even if telemetry is disabled).

**Recommendations:**
- Define acceptance tests for the first end-to-end TÜİK retail-volume series.
- Define prototype exit criteria: reproducible import, provenance, correct MoM/YoY, blocked invalid comparison, Dual Review evidence and export.
- Keep telemetry off by default; if introduced later, require separate Founder approval and privacy review.
- Maintain a clear feature boundary between V1 and later orchestration capabilities.

**Priority:** High.

## 3. Cross-agent findings

| ID | Finding | Severity | Main owners |
|---|---|---|---|
| MA-01 | Agent/module input-output contracts are missing | Critical | NEXUS, LOGOS |
| MA-02 | No formal task lifecycle/state machine | Critical | LOGOS, NEXUS |
| MA-03 | Agent permissions and threat model are incomplete | Critical | SENTINEL |
| MA-04 | Statistical comparability and revision/vintage rules need formalization | Critical | SCIENCE, ARCHIVE |
| MA-05 | Dual Review independence and evidence package are not enforceable | Critical | OBSERVER, LOGOS |
| MA-06 | Indicator catalogue and interpretation boundaries are incomplete | High | STRATEGOS, SCIENCE, ETHOS |
| MA-07 | Audit event schema and override history are undefined | High | ARCHIVE, SENTINEL |
| MA-08 | User-facing blocked/uncertain states are not specified | High | AURA, GENESIS |
| MA-09 | V1 acceptance criteria are not testable enough | High | GENESIS, LOGOS |
| MA-10 | Source text must be treated as untrusted data in agent workflows | Critical | SENTINEL, NEXUS, ETHOS |

## 4. Proposed multi-agent operating protocol
Each agent task should use a versioned envelope:
- `task_id`, `run_id`, `parent_task_id`
- `project_id`, `architecture_version`, `agent_id`, `role`
- `objective`, `input_refs`, `constraints`, `expected_output_schema`
- `status`, `findings`, `evidence_refs`, `warnings`, `created_at`

Each result must separate:
1. Evidence directly supported by source material.
2. Calculations derived from evidence.
3. Interpretation or inference.
4. Open questions and limitations.
5. Recommendation and severity.

**Disagreement protocol:**
1. Record the conflicting claims and their evidence separately.
2. Ask each responsible agent to state assumptions and method.
3. LOGOS checks technical and arithmetic consistency; SCIENCE checks statistical validity.
4. OBSERVER independently reviews the dispute and evidence.
5. If unresolved, mark the task `BLOCKED`; do not average opinions or silently select a winner.
6. ETHOS checks communication and harm implications.
7. Founder makes the final governance decision when a policy or scope choice remains.
8. ARCHIVE records the decision, dissent and evidence.

## 5. Recommended architecture additions
The following are proposed additions, not implemented components:
- **Agent Orchestrator:** task routing, lifecycle, timeouts and retry policy.
- **Contract Registry:** versioned schemas for agent messages and module APIs.
- **Evidence Registry:** source references, checksums, data vintages and calculation artifacts.
- **Disagreement & Decision Register:** findings, dissent, resolution and Founder decisions.
- **Policy/Permission Layer:** per-agent capabilities and approval boundaries.
- **Review State Machine:** enforceable quality-gate transitions.

Suggested interaction:
```mermaid
flowchart TD
  F[Founder request] --> O[Orchestrator]
  O --> C[Contract and policy checks]
  C --> S[Specialist agents]
  S --> E[Evidence registry]
  E --> D[Disagreement and decision register]
  D --> L[LOGOS technical/statistical consistency]
  L --> B[OBSERVER independent review]
  B -->|Unresolved| X[BLOCKED: record dissent]
  X --> O
  B -->|Verified| H[ETHOS + AURA + GENESIS gates]
  H --> A[ARCHIVE audit record]
  A --> F2[Founder release decision]
```

## 6. Proposed next steps
1. Founder reviews this report and accepts/rejects the findings.
2. If accepted, create a v1.1 design amendment covering task contracts, state machine, permissions, evidence and disagreement protocol.
3. Keep implementation separate from design approval.
4. Implement only after explicit Founder approval, starting with the smallest useful orchestration slice.
5. Run automated tests and repeat Dual Review before any merge or release.

## 7. Decision record
- Review document created: yes.
- Existing architecture modified: no.
- Application code changed: no.
- Merge/deployment: not performed.
- Agent runtime/orchestration: not implemented.
- Founder approval of proposed changes: pending.
