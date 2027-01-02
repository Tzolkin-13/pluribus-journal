# PLURIBUS MULTI-AGENT ARCHITECTURE V1.1 — DUAL REVIEW 001
**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Reviewed document:** `MULTI_AGENT_ARCHITECTURE_V1_1_DESIGN.md`  
**Reviewed version:** 1.1-draft  
**Review method:** LOGOS technical review + OBSERVER independent evidence/consistency review  
**Status:** Review completed; findings proposed for correction  
**Authority:** Founder  
**Execution boundary:** No application code changed; no merge or deployment performed

## 1. Executive result
V1.1 materially improves the architecture by adding agent contracts, orchestration components, lifecycle states, disagreement handling, permissions, evidence lineage and release gates.

The review finds that the design is directionally sound but **not yet implementation-ready**. Several ambiguities must be resolved before an executable orchestrator can safely enforce the workflow.

**Review outcome: CONDITIONAL PASS FOR DESIGN DIRECTION / NOT APPROVED FOR IMPLEMENTATION.**

This is not a rejection of the architecture. It means the design should receive a small v1.1.1 clarification amendment before implementation planning is frozen.

## 2. LOGOS review — technical consistency

### L-01 — Task state and run state are conflated
**Severity: CRITICAL**

The document defines `task_id` per agent task and `run_id` for an orchestration run, but Section 5 gives one lifecycle without specifying whether it governs an individual agent task, a whole run, or both. A multi-agent run can contain parallel tasks in different states at once.

**Required correction:**
- Define separate `TaskState` and `RunState` enumerations.
- A task state belongs to one agent task; a run state is derived from child tasks and gates.
- Define aggregation rules, e.g. a run cannot be review-ready while any mandatory child task is incomplete, blocked or failed.
- Keep the Founder release decision as a separate release record, not merely a task state.

### L-02 — Agent result status and orchestrator state authority are ambiguous
**Severity: MAJOR**

Section 4.2 lets an agent result contain statuses such as `BLOCKED` and `FAILED`, while Section 5.3 says only the Orchestrator advances workflow state.

**Required correction:**
- Rename the agent field to `proposed_outcome` or `result_status`.
- The Orchestrator validates that result and performs the authoritative state transition.
- Preserve the agent's proposed outcome in the audit record.

### L-03 — `NOT_REQUIRED` routing outcome is not defined
**Severity: MAJOR**

Section 6.1 permits `NOT_REQUIRED`, but it is absent from the state/result vocabulary and has no approval policy.

**Required correction:**
- Define `NOT_REQUIRED` as a routing disposition, not a successful agent result.
- Require a reason, policy reference and authorizing role.
- Critical security, statistical validity, LOGOS calculation and OBSERVER independent review gates must not be bypassed for an in-scope data publication.

### L-04 — State transitions and re-review rules are incomplete
**Severity: MAJOR**

The state diagram does not explicitly cover every documented state and exception. It also does not define how a task returns from review when a finding requires revision, or how a material change invalidates an earlier approval.

**Required correction:**
- Add explicit transitions for review correction and resubmission.
- Define supersession: a materially changed artifact creates a new version/run linked to the prior one; old approvals remain historical but do not authorize the new artifact.
- Add transition-table tests to the future acceptance suite.
- Define the relationship between `REJECTED`, `BLOCKED`, `FAILED` and cancellation.

### L-05 — Secret boundary wording is inconsistent
**Severity: CRITICAL**

The baseline says agents never receive secrets, but the permission matrix says NEXUS has “Connector-mediated only” access under “Access secrets.” This can be read as NEXUS being permitted to access credentials.

**Required correction:**
- No agent, including NEXUS, receives or reads secret values.
- A dedicated connector/credential broker performs authenticated requests and returns only scoped response data.
- SENTINEL reviews policy and security metadata; it does not need secret values.
- Explicitly prohibit secret values in task payloads, tool results, error traces and audit events.

### L-06 — Evidence integrity fields need a deterministic specification
**Severity: MAJOR**

A `payload_checksum` is required but algorithm, canonicalization, encoding and checksum scope are not defined.

**Required correction:**
- Specify a supported cryptographic hash (e.g. SHA-256) and exact byte-level payload scope.
- Preserve the original bytes where possible; if canonicalized data is also stored, checksum both original and canonical representation separately.
- Record checksum algorithm and payload format.
- Define how checksum mismatch blocks ingestion.

### L-07 — Retry and idempotency scope is incomplete
**Severity: MAJOR**

Idempotency keys are mentioned but their uniqueness scope, persistence and replay behavior are not specified.

**Required correction:**
- Define idempotency scope separately for source ingestion, calculation and agent task execution.
- Repeated ingestion of the same source vintage must not create duplicate observations.
- A retry must reuse the same logical operation key while each attempt receives a distinct attempt identifier.
- A retry must not bypass a blocking finding.

## 3. OBSERVER review — independent verification

### O-01 — Dual Review independence is specified but not fully enforceable
**Severity: MAJOR**

The design correctly requires OBSERVER to access raw evidence and independently recompute results. However, it does not define how the system prevents OBSERVER from seeing or relying on LOGOS's conclusion before recording its own initial result.

**Required correction:**
- Register an OBSERVER review task with raw evidence and formula specification.
- Capture OBSERVER's initial findings before exposing LOGOS's final conclusion, where practical.
- Store both reports separately and timestamp them.
- Require a reconciliation record for any disagreement.
- Independence is procedural, not a claim that two different model names alone guarantee independent reasoning.

