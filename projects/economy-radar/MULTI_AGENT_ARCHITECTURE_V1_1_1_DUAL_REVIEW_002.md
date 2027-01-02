# PLURIBUS MULTI-AGENT ARCHITECTURE V1.1.1 — FRESH DUAL REVIEW 002

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Reviewed documents:** `MULTI_AGENT_ARCHITECTURE_V1_1_DESIGN.md` + `MULTI_AGENT_ARCHITECTURE_V1_1_1_DESIGN_AMENDMENT.md`  
**Review scope:** Amendment completeness, consistency with parent design, enforceability and implementation readiness  
**Review method:** LOGOS technical consistency review + OBSERVER independent evidence/governance review  
**Status:** Completed — findings proposed  
**Authority:** Founder  
**Execution boundary:** Design review only; no application code, tests, merge or deployment performed

## 1. Executive decision

**Combined result: CONDITIONAL PASS FOR DESIGN DIRECTION / NOT APPROVED FOR IMPLEMENTATION.**

The v1.1.1 amendment addresses the 12 findings from Dual Review 001 at the specification level. In particular, task/run/release lifecycles are separated; agent outcomes no longer directly mutate authoritative state; secret values are isolated behind a Credential Broker; payload checksum scope is defined; retry/idempotency scopes are separated; and OBSERVER receives a blind-first review sequence and minimum evidence checklist.

However, review of the amendment together with its v1.1 parent identifies further ambiguities that should be resolved before implementation approval. The most important are: incomplete RunState transition semantics, inconsistent lifecycle vocabulary across the parent and amendment, insufficiently enforceable blind-review access controls, incomplete audit-chain serialization/concurrency rules, and a few missing operational failure/acceptance cases.

“Addressed” in the amendment means specified, not implemented or verified by automated tests.

## 2. LOGOS technical review

### L2-01 — RunState transition table and aggregation are incomplete
**Severity: MAJOR**

The amendment defines RunState values and aggregation rules, but does not provide an explicit RunState transition table comparable to TaskState. For example, it does not fully specify when a run may move from BLOCKED to READY, FAILED to READY, REVIEW_PENDING to BLOCKED, or RUNNING to WAITING_FOR_INPUT when some parallel tasks remain active. The aggregation text also does not define how optional tasks with NOT_REQUIRED dispositions, cancelled tasks, or failed-but-retryable tasks affect completion.

**Required correction:**
- Add an explicit RunState transition table with actor, preconditions and audit event requirements.
- Define aggregation for required, optional and NOT_REQUIRED tasks.
- Define whether a failed required task blocks the run immediately or only after retry exhaustion.
- Define the terminal treatment of cancelled and superseded child tasks.
- State that a run cannot become COMPLETED while any required task or mandatory gate is unresolved.

### L2-02 — Parent and amendment lifecycle vocabularies remain inconsistent
**Severity: MAJOR**

The v1.1 parent includes task states such as DUAL_REVIEW and APPROVED. The amendment introduces a new TaskState vocabulary without DUAL_REVIEW and states that the amendment supplements v1.1. It is not explicit whether the amendment replaces the parent lifecycle sections, whether DUAL_REVIEW is now represented by REVIEW_PENDING plus review tasks, or how old states map to the amended model.

**Required correction:**
- Add a precedence statement: amended lifecycle definitions replace the corresponding v1.1 lifecycle sections wherever they conflict.
- Define the mapping/removal of DUAL_REVIEW and the meaning of task-level APPROVED.
- Update the parent document or provide a consolidated v1.1.1 specification before implementation so implementers do not combine incompatible state machines.

### L2-03 — Task transition table omits documented operational paths
**Severity: MAJOR**

The TaskState list contains FAILED, NEEDS_INPUT and SUPERSEDED, but the transition table does not cover all expected paths. In particular, RUNNING to FAILED is absent; NEEDS_INPUT to BLOCKED/CANCELLED is unclear; BLOCKED to FAILED or CANCELLED is not defined; and there is no explicit transition for a validated task being superseded. “Any non-terminal state” is useful but does not resolve all actor and precondition questions.

**Required correction:**
- Complete the transition table for every state and valid terminal path.
- Define which transitions are automatic versus Orchestrator-authorized.
- Define retry eligibility and required evidence for FAILED to READY.
- Include a machine-testable transition matrix, including rejected illegal transitions.

### L2-04 — Credential Broker is a boundary, not yet a complete security contract
**Severity: MAJOR**

The amendment correctly prohibits every specialist agent from receiving secret values. However, it does not yet specify the broker's own identity, least-privilege scope, allowed host/path policy, request validation, response-size limits, redirect handling, timeout/rate-limit policy, or how a compromised connector is contained. “Returns scoped response data” needs a concrete definition so a connector cannot become an unrestricted network proxy.

