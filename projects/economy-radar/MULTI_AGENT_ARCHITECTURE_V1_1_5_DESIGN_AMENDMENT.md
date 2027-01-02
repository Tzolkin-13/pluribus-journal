# PLURIBUS MULTI-AGENT ARCHITECTURE — V1.1.5 DESIGN AMENDMENT

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Base:** V1.1.4 Consolidated Canonical Specification  
**Review input:** Dual Review 005 (10 findings: 1 Critical, 9 Major)  
**Status:** Proposed design amendment; pending Dual Review 006 and Founder disposition  
**Authority:** Founder  
**Scope:** Design only. No implementation, runtime, automated tests, merge or deployment is authorized by this document.

## 1. Purpose and precedence

This amendment specifies normative corrections for findings C5-01 through C5-10. It is intended to be incorporated into a subsequent consolidated specification only after Dual Review 006. Until then, v1.1.4 remains the base document and this amendment is a proposed overlay. In any conflict between this amendment and v1.1.4, the amendment controls only after Founder acceptance; before acceptance, the conflict remains an open design decision.

The terms MUST, MUST NOT, SHOULD and MAY retain the meanings defined in v1.1.4.

## 2. C5-01 — RunState terminality and recovery

1. `COMPLETED`, `CANCELLED` and `FAILED` are terminal states for a Run ID. No transition out of these states is permitted.
2. Remove `FAILED -> ROUTING` from the RunState transition matrix.
3. Recovery from a failed run MUST create a new Run ID. The new run MUST include exactly one immutable `retry_of_run_id` or `supersedes_run_id` relation as appropriate; the relation MUST identify the prior run and the reason for re-execution.
4. The new run receives a new routing manifest and fresh policy/source/input validation. Historical task results, approvals and evidence remain immutable.
5. A retry relation does not imply that prior approvals transfer. All gates applicable to the new run are evaluated again.
6. Tests MUST reject every transition from terminal RunState values and verify that recovery creates a distinct Run ID with preserved lineage.

## 3. C5-02 — Deterministic TaskState-to-RunState aggregation

### 3.1 Aggregation principles

The Orchestrator is the sole authority for RunState aggregation. Agent proposals and individual task state changes MUST NOT directly set RunState. Aggregation is evaluated after every authoritative child-task transition and after routing dispositions are locked.

A run has a versioned task manifest. Every task is classified as `REQUIRED` or `OPTIONAL` before execution. A task cannot be silently reclassified after execution begins. Any classification change requires a new manifest revision and impact assessment; if it changes the run's execution meaning, create a new Run ID.

### 3.2 Precedence and mapping

The following precedence applies, from highest to lowest, when evaluating non-terminal runs:

| Condition in active manifest | Aggregate RunState | Required action |
|---|---|---|
| Explicit Founder cancellation accepted | CANCELLED | Safely stop child work and record cancellation propagation |
| Any required task is BLOCKED | BLOCKED | Stop dependent tasks; retain independent evidence |
| Any required task is FAILED and no authorized same-run task retry remains | FAILED | Close run; recovery requires a new Run ID |
| Any required task is NEEDS_INPUT | NEEDS_INPUT | Suspend dependent routing pending input |
| Any required task is RUNNING or READY, or required work remains DRAFT | RUNNING or ROUTING | ROUTING before work starts; RUNNING once execution has started |
| All required tasks are APPROVED and all optional tasks have terminal dispositions | REVIEW | Enter final run-level gate evaluation |
| All run-level gates pass and evidence package is complete | COMPLETED | Record release eligibility; external release still requires Founder approval where applicable |

Optional tasks in `FAILED`, `BLOCKED` or `CANCELLED` do not alone fail the run if their optional disposition was approved in the locked manifest and no required task depends on them. Optional `NEEDS_INPUT` tasks MUST be explicitly dispositioned as deferred/not-required by an authorized policy rule; otherwise the run remains NEEDS_INPUT. Optional tasks cannot be treated as approved merely because they are optional.

