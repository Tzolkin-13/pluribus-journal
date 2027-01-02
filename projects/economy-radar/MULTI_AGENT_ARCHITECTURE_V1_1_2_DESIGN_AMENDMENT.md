# PLURIBUS MULTI-AGENT ARCHITECTURE — V1.1.2 DESIGN AMENDMENT

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Parent design:** MULTI_AGENT_ARCHITECTURE_V1_1_DESIGN.md  
**Prior amendment:** MULTI_AGENT_ARCHITECTURE_V1_1_1_DESIGN_AMENDMENT.md  
**Review basis:** MULTI_AGENT_ARCHITECTURE_V1_1_1_DUAL_REVIEW_002.md  
**Version:** 1.1.2-draft  
**Status:** Founder-authorized design amendment; implementation not authorized  
**Decision authority:** Founder

## 0. Purpose, precedence and scope

This amendment addresses all 12 findings raised in Dual Review 002. It supplements the v1.1 parent and v1.1.1 amendment. Where lifecycle definitions, state names or transition rules conflict, **this v1.1.2 amendment takes precedence**. The v1.1 and v1.1.1 documents remain preserved as historical design records; they must not be combined as competing runtime specifications.

This remains design work only. It does not implement software, executable agents, connectors, storage, tests, merge or deployment.

The ten named PLURIBUS roles remain specialist design/review perspectives until separately implemented and approved as executable services. The existing ECONOMY RADAR principles remain unchanged: official and traceable sources; native frequency; no fabricated observations or interpolation; clear separation of nominal/real and revenue/profit/volume; comparability checks; local-first operation; no forecasting or automated investment recommendations in V1.

## 1. Canonical lifecycle model and vocabulary (L2-02)

### 1.1 Canonical objects

The runtime specification has exactly three separate lifecycle objects:
- **TaskState:** lifecycle of one assigned agent task.
- **RunState:** lifecycle of one coordinated orchestration run.
- **ReleaseDecision:** Founder decision for one exact artifact version and evidence manifest.

The lifecycle definitions in this amendment replace Sections 5.1–5.3 of the v1.1 parent and Sections 1–4 of the v1.1.1 amendment wherever they conflict.

### 1.2 Canonical TaskState

Allowed values:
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

The legacy `DUAL_REVIEW` state is removed. Dual Review is represented by separately identified LOGOS and OBSERVER review tasks under the parent run. `REVIEW_PENDING` means review tasks are eligible or in progress; it does not imply that both reviews passed.

Task-level `APPROVED` means only that the specific task artifact passed its assigned gates. It is not a run completion or release decision.

### 1.3 Canonical RunState

Allowed values:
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

A RunState is authoritative and is advanced only by the Orchestrator according to the transition and aggregation rules below. It is not copied from any agent's proposed outcome.

### 1.4 ReleaseDecision

Allowed values:
- `NOT_REQUESTED`
- `PENDING_FOUNDER`
- `APPROVED`
- `REJECTED`
- `REVOKED`

Only the Founder may create an `APPROVED` release decision. The decision must bind to an exact artifact version and evidence manifest digest. A completed run does not imply release approval.

## 2. Complete TaskState transition rules (L2-03)

