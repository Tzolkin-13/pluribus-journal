# PLURIBUS MULTI-AGENT ARCHITECTURE — DUAL REVIEW 006

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Reviewed document:** `MULTI_AGENT_ARCHITECTURE_V1_1_5_DESIGN_AMENDMENT.md`  
**Base specification:** `MULTI_AGENT_ARCHITECTURE_V1_1_4_CONSOLIDATED_SPEC.md`  
**Review scope:** Closure of Dual Review 005 findings, internal consistency, state/authority completeness, security enforceability and implementation readiness  
**Method:** LOGOS technical consistency perspective + OBSERVER governance/evidence perspective  
**Status:** Completed — findings proposed  
**Authority:** Founder  
**Execution boundary:** Document-level review only. No application code, executable agents, automated tests, merge or deployment performed.

## 1. Executive decision

**Combined result: CONDITIONAL PASS FOR DESIGN DIRECTION / NOT APPROVED FOR IMPLEMENTATION.**

V1.1.5 materially improves the design. It resolves the direct RunState terminality contradiction, introduces a clear recovery-by-new-Run-ID rule, expands cancellation handling, defines retry classes and attempt immutability, identifies a logical blind-first authorization boundary, adds a Source Registry transition table, specifies checkpoint security properties, defines an expiry workflow, introduces artifact classes and strengthens broker revocation behavior.

However, the amendment is not yet implementation-ready. Review identifies **10 new findings: 2 Critical and 8 Major**. The principal blockers are:
- aggregation rules still do not form a complete deterministic truth table, especially for optional tasks and NOT_REQUIRED dispositions;
- cancellation can leave a task BLOCKED while cancellation is pending, but no cancellation-pending state or terminal propagation rule is defined;
- the proposed retry model does not fully reconcile task attempts, TaskState and parent RunState;
- the blind-first design does not fully define identity lifecycle, administrator separation or metadata side channels;
- Source Registry transition authorities contain ambiguous delegation and emergency-action boundaries;
- checkpoint trust lacks a complete bootstrap, trust-anchor recovery and signer-compromise transition protocol;
- the expiry workflow does not define durable transaction state transitions and hold/reference race linearization;
- artifact classes are defined, but the promised machine-evaluable gate matrix is still absent;
- broker revocation checkpoints lack a fully specified linearization point and capability-use accounting lifecycle.

The amendment should remain a design overlay. Do not approve implementation on the basis of this review.

## 2. Review of Dual Review 005 findings

| Prior finding | V1.1.5 assessment | Review result |
|---|---|---|
| C5-01 RunState terminality | FAILED is terminal; recovery uses a new Run ID | Addressed at design level |
| C5-02 Task-to-run aggregation | Precedence and broad mappings added, but optional/NOT_REQUIRED and some combinations remain undefined | Partially addressed |
| C5-03 Cancellation transitions | Added cancellation from all non-terminal states and safe-stop process | Partially addressed; pending-cancellation state missing |
| C5-04 Retry/attempt semantics | Failure classes and immutable attempt records added | Partially addressed; retry lifecycle integration incomplete |
| C5-05 Blind-first enforcement | Logical storage authorization boundary and default-deny rules added | Partially addressed; identity and side-channel controls incomplete |
| C5-06 Source Registry lifecycle | Transition table and suspension/reactivation rules added | Partially addressed; authority ambiguity and transition versioning remain |
| C5-07 Checkpoint trust | Required security properties, manifest and restore requirements added | Partially addressed; trust bootstrap and compromise/recovery protocol missing |
| C5-08 Evidence expiry | Dependency edges and staged expiry process added | Partially addressed; transaction state machine and race handling incomplete |
| C5-09 Artifact classification | Canonical classes and stricter-union principle added | Partially addressed; gate applicability matrix not actually enumerated |
| C5-10 Broker revocation | Four authorization checkpoints and quarantine rule added | Partially addressed; atomicity and bounded-use accounting remain underspecified |

**Summary:** C5-01 is addressed at design level. C5-02 through C5-10 have useful design responses but are not fully closed for implementation.

## 3. New findings

### C6-01 — Aggregation truth table is incomplete and contains ambiguous optional-task semantics
**Severity: CRITICAL**  
**Owners:** LOGOS, GENESIS, NEXUS

Section 3.2 states that all required tasks must be APPROVED and all optional tasks must have terminal dispositions before REVIEW. It then says optional NEEDS_INPUT tasks must be explicitly dispositioned as deferred/not-required, while NOT_REQUIRED is not a TaskState. It does not define a complete, canonical set of optional-task dispositions or how each disposition participates in aggregation.

