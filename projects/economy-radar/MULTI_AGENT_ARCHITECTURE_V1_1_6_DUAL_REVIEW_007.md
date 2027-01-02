# PLURIBUS MULTI-AGENT ARCHITECTURE — DUAL REVIEW 007

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Reviewed document:** `MULTI_AGENT_ARCHITECTURE_V1_1_6_DESIGN_AMENDMENT.md`  
**Base specification:** `MULTI_AGENT_ARCHITECTURE_V1_1_4_CONSOLIDATED_SPEC.md`  
**Review scope:** Closure of Dual Review 006 findings; aggregation truth table; cancellation lifecycle; attempt/retry semantics; identity and blind-first controls; Source Registry; checkpoint trust; expiry transaction; gate matrix; broker capability lifecycle; specification versioning  
**Method:** LOGOS technical consistency perspective + OBSERVER governance/evidence perspective  
**Status:** Completed — findings proposed  
**Authority:** Founder  
**Execution boundary:** Document-level review only. No application code, executable agents, automated tests, merge or deployment performed.

## 1. Executive decision

**Combined result: CONDITIONAL PASS FOR DESIGN DIRECTION / NOT APPROVED FOR IMPLEMENTATION.**

V1.1.6 addresses the subject matter of all ten Dual Review 006 findings and adds a substantially clearer set of lifecycle records, matrices and test intentions. It improves determinism, especially in cancellation, attempt tracking, source versioning and capability-use accounting.

However, the review finds **10 new findings: 2 Critical and 8 Major**. The amendment still contains material contradictions and underspecified boundaries:
- TaskDisposition and TaskState are not fully separated in the aggregation rules; the table leaves required-task terminal states and optional-task combinations incomplete.
- The cancellation lifecycle has no unambiguous mapping from cancellation-record completion to TaskState/RunState transitions, and its BLOCKED recovery path is not fully governed.
- AttemptState and TaskState transitions are inconsistent: a retryable attempt is terminal, but task/run retry reservation and the next attempt creation have unresolved ordering.
- The gate matrix contains class/predicate ambiguity and at least one potentially unsafe gap for internal technical design that contains sensitive or quantitative material; the cross-cutting rules do not fully specify gate precedence and evidence ownership.
- Source Registry emergency suspension is described as atomic with Orchestrator state, but the broker deny fallback when the Orchestrator is unavailable has no reconciliation ordering or fail-open prohibition stated as a complete protocol.
- Checkpoint bootstrap relies on an “independent channel” without defining who authenticates that channel or how trust-anchor replacement is verified.
- Expiry transaction semantics contain a conflict between terminal/blocked transaction handling and continuation, and the tombstone/hold race is not fully atomic across replicas.
- Broker capability state model does not fully reconcile bounded-use capabilities with CONSUMED terminality, reservation release and revocation races.
- Specification bundle acceptance and digest pinning do not specify canonical digest computation or how a proposed amendment becomes effective without circular reference.
- A60 and several other tests name broad test areas but lack exact expected state/result assertions and negative cases.

Therefore, V1.1.6 is not ready for implementation. The next revision should address these findings before another review.

## 2. Review of Dual Review 006 findings

| Prior finding | V1.1.6 assessment | Result |
|---|---|---|
| C6-01 TaskDisposition and aggregation | New disposition enum and broad precedence table added; some combinations remain undefined or contradictory | Partially addressed |
| C6-02 Cancellation lifecycle | Separate cancellation record and parent/child invariants added; mapping to TaskState/RunState and blocked recovery incomplete | Partially addressed |
| C6-03 Attempt/retry integration | AttemptState, retry reservation and attempt immutability added; ordering with TaskState and operation retry remains ambiguous | Partially addressed |
| C6-04 Identity and metadata side channels | Principal lifecycle and metadata controls strengthened; independent channel/log custody and exact authorization boundary remain incomplete | Partially addressed |
| C6-05 Source Registry authority/versioning | Delegation and immutable source versions added; emergency deny reconciliation and authority edge cases remain | Partially addressed |
| C6-06 Checkpoint bootstrap | Bootstrap ceremony and trust epochs specified; independent channel and trust-anchor recovery remain underspecified | Partially addressed |
| C6-07 Expiry transaction | Transaction record, states and dependency direction added; blocked continuation and replica-wide hold atomicity remain incomplete | Partially addressed |
| C6-08 Gate matrix | Gate IDs, class matrix and cross-cutting predicates added; class and predicate interactions remain incomplete | Partially addressed |
| C6-09 Capability lifecycle | Capability states and use reservation rules added; bounded-use and state transitions conflict in edge cases | Partially addressed |
| C6-10 Specification acceptance | Bundle manifest and Founder acceptance record added; canonical digest and effective-version protocol incomplete | Partially addressed |