### O-02 — Source authenticity and retrieval evidence need stronger criteria
**Severity: MAJOR**

The evidence record includes publisher, URL, release date and checksum, but does not define how source identity and official publication status are verified.

**Required correction:**
- Define an approved-source registry and domain/publisher verification rules.
- Record retrieval method, HTTP/API metadata where available, retrieval timestamp and source release/vintage.
- Distinguish source authenticity verification from statistical validity and internal calculation verification.
- If authenticity cannot be confirmed, mark evidence unverified and block publication.

### O-03 — Review evidence package needs a minimum checklist
**Severity: MAJOR**

The review sections identify responsibilities but do not define the minimum artifact OBSERVER must return to demonstrate independent verification.

**Required correction:**
The OBSERVER artifact must contain:
1. Source reference and release/vintage.
2. Raw periods and values used.
3. Unit, geography, frequency and adjustment metadata.
4. Formula specification and independent calculation steps.
5. Recomputed output and comparison with LOGOS.
6. Differences, tolerance policy and explanation.
7. Reviewer timestamp and evidence references.
8. Final finding severity and pass/block recommendation.

### O-04 — Comparability and revision checks need explicit negative tests
**Severity: MAJOR**

SCIENCE's responsibility is clear, but acceptance criteria do not yet enumerate representative invalid-comparison tests.

**Required correction:**
Test that the system blocks or flags:
- Different units or incompatible price bases.
- Different frequencies.
- Different seasonal/calendar adjustment states.
- Incompatible geography or coverage.
- Different definitions or population scope.
- Rebasing/methodological breaks without an approved linking method.
- Missing prior periods for MoM/YoY.
- Revised source vintages that invalidate prior results.

### O-05 — Audit and decision history needs tamper-evidence and retention policy
**Severity: MAJOR**

Append-only behavior is stated, but the storage enforcement, access policy, retention and backup/recovery controls are not specified.

**Required correction:**
- Define append-only enforcement and restricted write permissions.
- Add hash-linked audit events or another tamper-evidence mechanism.
- Define retention, backup and recovery policy before production use.
- Record Founder decisions and overrides without deleting prior findings or dissent.

## 4. Cross-review finding register

| ID | Finding | Severity | Owner(s) |
|---|---|---|---|
| L-01 | Task/run state separation missing | Critical | LOGOS, NEXUS |
| L-02 | Agent result vs authoritative state ambiguous | Major | LOGOS, NEXUS |
| L-03 | NOT_REQUIRED disposition undefined | Major | NEXUS, LOGOS |
| L-04 | State transitions/re-review incomplete | Major | LOGOS, ARCHIVE |
| L-05 | Secret boundary wording inconsistent | Critical | SENTINEL, NEXUS |
| L-06 | Checksum specification incomplete | Major | ARCHIVE, SENTINEL |
| L-07 | Retry/idempotency scope incomplete | Major | NEXUS, LOGOS |
| O-01 | Dual Review independence not enforceable enough | Major | OBSERVER, LOGOS |
| O-02 | Source authenticity criteria incomplete | Major | OBSERVER, ARCHIVE |
| O-03 | Minimum independent review artifact missing | Major | OBSERVER |
| O-04 | Comparability negative tests missing | Major | SCIENCE, LOGOS |
| O-05 | Audit tamper evidence/retention incomplete | Major | ARCHIVE, SENTINEL |

## 5. What passed review
The following design decisions are accepted as sound:
- Ten specialist roles are bounded and explicitly prevented from approving their own output.
- Orchestration, contracts, evidence, disagreement and policy components are separated conceptually.
- Unresolved Critical/Major findings block publication.
- No majority vote or silent resolution of evidence disputes.
- Source text is treated as untrusted data rather than instructions.
- Secrets are intended to remain outside task payloads and logs.
- LOGOS and OBSERVER have distinct review responsibilities.
- Founder approval remains mandatory for release, merge and deployment.
- Local-first and no-paid-infrastructure-by-default principles are preserved.

## 6. Required v1.1.1 design amendment
Before implementation, add:
1. Separate TaskState and RunState definitions with aggregation rules.
2. Agent result `proposed_outcome` semantics and Orchestrator-only authoritative transitions.
3. Formal `NOT_REQUIRED` disposition and non-bypassable gates.
4. Complete transition table and supersession/re-review rules.
5. Credential broker boundary: agents never access secret values.
6. Deterministic checksum algorithm and payload scope.
7. Idempotency and retry identifiers/scopes.
8. Independent OBSERVER evidence package and blind-first review procedure.
9. Approved-source authenticity checks.
10. Comparability negative-test catalogue.
11. Tamper-evident audit, retention and recovery requirements.

## 7. Final Dual Review decision
- **LOGOS:** Conditional pass for design direction; implementation readiness not established.
- **OBSERVER:** Conditional pass for design direction; evidence/review enforcement needs clarification.
- **Combined result:** **V1.1.1 design amendment required before implementation.**
- **Application code changed:** No.
- **V1.1 design document modified:** No.
- **Merge/deployment:** Not performed.
- **Founder approval for implementation:** Not granted by this review.

## 8. Founder decision requested
The recommended next action is to prepare and add a v1.1.1 design amendment addressing all 12 findings. This is still design work only; it does not authorize code implementation, merge or deployment.
