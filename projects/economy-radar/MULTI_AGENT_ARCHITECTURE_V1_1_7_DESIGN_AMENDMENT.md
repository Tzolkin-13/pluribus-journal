# PLURIBUS MULTI-AGENT ARCHITECTURE — V1.1.7 DESIGN AMENDMENT

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Base:** V1.1.4 Consolidated Canonical Specification; proposed overlays V1.1.5 and V1.1.6  
**Review input:** Dual Review 007 — 10 findings (2 Critical, 8 Major)  
**Status:** Proposed design amendment; pending Dual Review 008 and Founder disposition  
**Scope:** Design only. No implementation, executable runtime, automated tests, merge or deployment is authorized.

## 1. Purpose and precedence

This amendment proposes responses to C7-01 through C7-10. It is not effective merely because it is committed or reviewed. Until the Founder accepts an exact candidate bundle, V1.1.4 remains the last consolidated canonical specification and later amendments remain proposed. The controls below are design requirements, not claims of implementation or runtime verification.

MUST, MUST NOT, SHOULD and MAY are normative within this proposal. Unknown, missing or contradictory inputs fail closed; they MUST NOT be treated as permissive false values.

## 2. C7-01 — Complete TaskDisposition × TaskState semantics

### 2.1 Separation and non-dispatched tasks

TaskState describes execution lifecycle. TaskDisposition describes whether a task contributes to run completion. They are separate, versioned records. Disposition is locked in the routing manifest before RUN_EXECUTION_STARTED. A material disposition change after execution starts requires a new run.

Canonical dispositions: REQUIRED, OPTIONAL_ACCEPTED, DEFERRED, NOT_REQUIRED, WAIVED.

DEFERRED, NOT_REQUIRED and WAIVED are non-dispatch dispositions, not TaskState values. At manifest lock, each receives an immutable TASK_EXCLUDED_FROM_RUN closure event with task ID, disposition, reason, predicate/evidence, policy and manifest versions, proposer, approver and timestamp. The task remains DRAFT in the historical task definition and is marked dispatch_eligible=false in this run. It MUST NOT be dispatched. Any other TaskState paired with a non-dispatch disposition is invalid.

### 2.2 State classes and exhaustive matrix

TaskState values: DRAFT, READY, RUNNING, NEEDS_INPUT, RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING, APPROVED, BLOCKED, FAILED, CANCELLED.

For REQUIRED and OPTIONAL_ACCEPTED:
- DRAFT/READY: ROUTING before RUN_EXECUTION_STARTED; RUNNING after it. If a required task remains DRAFT/READY after start, this is a protocol violation and the run is BLOCKED with E-EXEC-START-ORDER.
- RUNNING: RUNNING.
- NEEDS_INPUT: NEEDS_INPUT.
- RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING: RUNNING; these are incomplete and are not approval.
- APPROVED: satisfies the task's disposition.
- BLOCKED: BLOCKED, except an OPTIONAL_ACCEPTED BLOCKED outcome may be accepted only by an exact pre-locked exception and only when no REQUIRED task depends on its output.
- FAILED: FAILED, except a valid committed retry reservation makes it retry-in-progress and the run remains RUNNING; an OPTIONAL_ACCEPTED FAILED outcome may instead be accepted under the same exact pre-locked exception rule.
- CANCELLED: BLOCKED, except an OPTIONAL_ACCEPTED CANCELLED outcome may be accepted under the exact pre-locked exception rule. A REQUIRED task becomes CANCELLED only through a completed parent cancellation projection.

For DEFERRED, NOT_REQUIRED and WAIVED:
- DRAFT plus a valid closure event is the only valid combination; the task is not dispatched and does not count as unfinished work.
- READY, RUNNING, NEEDS_INPUT, RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING, APPROVED, BLOCKED, FAILED or CANCELLED are invalid and rejected with E-DISP-001 (DEFERRED), E-DISP-002 (NOT_REQUIRED) or E-DISP-003 (WAIVED).

