# PLURIBUS MULTI-AGENT ARCHITECTURE — V1.1.7 DUAL REVIEW 008

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Review target:** MULTI_AGENT_ARCHITECTURE_V1_1_7_DESIGN_AMENDMENT.md  
**Target blob SHA:** da2126d60257b250c1f65df6b556c1ad804eca8a  
**Review basis:** V1.1.7 amendment, V1.1.6 amendment, Dual Review 007 and V1.1.4 consolidated specification  
**Review type:** Document-level design review; no executable implementation or tests  
**Status:** CONDITIONAL PASS FOR DESIGN DIRECTION / NOT APPROVED FOR IMPLEMENTATION

## 1. Executive decision

V1.1.7 materially improves the architecture. It introduces a disposition/state model, explicit cancellation projection, event ordering, gate predicates, emergency deny ledger, trust-anchor controls, expiry continuation, separated capability-use records and a two-stage specification bundle.

However, the amendment does not close all C7 findings to implementation-ready precision. Two critical findings remain:
- C8-01: task/run state semantics still contain contradictions and unresolved cross-product cases.
- C8-02: cancellation projection is declared atomic without defining a feasible transactional boundary, participant protocol or recovery semantics for partial external effects.

Eight additional Major findings concern gate compatibility, retry/task projection, emergency-deny replication, trust-anchor evidence, expiry barriers, capability counters, digest canonicalization and test-oracle precision.

**Final decision:** Conditional pass for design direction only. Implementation readiness is NOT ESTABLISHED. V1.1.7 is not approved for implementation, merge or deployment.

## 2. Review of Dual Review 007 findings

| Prior finding | V1.1.7 response | Review result |
|---|---|---|
| C7-01 TaskDisposition × TaskState matrix | Defines disposition classes, task-state outcomes and aggregation order; some contradictory/undefined combinations remain | Partially addressed |
| C7-02 Atomic cancellation projection | Adds freeze point, compare-and-swap race semantics and atomic projection event; transaction boundary and crash recovery remain underspecified | Partially addressed |
| C7-03 Attempt/retry event order | Adds event sequence and retry saga; task-state transitions and reservation/attempt atomicity remain incomplete | Partially addressed |
| C7-04 Gate predicates/evidence ownership | Adds flags and approver roles; compatibility with existing G0–G10 catalogue and complete predicate matrix is unclear | Partially addressed |
| C7-05 Emergency deny | Adds durable deny ledger and fail-closed replica/cache rule; consistency, freshness and anti-rollback protocol remain incomplete | Partially addressed |
| C7-06 Trust-anchor bootstrap | Adds independent channels and backup verification; channel authentication evidence and recovery proof remain insufficiently testable | Partially addressed |
| C7-07 Expiry continuation/replicas | Adds continuation record and per-replica states; global barrier/hold linearization and partial-delete recovery remain incomplete | Partially addressed |
| C7-08 Capability/use separation | Separates capability status and use states; bounded counter semantics and concurrent reservation/revocation remain incomplete | Partially addressed |
| C7-09 Bundle digest | Adds two-stage candidate/effective process; canonicalization and digest test vectors remain insufficiently deterministic | Partially addressed |
| C7-10 Acceptance test oracles | Adds A61–A82 fixture descriptions; exact fixture payloads, expected event sequences and deterministic oracle values are still missing | Partially addressed |

No C7 finding is fully implementation-ready on the basis of the document alone.

## 3. New findings

### C8-01 — TaskDisposition × TaskState and RunState mapping still contains contradictory outcomes
**Severity: CRITICAL**  
**Owners:** LOGOS, GENESIS, NEXUS

Section 2.2 says REQUIRED/OPTIONAL_ACCEPTED DRAFT or READY maps to RUNNING after RUN_EXECUTION_STARTED. It then says a required task remaining DRAFT/READY after start is a protocol violation and the run is BLOCKED. The same state pair therefore maps to two different RunStates depending on an additional condition that is not represented as a distinct matrix cell or formal predicate.

Other unresolved cases:
- OPTIONAL_ACCEPTED + NEEDS_INPUT maps to NEEDS_INPUT, but the disposition exception mechanism only defines terminal non-success outcomes. It is unclear whether an optional input request blocks the whole run, may be waived, or must be resolved.
- REQUIRED + FAILED with a retry reservation maps to RUNNING at run level while the TaskState remains FAILED; the task-level state projection to READY/RETRY_PENDING is not defined.
- REQUIRED + CANCELLED is described as BLOCKED unless parent cancellation projects CANCELLED, but the parent cancellation may complete only when child tasks are safely cancelled. The task/parent ordering needs one explicit transition protocol.
- The matrix is expressed as prose rules rather than a complete machine-readable table with a unique result for every cell and predicate combination.