| From | To | Authority | Preconditions |
|---|---|---|---|
| DRAFT | READY | Orchestrator | Required inputs, schema, role and permissions validated |
| DRAFT | CANCELLED | Founder / authorized policy | Cancellation reason recorded |
| DRAFT | SUPERSEDED | Orchestrator | Replacement task/run registered |
| READY | RUNNING | Orchestrator | Dispatch authorized; attempt created |
| READY | CANCELLED | Founder / authorized policy | Cancellation reason recorded |
| READY | SUPERSEDED | Orchestrator | Replacement registered |
| RUNNING | NEEDS_INPUT | Orchestrator | Agent result requests missing input; reason recorded |
| RUNNING | RESULT_SUBMITTED | Orchestrator | Agent result received and immutable result ID assigned |
| RUNNING | BLOCKED | Orchestrator | Mandatory policy/evidence gate fails or blocking finding arises |
| RUNNING | FAILED | Orchestrator | Non-recoverable error or retry policy exhausted |
| RUNNING | CANCELLED | Founder / authorized policy | Cancellation reason and partial-output disposition recorded |
| RUNNING | SUPERSEDED | Orchestrator | Material replacement registered |
| NEEDS_INPUT | READY | Orchestrator | Input supplied and revalidated |
| NEEDS_INPUT | BLOCKED | Orchestrator | Input cannot be supplied or policy forbids continuation |
| NEEDS_INPUT | CANCELLED | Founder / authorized policy | Cancellation reason recorded |
| NEEDS_INPUT | SUPERSEDED | Orchestrator | Replacement registered |
| RESULT_SUBMITTED | VALIDATED | Orchestrator | Contract, permissions and evidence-reference checks pass |
| RESULT_SUBMITTED | REJECTED | Orchestrator | Contract or mandatory evidence invalid |
| RESULT_SUBMITTED | BLOCKED | Orchestrator | Security/integrity gate blocks processing |
| VALIDATED | REVIEW_PENDING | Orchestrator | Required review tasks created and inputs locked |
| VALIDATED | APPROVED | Orchestrator | Only where policy explicitly requires no additional review gate |
| VALIDATED | SUPERSEDED | Orchestrator | Material replacement registered |
| REVIEW_PENDING | APPROVED | Orchestrator | All applicable review gates pass; no unresolved blocking finding |
| REVIEW_PENDING | BLOCKED | Orchestrator | Blocking finding, missing evidence or review failure |
| REVIEW_PENDING | REJECTED | Orchestrator | Artifact fails acceptance criteria and requires a revised task |
| BLOCKED | READY | Orchestrator | Blocking condition corrected; new attempt/revision recorded |
| BLOCKED | FAILED | Orchestrator | Recovery impossible or retry policy exhausted |
| BLOCKED | CANCELLED | Founder / authorized policy | Cancellation reason recorded |
| BLOCKED | SUPERSEDED | Orchestrator | Replacement registered |
| REJECTED | DRAFT | Orchestrator | New task revision created; prior result retained |
| FAILED | READY | Orchestrator | Retry explicitly permitted; transient cause addressed; new attempt ID |
| FAILED | CANCELLED | Founder / authorized policy | Cancellation reason recorded |
| FAILED | SUPERSEDED | Orchestrator | Replacement registered |
| APPROVED | SUPERSEDED | Orchestrator | Material downstream replacement; historical approval retained |
| Any non-terminal state | CANCELLED | Founder / authorized policy | Authorized cancellation with reason |
| Any non-terminal state | SUPERSEDED | Orchestrator | Replacement task/run linked by identifier |

No transition not listed above is valid. `APPROVED`, `CANCELLED` and `SUPERSEDED` are terminal for the specific task revision. A corrected artifact is a new task/result revision; historical records are not overwritten.

## 3. Complete RunState transition and aggregation rules (L2-01)

### 3.1 RunState transitions