### 2.3 Dependency and aggregation rules

1. A task with dependents MUST NOT be DEFERRED, NOT_REQUIRED or WAIVED if a dependent is authorized to consume or has consumed its output in this run. Otherwise all dependents must be revalidated before manifest lock.
2. WAIVED applies only to optional tasks, requires explicit authorized approval, and cannot waive security, source-integrity, statistical-validity or other non-waivable gates.
3. OPTIONAL_ACCEPTED non-success is acceptable only for the exact terminal outcome listed in the pre-locked policy and only if no REQUIRED task depends on that output. No post-hoc exception is allowed.
4. A required RESULT_SUBMITTED, VALIDATED or REVIEW_PENDING task keeps the run RUNNING until APPROVED.
5. A required CANCELLED task yields BLOCKED unless a valid run-level cancellation projection changes the parent run to CANCELLED.
6. A required FAILED task with a valid retry reservation is retry-in-progress; otherwise it yields FAILED.
7. Invalid disposition/state pairs or missing closure evidence yield BLOCKED and a deterministic error code.

Aggregation order, after evaluating a completed cancellation projection:
1. BLOCKED if any required task is BLOCKED, a required dependency is unsatisfied, a disposition/state pair is invalid, or a mandatory gate is unresolved.
2. FAILED if any required task is FAILED without a valid retry reservation.
3. NEEDS_INPUT if any required task is NEEDS_INPUT.
4. ROUTING if execution has not started and required tasks remain DRAFT/READY.
5. RUNNING if execution has started and any required task is not APPROVED, or an OPTIONAL_ACCEPTED task remains incomplete without an accepted pre-locked outcome.
6. REVIEW only when every REQUIRED task is APPROVED, every OPTIONAL_ACCEPTED task is APPROVED or has an exactly permitted terminal non-success outcome, and every excluded task has valid closure evidence.
7. COMPLETED only after all run-level gates pass and the evidence package is complete.

A cancellation projection to CANCELLED is evaluated before this table and is valid only under Section 3. The aggregation function is deterministic and bound to manifest and policy versions.

## 3. C7-02 — Atomic cancellation projection

### 3.1 Freeze and race semantics

The durable commit of CANCELLATION_REQUESTED is the linearization point. Thereafter, affected tasks cannot be dispatched, retried, granted new capabilities or undergo normal state transitions. Only cancellation, safe-stop, reconciliation and evidence-recording transitions are permitted. Worker leases are fenced by a cancellation epoch greater than the current execution epoch; late responses are quarantined.

If a normal transition races with cancellation, event-store compare-and-swap order decides. If cancellation commits first, the normal transition is rejected as stale. If the normal transition commits first, cancellation evaluates the newly committed state.

### 3.2 Completion transaction

A unique idempotent CANCELLATION_PROJECTION_COMMIT transaction carries expected versions for the cancellation record, all affected tasks and parent run. It verifies:
- cancellation record is COMPLETED;
- every child cancellation is COMPLETED or the child was terminal before the request;
- no unresolved or uncertain operation remains;
- late responses are quarantined;
- all required child state projections can be committed together.

The transaction atomically appends TaskState=CANCELLED for tasks safely stopped by the request and RunState=CANCELLED only if every non-terminal child is safely cancelled and no external side effect is uncertain. All projections commit or none do. A child cancellation may complete while parent cancellation remains BLOCKED; this never makes the parent CANCELLED. Parent cancellation cannot be COMPLETED while any child cancellation is BLOCKED or any operation is unreconciled.

Quarantine isolates an output; it does not prove an external operation did not occur. Reconciliation requires authoritative operation status or a documented compensating action. If neither exists, the operation remains UNCERTAIN and parent cancellation cannot complete.

On projection conflict, no TaskState/RunState projection changes. Preserve the cancellation record, emit CANCELLATION_PROJECTION_CONFLICT, reload committed versions and retry idempotently. Repeated requests for the same target return the existing cancellation ID unless a separately authorized generation is created.

