# PLURIBUS MULTI-AGENT ARCHITECTURE — V1.1.1 DESIGN AMENDMENT
**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Parent design:** MULTI_AGENT_ARCHITECTURE_V1_1_DESIGN.md  
**Review basis:** MULTI_AGENT_ARCHITECTURE_V1_1_DUAL_REVIEW_001  
**Version:** 1.1.1-draft  
**Status:** Founder-authorized design amendment; implementation not authorized  
**Decision authority:** Founder

## 0. Purpose and scope
This amendment resolves the 12 findings raised by LOGOS and OBSERVER in Dual Review 001. It supplements v1.1; it does not overwrite the v1.1 document and does not implement software.

The ten specialist roles remain governance/design roles until executable agents are separately implemented and approved. All v1 ECONOMY RADAR data principles remain unchanged: official sources, traceable evidence, native frequency, no fabricated observations, no invalid comparisons, clear distinction between nominal/real and revenue/profit/volume, local-first operation and no forecasting or automated investment advice in V1.

## 1. Separate task, run and release lifecycles (L-01)

### 1.1 TaskState
A TaskState applies to one assigned agent task:
- `DRAFT`
- `READY`
- `RUNNING`
- `NEEDS_INPUT`
- `RESULT_SUBMITTED`
- `VALIDATED`
- `REVIEW_PENDING`
- `APPROVED`
- `BLOCKED`
- `REJECTED`
- `FAILED`
- `CANCELLED`
- `SUPERSEDED`

### 1.2 RunState
A RunState applies to the complete coordinated work run:
- `DRAFT`
- `READY`
- `RUNNING`
- `WAITING_FOR_INPUT`
- `REVIEW_PENDING`
- `BLOCKED`
- `FAILED`
- `COMPLETED`
- `CANCELLED`
- `SUPERSEDED`

### 1.3 ReleaseDecision
Release is not a task or run state. It is a separate, versioned decision:
- `NOT_REQUESTED`
- `PENDING_FOUNDER`
- `APPROVED`
- `REJECTED`
- `REVOKED`

A completed run does not imply release approval. Only the Founder may create an `APPROVED` release decision, scoped to an exact artifact/version and evidence manifest.

### 1.4 Run aggregation rules
- Run becomes `READY` only when required tasks, inputs and permissions are validated.
- Run becomes `RUNNING` when at least one required task starts.
- Run becomes `WAITING_FOR_INPUT` when a required task needs input and no other required task can advance usefully.
- Run becomes `BLOCKED` if any mandatory gate is blocked or any unresolved Critical/Major finding exists.
- Run becomes `REVIEW_PENDING` only when all required specialist tasks have submitted validated outputs and the review gates can start.
- Run becomes `COMPLETED` only when all required tasks and gates have terminal successful outcomes, all required evidence is archived, and no blocking finding remains.
- Run becomes `FAILED` only after a non-recoverable execution failure or exhausted permitted retry policy.
- Run becomes `CANCELLED` only by Founder or authorized orchestrator policy.
- A material change to source vintage, calculation, scope or artifact creates a new run linked to the prior run; the old run becomes historical and is not rewritten.

## 2. Agent result vs authoritative workflow state (L-02)
Agent output uses `proposed_outcome`, not an authoritative state:
- `COMPLETED`
- `NEEDS_INPUT`
- `BLOCKED`
- `FAILED`
- `REJECTED`

The Orchestrator validates the result schema, permission context, required evidence references and applicable gate rules. It alone performs authoritative TaskState and RunState transitions. The agent's proposed outcome is preserved verbatim in the audit record. An agent cannot approve itself or directly change task/run/release state.

## 3. NOT_REQUIRED routing disposition (L-03)
`NOT_REQUIRED` is a routing disposition, not a successful task result or state.
Each disposition must record:
- role/agent being omitted,
- reason,
- applicable versioned routing policy,
- approving authority,
- timestamp,
- scope/run identifier.