No Dual Review 006 finding is marked fully implementation-ready by this review. The improvements are accepted as design direction, not as verified controls.

## 3. New findings

### C7-01 — TaskDisposition aggregation remains incomplete and has a state/disposition conflict
**Severity: CRITICAL**  
**Owners:** LOGOS, GENESIS, NEXUS

Section 2.3 says the table applies to all required tasks, but the table does not enumerate all TaskState × TaskDisposition combinations. In particular:
- REQUIRED + APPROVED is clear, but REQUIRED + RESULT_SUBMITTED, VALIDATED and REVIEW_PENDING are not mapped explicitly. The table may fall through to RUNNING only if execution-start is present, but the task may be awaiting review rather than executing.
- REQUIRED + CANCELLED is mapped to BLOCKED, but there is no deterministic rule for whether the run remains BLOCKED indefinitely, requires Founder disposition, or must be cancelled/replaced.
- REQUIRED + DRAFT/READY with execution-start already present is not explicitly mapped.
- OPTIONAL_ACCEPTED + FAILED/BLOCKED/CANCELLED may be accepted under policy, but the table's first rows treat any required BLOCKED/FAILED as decisive and does not clearly state how optional BLOCKED/FAILED is excluded from those rows.
- DEFERRED/NOT_REQUIRED/WAIVED are described as dispositions of a task that is “not dispatched”, but TaskState may still exist as DRAFT/READY. The table does not define the required TaskState for a non-dispatched task or prevent accidental dispatch after disposition lock.
- “All required tasks approved” and “all optional accepted tasks approved or policy-permitted terminal non-success” do not specify whether a task can have both a terminal TaskState and a disposition change in the same manifest revision.

**Required correction:**
1. Publish a complete machine-readable cross-product table, not prose plus precedence.
2. Define a distinct non-dispatched disposition state or a canonical task closure event for DEFERRED/NOT_REQUIRED/WAIVED.
3. Define exact mapping for RESULT_SUBMITTED, VALIDATED and REVIEW_PENDING.
4. Explicitly exclude optional-task failures from required-task precedence when the policy permits acceptance.
5. Define required-task cancellation outcome and authorized resolution.
6. Add deterministic invalid-combination errors and exhaustive expected outputs for every cell.

### C7-02 — Cancellation completion does not define atomic state projection into TaskState and RunState
**Severity: CRITICAL**  
**Owners:** GENESIS, LOGOS, SENTINEL, NEXUS

Section 3 states that cancellation is a separate lifecycle record and that TaskState/RunState may remain unchanged while dispatch is frozen. It later states that a task may become CANCELLED after its cancellation record is COMPLETED, and a parent run may become CANCELLED after its run-level cancellation record is COMPLETED. Missing:
- the exact atomic projection event that changes TaskState/RunState after cancellation completion;
- ordering when a task cancellation record completes but the parent run cancellation remains blocked;
- whether a parent cancellation record can complete while a child cancellation record is still BLOCKED;
- how a concurrent normal task transition is fenced after cancellation REQUESTED;
- whether cancellation completion can be recorded if an operation has been quarantined but not fully reconciled.

