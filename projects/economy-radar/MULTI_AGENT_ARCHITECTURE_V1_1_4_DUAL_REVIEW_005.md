# PLURIBUS MULTI-AGENT ARCHITECTURE — DUAL REVIEW 005

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Reviewed document:** `MULTI_AGENT_ARCHITECTURE_V1_1_4_CONSOLIDATED_SPEC.md`  
**Review basis:** Dual Review 004 and v1.1.4 consolidated canonical specification  
**Review scope:** (1) closure of prior findings, (2) internal consistency, (3) remaining critical design gaps and implementation readiness  
**Review method:** LOGOS technical consistency perspective + OBSERVER governance/evidence perspective  
**Status:** Completed — findings proposed  
**Authority:** Founder  
**Execution boundary:** Document-level review only. No application code, executable agents, automated tests, merge or deployment performed.

## 1. Executive decision

**Combined result: CONDITIONAL PASS FOR DESIGN DIRECTION / NOT APPROVED FOR IMPLEMENTATION.**

V1.1.4 is a substantial improvement over v1.1.3. It consolidates the architecture and adds concrete TaskState/RunState tables, operation lifecycle, broker envelopes, source registry fields and lifecycle states, gate applicability, evidence-package manifests and a 37-item acceptance catalogue.

The review nevertheless finds:
- one direct contradiction in the RunState specification;
- several state/authority and failure-path gaps that prevent deterministic implementation;
- blind-first enforcement still lacks the concrete technical enforcement point and identity/storage boundary;
- source registry lifecycle states lack their transition/authority matrix;
- checkpoint signing is intentionally left as an open design choice and is explicitly production-blocking;
- evidence retention has a manifest/dependency concept but not a fully specified atomic deletion/expiry protocol.

Therefore, the prior findings are not all fully closed. Some have been addressed as design direction but remain incomplete at the level required for implementation.

## 2. Review of the three requested subjects

### Subject A — Have the prior Dual Review 004 findings been closed?

**Result: Partially closed; not all findings are implementation-ready.**

| Dual Review 004 finding | V1.1.4 assessment | Reason |
|---|---|---|
| L4-01 TaskState transition matrix | Substantially addressed | Full transition table is present; cancellation/re-entry edge cases and task-to-run aggregation still need definition |
| L4-02 Operation-state/uncertain commit | Partially addressed | Enum, transitions and crash tests exist; commit boundary and external reconciliation contract remain abstract |
| L4-03 Broker protocol/projection | Substantially addressed | Request/response envelopes and retention disposition added; exact schema evolution, error codes and projection validation rules remain to be formalized |
| L4-04 Conditional trigger/run invalidation | Partially addressed | New manifest/run path and historical approval preservation are described; precise affected-task invalidation and run linkage rules remain incomplete |
| L4-05 Gate applicability/NOT_REQUIRED | Partially addressed | Applicability and authority matrix added; artifact-class taxonomy and policy evaluation conditions remain underspecified |
| L4-06 Checkpoint trust | Not closed for implementation | Protocol, key custody and cadence remain open; production is correctly blocked, but design cannot be called implementation-ready |
| L4-07 Broker capability lifecycle | Partially addressed | Capability states and revocation behavior added; in-flight cancellation guarantees, nonce replay window and bounded-use atomicity need precise semantics |
| O4-01 Blind-first proof | Partially addressed | Tests and roles added; enforcement point, identity binding and storage permission boundary remain unspecified |
| O4-02 Source Registry lifecycle | Partially addressed | Canonical fields and lifecycle states added; state transition authorities and emergency suspension transaction are missing |
| O4-03 Evidence retention dependency | Partially addressed | Manifest and referential-integrity checks specified; atomic deletion/expiry transaction and dependency edge semantics remain open |
| O4-04 Tolerance pre-registration | Addressed at design level | Pre-registration and version binding are now explicit; executable enforcement remains untested |

### Subject B — Does v1.1.4 contain internal contradictions?

**Result: Yes — one direct contradiction and several ambiguities.**

#### C5-01 — RunState FAILED is both terminal and retryable by transition
**Severity: CRITICAL**

Section 3.3 includes the transition:

`FAILED -> ROUTING`

The paragraph immediately below says:

“COMPLETED, CANCELLED and FAILED are terminal for that run.”

These rules conflict. A state cannot be terminal for a run and also have a permitted outgoing transition to ROUTING in the same run.

**Required correction:**
- Choose one canonical interpretation.
- Recommended: keep FAILED terminal for a run; recovery creates a new run ID linked to the failed run by an immutable `retry_of_run_id` or `supersedes_run_id` relationship.
- Remove FAILED -> ROUTING from the same-run transition table.
- Add tests proving that terminal RunState values cannot transition.