Non-bypassable gates for an in-scope economic data publication:
- source authenticity and evidence integrity,
- SCIENCE statistical validity,
- LOGOS calculation verification where calculations are presented,
- OBSERVER independent verification,
- SENTINEL security review where connectors, credentials or untrusted files are involved,
- Founder release decision.

A gate may be marked not applicable only if the relevant publication is genuinely outside its scope and the routing policy explicitly allows it. A required gate cannot be bypassed for convenience or due to agent unavailability; the run remains blocked or waiting.

## 4. Transition table and re-review rules (L-04)

### 4.1 Task transition rules
| From | To | Condition |
|---|---|---|
| DRAFT | READY | Required inputs, schema and permissions valid |
| READY | RUNNING | Orchestrator dispatches task |
| RUNNING | NEEDS_INPUT | Required information missing |
| NEEDS_INPUT | READY | Missing input supplied and revalidated |
| RUNNING | RESULT_SUBMITTED | Agent submits a result |
| RESULT_SUBMITTED | VALIDATED | Contract and evidence validation pass |
| RESULT_SUBMITTED | REJECTED | Contract or required evidence invalid |
| VALIDATED | REVIEW_PENDING | Required review assigned |
| REVIEW_PENDING | APPROVED | All applicable review criteria pass |
| REVIEW_PENDING | BLOCKED | Blocking finding or missing evidence |
| BLOCKED | READY | Blocking condition corrected; new attempt recorded |
| REJECTED | DRAFT | Revised task specification created |
| FAILED | READY | Retry explicitly permitted and transient cause addressed |
| DRAFT/READY/RUNNING | CANCELLED | Authorized cancellation |
| Any non-terminal state | SUPERSEDED | New version/run replaces this task |

### 4.2 Resubmission and supersession
- A corrected result is a new result revision with a new immutable result identifier.
- The prior result and its findings remain in the audit history.
- Material change to evidence, source vintage, formula, code, scope or output invalidates affected downstream approvals.
- A new run must reference the prior run using `supersedes_run_id`.
- Old approvals remain historical and do not authorize the new artifact.
- Minor editorial changes that do not affect evidence, calculations, meaning or labels may use a documented re-review decision rather than a full rerun; ARCHIVE records the rationale and approver.

## 5. Credential broker boundary (L-05)
No specialist agent receives, reads, stores or logs secret values. This includes NEXUS and SENTINEL.

A dedicated **Credential Broker / Source Connector Boundary**:
- retrieves credentials from local environment or approved secret storage,
- authenticates to the external source,
- sends only the required request,
- returns scoped response data and non-secret request metadata,
- redacts credentials from errors and logs,
- never returns tokens, API keys, cookies or authorization headers to agents.

NEXUS may request an approved connector operation but cannot inspect the credential. SENTINEL reviews the policy, connector configuration and security metadata without accessing secret values. Secrets are prohibited in prompts, task envelopes, source evidence, repository files, logs, traces, test fixtures and screenshots.

## 6. Deterministic evidence checksums (L-06)
- Default digest algorithm: SHA-256.
- Original source payload checksum is calculated over the exact retrieved bytes before parsing or normalization.
- Record `checksum_algorithm`, `checksum_value`, `payload_byte_length`, `payload_format` and retrieval method.
- If a normalized/canonical representation is stored, compute a separate SHA-256 checksum for that representation and record the canonicalization/schema version.
- Do not replace the original payload checksum with a checksum of parsed values.
- Checksum mismatch, truncation or unexplained payload mutation blocks ingestion and raises a Critical evidence-integrity finding.
- For sources that do not provide downloadable payload bytes, preserve the available official response, metadata and retrieval evidence; explicitly label the evidence limitations rather than claiming byte-level verification that was not possible.

## 7. Retry and idempotency (L-07)
Idempotency scope is separate for:
1. Source ingestion: source publisher + dataset/series + source vintage + request parameters.
2. Calculation: input evidence manifest + formula version + calculation parameters + implementation version.
3. Agent task execution: run ID + task ID + task input digest + agent/contract version.