**Required correction:**
1. Publish a formal table or schema enumerating every TaskState × TaskDisposition × execution-start × retry-reservation × cancellation-projection combination.
2. Replace the contradictory DRAFT/READY rule with one deterministic predicate and one result.
3. Define optional NEEDS_INPUT behavior and whether/how it can be accepted.
4. Define the task-level state during retry reservation, including the exact event that leaves FAILED and enters the retry-ready state.
5. Define required cancellation resolution without circular parent/child conditions.
6. Provide a deterministic error code and expected RunState for every invalid combination.

### C8-02 — Cancellation “atomicity” has no defined transaction boundary or recoverable distributed protocol
**Severity: CRITICAL**  
**Owners:** LOGOS, NEXUS, SENTINEL, ARCHIVE

Section 3.2 states that child TaskState projections and parent RunState projection commit atomically, but the architecture does not define whether these records share one transactional event store, whether the operation spans partitions/services, or how atomicity is guaranteed across independent child records. The document also requires external operations to be reconciled before completion, which cannot be part of a database transaction with arbitrary external systems.

The compare-and-swap rule is useful but does not specify:
- the authoritative aggregate/partition key;
- transaction isolation and durability guarantees;
- a prepare/commit protocol if child and parent records are distributed;
- recovery after a crash between event persistence and projection materialization;
- how a late child completion racing with cancellation is handled;
- whether an event-store commit can succeed while projection materialization fails.

**Required correction:**
1. Define the atomic source of truth (for example, one append-only cancellation commit event plus deterministic projections) and distinguish atomic event commit from asynchronous projection updates.
2. Define transaction scope, concurrency/version checks, idempotency and crash recovery.
3. Use a durable saga/commit protocol for external child operations; do not claim a cross-system atomic transaction.
4. Define authoritative parent/child state derivation during projection lag.
5. Add crash/interleaving traces showing exactly what is committed and what is replayed after each failure point.

### C8-03 — New gate model is not reconciled with the existing G0–G10 gate catalogue
**Severity: MAJOR**  
**Owners:** GENESIS, SCIENCE, ETHOS, SENTINEL, OBSERVER, ARCHIVE

V1.1.4 defines G0–G10, including G1 source provenance, G2 connector contract, G3 security, G4 statistical validity, G5 calculation verification, G6 independent review, G7 responsible claims, G8 communication, G9 audit and G10 Founder release. V1.1.7 introduces G-SENTINEL, G-SCIENCE, G-OBSERVER, G-ETHOS, G-FOUNDER and G-ARCHIVE without defining whether these replace, refine or supplement the earlier gates.

The predicates do not fully encode the earlier gates. For example, connector/schema validation (G2), calculation verification (G5), product/communication (G8), scope (G0) and source provenance (G1) have no explicit mapping. contains_external_source_claims also relies on a separate claim_supports_material_conclusion flag not included in the declared typed flag list.

**Required correction:**
1. Publish a versioned crosswalk mapping every G0–G10 gate to the new gate IDs or explicitly deprecating it.
2. Define one canonical gate registry and prohibit duplicate or conflicting gate identifiers.
3. Enumerate every predicate input, including materiality and source-claim linkage, with type, allowed values and missing-value behavior.
4. Define applicability and NOT_APPLICABLE authority for every gate.
5. Add a complete artifact-class × gate × predicate fixture matrix.

### C8-04 — Retry saga does not define the TaskState projection and can leave task/run states inconsistent
**Severity: MAJOR**  
**Owners:** LOGOS, GENESIS, ARCHIVE

Section 4.2 says retry reservation is committed and a next attempt is created/authorized. Section 2 says a FAILED task with a valid reservation is treated as retry-in-progress and the run remains RUNNING. However, no exact TaskState transition is defined after retry reservation. The prior state may remain FAILED while a new attempt is authorized, or it may become READY/RUNNING; both interpretations are possible.

Also missing:
- what happens if NEXT_ATTEMPT_CREATED succeeds but NEXT_ATTEMPT_AUTHORIZED fails;
- whether a retry reservation expires after attempt creation but before authorization;
- how a task is projected if attempt authorization is revoked;
- how attempt ordinal and operation-attempt identity are protected from concurrent duplicate creation.