**Required correction:**
1. Define a single cancellation completion transaction/event that atomically projects child and parent lifecycle states.
2. Freeze all normal task transitions after cancellation REQUESTED except explicitly allowed safe-stop/reconciliation transitions.
3. Define parent completion as requiring every child cancellation record to be COMPLETED or a documented pre-existing terminal state.
4. Define quarantine versus reconciliation criteria for uncertain operations.
5. Add concurrency and crash tests with exact expected TaskState/RunState values after every cancellation phase.

### C7-03 — AttemptState and TaskState retry transitions remain inconsistent
**Severity: MAJOR**  
**Owners:** LOGOS, ARCHIVE, GENESIS

The AttemptState table makes FAILED_RETRYABLE terminal for an attempt, which is reasonable. But Section 4.3 says a task in FAILED may transition to READY after retry reservation, while Section 5.3 of v1.1.4 permits FAILED -> READY and task attempts may be created. It remains unclear:
- whether the task becomes FAILED before or after the attempt becomes FAILED_RETRYABLE;
- whether a retry reservation can be created while the task is RUNNING;
- how the prior attempt is marked if a worker crashes before RESULT_RECORDED;
- how operation-level retry is represented when no task-level attempt is created;
- whether a task can have multiple active AttemptState=RUNNING attempts;
- what happens when a task retry reservation is committed but attempt creation fails.

**Required correction:**
1. Define one authoritative event order across operation, attempt, task and run.
2. Define at most one active task attempt unless an explicit parallel-attempt policy exists.
3. Define crash/lease-loss outcomes for each AttemptState.
4. Define reservation-to-attempt atomicity or a recoverable saga with idempotent steps.
5. Define whether retry reservation is legal from RUNNING and FAILED, separately.
6. Add full state-product tests.

### C7-04 — Gate matrix has ambiguous class/predicate precedence and missing evidence ownership
**Severity: MAJOR**  
**Owners:** GENESIS, SCIENCE, ETHOS, SENTINEL, OBSERVER

The class × gate matrix and cross-cutting predicates are improvements, but:
- C entries are not mapped to exact predicate per cell.
- INTERNAL_TECHNICAL_DESIGN has G-SCIENCE/G-OBSERVER/SENTINEL conditional, but there is no exact condition when an internal design contains quantitative claims, sensitive data or operational security details.
- EXTERNAL_SOURCE_BACKED_REPORT lists G-SCIENCE as conditional, while material quantitative claims add it; exact behavior for non-material claims is not fully defined.
- SECURITY_OR_AUDIT_ARTIFACT has G-OBSERVER conditional but no rule for when the audit artifact is reviewing OBSERVER itself, creating a possible circular reviewer assignment.
- G-FOUNDER is added by some cross-cutting predicates but not all material internal decision-support contexts unless the relevant flag is set.
- Gate evidence schemas and approver identities are mentioned but not enumerated, so the matrix is not yet fully machine-evaluable.

**Required correction:**
1. Replace every C with an explicit predicate expression.
2. Define predicate precedence and conflict resolution; unknown input must fail closed.
3. Define gate evidence schemas and authorized approver roles.
4. Prevent self-review/circular gate dependencies.
5. Define when internal decision-support requires Founder approval.
6. Add tests for all class/flag combinations, especially mixed sensitive, quantitative and security artifacts.

### C7-05 — Source emergency suspension and Orchestrator outage reconciliation are incomplete
**Severity: MAJOR**  
**Owners:** SENTINEL, NEXUS, ARCHIVE

Section 6.2 says the broker-level deny remains effective if the Orchestrator is unavailable and the event is reconciled on recovery. It does not define:
- the durable authority/store for the emergency deny;
- how the broker proves the deny event is authentic;
- whether source state is considered SUSPENDED before Orchestrator recovery;
- how connector caches and other broker replicas receive the deny;
- what happens if the Orchestrator's registry state says ACTIVE while the broker deny remains set;
- how the deny is lifted and who approves it.

