# PLURIBUS MULTI-AGENT ARCHITECTURE — V1.1.6 DESIGN AMENDMENT

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Base:** V1.1.4 Consolidated Canonical Specification, with proposed v1.1.5 overlay  
**Review input:** Dual Review 006 (10 findings: 2 Critical, 8 Major)  
**Status:** Proposed design amendment; pending Dual Review 007 and Founder disposition  
**Authority:** Founder  
**Scope:** Design only. No implementation, executable runtime, automated tests, merge or deployment is authorized.

## 1. Purpose, precedence and specification bundle

This amendment proposes responses to C6-01 through C6-10. It is not effective merely because it is written or committed. Until explicit Founder acceptance, v1.1.4 remains the last consolidated canonical specification and v1.1.5/v1.1.6 remain proposed overlays.

A specification bundle is an immutable manifest containing:
- bundle ID and semantic version;
- base specification path, content digest and version;
- ordered list of accepted amendment IDs, paths, digests and acceptance-decision IDs;
- contract/schema registry version;
- policy registry version;
- effective timestamp and supersession relation;
- Founder decision reference and reviewer disposition references.

An implementation MUST pin exactly one accepted bundle digest. Mixed or unresolved bundle versions MUST be rejected. Founder acceptance is an append-only decision record identifying exact document digests, scope, conditions and effective date. Consolidation creates a new canonical document and bundle; it never edits or deletes historical specifications, amendments or reviews.

## 2. C6-01 — Canonical TaskDisposition and complete aggregation semantics

### 2.1 Separate task state from task disposition

TaskState describes execution lifecycle. TaskDisposition describes whether the task contributes required work to the run. They are separate versioned fields.

Canonical TaskDisposition values:
- `REQUIRED`: task output is mandatory for run completion.
- `OPTIONAL_ACCEPTED`: optional task is included and expected to complete; its failure may be accepted only under the pre-locked policy and no required task may depend on its output.
- `DEFERRED`: optional task is intentionally postponed; no output is claimed in this run.
- `NOT_REQUIRED`: policy predicate proves the task is not applicable to this run.
- `WAIVED`: an otherwise applicable optional task is excluded by explicit authorized exception; never permitted for a required task or a non-waivable gate.

A disposition record MUST include disposition ID, task ID, prior/new disposition, reason, predicate/evidence references, policy version, manifest version, proposer, approver, timestamp and immutable audit reference. Dispositions are locked before execution. A material change after execution begins requires a new run.

### 2.2 Validity rules

- REQUIRED tasks MUST reach APPROVED for successful run completion.
- OPTIONAL_ACCEPTED tasks are expected to complete. Their non-success outcome may be accepted only if the locked policy explicitly permits it and no required task depends on the output.
- DEFERRED and NOT_REQUIRED tasks are excluded from completion requirements, but their disposition records and rationale remain part of the run evidence package.
- WAIVED applies only to optional tasks, requires explicit Founder or delegated policy-owner approval, and cannot waive security, source-integrity, statistical-validity or other non-waivable gates.
- A task with active dependents cannot be DEFERRED, NOT_REQUIRED or WAIVED unless every dependent is revalidated and the manifest is revised before execution. After execution starts, create a new run.

### 2.3 Deterministic aggregation table

First evaluate cancellation protocol (Section 3). If no cancellation is pending, apply the following rules in order:

| Condition | Aggregate RunState | Rule |
|---|---|---|
| Any unresolved required task is BLOCKED | BLOCKED | Highest operational blocker |
| Any required task is FAILED and no retry reservation is valid | FAILED | Run closes; recovery uses new Run ID |
| Any required task is NEEDS_INPUT | NEEDS_INPUT | Required input blocks dependent work |
| Any required task is CANCELLED without an accepted parent cancellation | BLOCKED | Required output is absent; Founder disposition/new run required |
| Required work is DRAFT/READY and execution-start event is absent | ROUTING | Routing manifest is not yet started |
| Any task is RUNNING, or execution-start event is present and required work remains | RUNNING | Execution is active |
| All REQUIRED tasks are APPROVED; all OPTIONAL_ACCEPTED tasks are APPROVED or have a policy-permitted terminal non-success disposition; all DEFERRED/NOT_REQUIRED/WAIVED dispositions are valid and locked | REVIEW | Ready for run-level gates |
| All run-level gates pass and evidence package is complete | COMPLETED | Run is complete; release still requires Founder approval when applicable |

If multiple conditions coexist, use the first applicable row in the table. A required task FAILED with an active, valid retry reservation is treated as retry-in-progress and the run remains RUNNING; if retry reservation expires or fails, re-evaluate as FAILED. A BLOCKED required task takes precedence over other task outcomes until resolved.

Optional task handling:
- DRAFT/READY/RUNNING/NEEDS_INPUT/RESULT_SUBMITTED/VALIDATED/REVIEW_PENDING prevents REVIEW while disposition is OPTIONAL_ACCEPTED.
- APPROVED satisfies OPTIONAL_ACCEPTED.
- FAILED/BLOCKED/CANCELLED may be accepted only if the pre-locked policy explicitly permits that exact outcome and no required task depends on the output; otherwise run is BLOCKED.
- DEFERRED/NOT_REQUIRED/WAIVED is not a TaskState and is represented by its own immutable disposition record. Such a task is not dispatched.
- Invalid combinations (for example REQUIRED + WAIVED, or NOT_REQUIRED after a dependent task consumed its output) are rejected and audited.

### 2.4 Execution-start event

The Orchestrator emits one immutable `RUN_EXECUTION_STARTED` event after the routing manifest is locked and immediately before the first task is dispatched. Before that event, a run with required DRAFT/READY tasks is ROUTING. After that event, unfinished required work is RUNNING unless a higher-precedence blocker/input/failure rule applies.

### 2.5 Tests

A complete truth table MUST cover every TaskState × TaskDisposition combination, dependencies, retries and mixed outcomes. Every valid combination maps to exactly one RunState; every invalid combination is rejected with a deterministic error code. A run cannot reach REVIEW or COMPLETED while required work is unresolved.

## 3. C6-02 — Explicit cancellation lifecycle and parent/child invariants

### 3.1 Cancellation record

Cancellation is not a TaskState. It is a separate lifecycle record with:
- `REQUESTED`
- `STOPPING_DISPATCH`
- `REVOKING_CAPABILITIES`
- `DRAINING_OR_CANCELLING`
- `RECONCILING`
- `COMPLETED`
- `BLOCKED`

Each cancellation record has cancellation ID, target run/task IDs, requester, reason, request time, policy version, child propagation manifest, operation references, state history and completion evidence.

### 3.2 Cancellation transition rules

| From | To | Authority | Condition |
|---|---|---|---|
| REQUESTED | STOPPING_DISPATCH | Orchestrator | Request authenticated and target non-terminal |
| STOPPING_DISPATCH | REVOKING_CAPABILITIES | Orchestrator | No new work dispatches |
| REVOKING_CAPABILITIES | DRAINING_OR_CANCELLING | Orchestrator | Unused capabilities revoked; queued requests stopped |
| DRAINING_OR_CANCELLING | RECONCILING | Orchestrator | Active requests interrupted or classified uncertain |
| RECONCILING | COMPLETED | Orchestrator | All child tasks safely stopped/closed; no unresolved side effects |
| Any non-terminal cancellation state | BLOCKED | Orchestrator | Safe stop or reconciliation cannot be established |
| BLOCKED | RECONCILING | Orchestrator | New evidence/repair permits safe reconciliation |

Unlisted transitions are forbidden. BLOCKED cancellation is not complete cancellation.

### 3.3 Task and run effects