| From | To | Authority | Preconditions |
|---|---|---|---|
| DRAFT | READY | Orchestrator | Scope, required task graph, inputs, permissions and routing validated |
| DRAFT | CANCELLED | Founder / authorized policy | Reason recorded |
| READY | RUNNING | Orchestrator | At least one required task dispatched |
| READY | WAITING_FOR_INPUT | Orchestrator | Required input unavailable and no useful independent required task can proceed |
| READY | BLOCKED | Orchestrator | Mandatory gate/policy blocks start |
| READY | CANCELLED | Founder / authorized policy | Reason recorded |
| RUNNING | WAITING_FOR_INPUT | Orchestrator | At least one required task needs input and no useful required task can advance |
| RUNNING | REVIEW_PENDING | Orchestrator | All required non-review tasks reach valid review-ready outcomes; review gates can begin |
| RUNNING | BLOCKED | Orchestrator | Mandatory gate fails or unresolved Critical/Major finding exists |
| RUNNING | FAILED | Orchestrator | Required task has exhausted permitted retries or a non-recoverable run-level failure occurs |
| RUNNING | CANCELLED | Founder / authorized policy | Reason and partial-run disposition recorded |
| WAITING_FOR_INPUT | READY | Orchestrator | Required input supplied and all affected contracts/permissions revalidated |
| WAITING_FOR_INPUT | RUNNING | Orchestrator | A required task can resume without additional external input |
| WAITING_FOR_INPUT | BLOCKED | Orchestrator | Input is unavailable, invalid or prohibited |
| WAITING_FOR_INPUT | CANCELLED | Founder / authorized policy | Reason recorded |
| REVIEW_PENDING | RUNNING | Orchestrator | Review requests correction; new task/result revision is required |
| REVIEW_PENDING | BLOCKED | Orchestrator | Mandatory review fails or blocking finding remains |
| REVIEW_PENDING | COMPLETED | Orchestrator | All required tasks/gates pass and evidence package is complete |
| REVIEW_PENDING | FAILED | Orchestrator | Review execution has non-recoverable failure or exhausted retry policy |
| REVIEW_PENDING | CANCELLED | Founder / authorized policy | Reason recorded |
| BLOCKED | READY | Orchestrator | Every blocking condition is resolved; affected tasks/reviews revalidated |
| BLOCKED | FAILED | Orchestrator | Recovery is impossible or permitted retries exhausted |
| BLOCKED | CANCELLED | Founder / authorized policy | Reason recorded |
| FAILED | READY | Orchestrator | Explicitly permitted recovery creates new attempts and validates inputs |
| FAILED | CANCELLED | Founder / authorized policy | Reason recorded |
| COMPLETED | SUPERSEDED | Orchestrator | New material run replaces it; prior completion remains historical |
| Any non-terminal state | SUPERSEDED | Orchestrator | New run registered with `supersedes_run_id` |
| Any non-terminal state | CANCELLED | Founder / authorized policy | Authorized cancellation and reason recorded |

A run cannot transition from COMPLETED back to RUNNING. Corrections or material changes create a new run.

### 3.2 Required, conditional and NOT_REQUIRED tasks

Each run stores an immutable routing manifest containing every planned task and its disposition:
- `REQUIRED`: must complete and pass applicable gates.
- `CONDITIONAL`: becomes required if its documented trigger is met; otherwise receives a recorded disposition.
- `NOT_REQUIRED`: omitted under a versioned policy with reason and authorized approver.

A `NOT_REQUIRED` disposition is not a task success, cannot be used to close a failed task, and cannot be assigned retroactively to bypass a finding. The routing manifest is locked before execution. A change requires a new manifest revision and audit event.

### 3.3 Aggregation rules

- Run enters READY only when the task graph, required inputs, permissions and routing manifest validate.
- Run enters RUNNING when at least one required task is dispatched.
- A required task in NEEDS_INPUT moves the run to WAITING_FOR_INPUT only when no other useful required task can proceed.
- A required task in FAILED blocks run completion. The run may remain RUNNING only while an explicitly permitted retry remains active; after retry exhaustion it becomes FAILED.
- A required task in BLOCKED makes the run BLOCKED unless the blocking task is formally superseded by a new run.
- Run enters REVIEW_PENDING only after all required non-review tasks are in approved/review-ready states and all review tasks can start.
- Run enters COMPLETED only when every REQUIRED task is terminal-successful, every triggered CONDITIONAL task is terminal-successful, all mandatory gates pass, all required evidence is archived, and no unresolved Critical/Major finding remains.
- CANCELLED and SUPERSEDED child tasks do not count as successful. If a required task is cancelled, the run must be cancelled, blocked, or superseded; it cannot complete.
- NOT_REQUIRED tasks are excluded from completion counts only when their disposition passed the pre-execution policy check.
- A completed run remains historical. A material source-vintage, formula, code, scope or artifact change creates a new run linked by `supersedes_run_id`.

## 4. Credential Broker security contract (L2-04)

### 4.1 Identity and privilege

The Credential Broker is a separate trusted connector-boundary component, not a specialist agent. It has its own service identity and receives only the minimum credential scope required for one registered source operation. Specialist agents, including NEXUS and SENTINEL, cannot inspect secret values, token contents, cookies or authorization headers.

### 4.2 Source connector allowlist

Every connector must have a versioned registration specifying:
- approved publisher/source ID,
- exact HTTPS host and allowed port,
- allowed path or path pattern,
- allowed HTTP methods,
- allowed query/body parameter names and value constraints,
- permitted content types,
- maximum response size,
- connection and total timeout policy,
- redirect policy (default deny; if enabled, destination must remain on an explicitly approved host),
- authentication method identifier without secret value,
- data classification and permitted output fields.