**Required correction:**
1. Define a durable, authenticated emergency-deny record with monotonic sequence and expiry/revocation semantics.
2. Define fail-closed behavior across broker replicas and connector caches.
3. Treat the source as effectively SUSPENDED for all retrieval decisions from the moment emergency deny commits.
4. Define reconciliation precedence: emergency deny overrides stale ACTIVE registry state.
5. Define explicit lift/re-enable procedure requiring new source version and independent reviews.
6. Add partition, stale-cache and Orchestrator-recovery tests.

### C7-06 — Checkpoint bootstrap independent channel and trust-anchor recovery are not testable
**Severity: MAJOR**  
**Owners:** ARCHIVE, SENTINEL, OBSERVER

The amendment requires an independent channel to verify the public-key fingerprint, but does not define the trust source, channel owner, authentication, compromise model or evidence. It also says bootstrap record is separately stored and independently backed up without specifying who verifies that store's integrity. “Founder decision and forensic review” in a no-trustworthy-predecessor case is not sufficient to restore trust in the historical chain.

**Required correction:**
1. Define acceptable independent trust-anchor channels and the minimum evidence for each.
2. Define custody and verification of bootstrap records and their backups.
3. Define trust-anchor rotation and recovery without trusting the compromised event store.
4. Define the exact status of historical records after compromise; never retroactively mark untrusted records verified.
5. Add tests for bootstrap substitution, independent-channel compromise, backup mismatch and missing trust anchor.

### C7-07 — Expiry transaction BLOCKED continuation and replica-wide hold race remain inconsistent
**Severity:** MAJOR**  
**Owners:** ARCHIVE, ETHOS, SENTINEL

Section 8.2 says BLOCKED is recoverable only by a new authorized continuation attempt linked to the prior transaction. Section 8.3 says BLOCKED has no outgoing transition. The new continuation transaction model is not defined. Also, TOMBSTONED is described as the deletion-intent linearization point, but hold arrival after tombstone and before deletion moves to BLOCKED. A hold arriving during multi-replica deletion may not prevent already-started replica deletions. The specification does not define a global deletion barrier or per-replica commit protocol.

**Required correction:**
1. Define a new continuation transaction schema and permitted predecessor link.
2. Define whether continuation reuses object tombstones or creates a new generation.
3. Define a global barrier/lease across replicas and per-replica irreversible deletion points.
4. Define hold handling during partial deletion and report exact irreversibly deleted replicas.
5. Define idempotent recovery and proof of completion.
6. Add tests for hold races at every replica and every deletion stage.

### C7-08 — Capability lifecycle conflicts with bounded-use semantics
**Severity: MAJOR**  
**Owners:** SENTINEL, NEXUS, LOGOS

Section 10.1 lists CONSUMED as terminal for one-time capabilities but says bounded-use capabilities remain represented by an immutable capability record plus use ledger until exhausted or expired. The state machine does not include a state for “partially used but still valid”. Section 10.3 permits releasing a reservation after definitive pre-send failure but does not define atomic proof of zero bytes sent, especially with proxies, TLS buffering or process crash. It also does not define whether revocation may transition RESERVED to REVOKED and how an in-flight use ledger is finalized.

**Required correction:**
1. Define capability status separately from use-ledger entries, or add an explicit ACTIVE/PARTIALLY_CONSUMED state.
2. Define per-use states RESERVED, DISPATCHED, CONSUMED, RELEASED, UNCERTAIN and their transitions.
3. Define the only authoritative evidence that no request bytes were sent; absent proof, treat use as consumed.
4. Define revocation behavior for reserved and dispatched uses.
5. Define bounded-use exhaustion and expiry precedence.
6. Add race tests for counter reservation, proxy buffering, crash and revocation.

### C7-09 — Specification bundle digest and acceptance protocol lacks canonicalization/effective-version mechanics
**Severity: MAJOR**  
**Owners:** ARCHIVE, LOGOS, GENESIS

Section 1 requires content digests and exact accepted bundle manifests but does not define canonical byte representation, line-ending/encoding normalization, manifest digest exclusion rules or how the manifest refers to its own digest. Section 11.2 requires acceptance of exact bundle digests, but the bundle itself contains the Founder decision reference, creating a possible circular dependency if the decision record references the final bundle digest and the bundle includes that decision record ID/digest.