#### C5-02 — TaskState and RunState aggregation rules are not explicit enough
**Severity: MAJOR**

The document says the Orchestrator owns both state machines, but does not provide a deterministic aggregation matrix mapping every required task outcome to the parent RunState. For example, it does not specify exactly when a failed task makes the run FAILED versus BLOCKED, or how optional/NOT_REQUIRED tasks affect completion.

**Required correction:**
- Add a task-to-run aggregation table for every task state and routing disposition.
- Define precedence when multiple task outcomes coexist.
- Define the behavior for FAILED_RETRYABLE operation under a RUNNING task.
- Define whether a run can reach REVIEW with any task in NEEDS_INPUT, BLOCKED or FAILED.
- Add exhaustive aggregation tests.

#### C5-03 — Cancellation authority is incomplete across task states
**Severity: MAJOR**

The TaskState matrix permits cancellation from DRAFT, READY and RUNNING, and FAILED -> CANCELLED, but not from NEEDS_INPUT, RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING or BLOCKED. Since all unlisted transitions are forbidden, a Founder cannot cancel a task in those states under the current matrix, even though the RunState table permits cancellation from any non-terminal run state.

**Required correction:**
- Define whether task cancellation is permitted from every non-terminal TaskState.
- If cancellation is allowed, add explicit transitions and safe-stop conditions.
- If not allowed, explain how a run-level cancellation closes child tasks without violating task lifecycle invariants.
- Add parent/child cancellation propagation tests.

#### C5-04 — FAILED task retry semantics are not fully distinguished from a new attempt
**Severity: MAJOR**

The document permits FAILED -> READY and says a task-level retry creates a new attempt ID under the same task. It does not specify which failure classes are retryable, who approves retry, or whether the failed attempt's result/evidence is immutable and isolated from the new attempt.

**Required correction:**
- Add a retryability classification and authority rule.
- Define attempt-level state and immutable attempt result records.
- Ensure a new attempt cannot overwrite prior failure evidence.
- Require a new task/run when inputs, scope, source vintage or policy materially change.

### Subject C — What critical design gaps remain before implementation?

**Result: Implementation readiness is not established.**

#### C5-05 — Blind-first enforcement point and identity/storage boundary remain undefined
**Severity: MAJOR**

The document lists roles and tests, but does not identify the actual component that enforces OBSERVER's denial of LOGOS artifacts, how identities are authenticated, or which storage permission boundary prevents access. Test intent is not equivalent to an enforceable security design.

**Required correction:**
- Select the enforcement point (e.g. storage authorization layer or isolated review workspace) without assuming a technology prematurely.
- Define identity binding, default-deny policy and artifact-level access rules.
- Define who can administer permissions and who can independently verify access logs.
- Specify the immutable pre-lock manifest and post-lock release protocol.
- Add positive and negative test evidence requirements.

#### C5-06 — Source Registry lifecycle lacks a transition/authority matrix
**Severity: MAJOR**

Section 9 lists PROPOSED, IDENTITY_VERIFIED, SECURITY_REVIEWED, APPROVED, ACTIVE, SUSPENDED, RETIRED and REJECTED, but does not define permitted transitions, required evidence or who may move a source between states. Emergency suspension is described, but reactivation and retirement are not.

**Required correction:**
- Add a full Source Registry transition matrix.
- Define authority and evidence for every transition.
- Define reactivation after suspension and the need for fresh OBSERVER/SENTINEL checks.
- Define retirement behavior for active runs and previously released reports.
- Add tests for unauthorized activation, suspension bypass and reactivation.

#### C5-07 — Checkpoint trust remains an explicit design-incomplete subsystem
**Severity: MAJOR**

V1.1.4 correctly says signing scheme, key custody, cadence and restore/tamper verification are open and production is blocked. This is a valid boundary, but it means the audit trust subsystem is not ready for implementation acceptance.

**Required correction:**
- Prepare a separate checkpoint design decision covering signature properties, signer/verifier roles, key lifecycle, cadence, time assumptions, failure handling and restore verification.
- Keep production blocked until the design is selected, implemented and independently tested.
- Do not select an algorithm or paid/cloud key service without a separate cost/security review and Founder approval.

#### C5-08 — Evidence deletion/expiry transaction remains underspecified
**Severity: MAJOR**

The package manifest and referential-integrity requirement are positive. However, the specification does not define how dependency edges are represented, how a deletion is atomically checked against concurrent references, or how partial deletion is recovered.