**Required correction:**
- Define broker identity and a per-source allowlist of host, endpoint, method and permitted parameters.
- Validate requests against registered connector contracts before credential use.
- Restrict redirects, response size, content type and timeout.
- Define redaction tests for success, error, exception and trace paths.
- Define broker isolation and credential rotation/revocation procedure before production.

### L2-05 — Audit hash-chain specification needs canonicalization and concurrency rules
**Severity: MAJOR**

The amendment defines SHA-256 over a documented canonical event representation and links each event to the prior digest. It does not define the canonical serialization, field ordering, timestamp normalization, Unicode handling, null representation, genesis event, or how concurrent writers serialize event order. A hash chain can also fail to reveal deletion of a trailing suffix unless a trusted checkpoint/export is retained.

**Required correction:**
- Specify a deterministic canonical serialization and version it.
- Define genesis event and sequence number semantics.
- Enforce a single ordered append mechanism or transactional sequencing for concurrent writers.
- Define periodic checkpoint/export cadence and where trusted checkpoint digests are held.
- Add tests for field mutation, event deletion, reordering, truncation and concurrent append.

### L2-06 — Retry and idempotency conflict/replay behavior needs sharper semantics
**Severity: MAJOR**

The amendment separates idempotency scopes and attempt IDs, which is an improvement. It does not define key persistence duration, concurrent duplicate requests, partial side effects, or behavior when the same idempotency key is reused with a different payload digest.

**Required correction:**
- Persist key-to-payload-digest and result mapping.
- Reject reuse of a key with a different payload digest.
- Define atomic reservation/commit behavior for concurrent duplicate requests.
- Define recovery for a crash after a side effect but before result persistence.
- Specify that source ingestion and calculation operations are side-effect-safe or transactionally recoverable.

### L2-07 — Evidence checksum limitations and storage identity need explicit treatment
**Severity: MINOR**

The amendment correctly distinguishes original-byte checksum from canonical representation checksum and acknowledges sources without downloadable payload bytes. It does not define how the original payload is retained or referenced, how a checksum is tied to a stored object, or how a retrieval that streams/chunks data is finalized.

**Required correction:**
- Define immutable object reference/storage version alongside checksum.
- Specify checksum finalization after complete retrieval and how partial downloads are marked.
- Record whether payload bytes are retained, and if not, record the limitation and available evidence.
- Add a test proving the checksum is calculated over the complete original byte stream before parsing.

## 3. OBSERVER independent review

### O2-01 — Blind-first independence is procedural but not access-control enforceable
**Severity: MAJOR**

The sequence requires OBSERVER's initial artifact to be locked before LOGOS's final result is revealed. However, no technical access policy, task-input schema or UI/API rule explicitly prevents OBSERVER from accessing LOGOS's result, shared working notes or derived outputs before locking its first review. A timestamp alone does not establish that the reviewer was blind.

**Required correction:**
- Define a review phase/access-control flag that hides LOGOS outputs and conclusions from OBSERVER until its first artifact is immutable.
- Restrict OBSERVER's initial input bundle to raw evidence, approved metadata and formula specification.
- Record access logs and the exact input manifest for each review.
- If any LOGOS-derived content is accessed before lock, automatically downgrade independence and block any claim of full blind-first review.

### O2-02 — Source authenticity verification needs explicit exception and evidence rules
**Severity: MAJOR**

The Approved Source Registry is a sound control, and the amendment distinguishes authenticity from statistical validity and calculation correctness. The verification procedure does not define how domain ownership, official API identity, TLS/redirect destination, dataset identity changes or an official source's revised metadata are evidenced. It also does not specify who approves registry additions or changes.

**Required correction:**
- Define registry owner and Founder-approved change control.
- Record official catalogue/API identifiers and verified endpoint/domain evidence.
- Validate final redirect host and TLS endpoint against policy.
- Require re-verification when publisher, endpoint, dataset identifier or metadata definition changes.
- Define a fail-closed status for ambiguous official-source identity.

### O2-03 — Mandatory gate list and routing policy need a complete applicability matrix
**Severity: MAJOR**

The amendment names several non-bypassable gates, but the list does not explicitly reconcile every v1.1 quality gate (G0–G10) with the new NOT_REQUIRED disposition. For example, it is unclear which AURA, ETHOS and GENESIS checks may be omitted for a raw internal diagnostic artifact, and which ARCHIVE checks remain mandatory for every run.