**Required correction:**
1. Define canonicalization and digest algorithm as versioned requirements (algorithm choice may remain implementation-approved).
2. Define a two-stage bundle process: candidate bundle digest first, Founder decision record references it, then effective bundle manifest references the decision ID without changing the candidate digest scope.
3. Define exactly which fields are excluded from candidate digest computation and how the final effective manifest is hashed.
4. Define effective timestamp and rollback/supersession rules.
5. Add reproducible digest and circular-reference tests.

### C7-10 — Acceptance tests A49–A60 lack executable oracles and several cross-product boundaries
**Severity: MAJOR**  
**Owners:** GENESIS, LOGOS, OBSERVER

The new test catalogue is directionally useful but test titles are not acceptance specifications. A49 and A50 do not enumerate exact truth-table cells; A52 does not specify expected parent/child states; A54 does not define metadata leakage oracle; A56 does not define trusted/untrusted outcomes; A57 does not define replica-level hold outcomes; A58 does not enumerate class × predicate combinations; A59 does not define expected capability state/counter outcomes; A60 does not define canonical digest vectors and effective bundle behavior.

**Required correction:**
1. For each test, define setup, input, operation sequence, expected state, expected audit evidence and failure condition.
2. Add machine-readable fixtures for state products and policy matrices.
3. Include negative tests and concurrency interleavings.
4. Define independent reviewer evidence requirements and test-run provenance.
5. Keep test IDs stable and additive.

## 4. What passed

The following improvements are accepted as design direction:
- TaskDisposition separated conceptually from TaskState.
- Explicit RUN_EXECUTION_STARTED event.
- Cancellation lifecycle record and safe-stop stages.
- AttemptState and retry reservation concept.
- Execution-specific identity and metadata side-channel protections.
- Delegated source authority and immutable source-version approach.
- Checkpoint trust bootstrap and trust-epoch concepts.
- Expiry transaction ID, dependency direction and fencing.
- Canonical gate IDs, class matrix and cross-cutting predicates.
- Capability-use reservation and response quarantine principles.
- Specification bundle and Founder acceptance record.
- Additive acceptance test IDs A49–A60.

These are not runtime-verified controls.

## 5. Finding disposition summary

| ID | Severity | Primary owner(s) | Status |
|---|---|---|---|
| C7-01 | CRITICAL | LOGOS, GENESIS, NEXUS | Open |
| C7-02 | CRITICAL | GENESIS, LOGOS, SENTINEL, NEXUS | Open |
| C7-03 | MAJOR | LOGOS, ARCHIVE, GENESIS | Open |
| C7-04 | MAJOR | GENESIS, SCIENCE, ETHOS, SENTINEL, OBSERVER | Open |
| C7-05 | MAJOR | SENTINEL, NEXUS, ARCHIVE | Open |
| C7-06 | MAJOR | ARCHIVE, SENTINEL, OBSERVER | Open |
| C7-07 | MAJOR | ARCHIVE, ETHOS, SENTINEL | Open |
| C7-08 | MAJOR | SENTINEL, NEXUS, LOGOS | Open |
| C7-09 | MAJOR | ARCHIVE, LOGOS, GENESIS | Open |
| C7-10 | MAJOR | GENESIS, LOGOS, OBSERVER | Open |

## 6. Final Dual Review 007 decision

- Dual Review 006 findings: **addressed at concept level; all remain partially open for implementation**.
- New findings: **10 (2 Critical, 8 Major)**.
- Internal consistency: **improved, but material state, authority and atomicity gaps remain**.
- Implementation readiness: **NOT ESTABLISHED**.
- Application code changed: **No**.
- Executable agents implemented: **No**.
- Automated tests run: **No; document-level review only**.
- Merge/deployment: **Not performed**.
- Founder implementation approval: **Not granted**.
- Recommended next step: **Prepare v1.1.7 design amendment addressing C7-01 through C7-10, then conduct Dual Review 008.**