Other gaps:
- Optional tasks in DRAFT, READY, RUNNING, RESULT_SUBMITTED, VALIDATED and REVIEW_PENDING are not fully mapped.
- “All optional tasks have terminal dispositions” does not identify which states/dispositions qualify.
- The mapping of required DRAFT/READY to ROUTING versus RUNNING depends on “before work starts/once execution has started”, but no authoritative run-level execution-start event is defined.
- A required task CANCELLED is said to prevent REVIEW/COMPLETED, but the aggregate mapping for that case is not explicit.
- The precedence table says any required BLOCKED maps to BLOCKED, while a simultaneous required FAILED or NEEDS_INPUT condition has no complete tie-break and recovery behavior.
- The “NOT_REQUIRED” disposition has no immutable disposition record schema, approver field or lifecycle.

**Required correction:**
1. Define a canonical `TaskDisposition` enum separate from TaskState, including applicability and finality semantics.
2. Define a full cross-product aggregation table for every TaskState × REQUIRED/OPTIONAL × disposition.
3. Define a single authoritative execution-start event and routing lock.
4. Define precedence for simultaneous BLOCKED, FAILED, NEEDS_INPUT and CANCELLED outcomes.
5. Define whether required-task cancellation always cancels the parent run or leaves it blocked for Founder decision.
6. Bind all dispositions to immutable manifest and policy versions.
7. Add exhaustive tests that prove every legal combination maps to exactly one RunState or an explicit invalid-combination error.

### C6-02 — Cancellation-pending behavior has no representable state and conflicts with run cancellation propagation
**Severity: CRITICAL**  
**Owners:** GENESIS, LOGOS, NEXUS, SENTINEL

Section 4.5 says that if an external operation cannot be safely reconciled, the task remains BLOCKED with cancellation pending. But TaskState has no cancellation-pending flag/state or formal substate. Section 4.6 says parent-run cancellation propagates to all non-terminal child tasks, while the v1.1.4 RunState table permits a run to become CANCELLED from any non-terminal run state. The design does not state whether a parent run can become CANCELLED while a child remains BLOCKED and external work may still be in flight.

This leaves unclear whether cancellation means:
- cancellation requested;
- dispatch stopped;
- connector confirmed cancellation;
- no further side effects are possible;
- uncertain operations reconciled;
- all child tasks terminal.

**Required correction:**
1. Define cancellation request, safe-stop, reconciliation and cancellation completion as explicit lifecycle records or substates.
2. Define the exact condition for parent RunState=CANCELLED.
3. If a child cannot safely stop, define a parent run state that remains non-terminal/BLOCKED until reconciliation; do not label it CANCELLED prematurely.
4. Define how approved child tasks are treated and how late responses are quarantined.
5. Add parent/child state invariants and tests for cancellation races, including uncertain side effects and restart after crash.

### C6-03 — Task retry semantics are not fully integrated with attempt and run state
**Severity: MAJOR**  
**Owners:** LOGOS, ARCHIVE, GENESIS

Section 5 defines failure classes and attempt records, but does not specify the full relationship among:
- a task entering FAILED;
- a retryable failure being recorded;
- TaskState FAILED -> READY;
- a new attempt ID and ordinal;
- an operation moving FAILED_RETRYABLE -> RESERVED;
- the parent run remaining RUNNING versus becoming FAILED;
- a task that has exhausted retries.

The aggregation rule says a required task in FAILED maps the run to FAILED when no authorized same-run retry remains, but it does not define when retry authorization is reserved, how concurrent retry requests are serialized, or whether the parent run may transiently enter FAILED before the retry is committed.

The phrase “attempt result is append-only” is useful, but the attempt lifecycle has no canonical state enum or transition table.

**Required correction:**
1. Add an AttemptState enum and transition matrix, or explicitly define attempts as immutable events with a complete event sequence.
2. Define atomic retry authorization/reservation before TaskState and RunState aggregation.
3. Define retry exhaustion and race handling for duplicate retry requests.
4. Define whether task retry can occur only from FAILED or also within RUNNING for an operation-level retry.
5. Define exact parent RunState behavior while a retry is authorized/in progress.
6. Ensure attempt, operation and task IDs are linked in a machine-verifiable manner.

### C6-04 — Blind-first identity and metadata side-channel controls remain incomplete
**Severity: MAJOR**  
**Owners:** SENTINEL, OBSERVER, NEXUS

The storage authorization boundary is correctly placed before reads and indirect retrieval. However, “distinct authenticated principal” is not a complete identity lifecycle. The amendment does not define identity issuance, authentication strength, revocation, service impersonation prevention, session expiry or binding between an agent runtime instance and its assigned role.

The pre-lock manifest includes artifact IDs and metadata. The amendment says metadata that reveals results must be denied, but does not define a classification/review procedure for deciding whether filenames, object sizes, timestamps, source counts or error codes leak LOGOS conclusions. Cache, backup and prompt-context paths are listed as tests, but their control owners and evidence sources are not specified.