A run MUST NOT enter REVIEW or COMPLETED while any required task is in DRAFT, READY, RUNNING, NEEDS_INPUT, RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING, BLOCKED, FAILED or CANCELLED. A required task must reach APPROVED. A task's `NOT_REQUIRED` disposition is a routing/gate disposition, not a TaskState; it must be authorized, evidenced and recorded in the manifest.

### 3.3 Operation failures

- `FAILED_RETRYABLE` operation: parent task remains RUNNING only while a valid retry attempt is authorized and within policy limits.
- `RECOVERY_REQUIRED` operation: parent task/run cannot advance to review; mark the affected task BLOCKED or NEEDS_INPUT according to whether safe reconciliation requires policy intervention or user input.
- `FAILED_FINAL` operation: the task becomes FAILED unless an explicitly approved alternative path satisfies the same required output contract.
- `BLOCKED` operation: the task becomes BLOCKED.
- Operation COMMITTED: this alone does not approve the task; output validation and review remain required.

### 3.4 Required tests

Exhaustive table-driven tests MUST cover every TaskState, required/optional disposition, mixed child-state precedence, operation state, dependency relation and run transition. Tests MUST prove that no run reaches REVIEW/COMPLETED with unresolved required work.

## 4. C5-03 — Task cancellation and propagation

1. Founder cancellation is permitted from every non-terminal TaskState: DRAFT, READY, RUNNING, NEEDS_INPUT, RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING, BLOCKED and FAILED.
2. Add explicit transitions to CANCELLED from NEEDS_INPUT, RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING and BLOCKED. Retain existing cancellation transitions from DRAFT, READY, RUNNING and FAILED.
3. APPROVED and CANCELLED remain terminal. An approved task is not retroactively cancelled; any withdrawal/correction is represented by a new governance event and, where necessary, a superseding task/run.
4. Cancellation request and cancellation completion are distinct audit events. The Orchestrator first enters a safe-stop procedure: stop dispatching new work, revoke not-yet-used capabilities, request connector cancellation where supported, fence stale workers, quarantine late responses, and reconcile uncertain operations.
5. A task is marked CANCELLED only after the safe-stop condition is satisfied. If an external operation cannot be safely reconciled, the task remains BLOCKED with cancellation pending; the parent run cannot complete.
6. Parent-run cancellation propagates to all non-terminal child tasks. Child cancellation MUST NOT erase completed evidence or rewrite APPROVED tasks. The Orchestrator records a propagation manifest and per-child outcome.
7. Tests MUST cover cancellation races from each non-terminal state, child propagation, late connector response, stale worker, and unreconciled operation.

## 5. C5-04 — Retryability and immutable task attempts

### 5.1 Failure classes

Each failed attempt MUST be assigned one of:
- `TRANSIENT_TECHNICAL`: temporary transport, rate-limit or service availability failure;
- `RESOURCE_CONTENTION`: lease conflict or bounded resource contention;
- `INPUT_INVALID`: invalid or schema-incompatible input;
- `POLICY_SECURITY`: permission, source integrity or security violation;
- `DETERMINISTIC_PROCESSING`: repeatable calculation/parser/contract failure;
- `UNCERTAIN_SIDE_EFFECT`: external operation may have occurred but cannot be reconciled;
- `UNKNOWN`: insufficient evidence to classify.

Only TRANSIENT_TECHNICAL and RESOURCE_CONTENTION are retryable by default, subject to configured attempt limits and idempotency/reconciliation safety. INPUT_INVALID requires corrected input and a new task/run when material. POLICY_SECURITY and UNCERTAIN_SIDE_EFFECT are non-retryable pending independent disposition. DETERMINISTIC_PROCESSING requires a corrected implementation/version and a new task/run. UNKNOWN is fail-closed and cannot be automatically retried.

### 5.2 Authority

The Orchestrator may authorize policy-bounded retries for default-retryable classes. Any exception, increased retry limit, or retry after a non-retryable class requires explicit Founder approval and independent SENTINEL/OBSERVER review where security or evidence integrity is implicated.

### 5.3 Attempt record

Every attempt has a unique immutable `attempt_id`, ordinal, start/end timestamps, worker identity, input-manifest digest, policy and code/runtime versions, lease/fencing references, failure class, result/evidence references and disposition. An attempt result is append-only. A later attempt MUST NOT overwrite, mutate or reuse the prior attempt's evidence IDs. Task-level summary points to all attempts and identifies the accepted attempt.