**Required correction:**
1. Define a canonical task retry state or an explicit retry-pending substate/event that is not confused with terminal FAILED.
2. Define exact transitions for every saga step and crash point.
3. Define reservation expiry semantics after attempt creation.
4. Define how revocation/fencing affects an authorized but not started attempt.
5. Add event-order fixtures with expected task and run projections.

### C8-05 — Emergency-deny replication has no measurable freshness or anti-rollback guarantee
**Severity: MAJOR**  
**Owners:** SENTINEL, NEXUS, ARCHIVE

Section 6 requires broker replicas and connector caches to consult the deny ledger or a signed bounded-age snapshot. The maximum snapshot age, sequence synchronization, monotonic state persistence and replica recovery behavior are not specified. A signed but stale snapshot can still omit a newly committed deny. A replica that restarts with old state may not know the highest observed sequence.

**Required correction:**
1. Define maximum deny-snapshot age and the behavior when the bound is exceeded.
2. Define authenticated sequence watermarks, anti-rollback persistence and replica bootstrap.
3. Define how a replica proves it has observed all denies up to a required watermark before serving.
4. Define connector-cache invalidation and stale cache behavior across partitions.
5. Define deny-ledger outage semantics; inability to verify the deny state must remain fail-closed.
6. Add partition, restart, replay, stale-snapshot and sequence rollback tests.

### C8-06 — Trust-anchor channel independence is asserted but not established by a testable assurance model
**Severity: MAJOR**  
**Owners:** ARCHIVE, SENTINEL, OBSERVER

Section 7 names acceptable channel types but does not define how the verifier establishes that the channel is actually independent, who approves the channel registry, how compromise of a channel is detected, or how challenge evidence is validated. “Different administrative control domains” is a conclusion, not a machine-verifiable property. The bootstrap backup inventory also depends on a signed inventory whose own trust basis is not fully defined.

**Required correction:**
1. Define a versioned trust-channel registry with ownership, administrative-domain identifiers, assurance level and approval evidence.
2. Define how independence is verified and periodically revalidated.
3. Define a trust chain for backup inventory signatures that does not depend on the event-store key.
4. Specify challenge expiry, replay protection, verifier identity and evidence retention.
5. Add exact expected trust outcomes for channel compromise, common-domain compromise and missing independent inventory.

### C8-07 — Expiry barrier does not fully linearize concurrent holds and replica deletion
**Severity: MAJOR**  
**Owners:** ARCHIVE, ETHOS, SENTINEL, NEXUS

Section 8 says every replica acknowledges a barrier epoch and holds are checked again before each irreversible delete. However, it does not define a single authoritative ordering point between a hold commit and each replica's DELETE_COMMITTED event. A hold could commit after the coordinator's check but before a replica's irreversible delete. Nor is there a specified lease/epoch fencing rule preventing a stale replica from deleting after barrier cancellation.

**Required correction:**
1. Define the authoritative hold ledger and a linearizable compare-and-swap/transaction boundary for hold and delete authorization.
2. Require each replica to present a current deletion authorization token bound to object generation, barrier epoch and hold-ledger version.
3. Define token expiry and fencing so stale replicas cannot delete after barrier cancellation.
4. Define partial-delete recovery and exact irreversibility evidence.
5. Add interleaving tests for hold-before-token, hold-after-token/before-delete, hold-after-first-delete and stale-replica execution.

### C8-08 — Capability use accounting has ambiguous counter semantics and reservation-release races
**Severity: MAJOR**  
**Owners:** SENTINEL, NEXUS, LOGOS

Section 9 says EXHAUSTED occurs when successful/uncertain use count reaches maximum. But DISPATCHED transitions to CONSUMED when a request may have reached the connector, while UNCERTAIN is also conservatively counted. It is unclear whether RESERVED uses count against the limit, whether CONSUMED is counted exactly once, and how an UNCERTAIN use later reconciled to CONSUMED affects the counter. There is no explicit invariant preventing double counting or quota overrun under concurrent reservations.

**Required correction:**
1. Define the exact quota formula and which use states reserve, consume or release quota.
2. Define atomic compare-and-increment semantics and maximum in-flight reservations.
3. Define one idempotent counter projection per use ID; UNCERTAIN -> CONSUMED must not increment twice.
4. Define behavior when capability expires or is revoked with RESERVED/UNCERTAIN uses.
5. Add concurrent reservation, duplicate event, reconciliation and revocation fixtures with exact counter values.

### C8-09 — Canonicalization rules mix normalization with rejection without defining precedence
**Severity: MAJOR**  
**Owners:** ARCHIVE, LOGOS, GENESIS