## 4. C7-03 — Unified operation/attempt/task/run ordering

### 4.1 Event order

At most one active task attempt is permitted by default. Parallel attempts require an explicit versioned task contract defining winner selection and duplicate-side-effect controls.

Authoritative order:
1. TASK_ATTEMPT_RESERVED (unique attempt ID and ordinal);
2. ATTEMPT_AUTHORIZED (policy, identity, lease and capability checks);
3. ATTEMPT_STARTED (worker begins with fencing token);
4. zero or more operation events: OPERATION_RESERVED, OPERATION_DISPATCHED, OPERATION_RESULT_RECORDED, OPERATION_RECONCILED;
5. ATTEMPT_RESULT_RECORDED (immutable envelope);
6. ATTEMPT_FINALIZED (SUCCEEDED, FAILED_RETRYABLE, FAILED_FINAL or ABANDONED);
7. task projection event;
8. run aggregation event.

Task/run projections MUST NOT precede their causative operation and attempt evidence.

### 4.2 Retry saga and crash recovery

A task retry is legal only after FAILED_RETRYABLE, or after lease recovery proves ABANDONED and policy explicitly classifies the outcome as retryable. It is not legal while an attempt is RUNNING except after lease-expiry recovery fences the old worker.

Retry steps are RETRY_RESERVATION_CREATED, RETRY_RESERVATION_COMMITTED, NEXT_ATTEMPT_CREATED and NEXT_ATTEMPT_AUTHORIZED. Each has a stable idempotency key, expected prior version and append-only audit event. Crash after reservation commit resumes the same reservation and creates exactly one next attempt. Expiry before authorization marks the reservation EXPIRED and task/run are re-aggregated as FAILED. Concurrent retry requests return the same reservation or fail with E-RETRY-CONFLICT.

Operation retry remains within the same task attempt only if the operation is idempotent or has a reconciliation key. Uncertain operations block the attempt; blind replay is forbidden. A worker crash before result recording produces ABANDONED only after lease expiry and fencing prove it cannot commit. Retry limits/backoff are policy-bound; exhaustion requires a new Run ID for recovery.

## 5. C7-04 — Machine-evaluable gates and evidence ownership

### 5.1 Predicate inputs

Every artifact-class × gate cell must have an explicit Boolean predicate. Typed flags:
contains_material_quantitative_claims; contains_sensitive_data; contains_operational_security_detail; supports_external_or_executive_decision; contains_external_source_claims; is_audit_or_security_control; reviewer_is_subject_of_artifact.

Missing, unknown or contradictory flags evaluate UNKNOWN and fail closed. Classification conflicts require GENESIS resolution and OBSERVER verification.

### 5.2 Mandatory gate predicates

- G-SENTINEL: contains_sensitive_data OR contains_operational_security_detail OR is_audit_or_security_control.
- G-SCIENCE: contains_material_quantitative_claims OR (contains_external_source_claims AND claim_supports_material_conclusion).
- G-OBSERVER: every release candidate and every claim of independent verification.
- G-ETHOS: supports_external_or_executive_decision OR contains_sensitive_data OR is_audit_or_security_control.
- G-FOUNDER: scope/policy/source-authority changes, risk acceptance, release status, public/executive recommendations, material internal decision support, or any UNKNOWN cross-cutting flag.
- G-ARCHIVE: every evidence-package artifact, specification-bundle change and release-decision artifact.

All applicable gates are required; none waives another. If reviewer_is_subject_of_artifact=true, OBSERVER cannot self-review; assign an independent reviewer or block the gate. Unknown inputs never remove a gate.

### 5.3 Evidence schema and separation

Each gate record contains gate_id, artifact_id/digest/class, predicate inputs/version, decision (PASS/FAIL/NOT_APPLICABLE), reason code, evidence refs, reviewer principal/role/identity epoch, policy version, timestamp and superseded evidence ID.