A change in task objective, input manifest, source vintage, formula, policy, output schema or material constraints requires a new task and run, not merely another attempt.

## 6. C5-05 — Blind-first enforcement and identity/storage boundary

### 6.1 Selected logical enforcement point

Blind-first access MUST be enforced at the Evidence/Review Storage Authorization Boundary, before an artifact is read, listed, searched, exported or passed to a tool. Application prompt instructions alone are not an enforcement mechanism. The design remains technology-neutral; the concrete storage and identity technology is an implementation decision and must be approved separately.

### 6.2 Identity and authorization

1. Every human, service and agent execution MUST have a distinct authenticated principal. Role labels in prompts are not identity proof.
2. Every request is evaluated against principal, role, task/run, artifact ID, review phase, policy version and purpose.
3. Default is deny. OBSERVER pre-lock access to LOGOS artifacts, derivative summaries, filenames, metadata that reveal results, logs containing results and indirect retrieval paths MUST be denied.
4. LOGOS MUST NOT read OBSERVER's sealed review artifact before the review lock.
5. Review lock is a signed/append-only event binding the immutable evidence manifest, OBSERVER submission digest, reviewer identity, policy version and lock timestamp.
6. After lock, the Orchestrator may release only the minimum approved comparison references needed for reconciliation. Original submissions remain immutable.
7. Storage administrators cannot silently grant themselves reviewer access. Privileged access is time-bounded, justified, logged and independently reviewed.

### 6.3 Evidence and verification

The pre-lock manifest includes artifact IDs, content digests, access classifications, owner and creation time without exposing result content. Access-denial logs are independently inspectable by SENTINEL and an audit principal not controlled by the artifact producer. Tests MUST include direct read, list, search, export, cache, backup, log, prompt-context and alternate-API paths. A passing test requires both denial and an immutable audit event. If the implementation cannot enforce these boundaries, the system MUST label the review non-independent and block any claim of blind-first independence.

## 7. C5-06 — Source Registry lifecycle matrix

### 7.1 States

Retain the v1.1.4 states: PROPOSED, IDENTITY_VERIFIED, SECURITY_REVIEWED, APPROVED, ACTIVE, SUSPENDED, RETIRED and REJECTED.

### 7.2 Permitted transitions

| From | To | Authority | Minimum evidence |
|---|---|---|---|
| PROPOSED | IDENTITY_VERIFIED | ARCHIVE proposes; OBSERVER verifies | Publisher identity, canonical domain/endpoint, ownership evidence, dataset identity |
| PROPOSED | REJECTED | OBSERVER recommends; Founder/authorized policy owner decides | Rejection reason and evidence |
| IDENTITY_VERIFIED | SECURITY_REVIEWED | SENTINEL | Transport/authentication, endpoint, data handling and threat review |
| IDENTITY_VERIFIED | REJECTED | SENTINEL recommends; Founder/authorized policy owner decides | Security or authenticity failure |
| SECURITY_REVIEWED | APPROVED | Founder or explicitly delegated source-governance authority | Identity and security evidence, metadata, usage constraints |
| SECURITY_REVIEWED | REJECTED | Founder or delegated authority | Reason and review evidence |
| APPROVED | ACTIVE | Orchestrator | Versioned connector contract, allowlist, policy and acceptance checks |
| ACTIVE | SUSPENDED | SENTINEL emergency action or Founder/authorized authority | Trigger, timestamp, affected versions/runs and immediate block event |
| SUSPENDED | ACTIVE | Founder/authorized source-governance authority after fresh SENTINEL and OBSERVER review | Remediation, re-verification, new registry version and activation tests |
| ACTIVE | RETIRED | Founder/authorized source-governance authority | Retirement reason, replacement if any, active-run impact assessment |
| SUSPENDED | RETIRED | Founder/authorized source-governance authority | Closure evidence and impact assessment |

All unlisted transitions are forbidden. REJECTED and RETIRED are terminal for that registry version. Reintroduction after rejection/retirement creates a new source record/version linked to the prior record; it does not reactivate the old version.