**Required correction:**
1. Define principal provisioning, role binding, short-lived execution identity, revocation and non-transferability.
2. Define metadata minimization and side-channel classification, including filenames, size, timing, counts, logs and error messages.
3. Define separation between identity administrator, storage administrator, LOGOS producer and OBSERVER reviewer.
4. Define independent access-log custody and verification.
5. Add tests for impersonation, stale sessions, role escalation, metadata inference and cache/backup restore leakage.

### C6-05 — Source Registry authority and emergency suspension rules remain ambiguous
**Severity: MAJOR**  
**Owners:** ARCHIVE, SENTINEL, OBSERVER, GENESIS

The transition matrix is an improvement, but authority terms are not fully deterministic:
- “Founder or explicitly delegated source-governance authority” does not define delegation record, scope, expiry or revocation.
- “SENTINEL emergency action” does not define whether SENTINEL may directly change authoritative registry state or only issue an emergency suspension proposal that the Orchestrator applies.
- The matrix has no explicit transition from ACTIVE to a quarantine/under-review state distinct from SUSPENDED.
- The SUSPENDED -> ACTIVE row says a new registry version is required, but the transition table is written as if the same version changes state.
- The relationship between a new version, old suspended version and active connector contract is not formalized.

**Required correction:**
1. Define a versioned delegation record with authority scope, issuer, expiry and revocation.
2. Clarify SENTINEL emergency power as immediate deny/revoke action versus authoritative registry-state transition; ensure the Orchestrator records it atomically.
3. Model reactivation as creation of a new source version linked to the suspended version, not mutation of the old version.
4. Define source-version states and connector contract binding.
5. Add transition tests for delegated authority, emergency suspension and new-version activation.

### C6-06 — Checkpoint trust bootstrap and compromise recovery are incomplete
**Severity: MAJOR**  
**Owners:** ARCHIVE, SENTINEL, OBSERVER

Section 8 defines important properties but leaves the trust bootstrap unresolved. A verifier cannot establish the authenticity of the first checkpoint solely by checking its signature unless the initial signer key/trust anchor is provisioned through a separately trusted process. The amendment does not define that process, nor how a verifier obtains an authentic key-rotation/revocation record after signer compromise.

“New trust epoch” is named but its authorization, predecessor relation, external/independent anchoring and acceptance criteria are not specified. A manifest's current event-chain digest is also not enough by itself unless the event canonicalization and hash-chain construction are fully defined and version-bound.

**Required correction:**
1. Define initial trust-anchor creation, custody, distribution and out-of-band verification.
2. Define trust-epoch transition records, predecessor binding, dual authorization and independent verification.
3. Define signer compromise response, key revocation evidence and the point from which new checkpoints can be trusted.
4. Define canonical event serialization and chain construction requirements, while leaving algorithm choice to an approved design decision.
5. Define verifier behavior when key status or trust-anchor provenance is unavailable.
6. Keep production blocked until the full trust-bootstrap design and tests are approved.

### C6-07 — Evidence expiry workflow lacks a complete transaction state machine and hold linearization
**Severity: MAJOR**  
**Owners:** ARCHIVE, ETHOS, SENTINEL

The staged expiry sequence is useful, but its states are presented as steps rather than a complete transaction lifecycle. There are no explicit transitions, transaction IDs, idempotency keys, lease/fencing rules or retry semantics. “Hold race before final deletion aborts the transaction” does not define the atomic point at which deletion becomes irreversible or how a hold is guaranteed to win if it arrives concurrently with deletion.

The dependency direction also needs canonical semantics: `source_object_id` and `dependent_object_id` are not defined as “required-by” versus “depends-on”, making traversal direction ambiguous.

**Required correction:**
1. Define a canonical dependency edge direction and traversal rule.
2. Add expiry transaction ID, state enum, transition/authority matrix and idempotency key.
3. Define a single linearization point for legal hold versus payload deletion.
4. Specify transaction lease, fencing and crash recovery for partial deletion.
5. Define whether tombstone is reversible and who may reverse it.
6. Define replica/version inventory and proof of deletion completion.
7. Add tests for hold arrival at every stage and crash at every deletion boundary.

### C6-08 — Artifact classes are defined, but gate matrix is still not machine-evaluable
**Severity: MAJOR**  
**Owners:** GENESIS, SCIENCE, ETHOS, SENTINEL

Section 10 defines eight classes and general triggers. It does not provide the actual versioned matrix mapping each class and trigger to mandatory gates, evidence, authority and outcome. “Any external distribution”, “material quantitative claims” and “software/data releases” remain predicates without formal input fields or deterministic evaluation rules.

A class union alone cannot guarantee the required gates if the underlying gate mapping is not enumerated. The document also does not define a canonical gate ID namespace or how policy-version changes affect active runs.