Approvers: SENTINEL for G-SENTINEL; SCIENCE for G-SCIENCE; independent OBSERVER for G-OBSERVER; ETHOS for G-ETHOS; Founder decision record for G-FOUNDER; ARCHIVE verifier for G-ARCHIVE. Founder-only decisions cannot be delegated. A producer cannot approve its own gate. The same principal cannot satisfy multiple gates where independent review is required. G-ARCHIVE reviewer must be independent of artifact author and storage administrator.

## 6. C7-05 — Durable emergency deny

SENTINEL may commit an authenticated SOURCE_EMERGENCY_DENY record to a durable deny ledger independent of the Orchestrator's mutable registry view. Record fields: source-version ID, monotonic sequence, issuer principal/identity epoch, reason, evidence refs, policy version, commit time, authentication evidence and supersession status.

The broker accepts a deny only after authenticating SENTINEL and verifying sequence monotonicity. Once committed, the source version is effectively SUSPENDED, regardless of stale ACTIVE registry state.

Every broker replica and connector cache must consult the deny ledger or a signed bounded-age snapshot. If freshness cannot be established, retrieval fails closed. A stale replica cannot override a higher-sequence deny. Cached source data is denied by default after suspension. If Orchestrator is unavailable, the broker deny remains effective; on recovery it is reconciled before any source transition or request. ACTIVE registry state never overrides a committed deny.

A suspended source version is never reactivated. Re-enable requires a new immutable source-version ID, fresh source verification, SENTINEL review, ARCHIVE provenance check and applicable SCIENCE review. Historical deny records cannot be deleted. Only an authorized Founder/policy decision may approve the replacement version.

## 7. C7-06 — Independent trust-anchor bootstrap

Bootstrap requires two independent channels from different administrative control domains. Acceptable evidence includes: separately authenticated organizational identity-channel challenge/response; dual-custodian independently authenticated approval recorded outside the event store; or hardware-backed key attestation independently verified where supported.

A message stored only in the event store, a link signed solely by the key being bootstrapped, or approval from the same administrative domain is not independent.

Bootstrap record includes channel type/owner, authentication method, challenge evidence, signer fingerprint/key ID/algorithm, two custodians, independent verifier, time and scope. At least two distinct custodians and one verifier outside event-store administration approve.

Bootstrap records/backups reside in separate administrative domains. Each backup has a digest and signed inventory. Restore requires comparison with an independently held inventory and dual-custodian approval. Mismatch, missing inventory or unavailable verifier means UNTRUSTED.

On suspected compromise, affected epochs become UNTRUSTED for new release decisions. Historical records retain their original status and are never retroactively promoted. A new epoch may begin only from the last independently verified checkpoint before compromise. If none exists, the chain remains QUARANTINED; a Founder may authorize a forward-only new chain but cannot certify prior untrusted history.

## 8. C7-07 — Expiry continuation and replica deletion barrier

A BLOCKED expiry transaction is immutable and terminal for that transaction ID. Recovery creates a new ExpiryContinuation with new transaction ID, continues_transaction_id, object ID/generation, prior tombstone ID if any, reason, refreshed hold/dependency snapshot, authorization/policy version, new lease/fencing epoch and exact replica inventory.

If no replica deletion irreversibly began, continuation may resume against the same object generation after rechecking holds/dependencies. If any replica deletion committed, continuation is a reconciliation transaction; it cannot claim full deletion until every replica is accounted for. Replacement content uses a new object generation. Expired leases/authorizations are never reused.

Before the first irreversible deletion, coordinator acquires a global deletion barrier. Every replica acknowledges the same barrier epoch and confirms no active legal hold, retention dependency or reader constraint. A hold before barrier commit prevents deletion. A hold after barrier commit but before any irreversible replica delete blocks and cancels the barrier. After the first irreversible deletion, a new hold stops remaining deletes and triggers BLOCKED/RECONCILIATION; exact deleted replicas are recorded and the system cannot claim full deletion or full retention.