- A cancellation request does not immediately change TaskState or RunState.
- During cancellation, affected tasks may remain in their current state but dispatch is frozen; the cancellation record is authoritative for the stop workflow.
- A task may transition to CANCELLED only after its cancellation record reaches COMPLETED for that task and no uncertain operation remains.
- A parent run may transition to CANCELLED only after its run-level cancellation record reaches COMPLETED and every non-terminal child task is either safely CANCELLED or has a documented pre-existing terminal state.
- If any child has an unreconciled external operation, the cancellation record becomes BLOCKED and the parent run remains BLOCKED, not CANCELLED.
- APPROVED child tasks remain APPROVED; their evidence is preserved. Late responses are quarantined and cannot change task/run state.
- Recovery from a BLOCKED cancellation requires reconciliation, not automatic resumption. If work must resume, create a new run with explicit lineage and fresh authorization.

### 3.4 Crash recovery and tests

Cancellation state transitions are durable and idempotent. Each step uses operation IDs and fencing tokens. After restart, the Orchestrator resumes from the last committed cancellation event and reconciles external operations before advancing. Tests cover crashes between every transition, late responses, stale workers, partial child cancellation, uncertain side effects and repeated cancellation requests.

## 4. C6-03 — Attempt lifecycle and retry integration

### 4.1 AttemptState

AttemptState values:
- `CREATED`
- `AUTHORIZED`
- `RUNNING`
- `RESULT_RECORDED`
- `SUCCEEDED`
- `FAILED_RETRYABLE`
- `FAILED_FINAL`
- `ABANDONED`

Terminal attempt states are SUCCEEDED, FAILED_FINAL and ABANDONED. FAILED_RETRYABLE may lead to a new attempt under the same task only when policy permits.

### 4.2 Attempt transitions

| From | To | Authority | Condition |
|---|---|---|---|
| CREATED | AUTHORIZED | Orchestrator | Retry class and policy permit |
| AUTHORIZED | RUNNING | Orchestrator | Lease and fencing token valid |
| RUNNING | RESULT_RECORDED | Orchestrator | Immutable result/evidence envelope received |
| RESULT_RECORDED | SUCCEEDED | Orchestrator | Output and operation validation pass |
| RESULT_RECORDED | FAILED_RETRYABLE | Orchestrator | Failure classified retryable |
| RESULT_RECORDED | FAILED_FINAL | Orchestrator | Failure is non-retryable or policy exhausted |
| CREATED/AUTHORIZED/RUNNING | ABANDONED | Orchestrator | Safe cancellation or lease recovery establishes attempt cannot commit |
| FAILED_RETRYABLE | — | — | Terminal for that attempt; next attempt gets a new ID |

No attempt is reopened or mutated. Attempt history is append-only.

### 4.3 Retry reservation and state coordination

1. A retry request creates a unique retry-reservation operation with task ID, prior attempt ID, failure class, policy version, idempotency key and expiry.
2. Reservation is atomic. Duplicate requests return the existing reservation; conflicting requests are rejected.
3. A task in FAILED may transition to READY only after a retry reservation is committed and the Orchestrator confirms the failure class is retryable.
4. The new attempt is created with a new attempt ID and incremented ordinal. Prior attempt records and evidence remain immutable.
5. Once retry is reserved, parent-run aggregation treats the task as retry-in-progress and keeps the run RUNNING; it MUST NOT transiently set the run FAILED.
6. If reservation expires before a new attempt is authorized, the Orchestrator re-evaluates the task as FAILED and the required parent run becomes FAILED.
7. Operation-level retry within a RUNNING task uses a new operation attempt ID and does not create a second concurrent task attempt unless explicitly allowed by the task contract.
8. Retry limits and backoff are policy values. Exceeding the limit makes the task FAILED and requires a new Run ID for recovery.

### 4.4 Tests