The broker rejects any request outside the registered connector contract. It is not a general-purpose proxy and does not accept arbitrary URLs from agent prompts.

### 4.3 Request and response controls

- Validate caller identity, task permission, source registration and request schema before retrieving a credential.
- Apply TLS certificate validation; do not disable certificate verification.
- Deny redirects by default. Any approved redirect must be revalidated against the host allowlist.
- Enforce response size, content type, timeout and rate-limit policy.
- Parse responses only after bounded retrieval; reject unexpected content types and oversized payloads.
- Return only the scoped response payload and non-secret metadata (source ID, request ID, status, retrieval timestamp, content type, source vintage where available).
- Redact secrets from exceptions, logs, traces, telemetry and audit events.
- Do not return response headers that may contain credentials or session identifiers.

### 4.4 Isolation and lifecycle

Before production, SENTINEL must review broker process isolation, local file permissions, network egress restrictions, credential rotation/revocation, failure containment and recovery. Credentials must be revocable without modifying agent code. A compromised connector identity must be disableable independently. Redaction tests must cover success, HTTP error, timeout, parser exception, stack trace and retry paths.

## 5. Deterministic audit chain and trusted checkpoints (L2-05)

### 5.1 Canonical event serialization

Audit events use a versioned canonical JSON representation:
- UTF-8 encoding, no byte-order mark.
- Object keys sorted lexicographically by Unicode code point.
- No insignificant whitespace.
- Strings normalized to Unicode NFC before serialization.
- Timestamps converted to UTC RFC 3339 with fixed millisecond precision and `Z` suffix.
- Null is explicit JSON `null`; absent optional fields are omitted according to the event schema.
- Numbers use the schema-defined integer or decimal-string representation; binary floating-point values are prohibited in digest fields.
- Arrays preserve declared semantic order; unordered sets must be sorted before serialization.
- Canonicalization version is included in every event.

### 5.2 Chain construction

Each event contains:
- `event_id`
- monotonically increasing `sequence_number`
- `run_id` and optional `task_id`
- `event_type`, `actor_id`, `timestamp`
- `canonicalization_version`
- `previous_event_digest`
- event payload and references
- `event_digest`

The first event is a GENESIS event with sequence number 1 and a null previous digest. The event digest is SHA-256 over the canonical event representation excluding the `event_digest` field itself but including `previous_event_digest`.

### 5.3 Concurrency and append-only enforcement

A single logical append service assigns sequence numbers and commits events transactionally. Concurrent writers must acquire an ordered append operation; a uniqueness constraint on sequence number and compare-and-swap validation of the previous digest prevent forks. Agent identities cannot update or delete events. Corrections append new events.

### 5.4 Checkpoints and tamper tests

A checkpoint records the latest sequence number, event digest, timestamp and manifest digest. Checkpoints are exported at a Founder-approved cadence to a separately permissioned location; they must not be stored only beside the mutable event store. Signing and key-management design remain a pre-production decision.

Tests must detect:
- mutation of an event field,
- deletion of a middle event,
- deletion/truncation of a trailing suffix when compared with a trusted checkpoint,
- event reordering,
- duplicate sequence number,
- concurrent append race/fork,
- altered checkpoint or manifest digest.

Any mismatch creates a Critical integrity finding and blocks affected runs.

## 6. Idempotency and replay semantics (L2-06)

### 6.1 Durable operation registry

For each logical operation, persist:
- idempotency scope and key,
- input payload digest,
- operation type and version,
- state (`RESERVED`, `IN_PROGRESS`, `COMMITTED`, `FAILED_RETRYABLE`, `FAILED_FINAL`),
- result/evidence reference when committed,
- creation and expiry/retention metadata,
- attempt IDs and outcome history.

Key-to-payload-digest and key-to-result mappings must persist for the approved replay-protection retention period. The retention period is a pre-production configuration decision.

### 6.2 Key reuse and concurrent duplicates

- Same key + same payload digest + COMMITTED returns the existing result reference without repeating side effects.
- Same key + same payload digest + IN_PROGRESS returns a stable in-progress response; it does not start a parallel duplicate operation.
- Same key + different payload digest is rejected as an idempotency conflict and creates an audit event.
- Concurrent requests atomically reserve one operation; only the reservation owner may execute it.
- Retries reuse the logical idempotency key and receive a new attempt ID.