### 7.3 Suspension and retirement behavior

Suspension immediately blocks new retrieval and new capability issuance for the affected source version. Active runs using that version are marked for impact assessment; affected tasks are blocked pending decision. Previously retrieved evidence is not deleted or silently invalidated; its trust status is re-evaluated and affected claims are flagged. Retirement prevents new use but preserves historical provenance and released-report lineage. Reactivation requires a new registry version and fresh independent checks; no self-approval by the source proposer or connector owner.

Tests MUST cover unauthorized transitions, activation bypass, emergency suspension, capability revocation, reactivation, retirement, and impact on in-flight and completed runs.

## 8. C5-07 — Checkpoint trust design decision

### 8.1 Security properties

The checkpoint mechanism MUST provide:
- integrity and authenticity of checkpoint manifests;
- detection of event deletion, insertion, reordering and alteration since the prior trusted checkpoint;
- monotonic sequence and explicit covered event range;
- independent verification without access to signing secrets;
- recovery/restore verification before audit data is trusted;
- separation between event-store administration and checkpoint trust administration.

### 8.2 Roles and key lifecycle

- A dedicated signer identity signs checkpoint manifests; application agents and ordinary storage administrators cannot sign.
- A separate verifier identity verifies signatures and chain continuity.
- Private signing material MUST be held in an approved local secret boundary and MUST NOT enter prompts, repository, logs or evidence payloads.
- Key generation, activation, rotation, revocation, backup and destruction require documented custody, dual control and audit events.
- Compromise or suspected compromise suspends trust in affected checkpoints; a new trust epoch is created after incident review. Old signatures are retained for forensic verification.
- No cryptographic algorithm, hardware device, hosted key service or paid dependency is selected by this amendment. Selection requires a documented threat/cost comparison and Founder approval.

### 8.3 Manifest and cadence

A checkpoint manifest MUST include schema/version, project and audit-store identity, trust epoch, first/last event sequence, prior checkpoint digest, current event-chain digest, creation time, signer key ID, signature algorithm identifier and signature. Canonical serialization rules MUST be versioned and deterministic.

Checkpoint cadence MUST be both time-based and event-volume-based, with exact thresholds selected during implementation design. A checkpoint is also required before a release approval is considered complete. Clock uncertainty is recorded; sequence numbers, not wall-clock timestamps, establish ordering.

### 8.4 Failure and restore

Missing, invalid, stale, unverifiable or out-of-sequence checkpoints put the audit trust subsystem into `UNTRUSTED` and block release. Restore MUST verify the latest trusted checkpoint, event continuity, evidence digests and key status before enabling writes. If trust cannot be established, restore is read-only/quarantined pending independent review. Tests MUST include tampering, truncation, reordering, signer compromise, key rotation, backup restore and clock skew.

This section defines required properties, not an algorithm selection or production-ready cryptographic design. Production remains blocked until implementation-specific choices are separately approved and tested.

## 9. C5-08 — Evidence retention and deletion/expiry transaction

### 9.1 Dependency records

Every retained object MUST have an immutable object record: object ID, class, digest, creation time, retention class, owner, storage location reference, legal-hold status and lifecycle state. Every dependency MUST be an explicit directed edge with `source_object_id`, `dependent_object_id`, `dependency_type`, `created_by`, `created_at` and policy version. Dependency edges are append-only; removal is a separately audited event.

A report, approval, calculation, review or audit checkpoint that requires evidence creates a retention dependency. The dependency graph MUST be acyclic for deletion planning; cycle detection failure blocks deletion.

### 9.2 Expiry workflow

Deletion/expiry is a controlled transaction with these stages:
1. `EXPIRY_PROPOSED`: identify candidate objects and reason.
2. `PREFLIGHT_LOCKED`: acquire a serialization/transaction boundary for the candidate dependency set.
3. `HOLD_CHECKED`: verify legal, policy, investigation and Founder holds.
4. `DEPENDENCY_CHECKED`: verify no live dependent object, active run, released report, audit record or required backup depends on the object.
5. `TOMBSTONED`: atomically mark the object unavailable for new references and record a tombstone.
6. `DELETION_EXECUTED`: delete only eligible payload bytes according to retention policy; preserve permitted audit tombstone and digest.
7. `VERIFIED`: verify deletion outcome and append an audit confirmation.