Tests cover duplicate reservation, conflicting retry requests, reservation expiry, crash between reservation and attempt creation, concurrent workers, operation retry versus task retry, evidence immutability and parent RunState aggregation.

## 5. C6-04 — Identity lifecycle and blind-first metadata controls

### 5.1 Execution identity

Every human, service and agent runtime instance receives a distinct principal. A role label in a prompt is not identity. Each execution identity is:
- issued by an approved identity authority;
- bound to one project, run, task, role and runtime instance;
- short-lived and non-transferable;
- limited to declared actions and artifact classifications;
- revoked on task completion, cancellation, compromise or policy expiry.

Service impersonation and shared agent credentials are prohibited. Delegation requires a separately recorded, time-bounded capability. Authentication strength and concrete identity technology remain implementation decisions.

### 5.2 Separation of duties

The following duties MUST be separated:
- identity provisioning;
- policy administration;
- LOGOS artifact production;
- OBSERVER review;
- storage administration;
- audit-log verification.

No single principal may provision an identity, grant it access to a sealed review artifact and certify the resulting access log. Emergency privileged access is time-limited, reason-bound, recorded and independently reviewed.

### 5.3 Metadata side-channel policy

Before blind review lock, OBSERVER MUST NOT access LOGOS result content or metadata from which the result can reasonably be inferred. Protected metadata includes:
- filenames, paths and human-readable titles;
- byte sizes, row counts and record counts where they reveal result magnitude;
- creation/update timing and ordering where they reveal completion or outcome;
- source counts, exception counts, status codes and error text;
- previews, thumbnails, caches, indexes, backup catalogs and derived summaries.

The pre-lock manifest exposed to OBSERVER contains only opaque artifact IDs, schema class, required evidence category and non-inferential integrity digest where approved. If even a digest or artifact count could leak a result in a specific workflow, the manifest is minimized further and access is denied pending review.

### 5.4 Access evidence

The storage authorization boundary records principal, action, object, policy version, decision, reason code and correlation ID. Logs are append-only and independently verifiable by an audit principal. Tests cover stale sessions, impersonation, role escalation, metadata inference, search/list/export, cache/index, backup/restore, logs and alternate APIs. Failure to enforce any path means the review is labelled non-independent and release is blocked.

## 6. C6-05 — Source Registry authority, versioning and emergency suspension

### 6.1 Delegation record

Delegated authority MUST be represented by an immutable record containing delegation ID, issuer, delegate principal, permitted source IDs/actions, scope, policy version, start/expiry times, revocation status and reason. Delegation is non-transferable and cannot include Founder-only decisions or waiver of non-waivable controls. Expired/revoked delegation is rejected at every transition.

### 6.2 Emergency suspension

SENTINEL may issue an immediate deny/revoke command for a source version when it detects a credible security or integrity threat. This emergency action:
- immediately blocks new connector requests and capability issuance at the broker boundary;
- quarantines affected in-flight responses;
- is recorded as an emergency event;
- causes the Orchestrator to atomically set the source version to SUSPENDED and initiate impact assessment.

SENTINEL does not silently edit registry records. If the Orchestrator is unavailable, the broker-level deny remains effective; on recovery, the event is reconciled before any request is permitted.

### 6.3 Immutable source versions

A source version is immutable after approval. SUSPENDED versions cannot transition back to ACTIVE. Reactivation creates a new source version ID linked by `replaces_source_version_id`, with fresh identity and security review. The prior version remains SUSPENDED permanently. RETIRED and REJECTED versions are terminal. Connector contracts bind to an exact source version and cannot float to “latest” at runtime.

### 6.4 Tests

Tests cover delegation scope/expiry/revocation, unauthorized state changes, broker emergency deny while Orchestrator is unavailable, in-flight quarantine, new-version reactivation and connector binding to exact versions.

## 7. C6-06 — Checkpoint trust bootstrap and trust-epoch recovery

### 7.1 Initial trust anchor