Section 10 says documents use UTF-8 without BOM, LF line endings, Unicode NFC normalization, no trailing line whitespace and exactly one final LF, but does not specify whether non-canonical input is normalized into canonical bytes or rejected. It also does not define whether Unicode normalization occurs before whitespace validation, how tabs are handled, whether blank trailing lines are allowed, or how manifest object key ordering and number/string representations are canonicalized. A digest cannot be reproducible until these rules are fully specified.

**Required correction:**
1. Choose normalization or rejection for each non-canonical input class and define the exact order of operations.
2. Define canonical manifest serialization, key ordering, number formatting, escaping, null/missing distinction and array ordering.
3. Define whether duplicate keys and unknown fields are rejected.
4. Supply literal test vectors with input bytes and expected canonical bytes/digests for a named algorithm/profile.
5. Define how candidate manifest reviewer dispositions are frozen before Dual Review and how subsequent review evidence is linked without changing the candidate digest.

### C8-10 — A61–A82 are still test descriptions, not executable acceptance oracles
**Severity: MAJOR**  
**Owners:** GENESIS, LOGOS, OBSERVER

The table gives scenario summaries and broad expected outcomes, but it does not supply fixture data, exact event sequences, exact expected state snapshots, expected audit records, error codes or concurrency schedules. For example, A61 refers back to the same prose matrix rather than a separately enumerated exhaustive fixture set; A64 says commit order governs without listing both interleavings and exact outputs; A79 requires matching digest vectors but supplies no literal vectors.

**Required correction:**
1. Provide machine-readable fixture payloads for every test, including initial state and policy versions.
2. Enumerate exact ordered events and expected TaskState/RunState/cancellation/attempt/capability/replica states.
3. Provide exact error codes and audit-event fields for rejected cases.
4. Supply digest input/output vectors and expected canonical byte strings.
5. Define deterministic concurrency schedules and crash injection points.
6. Define coverage criteria proving every state-product and policy branch is exercised; NOT_RUN and SKIPPED must never count as pass.

## 4. What passed as design direction

The following improvements are accepted in principle:
- Separation of TaskDisposition from TaskState.
- Explicit non-dispatch closure event concept.
- Cancellation freeze point and compare-and-swap race approach.
- Ordered attempt/operation/task/run event sequence.
- Retry reservation saga and idempotency approach.
- Explicit gate predicate flags and reviewer-role separation.
- Durable emergency-deny ledger concept and fail-closed intent.
- Independent trust-channel and separate backup-domain concepts.
- Expiry continuation record and replica-level outcome tracking.
- Capability status/use-ledger separation.
- Two-stage candidate/effective bundle concept.
- Expanded acceptance-test catalogue A61–A82.

These are design directions only, not verified controls.

## 5. Finding disposition summary

| ID | Severity | Primary owner(s) | Status |
|---|---|---|---|
| C8-01 | CRITICAL | LOGOS, GENESIS, NEXUS | Open |
| C8-02 | CRITICAL | LOGOS, NEXUS, SENTINEL, ARCHIVE | Open |
| C8-03 | MAJOR | GENESIS, SCIENCE, ETHOS, SENTINEL, OBSERVER, ARCHIVE | Open |
| C8-04 | MAJOR | LOGOS, GENESIS, ARCHIVE | Open |
| C8-05 | MAJOR | SENTINEL, NEXUS, ARCHIVE | Open |
| C8-06 | MAJOR | ARCHIVE, SENTINEL, OBSERVER | Open |
| C8-07 | MAJOR | ARCHIVE, ETHOS, SENTINEL, NEXUS | Open |
| C8-08 | MAJOR | SENTINEL, NEXUS, LOGOS | Open |
| C8-09 | MAJOR | ARCHIVE, LOGOS, GENESIS | Open |
| C8-10 | MAJOR | GENESIS, LOGOS, OBSERVER | Open |

## 6. Final Dual Review 008 decision

- Dual Review 007 findings: **addressed at concept level; all remain partially open for implementation**.
- New findings: **10 (2 Critical, 8 Major)**.
- Internal consistency: **improved, but material state, transaction, authority and determinism gaps remain**.
- Implementation readiness: **NOT ESTABLISHED**.
- Application code changed: **No**.
- Executable agents implemented: **No**.
- Automated tests run: **No; document-level review only**.
- Merge/deployment: **Not performed**.
- Founder implementation approval: **Not granted**.
- Recommended next step: **Prepare V1.1.8 design amendment addressing C8-01 through C8-10, then conduct Dual Review 009.**