**Required correction:**
- Define package/object/dependency record schemas.
- Define a transactional deletion/expiry workflow with preflight, hold check, dependency check, tombstone, deletion and audit confirmation.
- Define concurrency behavior when a new report/review reference is added during expiry.
- Define recovery from partial deletion and legal-hold races.
- Add tests proving that retained reports cannot lose required evidence.

#### C5-09 — Gate applicability still depends on an undefined artifact-class taxonomy
**Severity: MAJOR**

The gate matrix defines general applicability, but uses terms such as “material quantitative claim”, “external-facing source-backed report”, “strictly internal technical artifact” and “machine-only internal artifact” without a canonical artifact-class enum and deterministic classification rules.

**Required correction:**
- Define an artifact-class enum and classification criteria.
- Bind each run to one or more artifact classes before routing.
- Define who may approve ambiguous classification and how disputes are handled.
- Make the gate matrix machine-evaluable and versioned.
- Add boundary tests for mixed internal/external artifacts.

#### C5-10 — Broker capability in-flight revocation behavior remains partly discretionary
**Severity: MAJOR**

The document says an in-flight request is stopped “where technically possible” and its result is quarantined if authorization is no longer valid at response acceptance. This is a sensible safety direction but does not define the exact acceptance point or fail-closed behavior if the connector cannot be interrupted.

**Required correction:**
- Define request-start, credential-use, response-receipt and evidence-acceptance authorization checkpoints.
- Define whether a revoked in-flight response is always quarantined and never made agent-visible.
- Define bounded-use counter atomicity and nonce retention/replay window.
- Define timeout and connector cancellation behavior.
- Add race-condition tests.

## 3. Consolidated finding register

| ID | Finding | Severity | Primary owner(s) |
|---|---|---|---|
| C5-01 | RunState FAILED terminal/retry contradiction | CRITICAL | LOGOS, GENESIS |
| C5-02 | Task-to-run aggregation matrix incomplete | MAJOR | LOGOS, GENESIS, NEXUS |
| C5-03 | Task cancellation transitions incomplete | MAJOR | GENESIS, NEXUS |
| C5-04 | Task retry/attempt semantics incomplete | MAJOR | LOGOS, ARCHIVE |
| C5-05 | Blind-first enforcement point and identity boundary undefined | MAJOR | SENTINEL, OBSERVER, NEXUS |
| C5-06 | Source Registry transition/authority matrix missing | MAJOR | ARCHIVE, OBSERVER, SENTINEL |
| C5-07 | Checkpoint trust subsystem remains design-incomplete | MAJOR | ARCHIVE, SENTINEL |
| C5-08 | Evidence deletion/expiry transaction incomplete | MAJOR | ARCHIVE, ETHOS |
| C5-09 | Artifact-class taxonomy and gate classification incomplete | MAJOR | GENESIS, SCIENCE, ETHOS |
| C5-10 | Broker in-flight revocation fail-closed semantics incomplete | MAJOR | SENTINEL, NEXUS |

## 4. What passed

The following improvements are accepted:
- Consolidation into a single proposed canonical specification.
- Explicit TaskState transition matrix and APPROVED/CANCELLED terminal semantics.
- Operation-state enum and lease/fencing recovery model.
- Versioned broker request/response envelopes and raw/projected payload separation.
- Conditional trigger outcomes and new-run approach for material changes.
- Gate applicability and NOT_REQUIRED authority direction.
- Evidence record, calculation record and finding record structures.
- Source Registry canonical fields and lifecycle state vocabulary.
- Tolerance pre-registration and version binding.
- A concrete 37-item acceptance test catalogue.

These are accepted as design directions, not verified runtime controls.

## 5. Final Dual Review 005 decision

- **Prior Dual Review 004 findings:** improved; several remain partially closed rather than fully implementation-ready.
- **Internal consistency:** one CRITICAL contradiction and three additional MAJOR lifecycle/aggregation gaps identified.
- **Remaining critical design gaps:** blind-first enforcement, source registry transitions, checkpoint trust, evidence deletion, artifact classification and broker revocation.
- **New findings:** 10 (1 Critical, 9 Major).
- **Implementation readiness:** **NOT ESTABLISHED**.
- **Application code changed:** No.
- **Executable agents implemented:** No.
- **Automated tests run:** No; document-level review only.
- **Merge/deployment:** Not performed.
- **Founder implementation approval:** Not granted.

**Recommended next step:** Prepare v1.1.5 design amendment addressing all 10 findings, then conduct Dual Review 006. Do not begin implementation or merge until the consolidated specification passes review and the Founder separately approves implementation.