The first checkpoint is trusted only if its signer public key and identity are provisioned through a documented bootstrap ceremony independent of the event store. The ceremony MUST:
- identify the signer principal and key identifier;
- verify the public-key fingerprint through an independent channel;
- record custodians and verifier identities;
- require dual authorization by separate custodians;
- create an immutable bootstrap record containing key fingerprint, algorithm identifier, creation time, scope and approval evidence.

The bootstrap record is stored separately from the event store and independently backed up. A verifier with no trusted bootstrap record MUST classify the chain as UNTRUSTED.

### 7.2 Trust epoch transitions

A trust-epoch transition record includes prior epoch, new epoch, reason, predecessor checkpoint digest, new signer key fingerprint, key status evidence, dual approvals, effective sequence and independent verification result. The new epoch must cryptographically or procedurally bind to the last trusted checkpoint of the prior epoch. No gap in event sequence is permitted.

### 7.3 Compromise response

On suspected signer compromise:
1. immediately mark the affected epoch UNTRUSTED for new release decisions;
2. suspend use of the compromised signer;
3. preserve all old checkpoints and incident evidence;
4. verify the last independently trusted checkpoint and identify the potentially affected sequence range;
5. establish a new signer through the bootstrap/dual-control process;
6. create a new trust epoch linked to the last independently trusted state;
7. require independent OBSERVER and SENTINEL verification before trust is restored.

If no trustworthy predecessor can be established, the audit chain remains quarantined and cannot be silently re-anchored. Recovery requires a documented Founder decision and independent forensic review; this does not retroactively make untrusted history trusted.

### 7.4 Canonical event chain

Event canonicalization MUST define deterministic field ordering, encoding, null handling, timestamp representation, schema version and exclusion/inclusion rules. Each event digest binds the previous event digest and canonical event bytes. The exact hash/signature algorithms remain a separate approved implementation decision. Algorithm agility is versioned; a change creates a new chain/epoch transition, not silent reinterpretation.

## 8. C6-07 — Evidence expiry transaction state machine

### 8.1 Dependency direction

A dependency edge is defined as:
`dependent_object_id` **depends on** `source_object_id`.
Therefore, the source object MUST be retained while any live dependent object requires it. Deletion analysis traverses from a candidate source object to all dependent objects, recursively. Cycles are invalid and block deletion.

### 8.2 Expiry transaction record and states

Every expiry transaction has a unique transaction ID, idempotency key, candidate object IDs/digests, dependency snapshot digest, policy version, lease/fencing token, requester, approver, hold snapshot, replica inventory and audit references.

States:
- `PROPOSED`
- `LOCKED`
- `PREFLIGHT_PASSED`
- `TOMBSTONED`
- `DELETION_IN_PROGRESS`
- `VERIFYING`
- `COMPLETED`
- `BLOCKED`
- `ABORTED`

Terminal states: COMPLETED and ABORTED. BLOCKED is recoverable only by a new authorized continuation attempt linked to the prior transaction; the original transaction history remains immutable.

### 8.3 Transition and authority matrix

| From | To | Authority | Condition |
|---|---|---|---|
| PROPOSED | LOCKED | Orchestrator | Unique idempotency reservation and current lease |
| LOCKED | PREFLIGHT_PASSED | Orchestrator | Hold, dependency, policy and replica checks pass |
| PREFLIGHT_PASSED | TOMBSTONED | Orchestrator | Atomic reference barrier acquired; no live dependent/hold |
| TOMBSTONED | DELETION_IN_PROGRESS | Orchestrator | Tombstone committed and deletion scope authorized |
| DELETION_IN_PROGRESS | VERIFYING | Orchestrator | Payload deletion operations report completion |
| VERIFYING | COMPLETED | Orchestrator + independent ARCHIVE/OBSERVER evidence | All replicas/versions reconciled; required audit metadata retained |
| Any non-terminal state | BLOCKED | Orchestrator | Conflict, hold, uncertain deletion or integrity failure |
| PROPOSED/LOCKED/PREFLIGHT_PASSED | ABORTED | Authorized requester/Founder per policy | Abort before irreversible deletion |
| BLOCKED | — | — | New continuation transaction required after remediation |