**Required correction:**
- Add a gate applicability matrix by artifact class (internal diagnostic, analysis draft, publication candidate, release).
- For every gate, define mandatory/conditional status, authorized NOT_REQUIRED approver and required rationale.
- Keep source integrity, statistical validity, calculation verification where calculations are presented, audit completeness and Founder release controls non-bypassable where applicable.
- Ensure routing policy cannot downgrade a gate after a blocking finding exists.

### O2-04 — OBSERVER tolerance policy and calculation scope are not fully operational
**Severity: MINOR**

The amendment says tolerance must be defined before comparison, which prevents post-hoc tolerance selection. It does not specify who owns the tolerance catalogue, how decimal precision and source rounding are treated, or how independent calculation is handled when the source publishes only rounded values.

**Required correction:**
- Assign tolerance-policy ownership to LOGOS with SCIENCE review and OBSERVER concurrence.
- Version tolerance definitions by metric, unit and published precision.
- Distinguish exact equality, source-rounding tolerance and numerical implementation tolerance.
- Require OBSERVER to state when the available source precision cannot support a stronger conclusion.

### O2-05 — Audit retention and recovery are correctly deferred but block production readiness
**Severity: MAJOR**

The amendment appropriately refuses to invent retention periods, backup cadence or recovery objectives. That is good design discipline, but these are still unresolved production controls. The document should explicitly make them pre-production release gates rather than merely remaining implementation decisions.

**Required correction:**
- Add a pre-production gate requiring approved retention, backup, encryption-at-rest, recovery-point and recovery-time objectives.
- Require a successful restore drill and documented evidence before production release.
- Keep the local prototype clearly labelled non-production until these controls are approved and tested.

## 4. Cross-review finding register

| ID | Finding | Severity | Owner(s) |
|---|---|---|---|
| L2-01 | RunState transitions and aggregation incomplete | Major | LOGOS, NEXUS |
| L2-02 | Parent/amendment lifecycle vocabulary conflict | Major | LOGOS, ARCHIVE |
| L2-03 | Task transition paths incomplete | Major | LOGOS, NEXUS |
| L2-04 | Credential Broker security contract incomplete | Major | SENTINEL, NEXUS |
| L2-05 | Audit canonicalization/concurrency/checkpoints incomplete | Major | ARCHIVE, SENTINEL |
| L2-06 | Idempotency replay/conflict semantics incomplete | Major | NEXUS, LOGOS |
| L2-07 | Payload retention/storage identity incomplete | Minor | ARCHIVE |
| O2-01 | Blind-first review access control not enforceable | Major | OBSERVER, SENTINEL, NEXUS |
| O2-02 | Source authenticity evidence/change control incomplete | Major | OBSERVER, ARCHIVE |
| O2-03 | Gate applicability matrix incomplete | Major | GENESIS, NEXUS, OBSERVER |
| O2-04 | Tolerance ownership/precision policy incomplete | Minor | LOGOS, SCIENCE, OBSERVER |
| O2-05 | Retention/recovery controls not formalized as production gate | Major | ARCHIVE, SENTINEL |

## 5. What passed this review

The following v1.1.1 design changes are accepted:
- TaskState, RunState and ReleaseDecision are conceptually separated.
- Agent outputs use proposed_outcome; only the Orchestrator advances authoritative state.
- NOT_REQUIRED is correctly treated as a routing disposition, not a successful result.
- Mandatory gates cannot be bypassed for convenience.
- Material changes create new revisions/runs and invalidate downstream approvals.
- Credential values are excluded from all specialist-agent access.
- SHA-256 scope distinguishes original payload bytes from canonicalized data.
- Idempotency scopes and attempt identifiers are separated.
- OBSERVER's blind-first sequence and minimum evidence package are materially stronger.
- Source authenticity, comparability negative tests and tamper-evident audit are explicitly addressed.
- Founder release authority and the no-implementation boundary remain intact.

## 6. Decision and next action

- **LOGOS:** Conditional pass for design direction; not implementation-ready.
- **OBSERVER:** Conditional pass for evidence/governance direction; enforceability gaps remain.
- **Combined result:** **CONDITIONAL PASS / NOT APPROVED FOR IMPLEMENTATION.**
- **V1.1.1 findings addressed at design level:** 12/12 from Dual Review 001.
- **New findings:** 12 (10 Major, 2 Minor).
- **Application code changed:** No.
- **Automated tests run:** No; this was a document review.
- **Merge/deployment:** Not performed.
- **Implementation approval:** Not granted.

**Recommended next step:** Prepare a v1.1.2 design amendment addressing the 12 findings, then perform a fresh Dual Review. Do not begin implementation until all Major findings are closed or explicitly dispositioned by the Founder with a documented rationale. Production use additionally requires approved retention/recovery controls and successful restore evidence.