**Required correction:**
1. Provide a complete class × gate matrix.
2. Define machine-readable classification input fields and exact predicates.
3. Define canonical gate IDs, versioning and applicability evaluation order.
4. Define policy change impact on active runs and whether a new run is required.
5. Define NOT_REQUIRED evidence and approver for every gate.
6. Add tests for all classes, class combinations, boundary predicates and policy-version changes.

### C6-09 — Broker revocation checkpoints lack a fully defined linearization and capability-use lifecycle
**Severity: MAJOR**  
**Owners:** SENTINEL, NEXUS, LOGOS

The four checkpoints and quarantine rule strengthen the design, but the phrase “rechecked atomically at evidence acceptance” is not tied to a defined authoritative state store or transaction boundary. The design also does not fully define:
- capability state transition from ISSUED to CONSUMED/REVOKED/EXPIRED;
- when a bounded-use counter is consumed (request start, credential use or dispatch);
- how a failed dispatch or connector retry affects the counter;
- how a revocation racing with credential retrieval is serialized;
- whether a request that passes response receipt but fails evidence acceptance is retained, quarantined or discarded.

**Required correction:**
1. Define a single authoritative capability state and atomic compare-and-transition operation.
2. Define exact counter-consumption point and idempotency behavior for retries.
3. Define revocation linearization relative to credential retrieval and dispatch.
4. Define disposition for each response path, including late, malformed, duplicate and post-revocation responses.
5. Define capability state transition table and nonce retention/deletion policy.
6. Add concurrency tests with deterministic expected outcomes.

### C6-10 — Cross-section versioning and precedence are not sufficiently operationalized
**Severity: MAJOR**  
**Owners:** LOGOS, ARCHIVE, GENESIS

Section 1 says v1.1.5 is an overlay and controls conflicts only after Founder acceptance. Yet the amendment also introduces new records/enums and references v1.1.4 concepts whose schemas are not updated in the amendment. The decision process does not define how a reviewer determines the effective specification during the pending period, how acceptance is recorded, or how the accepted amendment becomes a single canonical version without silently changing historical records.

**Required correction:**
1. Define a formal specification bundle/version manifest listing base spec, accepted amendments, schemas, policy versions and effective dates.
2. Define Founder acceptance as a signed/append-only decision record with exact scope and version digest.
3. Define consolidation procedure and supersession relations for canonical specifications.
4. Preserve v1.1.4 and all review artifacts immutably.
5. Define how implementations pin to one accepted spec bundle and reject mixed-version contracts.

## 4. What passed

The following design improvements are accepted as direction:
- RunState terminality and new-run recovery.
- Explicit task retry failure classes.
- Immutable attempt evidence principle.
- Logical blind-first authorization boundary and default-deny approach.
- Source Registry lifecycle vocabulary and transition intent.
- Checkpoint manifest security properties and independent verification intent.
- Staged evidence expiry and dependency tracking intent.
- Artifact class taxonomy and stricter-union principle.
- Four broker authorization checkpoints and quarantine of revoked in-flight responses.
- Additive acceptance test IDs A38–A48.

These are design-level improvements only; they are not runtime-verified controls.

## 5. Finding disposition summary

| ID | Severity | Primary owner(s) | Status |
|---|---|---|---|
| C6-01 | CRITICAL | LOGOS, GENESIS, NEXUS | Open |
| C6-02 | CRITICAL | GENESIS, LOGOS, NEXUS, SENTINEL | Open |
| C6-03 | MAJOR | LOGOS, ARCHIVE, GENESIS | Open |
| C6-04 | MAJOR | SENTINEL, OBSERVER, NEXUS | Open |
| C6-05 | MAJOR | ARCHIVE, SENTINEL, OBSERVER, GENESIS | Open |
| C6-06 | MAJOR | ARCHIVE, SENTINEL, OBSERVER | Open |
| C6-07 | MAJOR | ARCHIVE, ETHOS, SENTINEL | Open |
| C6-08 | MAJOR | GENESIS, SCIENCE, ETHOS, SENTINEL | Open |
| C6-09 | MAJOR | SENTINEL, NEXUS, LOGOS | Open |
| C6-10 | MAJOR | LOGOS, ARCHIVE, GENESIS | Open |

## 6. Final Dual Review 006 decision

- Dual Review 005 findings: **C5-01 addressed at design level; C5-02 through C5-10 partially addressed**.
- New findings: **10 (2 Critical, 8 Major)**.
- Internal consistency: **improved, but material lifecycle and authority ambiguities remain**.
- Implementation readiness: **NOT ESTABLISHED**.
- Application code changed: **No**.
- Executable agents implemented: **No**.
- Automated tests run: **No; document-level review only**.
- Merge/deployment: **Not performed**.
- Founder implementation approval: **Not granted**.
- Recommended next step: **Prepare v1.1.6 design amendment addressing C6-01 through C6-10, then conduct Dual Review 007.**