### 8.4 Linearization and hold precedence

The atomic commit of TOMBSTONED is the deletion-intent linearization point. Before that commit, any legal hold or new dependency wins and forces BLOCKED/ABORTED. After tombstone, new references are rejected. A legal hold arriving after tombstone but before payload deletion MUST pause deletion and move the transaction to BLOCKED; no further payload is deleted until hold authority resolves the conflict. If deletion has already irreversibly begun, the system stops remaining deletion, records exact bytes/replicas affected and escalates to legal/Founder review. A hold never recreates deleted payload; this limitation is explicit.

Tombstones are not reversible by ordinary operators. Reversal requires a new authorized recovery record, proof that no payload deletion occurred, and independent review. If payload deletion has started, the tombstone remains and the object is not restored by changing its state.

### 8.5 Leases, fencing and recovery

All mutating stages require current lease and monotonically increasing fencing token. Repeated idempotency key with same digest returns existing transaction state; different digest is rejected. Crash recovery inventories all replicas and versions, rechecks holds/dependencies and resumes only from a verified state. Partial deletion remains BLOCKED until the replica inventory and retained metadata are reconciled.

## 9. C6-08 — Machine-evaluable artifact-class gate matrix

### 9.1 Canonical gate IDs

- `G-SOURCE`: source identity/provenance
- `G-SCIENCE`: statistical validity and comparability
- `G-OBSERVER`: independent evidence/calculation review
- `G-SENTINEL`: security and access control
- `G-ETHOS`: responsible claims and uncertainty
- `G-ARCHIVE`: evidence lineage and audit completeness
- `G-REPRO`: reproducibility and deterministic build/calculation
- `G-FOUNDER`: explicit Founder release/decision approval

Each gate definition is versioned and contains predicate, required evidence schema, authorized approver, non-waivable flag, failure disposition and policy version.

### 9.2 Classification inputs

Run manifest MUST include machine-readable fields:
- intended audience: INTERNAL / EXTERNAL / MIXED;
- distribution: PRIVATE_WORKSPACE / CONTROLLED_RECIPIENTS / PUBLIC;
- quantitative_claims: NONE / MATERIAL / NON_MATERIAL;
- source_backed: boolean;
- software_or_data_release: boolean;
- sensitive_or_restricted_data: boolean;
- decision_reliance: LOW / MATERIAL;
- security_or_audit_content: boolean.

Unknown values fail closed and select the stricter applicable gate set.

### 9.3 Base class × gate matrix

Legend: R = required; C = conditional by stated input predicate; — = not required by class alone. Cross-cutting predicates in §9.4 may add gates.

| Artifact class | SOURCE | SCIENCE | OBSERVER | SENTINEL | ETHOS | ARCHIVE | REPRO | FOUNDER |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| INTERNAL_TECHNICAL_DESIGN | C | C | C | C | C | R | C | — |
| INTERNAL_DATA_ANALYSIS | R | R | R | C | R | R | R | — |
| INTERNAL_OPERATIONAL_REPORT | C | C | C | C | R | R | C | — |
| EXTERNAL_SOURCE_BACKED_REPORT | R | C | R | C | R | R | C | R |
| EXTERNAL_PUBLICATION | C | C | R | C | R | R | C | R |
| DECISION_SUPPORT_MATERIAL | C | C | R | C | R | R | C | R |
| SOFTWARE_OR_DATA_RELEASE | C | C | C | R | C | R | R | R |
| SECURITY_OR_AUDIT_ARTIFACT | C | — | C | R | C | R | C | C |

### 9.4 Cross-cutting predicates