### 6.3 Partial side effects and crash recovery

Operations must be designed as transactionally committed or idempotent side effects. Where an external source call is read-only, a repeated retrieval may create a new retrieval attempt/evidence vintage only when source-vintage policy says it is a distinct observation; otherwise the existing committed result is reused.

If a process crashes after an external side effect but before result persistence, the operation enters a recovery-required state. The orchestrator must reconcile external state using a stable operation reference before retrying. If safe reconciliation is impossible, the operation is BLOCKED for review; it must not blindly repeat a non-idempotent side effect.

Ingestion and calculation operations are read/compute-only in V1. Any future external write side effect requires a separate Founder-approved design and is outside this amendment.

## 7. Evidence payload storage and checksum lifecycle (L2-07)

- Compute original payload SHA-256 over the complete retrieved byte stream before parsing or normalization.
- Record payload byte length, content type, retrieval method, completion status and storage object reference/version where bytes are retained.
- A payload is eligible for parsing only after retrieval completes and checksum finalization succeeds.
- Partial/interrupted retrievals are marked `INCOMPLETE`; they cannot enter calculation or publication.
- If bytes are retained, storage object identity/version must be immutable or version-pinned and bound to the checksum.
- If bytes cannot be retained, record `payload_retained=false`, explain the source limitation, and preserve the strongest available official response/metadata evidence. Do not claim byte-level reproducibility.
- A canonical parsed representation, if stored, receives a separate checksum and schema/canonicalization version.
- Checksum mismatch, length mismatch or storage-object mismatch blocks ingestion.

## 8. Blind-first OBSERVER enforcement (O2-01)

### 8.1 Review phases

A Dual Review run uses these phases:
1. `EVIDENCE_LOCKED`: ARCHIVE registers raw source payloads, official metadata, approved formula specification and immutable input manifest.
2. `OBSERVER_BLIND_REVIEW`: OBSERVER receives only raw evidence references, approved metadata, formula specification and required review contract.
3. `OBSERVER_REVIEW_LOCKED`: OBSERVER's signed/immutable initial artifact and exact input manifest are committed to the audit chain.
4. `LOGOS_REVIEW`: LOGOS receives the same approved evidence and formula specification and records its independent implementation/calculation artifact.
5. `RECONCILIATION`: only after both initial artifacts are locked may the Orchestrator expose the two outputs for discrepancy analysis.

### 8.2 Access controls

During OBSERVER_BLIND_REVIEW:
- OBSERVER cannot read LOGOS task outputs, result summaries, derived calculations, working notes or review comments.
- The Evidence Registry enforces an access-control label on LOGOS-derived artifacts.
- OBSERVER's task envelope contains an allowlisted input manifest; no implicit access to the full run workspace is permitted.
- Access attempts are logged and denied.
- The Orchestrator does not release LOGOS result references to OBSERVER until OBSERVER_REVIEW_LOCKED.

If an access-control failure, leakage or unauthorized exposure occurs before lock, the run cannot claim full blind-first independence. The review is marked `INDEPENDENCE_REDUCED`, the affected OBSERVER artifact is invalidated for independent-pass purposes, and a fresh review with a new task ID and clean access boundary is required. If clean isolation cannot be established, the run remains BLOCKED.

### 8.3 Evidence of independence

Each OBSERVER artifact stores reviewer/task identity, start/lock timestamps, exact input manifest digest, access log reference, formula version, independent calculation, limitations and outcome. A timestamp alone is not sufficient evidence of independence.

## 9. Approved Source Registry governance (O2-02)

### 9.1 Ownership and change control

ARCHIVE maintains the registry; OBSERVER verifies source identity; SENTINEL reviews endpoint/security controls; Founder approves initial registry policy and material changes to approved publishers, domains, endpoints or dataset identities. Routine metadata refreshes may be performed under a Founder-approved policy and are audited.

### 9.2 Required registry fields

Each entry includes:
- source/publisher ID and official publisher name,
- official domain and verified endpoint host(s),
- official catalogue/API dataset identifier,
- approved endpoint/path/method,
- authentication expectation (never secret value),
- dataset definition and metadata reference,
- licence/terms reference where applicable,
- last verification timestamp and reviewer,
- registry version and approval record.