Each logical operation has one idempotency key. Each execution attempt has a unique `attempt_id`. Retries reuse the logical idempotency key but create a new attempt record. A successful prior operation with the same key returns its existing result rather than duplicating data or side effects.

Retries:
- only transient errors are retryable,
- deterministic schema/statistical/security failures are not automatically retried,
- retry limits and backoff are bounded by deployment policy,
- a retry never clears or bypasses a blocking review finding,
- repeated ingestion must not create duplicate observations,
- each attempt records start/end time, error class and outcome without secrets.

## 8. OBSERVER blind-first review and evidence package (O-01, O-03)

### 8.1 Review sequence
1. ARCHIVE registers raw evidence, source metadata and formula specification.
2. OBSERVER receives the raw evidence references and approved formula specification.
3. OBSERVER records and timestamps its initial independent calculation/review artifact.
4. LOGOS separately records its implementation and calculation artifact.
5. The Orchestrator releases the two review artifacts for reconciliation after both initial records are locked.
6. Differences are recorded in the Disagreement & Decision Register.
7. OBSERVER may then inspect LOGOS's result for reconciliation, but must not overwrite its original independent review.

If technical constraints make blind-first review impossible, the run must explicitly record the limitation and classify independence as reduced; the workflow cannot claim full blind-first independence.

### 8.2 Minimum OBSERVER artifact
- source identity, URL/reference, publisher and release/vintage,
- raw periods and values used,
- unit, geography, frequency and adjustment metadata,
- formula specification and independent calculation steps,
- independently recomputed result,
- comparison against LOGOS result,
- numeric differences and documented tolerance policy,
- assumptions, limitations and missing evidence,
- timestamp, reviewer/agent version and evidence references,
- finding severity and pass/block recommendation.

Tolerance must be defined by metric and precision policy before comparison. It must not be selected after seeing a discrepancy merely to force a pass.

## 9. Approved-source authenticity (O-02)
Maintain a versioned Approved Source Registry with:
- publisher name and official domain,
- official dataset/catalogue reference,
- approved access method,
- authentication expectations,
- licence/terms reference where applicable,
- known publication/revision metadata,
- verification date and reviewer.

Source checks:
- verify publisher and official domain using the registry,
- verify dataset identity and metadata against the publisher's official catalogue,
- record retrieval timestamp and source release/vintage,
- preserve API response metadata where available (status, content type, request identifier, ETag/Last-Modified where provided; redact secrets),
- distinguish source authenticity, statistical validity and calculation correctness as separate statuses.

If source authenticity cannot be established, evidence status is `UNVERIFIED` and publication is blocked. A search snippet or third-party copy alone is insufficient to establish official source authenticity.

## 10. Comparability negative-test catalogue (O-04)
The future test suite must include negative tests that confirm the system blocks or explicitly flags:
- incompatible units,
- nominal versus real price basis mismatch,
- different frequencies,
- incompatible seasonal/calendar adjustment states,
- different geography or population/coverage,
- different indicator definitions,
- incompatible base years or rebasing without an approved linking method,
- methodological breaks without documented treatment,
- missing exact prior month for MoM,
- missing same month prior year for YoY,
- revised source vintages without downstream recalculation/re-review,
- index points presented as currency or percentage changes,
- profit, revenue and volume conflated under one label.

No missing period may be interpolated or silently filled. Negative tests must assert both the blocked/flagged result and the explanatory reason exposed to the user.

## 11. Tamper-evident audit, retention and recovery (O-05)
- Audit events are append-only at the application permission layer; ordinary agent identities have no update/delete permission.
- Each event stores the prior event digest and its own digest, using SHA-256 over a documented canonical event representation.
- Periodic signed/exported audit manifests may be introduced later, subject to Founder approval and key-management design.
- Corrections append new events; they do not mutate earlier events.
- Access to audit data is role-restricted and logged.
- Retention period, backup cadence, encryption-at-rest choice and recovery objectives must be set before production deployment; they are not invented in this amendment.
- Local prototype backups must be tested for restoration before being treated as reliable.
- Any detected chain/digest mismatch creates a Critical integrity finding and blocks affected runs.