- If `source_backed=true`, add G-SOURCE and G-ARCHIVE.
- If `quantitative_claims=MATERIAL`, add G-SCIENCE, G-OBSERVER and G-REPRO.
- If audience is EXTERNAL/MIXED or distribution is CONTROLLED_RECIPIENTS/PUBLIC, add G-ETHOS and G-FOUNDER.
- If distribution is PUBLIC, add G-OBSERVER and G-ARCHIVE.
- If `software_or_data_release=true`, add G-SENTINEL, G-REPRO, G-ARCHIVE and G-FOUNDER.
- If `sensitive_or_restricted_data=true`, add G-SENTINEL and G-ETHOS.
- If `decision_reliance=MATERIAL`, add G-SCIENCE, G-OBSERVER, G-ETHOS and G-FOUNDER.
- If `security_or_audit_content=true`, add G-SENTINEL and G-ARCHIVE.

Effective gate set is the union of all class and cross-cutting requirements. A gate marked R cannot be NOT_REQUIRED. A conditional gate may be NOT_REQUIRED only when its predicate is false and the evaluation record includes the exact input values and policy version. Gate applicability is evaluated at run creation and re-evaluated if the manifest changes.

### 9.5 Policy changes

Every run pins a gate-policy version. A policy change does not silently mutate an active run. If a new policy is more restrictive or changes evidence requirements, the Orchestrator blocks release and requires a new run or formally approved migration manifest. A less restrictive policy cannot retroactively waive gates already required by the pinned policy.

The matrix is a proposed baseline; Dual Review 007 must challenge class/predicate completeness and any inappropriate non-required cell before acceptance.

## 10. C6-09 — Capability lifecycle and revocation linearization

### 10.1 Capability states

- `ISSUED`
- `RESERVED`
- `CONSUMED`
- `REVOKED`
- `EXPIRED`
- `REJECTED`

REVOKED, EXPIRED and REJECTED are terminal. CONSUMED is terminal for one-time capabilities; bounded-use capabilities remain represented by an immutable capability record plus an atomic use ledger until exhausted or expired.

### 10.2 Atomic authorization operation

A single authoritative Broker State Store performs compare-and-transition for capability state, nonce and use counter. The operation binds capability ID, task/run, source version, operation ID, parameter digest, fencing token and policy version. No agent or connector can update this state directly.

### 10.3 Counter and dispatch semantics

1. A use is reserved atomically immediately before credential retrieval.
2. If credential retrieval or dispatch definitively fails before any request bytes are sent, the reservation may be released only with a verified failure record and idempotency key.
3. Once any request bytes may have been sent, the use is consumed; timeout or uncertain dispatch does not refund it.
4. Connector retries require a new authorized use or a connector-level idempotency contract explicitly bound to the same operation.
5. Revocation and credential-use reservation serialize in the Broker State Store. If revocation commits first, credential use is denied. If use reservation commits first, the request is treated as in-flight; it must be interrupted where possible and any late response quarantined.
6. Evidence acceptance is a second atomic check against capability state, source version, task/run state and operation fencing token. If revoked/expired/blocked, response is quarantined and never agent-visible.

### 10.4 Response disposition

- valid response accepted before revocation and passing all checks: eligible for evidence registration;
- response after revocation/expiry/cancellation/source suspension: QUARANTINED;
- malformed, duplicate or uncorrelated response: REJECTED and security-audited;
- timeout/uncertain dispatch: RECOVERY_REQUIRED; no blind replay;
- response failing schema/projection: QUARANTINED or REJECTED per versioned connector policy, never silently normalized.

Nonce retention MUST cover capability lifetime plus allowed clock skew and any longer audit/replay requirement. Nonce deletion is governed by retention policy and cannot precede the replay-risk window.

## 11. C6-10 — Acceptance and canonical consolidation protocol

### 11.1 Review disposition