### 9.3 Verification procedure

- Resolve source identity through the publisher's official catalogue/documentation.
- Verify HTTPS/TLS endpoint and final host against the approved registry.
- Reject unapproved redirect destinations.
- Confirm dataset ID, dimensions, unit, geography, frequency and adjustment metadata against official metadata.
- Record retrieval timestamp, response status, content type, request identifier and ETag/Last-Modified where available, with secrets redacted.
- Re-verify when publisher, domain, endpoint, dataset identifier, definition, dimension structure or authentication method changes.
- Ambiguous or conflicting identity is `UNVERIFIED` and fails closed; third-party copies or search snippets alone are insufficient.

## 10. Gate applicability matrix (O2-03)

Gate applicability is determined before a run starts by artifact class. Routing cannot be downgraded after a blocking finding exists.

| Gate | Internal diagnostic | Analysis draft | Publication candidate | Release |
|---|---|---|---|---|
| G0 Scope/question | Required | Required | Required | Inherited |
| G1 Source identity/provenance | Required for source-backed claims | Required | Required | Required |
| G2 Contract/integration | Required when connector/schema used | Required when used | Required | Required |
| G3 Security | Required when files/connectors/tools used | Required when used | Required | Required |
| G4 Statistical validity | Required for statistical claims | Required | Required | Required |
| G5 Calculation verification | Required when calculations shown | Required when calculations shown | Required | Required |
| G6 Independent OBSERVER review | Required for material quantitative claims | Required | Required | Required |
| G7 Responsible claims/ETHOS | Conditional; required for external-facing or consequential claims | Required | Required | Required |
| G8 Product/AURA/GENESIS communication | Conditional; may be NOT_REQUIRED for machine-only internal artifact | Required for user-facing draft | Required | Required |
| G9 Audit completeness/ARCHIVE | Required | Required | Required | Required |
| G10 Founder release | NOT_REQUIRED; no release requested | NOT_REQUIRED; no release requested | Pending if release requested | Required |

Rules:
- Internal diagnostic does not mean unverified data may be published; source authenticity and statistical validity remain mandatory for any material quantitative claim.
- G1, G4, G5 where calculations are presented, G6 for material quantitative claims, and G9 cannot be omitted merely for convenience.
- G10 is NOT_REQUIRED only when no release is requested; any release requires explicit Founder decision.
- Each NOT_REQUIRED disposition records artifact class, gate ID, reason, policy version, approving authority and timestamp.
- A gate that has produced a blocking finding cannot later be marked NOT_REQUIRED for the same run.
- Conditional gates are evaluated against their trigger before execution and their disposition is locked in the routing manifest.

## 11. Tolerance policy ownership and precision (O2-04)

- LOGOS maintains the versioned numerical tolerance catalogue.
- SCIENCE reviews statistical and source-definition appropriateness.
- OBSERVER concurs before a tolerance policy is used in Dual Review.
- Tolerance entries are keyed by metric, unit, calculation method, source precision and formula version.
- Three tolerance classes must be distinguished:
  1. **Exact equality:** required for identifiers, periods, categorical metadata and integer counts where no rounding is specified.
  2. **Source-rounding tolerance:** derived from the precision with which the official source publishes the input/output.
  3. **Numerical implementation tolerance:** used only for known finite-precision computational differences and documented by formula.
- Tolerances are approved and versioned before results are compared; they cannot be adjusted post hoc to force a pass.
- If source values are rounded so that the expected result cannot be independently established more precisely, OBSERVER must state the precision limitation and restrict its conclusion accordingly.
- Any tolerance change creates a new policy version and triggers re-review of affected results.

## 12. Production-readiness gate: retention, recovery and restore (O2-05)

The local prototype remains non-production until the following are approved and evidenced:
- data/audit retention period and deletion/legal-hold policy,
- backup cadence and backup encryption,
- encryption-at-rest and key-management design,
- recovery-point objective (RPO),
- recovery-time objective (RTO),
- backup access control and separation from primary storage,
- incident response and restore ownership,
- successful restore drill with timestamped evidence and integrity verification.

ARCHIVE proposes retention/provenance controls; SENTINEL reviews security and recovery; Founder approves production values. GENESIS records the production acceptance criteria. A failed or untested restore drill blocks production release. These controls are mandatory pre-production gates, not optional future enhancements.