Any failed stage transitions the transaction to `BLOCKED`; no later stage proceeds. Tombstoning and new-reference creation MUST be serialized so that a reference cannot be added after the dependency check but before deletion. A concurrent reference request either commits before the lock and blocks expiry, or is rejected after tombstoning.

### 9.3 Partial deletion, holds and recovery

If deletion partially succeeds, the object remains TOMBSTONED/BLOCKED and cannot be treated as fully deleted. Recovery reconciles storage by object ID and digest, records which replicas/versions remain, and resumes only after dependency and hold checks are repeated. Legal hold has precedence over expiry and blocks deletion immediately; a hold race before final deletion aborts the transaction. Hold release requires authorized evidence and a new preflight.

Deletion MUST NOT remove evidence needed to verify an already released report unless the approved retention schedule explicitly permits payload deletion while preserving sufficient verifiable metadata/digests and the applicable legal/policy requirements. Retention duration and jurisdictional rules remain implementation/policy decisions, not invented here.

Tests MUST cover concurrent reference insertion, legal-hold race, dependency cycle, partial replica deletion, restore, and retained-report evidence integrity.

## 10. C5-09 — Artifact class taxonomy and deterministic gate applicability

### 10.1 Canonical artifact classes

Each run manifest MUST declare one or more of:
- `INTERNAL_TECHNICAL_DESIGN`
- `INTERNAL_DATA_ANALYSIS`
- `INTERNAL_OPERATIONAL_REPORT`
- `EXTERNAL_SOURCE_BACKED_REPORT`
- `EXTERNAL_PUBLICATION`
- `DECISION_SUPPORT_MATERIAL`
- `SOFTWARE_OR_DATA_RELEASE`
- `SECURITY_OR_AUDIT_ARTIFACT`

A run may have multiple classes. The effective gate set is the union of all applicable class gates; the least restrictive class MUST NOT override a stricter class.

### 10.2 Classification rules and authority

Classification is based on intended audience, distribution channel, claims, data sensitivity, operational effect and whether a recipient could reasonably rely on the artifact for a decision. Internal artifacts intended for later external reuse are classified as external-facing at creation. Material quantitative claims trigger SCIENCE review regardless of class. Any external distribution triggers source/provenance, ETHOS and Founder release gates. Software/data releases trigger security, reproducibility and integrity gates.

GENESIS proposes classification at run creation; STRATEGOS and ETHOS validate intended use and audience; SCIENCE determines quantitative-claim applicability; SENTINEL determines security classification. The Orchestrator evaluates the versioned policy matrix. Ambiguity is resolved to the stricter class until Founder or authorized policy owner records a reasoned decision. Classification cannot be downgraded after work starts without a new manifest revision and impact review.

### 10.3 Gate evaluation

Every gate record MUST contain gate ID/version, artifact class, applicability predicate, required evidence, authorized approver, outcome and rationale. `NOT_REQUIRED` is permitted only when the versioned predicate is false and the designated authority records evidence. A required gate cannot be marked NOT_REQUIRED by its own reviewer or by the artifact producer. Mixed-class runs use the union of gates. Tests MUST cover every class, combinations, boundary conditions and attempted downgrade.

## 11. C5-10 — Broker revocation and in-flight response fail-closed rules

### 11.1 Mandatory authorization checkpoints

Authorization is checked at four checkpoints:
1. **Request start:** task/run state, capability validity, source version, operation scope, nonce and rate/byte limits.
2. **Credential use:** capability remains valid and unrevoked immediately before secret retrieval/request dispatch.
3. **Response receipt:** response is correlated to the authorized request and current operation/fencing token.
4. **Evidence acceptance:** task/run remains eligible, capability has not been revoked, source version remains valid, and response passes schema/projection checks.

### 11.2 Revocation semantics