Each replica records PREPARED, DELETE_COMMITTED, VERIFIED or FAILED with barrier epoch and signed receipt. COMPLETED requires every required replica VERIFIED and dependency/tombstone checks passed. Partial failure remains BLOCKED. Hold checks are linearized against barrier acquisition and repeated immediately before each irreversible delete.

## 9. C7-08 — Capability status separate from use ledger

Capability status values: ACTIVE, REVOKED, EXPIRED, EXHAUSTED. ACTIVE remains valid while uses remain; it does not become CONSUMED after the first use. EXHAUSTED is terminal when successful/uncertain use count reaches the maximum. Revocation/expiry prevent new reservations but do not erase dispatched use records.

Each use has a unique ID and state RESERVED, DISPATCHED, CONSUMED, RELEASED or UNCERTAIN. Permitted transitions:
- RESERVED -> DISPATCHED when broker dispatch is durably committed.
- RESERVED -> RELEASED only with authoritative proof zero request bytes were sent and no proxy/queue accepted it.
- RESERVED -> UNCERTAIN on crash, timeout or missing dispatch evidence.
- DISPATCHED -> CONSUMED when request may have reached connector, regardless of response success.
- DISPATCHED -> UNCERTAIN when delivery status cannot be established.
- UNCERTAIN -> CONSUMED when reconciliation establishes possible/actual delivery.
- UNCERTAIN -> RELEASED only with independent zero-send proof.

No other transitions are allowed. Absence of proof is not proof of non-delivery; uncertain use consumes quota conservatively. Reservation and counter increment are atomic. If revocation commits before reservation, reservation fails. If reservation commits first but dispatch has not, use can be released only with zero-send proof; otherwise UNCERTAIN. A dispatched use is not undone by later revocation. No new uses after revocation, expiry or exhaustion.

## 10. C7-09 — Canonical digest and two-stage bundle acceptance

Specification documents use UTF-8 without BOM, LF line endings, Unicode NFC normalization, no trailing line whitespace and exactly one final LF. Canonicalization profile is versioned. Digest algorithm ID is explicit and must be approved before implementation; this design does not select an algorithm.

Document digest covers canonical document bytes. Candidate bundle digest covers a canonical manifest payload excluding its own digest field, Founder decision ID/digest and effective timestamp. Exclusions are explicit and versioned.

Stage 1: create immutable candidate manifest with base spec digest, ordered amendment digests, schema/policy versions, reviewer dispositions and canonicalization profile; compute candidate_bundle_digest. Candidate is not effective.

Stage 2: Founder decision record references exact candidate_bundle_digest, scope, conditions and decision timestamp. Create effective manifest referencing candidate digest and Founder decision record ID/digest; compute effective_bundle_digest excluding only its own digest field. Candidate digest does not include the later decision, avoiding circularity.

Implementation pins exactly one effective_bundle_digest. Commit, review pass or file presence does not make an amendment effective. Effective timestamps are monotonic. Rollback requires a new Founder decision and effective manifest referencing the prior accepted bundle; historical manifests are immutable.

Independent implementations with identical canonical bytes/profile/algorithm must produce identical digests. Vectors cover CRLF/LF, Unicode normalization, BOM, missing final LF, field-order changes, excluded-field mutation and self-reference attempts.

## 11. C7-10 — Acceptance tests A61–A82

These are test specifications, not executed tests. Each fixture must record exact input, event order, expected state, audit evidence and negative assertion.