A review finding may be OPEN, PROPOSED_CLOSED, VERIFIED_CLOSED or ACCEPTED_RISK. Only the review authority can set VERIFIED_CLOSED, based on evidence. Founder may accept a documented residual risk only where it is waivable; critical integrity/security findings and non-waivable controls cannot be accepted as risk.

### 11.2 Founder acceptance record

Founder acceptance is an append-only record with:
- decision ID and timestamp;
- exact amendment/specification bundle digests;
- accepted/rejected/conditional scope;
- explicit conditions and unresolved findings;
- implementation authorization status (separate field);
- reviewer report references;
- Founder identity and authenticated approval evidence.

Acceptance of a design amendment does not imply approval to implement, merge, deploy or purchase services. Each requires a separate explicit decision.

### 11.3 Consolidation

After all required findings are VERIFIED_CLOSED or validly dispositioned, ARCHIVE prepares a new consolidated canonical specification:
1. list exact base and amendment digests;
2. incorporate accepted normative clauses without deleting historical context;
3. run cross-reference, enum, schema and transition consistency checks;
4. issue a new bundle manifest;
5. obtain fresh Dual Review of the consolidated result;
6. record Founder acceptance against the exact digest.

The prior canonical spec and every review/amendment remain immutable. Implementations pin one bundle ID and reject mixed-version schemas/policies.

## 12. Acceptance test additions

Add tests A49–A60 without renumbering A01–A48:

- **A49:** exhaustive TaskState × TaskDisposition aggregation truth table.
- **A50:** required/optional dependency and disposition validation, including invalid combinations.
- **A51:** execution-start event and ROUTING/RUNNING boundary.
- **A52:** cancellation lifecycle crash recovery and parent/child completion invariants.
- **A53:** attempt lifecycle, retry reservation atomicity and parent RunState behavior.
- **A54:** identity lifecycle, impersonation, role escalation and metadata side-channel denial.
- **A55:** delegated source authority, emergency deny and immutable source-version reactivation.
- **A56:** checkpoint bootstrap, trust-epoch transition, signer compromise and verifier failure.
- **A57:** expiry transaction state machine, dependency direction, hold linearization and partial deletion recovery.
- **A58:** artifact class × gate matrix and cross-cutting predicate tests.
- **A59:** capability state/use ledger, revocation/credential-use race and response disposition.
- **A60:** specification bundle digest pinning, Founder acceptance record and mixed-version rejection.

All tests require executable evidence and independent review. No test is claimed to have been run by this design document.

## 13. Dual Review 006 finding disposition map

| Finding | Proposed response | Status |
|---|---|---|
| C6-01 | Sections 2 and 9 | Proposed; review required |
| C6-02 | Section 3 | Proposed; review required |
| C6-03 | Section 4 | Proposed; review required |
| C6-04 | Section 5 | Proposed; review required |
| C6-05 | Section 6 | Proposed; review required |
| C6-06 | Section 7 | Proposed; review required |
| C6-07 | Section 8 | Proposed; review required |
| C6-08 | Section 9 | Proposed; review required |
| C6-09 | Section 10 | Proposed; review required |
| C6-10 | Section 11 | Proposed; review required |

## 14. Explicitly unresolved implementation decisions

This amendment does not select concrete database/transaction technology, identity provider, storage authorization engine, cryptographic algorithms, key hardware/service, retention duration, connector runtime, process isolation, queue, deployment topology or model provider. These remain separate implementation decisions requiring threat/cost analysis and Founder approval. Local-first/free-first remains the default; no paid/cloud dependency is authorized.

## 15. Decision record

- V1.1.6 design amendment prepared: **Yes**.
- Dual Review 006 findings addressed at proposed design level: **Yes; closure awaits Dual Review 007**.
- Application code changed: **No**.
- Executable agent runtime implemented: **No**.
- Automated tests run: **No**.
- Merge/deployment: **Not performed**.
- Implementation approval: **Not granted**.
- Next gate: **Dual Review 007**.