1. Revocation is fail-closed. No request may begin after revocation is committed.
2. A queued request is cancelled and cannot use credentials.
3. An in-flight request MUST be cancelled where supported. If the connector cannot interrupt it, the request is marked `REVOCATION_PENDING`; its response is always quarantined and MUST NOT be exposed to agents, calculations or reports.
4. A response received after revocation, cancellation, source suspension, task/run blocking or capability expiry is quarantined, regardless of whether the connector reports success.
5. Quarantined payloads are not automatically deleted; they follow evidence retention and security incident policy. They cannot be accepted without a new authorized retrieval under a new operation/capability.
6. A broker authorization decision is rechecked atomically at evidence acceptance. If the implementation cannot make the check and acceptance atomic, it MUST use a serialization/fencing mechanism that prevents a revocation race.

### 11.3 Nonce, bounded-use and timeout

Capability nonce registration and use counters MUST be atomic. The policy must define one-time or bounded-use semantics before implementation. The replay window MUST cover at least capability lifetime plus the maximum accepted clock-skew allowance; consumed nonces remain retained for that window or longer under audit policy. A duplicate nonce is rejected and logged.

Timeout, cancellation request, connector interruption result and final response disposition are separate fields. A timeout does not prove that a request had no side effect. Uncertain operations enter RECOVERY_REQUIRED or BLOCKED and are not replayed without reconciliation. Tests MUST exercise races between revocation and each of the four checkpoints, duplicate nonce, counter contention, timeout, late response and stale fencing token.

## 12. Updated acceptance test additions

Add the following tests to the v1.1.4 catalogue; IDs are additive and must not renumber prior tests:

- **A38:** terminal RunState cannot transition; retry creates a new Run ID with immutable lineage.
- **A39:** exhaustive required/optional TaskState-to-RunState aggregation and precedence.
- **A40:** unresolved required task prevents REVIEW/COMPLETED.
- **A41:** cancellation from every non-terminal TaskState and safe-stop propagation.
- **A42:** retry classification, authority, attempt immutability and evidence isolation.
- **A43:** blind-first enforcement across read/list/search/export/cache/log/backup/API paths.
- **A44:** Source Registry transition authority, emergency suspension, reactivation and retirement.
- **A45:** checkpoint signing, key lifecycle, tamper detection and restore verification.
- **A46:** expiry transaction concurrency, legal hold, dependency graph and partial deletion recovery.
- **A47:** artifact-class classification and union-of-gates boundary tests.
- **A48:** broker revocation races at request start, credential use, response receipt and evidence acceptance.

All tests require executable evidence from the implemented system and independent review. This design amendment does not claim any test has been run or passed.

## 13. Finding disposition map

| Dual Review 005 finding | Proposed response in this amendment | Closure status |
|---|---|---|
| C5-01 | Section 2 | Proposed; review required |
| C5-02 | Section 3 | Proposed; review required |
| C5-03 | Section 4 | Proposed; review required |
| C5-04 | Section 5 | Proposed; review required |
| C5-05 | Section 6 | Proposed; review required |
| C5-06 | Section 7 | Proposed; review required |
| C5-07 | Section 8 | Design properties specified; implementation choices remain open |
| C5-08 | Section 9 | Proposed; review required |
| C5-09 | Section 10 | Proposed; review required |
| C5-10 | Section 11 | Proposed; review required |

## 14. Explicitly unresolved implementation decisions

This amendment does not select:
- concrete identity provider, storage authorization engine or isolation technology;
- database/transaction implementation for aggregation, leases, dependencies and tombstones;
- cryptographic algorithm, key hardware/service, key custody implementation or checkpoint cadence thresholds;
- retention durations and jurisdiction-specific deletion rules;
- connector cancellation guarantees and exact nonce/counter storage technology;
- runtime, deployment topology, paid services or model/tool providers.

Each requires a separate implementation design, threat/cost review and Founder decision. Local-first/free-first remains the default. No paid/cloud dependency is authorized.

## 15. Decision record

- V1.1.5 design amendment prepared: **Yes**.
- Dual Review 005 findings addressed at proposed design level: **Yes; closure not yet independently verified**.
- Application code changed: **No**.
- Executable agent runtime implemented: **No**.
- Automated tests run: **No**.
- Merge/deployment: **Not performed**.
- Implementation approval: **Not granted**.
- Next gate: **Dual Review 006**.