## 13. Updated acceptance tests

Before implementation approval, tests must prove:
1. v1.1.2 is the single canonical lifecycle specification and overrides conflicting legacy state definitions.
2. DUAL_REVIEW is not accepted as a TaskState; Dual Review is represented by review tasks and phases.
3. Every TaskState transition in Section 2 is accepted only under its defined authority/preconditions.
4. Every RunState transition in Section 3 is accepted only under its defined authority/preconditions.
5. Run aggregation blocks completion for unresolved required tasks, failed required tasks, cancelled required tasks and unresolved mandatory gates.
6. Pre-execution NOT_REQUIRED routing dispositions require reason, policy, authority and immutable manifest entry.
7. A blocking finding cannot be downgraded to NOT_REQUIRED.
8. Credential Broker rejects unregistered hosts, paths, methods, parameters, redirects, oversized responses and unexpected content types.
9. No specialist agent can access secret values; redaction holds across all success/error/trace/retry paths.
10. Audit canonicalization is deterministic across key ordering, Unicode, timestamps, nulls and numeric representations.
11. Audit chain detects mutation, middle deletion, trailing truncation against checkpoint, reordering and concurrent append forks.
12. Idempotency key reuse with a different payload digest is rejected.
13. Concurrent duplicate requests reserve one operation and do not duplicate side effects.
14. Crash recovery reconciles partial side effects before retry; unsafe replay is blocked.
15. Incomplete payload retrieval cannot be parsed or calculated.
16. Payload checksum is tied to immutable storage identity/version when retained.
17. OBSERVER cannot access LOGOS artifacts before its initial review is locked.
18. Any pre-lock leakage marks independence reduced and requires a fresh isolated review.
19. Source registry changes require appropriate approval and re-verification.
20. Gate applicability is selected by artifact class and cannot be downgraded after a blocking finding.
21. Tolerance catalogue ownership, version and precision class are present before Dual Review comparison.
22. Production release is blocked until retention/recovery settings are approved and restore drill passes.
23. Founder release decision is bound to exact artifact version and evidence manifest digest.

## 14. Disposition of Dual Review 002 findings

| Finding | Disposition in this amendment |
|---|---|
| L2-01 | Addressed: RunState transition table and explicit aggregation |
| L2-02 | Addressed: lifecycle precedence and canonical vocabulary |
| L2-03 | Addressed: complete TaskState transition paths and authority |
| L2-04 | Addressed: Credential Broker allowlist, request/response limits and isolation requirements |
| L2-05 | Addressed: canonical serialization, sequence, concurrency and checkpoints |
| L2-06 | Addressed: durable idempotency registry, conflict and crash-recovery semantics |
| L2-07 | Addressed: payload retention, storage identity and complete-stream checksum |
| O2-01 | Addressed: access-controlled blind-first review phases |
| O2-02 | Addressed: registry governance and fail-closed source verification |
| O2-03 | Addressed: artifact-class gate applicability matrix |
| O2-04 | Addressed: tolerance ownership and precision classes |
| O2-05 | Addressed: mandatory pre-production retention/recovery gate |

“Addressed” means specified in this design. It does not mean implemented or test-passed.

## 15. Remaining implementation decisions

The following remain open and require separate technical proposals before implementation/production:
- runtime language/framework and process topology,
- storage/queue technology and transactional guarantees,
- concrete timeouts, response-size limits, retry/backoff values and retention durations,
- Credential Broker deployment/isolation details,
- audit checkpoint signing and key management,
- backup provider/location and encryption implementation,
- whether any agent model/tool access is enabled,
- cost, licensing and operational constraints.

Default remains local-first, minimal dependencies, no paid service, no autonomous external side effects. All production security and recovery controls must be approved before production use.

## 16. Decision record

- Founder authorized preparation of v1.1.2 design amendment: **Yes**.
- All 12 Dual Review 002 findings addressed in design: **Yes, as specification proposals**.
- Application code changed: **No**.
- Executable agent runtime implemented: **No**.
- Automated tests run: **No; this is a design document**.
- Merge/deployment: **Not performed**.
- Founder implementation approval: **Pending fresh Dual Review and separate decision**.