## 12. Updated state and evidence fields
Recommended additions:
- Task: `task_state`, `proposed_outcome`, `attempt_id`, `result_revision`, `supersedes_task_id`.
- Run: `run_state`, `supersedes_run_id`, `required_task_ids[]`, `blocking_finding_ids[]`.
- Release: `release_decision_id`, `artifact_version`, `evidence_manifest_digest`, `decision_actor`, `decision_timestamp`, `decision_reason`.
- Evidence: `checksum_algorithm`, `checksum_value`, `payload_byte_length`, `canonicalization_version`, `source_vintage`, `authenticity_status`.
- Attempt: `attempt_id`, `idempotency_key`, `attempt_number`, `started_at`, `finished_at`, `error_class`, `outcome`.

## 13. Updated acceptance tests
Before implementation approval, automated tests must prove:
1. TaskState and RunState are distinct types and cannot be interchanged.
2. Run aggregation blocks completion while a mandatory child task is unresolved.
3. ReleaseDecision is separate from RunState and requires Founder authority.
4. Agent `proposed_outcome` cannot directly mutate authoritative state.
5. `NOT_REQUIRED` requires a reason, policy and authority and cannot bypass mandatory gates.
6. Illegal task and run transitions are rejected.
7. Resubmission creates a new result revision and preserves prior evidence.
8. Material evidence/formula/source-vintage changes invalidate downstream approvals.
9. No agent identity can retrieve secret values; connector responses redact credentials.
10. Original payload SHA-256 is calculated before parsing and verified on read.
11. Checksum mismatch blocks ingestion.
12. Repeated idempotent ingestion does not duplicate observations.
13. Retry attempts are individually traceable and cannot clear blocking findings.
14. OBSERVER's initial review artifact is recorded before LOGOS's final result is revealed, or reduced independence is explicitly recorded.
15. OBSERVER artifact includes every mandatory evidence field.
16. Unapproved or unverifiable source identity blocks publication.
17. Each comparability negative test blocks/flags the invalid case with an explanatory reason.
18. Audit event hash chain validation detects mutation or deletion.
19. Critical/Major unresolved findings prevent release approval.
20. Founder release decision is scoped to an exact artifact and evidence manifest.

## 14. Disposition of Dual Review 001 findings
| Finding | Disposition in this amendment |
|---|---|
| L-01 | Addressed: separate TaskState, RunState and ReleaseDecision |
| L-02 | Addressed: proposed_outcome vs Orchestrator state |
| L-03 | Addressed: NOT_REQUIRED disposition and non-bypassable gates |
| L-04 | Addressed: transition table, revisions and supersession |
| L-05 | Addressed: no-agent-secret credential broker boundary |
| L-06 | Addressed: SHA-256 payload and canonical checksum rules |
| L-07 | Addressed: scoped idempotency and attempt identifiers |
| O-01 | Addressed: blind-first independent review procedure |
| O-02 | Addressed: Approved Source Registry and authenticity checks |
| O-03 | Addressed: mandatory OBSERVER artifact |
| O-04 | Addressed: comparability negative-test catalogue |
| O-05 | Addressed: append-only, hash-linked audit and recovery requirements |

“Addressed” means specified in the design. It does not mean implemented or test-passed.

## 15. Remaining implementation decisions
Still open and requiring a separate technical proposal:
- executable runtime and framework,
- process isolation and deployment topology,
- storage/queue implementation,
- concrete timeout/retry values,
- retention and recovery objectives,
- credential broker implementation,
- audit-chain signing/key management,
- whether any agent model/tool access is enabled.

Default remains local-first, minimal dependencies, no paid service, no autonomous external side effects.

## 16. Decision record
- Founder authorized preparation of the v1.1.1 design amendment: **Yes**.
- All 12 Dual Review 001 findings addressed in design: **Yes**.
- Application code changed: **No**.
- Executable agent runtime implemented: **No**.
- Automated tests run: **No; this is a design document**.
- Merge/deployment: **Not performed**.
- Founder implementation approval: **Pending a separate decision after a fresh Dual Review**.