| ID | Fixture | Expected oracle | Negative assertion |
|---|---|---|---|
| A61 | Enumerate all TaskState × TaskDisposition cells | Exact mapping or E-DISP error from Section 2 | No undefined mapping |
| A62 | Required task in RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING, then APPROVED | RUNNING until APPROVED; then REVIEW eligible | No premature REVIEW |
| A63 | Optional failure with/without exact pre-locked exception | Accepted only with exception and no required dependent | No post-hoc exception |
| A64 | Race normal transition against cancellation request | Commit order governs; cancellation-first fences normal transition | No stale worker projection |
| A65 | Child cancellation completes while sibling is BLOCKED | Child CANCELLED; parent remains BLOCKED | No parent cancellation |
| A66 | Crash after retry reservation commit | Exactly one next attempt created on recovery | No duplicate active attempts |
| A67 | Worker lease expires before result | ABANDONED only after fencing; uncertain operations block retry | No blind replay |
| A68 | All gate flags including UNKNOWN/conflict | Exact gates required; UNKNOWN fails closed | UNKNOWN not treated false |
| A69 | Artifact subject attempts OBSERVER review | Reject; independent reviewer required | No self-review |
| A70 | Emergency deny during Orchestrator outage/partition | Stale/unknown deny freshness fails closed; source effectively SUSPENDED | No stale ACTIVE retrieval |
| A71 | Re-enable using old source version | Reject; new version/reviews required | No deny-history deletion |
| A72 | Bootstrap key/channel substitution | UNTRUSTED or QUARANTINED | No event-store self-authentication |
| A73 | Bootstrap backup inventory mismatch | Restore rejected; trust UNTRUSTED | No automatic trust restoration |
| A74 | Hold arrives before deletion barrier | Barrier denied; zero replica deletes | No irreversible deletion |
| A75 | Hold arrives after first replica deletion | BLOCKED; stop remaining deletes; identify deleted replica | No full deletion/retention claim |
| A76 | Continue blocked expiry | New transaction links predecessor, rechecks holds and records replicas | No expired lease reuse |
| A77 | Capability reservation races revocation | Event sequence determines outcome; no counter double-spend | No use after revoke |
| A78 | Proxy/crash obscures byte delivery | UNCERTAIN; quota conservatively consumed | No release without zero-send proof |
| A79 | Candidate/effective digest test vectors | Independent implementations match expected digests | No self-digest inclusion |
| A80 | Founder decision changes after candidate digest | Candidate digest unchanged; effective digest changes | No circular dependency |
| A81 | Line-ending/Unicode/field-order variations | Deterministic canonical result or explicit rejection | No environment-dependent digest |
| A82 | Full state/policy matrix with crash/concurrency injection | Exact state and audit oracle for each fixture | No missing oracle or silent skip |

Each test execution record must include test ID, fixture digest, code commit, effective bundle digest, runtime/dependency versions, environment, runner identity, timestamps, result, logs and artifact refs. NOT_RUN is not PASS. OBSERVER reviews sealed producer evidence independently.

## 12. Dual Review 008 exit criteria

Review must verify:
1. C7-01–C7-10 have explicit dispositions;
2. disposition/state matrix has no undefined cells and aggregation is deterministic;
3. cancellation projection is atomic under crash/concurrency;
4. event ordering and retry recovery are consistent/idempotent;
5. gate predicates and approvers are machine-evaluable and non-circular;
6. emergency deny is durable, authenticated and fail-closed across replicas/outage;
7. trust-anchor bootstrap cannot self-authenticate through event store;
8. expiry continuation and replica deletion barriers account for partial irreversible deletion;
9. capability status/use counters have no unresolved race semantics;
10. candidate/effective digests are reproducible and non-circular;
11. A61–A82 have executable fixtures and exact state/audit/negative oracles;
12. unresolved implementation choices are listed and do not undermine normative safety properties.

Any Critical finding, fail-open path, undefined transition, missing authority boundary or unverifiable audit claim blocks implementation readiness. Conditional pass is not implementation approval.

## 13. Open implementation choices and authorization

Runtime/orchestration technology, event-store consistency model, queue/lease implementation, identity provider/attestation, deny-ledger storage and freshness bounds, cryptographic algorithms/key custody, retention periods, replica inventory/receipt format, connector schemas, monitoring and incident response remain open and require approval before implementation.

This amendment changes design documentation only. It does not implement agents, state machines, broker controls, audit signing, expiry workflows or tests. It does not authorize code changes, dependency installation, merge, release or deployment. Those require separate explicit Founder approval after Dual Review 008 and a recorded implementation plan. No credentials, keys, tokens or private user data may be committed.
