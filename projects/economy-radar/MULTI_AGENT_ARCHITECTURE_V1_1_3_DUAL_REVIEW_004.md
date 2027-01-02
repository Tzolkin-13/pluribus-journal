# PLURIBUS MULTI-AGENT ARCHITECTURE V1.1.3 — DUAL REVIEW 004

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Reviewed document:** `MULTI_AGENT_ARCHITECTURE_V1_1_3_DESIGN_AMENDMENT.md`  
**Review basis:** V1.1.2 Dual Review 003 and the v1.1.3 amendment  
**Review scope:** Closure of prior findings, lifecycle consistency, security contracts, governance enforceability, audit/evidence integrity and implementation readiness  
**Review method:** LOGOS technical consistency perspective + OBSERVER independent evidence/governance perspective  
**Status:** Completed — findings proposed  
**Authority:** Founder  
**Execution boundary:** Document-level review only; no application code, executable agents, automated tests, merge or deployment performed

## 1. Executive result

**Combined result: CONDITIONAL PASS FOR DESIGN DIRECTION / NOT APPROVED FOR IMPLEMENTATION.**

V1.1.3 addresses all 11 findings from Dual Review 003 at the specification level. The amendment materially improves task immutability, idempotency recovery, response minimization, conditional routing, gate authority, checkpoint trust, task-scoped broker authorization, blind-first separation of duties, source registry governance, evidence retention and tolerance dispute handling.

However, the document still contains implementation-blocking specification gaps. Most importantly:
- the state categories are listed, but a complete canonical TaskState transition matrix is not included in v1.1.3;
- operation-state terminal semantics and recovery/commit behavior are not fully closed;
- Credential Broker and response projection requirements need a concrete, testable protocol contract;
- conditional-task trigger changes and invalidation need more precise run-level state consequences;
- gate applicability and NOT_REQUIRED decisions need a complete artifact-class mapping;
- audit checkpoint trust is described as a production requirement, but the design does not yet define the verifiable protocol and operational failure behavior;
- blind-first access control needs a concrete authorization/evidence protocol, not only role separation and test intentions.

The design is directionally stronger, but **implementation readiness is not established**.

## 2. Prior finding closure assessment

| Prior finding | V1.1.3 assessment | Review note |
|---|---|---|
| L3-01 TaskState terminal semantics | Addressed at design level | APPROVED immutability and separate supersession relation resolve the prior contradiction; full transition matrix remains absent |
| L3-02 Lease/fencing recovery | Addressed at design level | Lease, heartbeat, expiry and fencing are specified; atomicity and uncertain-commit reconciliation remain underspecified |
| L3-03 Response minimization | Addressed at design level | Schema, allowlist, quarantine and raw/projected separation specified; projection and evidence access protocol need concrete contracts |
| L3-04 Conditional trigger disposition | Addressed at design level | Three outcomes and evidence are defined; post-evaluation mutation and run invalidation need exact state behavior |
| L3-05 NOT_REQUIRED authority | Addressed at design level | Gate-level authority is specified; artifact-class applicability and approval workflow need a unified matrix |
| L3-06 Checkpoint trust | Addressed at design level | Independent trust boundary and signed manifests specified; signing/verification protocol remains an open implementation decision |
| L3-07 Task-scoped broker authorization | Addressed at design level | Scope binding and replay rejection specified; token format, revocation and atomic one-time/bounded-use enforcement remain open |
| O3-01 Blind-first enforcement | Addressed at design level | Separation of duties and tests specified; technical access boundary and evidence of test execution remain unproven |
| O3-02 Source registry governance | Addressed at design level | New-entry and material-change approvals specified; exact registry schema and approval transaction remain open |
| O3-03 Evidence-package retention | Addressed at design level | Linked package and legal hold specified; dependency graph and deletion enforcement need a machine-testable contract |
| O3-04 Tolerance dispute authority | Addressed at design level | SCIENCE ownership and escalation specified; policy version binding and dispute lifecycle need further precision |

“Addressed” means that a proposed design response exists. It does not mean that the control is implemented, verified or test-passed.

## 3. LOGOS technical consistency review

### L4-01 — Canonical TaskState transition matrix is still missing
**Severity: MAJOR**

Section 1.1 lists active and execution-closed states, and section 1.2 explains APPROVED immutability and supersession. However, v1.1.3 does not provide the complete transition table for all listed states. The text refers to a “canonical TaskState matrix” in the acceptance tests, but that matrix is not reproduced or normatively defined in this amendment.

Without a complete matrix, implementers cannot determine every permitted transition, authority, precondition, emitted event or forbidden transition. For example, the paths among READY, RUNNING, NEEDS_INPUT, RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING, BLOCKED and FAILED are not fully specified here.

**Required correction:**
- Publish one canonical transition table for every TaskState, including allowed source/destination pairs.
- For each transition, define actor/authority, preconditions, required evidence, audit event and retry/re-entry behavior.
- Define whether FAILED is retryable or final at task level and how a new attempt relates to the same task.
- Define the exact relationship between TaskState and RunState aggregation.
- Include negative tests for every forbidden transition.

### L4-02 — Operation-state model still has undefined terminal and uncertain-commit semantics
**Severity: MAJOR**

Section 2 introduces operation states including RESERVED, IN_PROGRESS, RECOVERY_REQUIRED, BLOCKED, FAILED_RETRYABLE and FAILED_FINAL. The transition table describes FAILED_FINAL as “terminal” without naming a canonical terminal state or specifying whether the record itself transitions to a distinct terminal value. It also does not fully define how a worker crash after a side effect but before the COMMITTED record is persisted is reconciled.

The text correctly prohibits blind replay of uncertain non-idempotent side effects, but the reconciliation protocol is not specified.

**Required correction:**
- Define the complete operation-state enum and transition table, including terminal semantics.
- Define the atomic boundary between side effect completion and COMMITTED persistence.
- Specify how recovery queries/reconciles external state before retrying.
- Define behavior when the external system cannot provide an idempotency key or reliable reconciliation query.
- Require fencing-token validation at the actual side-effect/commit boundary, not only in an application-layer pre-check.
- Add crash-point tests for before side effect, during side effect, after side effect and before commit persistence.

### L4-03 — Credential Broker protocol and response projection are not yet machine-testable
**Severity: MAJOR**

Section 3 provides strong requirements for connector schemas, allowlists, classification, redaction and quarantine. However, it does not define the concrete request/response envelope, schema evolution rules, canonical field paths, projection version binding or error behavior in sufficient detail for independent implementation.

The phrase “where retention is permitted” also leaves the raw evidence handling path dependent on source terms, but there is no required machine-readable retention disposition attached to each connector response.

**Required correction:**
- Define versioned request and response envelopes, including correlation ID, connector version, schema version, source ID, retrieval timestamp, status and evidence reference.
- Bind each projection to the exact schema/allowlist version used.
- Define unknown-field handling, type coercion prohibition, truncation behavior and parser-failure semantics.
- Require a per-connector raw-retention disposition: retain, redact-before-store, metadata-only or do-not-store, with policy/source basis.
- Ensure logs, exceptions and traces use the same secret-redaction policy.
- Add contract tests that prove the agent-visible projection cannot contain denied fields.

### L4-04 — Conditional trigger changes do not fully specify run invalidation
**Severity: MAJOR**

Section 4 says that a material input change creates a new manifest revision and invalidates downstream completion/review. It does not define the exact state transitions for affected tasks, reviews and the parent run, or how already approved results are handled.

A new manifest revision could otherwise coexist ambiguously with an earlier completed run or previously submitted review.

**Required correction:**
- Define a trigger-manifest revision state model and immutable revision identifiers.
- Specify which task/run states are invalidated by a material trigger-input change.
- Require a new run or explicitly defined re-execution branch when prior outputs are no longer valid.
- Preserve previous approvals as historical records while marking their applicability to the new manifest as invalid.
- Define whether a conditional task may be re-evaluated after a run starts and who can authorize that event.
- Add tests for changed input, late-arriving input, missing input and attempted post-output trigger manipulation.

### L4-05 — NOT_REQUIRED gate decisions need a unified applicability and approval workflow
**Severity: MAJOR**

Section 5 gives a useful gate-by-gate authority matrix. However, the document says the artifact-class matrix in v1.1.2 remains the applicability baseline without reproducing it. The v1.1.3 matrix does not define a complete mapping from artifact class to gate applicability, nor does it specify the full approval record and workflow for each permitted NOT_REQUIRED decision.

The wording “Founder authorizes only if no security-relevant files/connectors/tools are in scope” for G3 and the similar exceptions for other gates should be converted into explicit machine-evaluable conditions where possible.

**Required correction:**
- Consolidate artifact-class applicability and gate authority into one canonical matrix.
- Define the required NOT_REQUIRED decision object: gate ID, artifact class, reason code, narrative, evidence references, policy version, proposer, approver, timestamp and expiry/scope.
- Define whether the decision is required before task creation, run start or gate execution.
- Add negative tests for self-exemption, missing evidence, expired policy and attempted waiver of an existing blocking finding.
- Preserve the rule that non-waivable source integrity, statistical validity, audit and applicable independent-review gates cannot be bypassed.

### L4-06 — Signed checkpoint design needs a concrete verification protocol and failure state
**Severity: MAJOR**

Section 6 establishes a sound trust-boundary direction and makes signed checkpoints a production gate. It explicitly leaves the signing scheme and key custody implementation for later decisions. That is acceptable as a design-stage open item, but it means the design is not implementation-ready.

The document also does not define the checkpoint cadence, expected sequence-gap behavior, verification frequency, clock/timestamp trust assumptions or the exact run state when checkpoint verification is unavailable.

**Required correction:**
- Define a protocol-neutral but testable signing interface and required signature properties.
- Define checkpoint cadence as an approved configuration with maximum tolerated delay and sequence-gap rules.
- Define verification at write, periodic audit and restore/recovery.
- Specify behavior on unavailable verifier, missing checkpoint, invalid signature, key revocation and clock anomaly.
- Require a tamper-evident restore test and independent verification evidence before production.
- Until the concrete scheme is selected, label this subsystem “design incomplete / production blocked.”

### L4-07 — Broker capability lifecycle and revocation race need explicit semantics
**Severity: MAJOR**

Section 7 binds authorization to project, run, task, role, source, connector and operation, and requires expiry, nonce, replay rejection and revocation. It does not define how the broker handles a capability revoked concurrently with an in-flight request, how one-time versus bounded-use capabilities are consumed atomically, or how authorization is checked against task cancellation/blocking during a request.

**Required correction:**
- Define capability states and atomic consumption semantics.
- Define revocation precedence for in-flight and queued requests.
- Re-check task/run state at the broker's authorization boundary immediately before credential use.
- Bind capability to a digest of the approved parameter set and source registry version.
- Define nonce storage/replay window and cleanup policy.
- Add race-condition tests for cancellation, revocation, expiry and concurrent duplicate requests.

## 4. OBSERVER governance and evidence review

### O4-01 — Blind-first design still lacks a complete technical proof protocol
**Severity: MAJOR**

Section 8 defines roles and eight mandatory tests. It does not yet specify the access-control enforcement point, identity authentication method, artifact storage boundary, manifest signing/attestation, or how test results are made independently verifiable. A role separation diagram alone cannot prove that OBSERVER was unable to access LOGOS outputs.

**Required correction:**
- Define the enforcement point and deny-by-default authorization model.
- Specify identity binding for OBSERVER and LOGOS tasks and the storage permission boundary.
- Record test runner identity, policy version, test artifact digest, access decision logs and reviewer attestation.
- Ensure the party administering the policy cannot silently rewrite test results or access logs.
- Require a repeatable isolated test harness and independent verification of its output.
- Treat any unverified pre-lock access as invalidating the independent review.

### O4-02 — Source Registry governance needs a canonical record and change-control lifecycle
**Severity: MAJOR**

Section 9 distinguishes routine refreshes from material changes and requires immutable versions. It does not define the registry record schema or a formal lifecycle for proposed, verified, approved, active, suspended and retired sources. Nor does it define how a compromised, redirected or withdrawn source is immediately suspended across active runs.

**Required correction:**
- Define canonical source-registry fields, including publisher identity, dataset identity, official domain, endpoint, methodology, frequency, unit, geography, adjustment status, licence, authentication, verification evidence and version.
- Define source lifecycle states and transition authorities.
- Define emergency suspension and impact analysis for active runs and prior reports.
- Require each run to pin the exact source-registry version and dataset metadata digest.
- Add tests for redirect-host changes, dataset definition changes, source withdrawal and compromised endpoint.

### O4-03 — Evidence-package retention is not yet an enforceable dependency graph
**Severity: MAJOR**

Section 10 defines the linked package concept and legal-hold principle, but it does not specify the dependency graph representation or deletion transaction. It remains possible for an implementation to delete a referenced evidence object while leaving a report or review artifact accessible.

**Required correction:**
- Define explicit package membership and parent/child reference semantics.
- Require referential-integrity checks before any deletion or expiry operation.
- Define package-level retention calculation and legal-hold precedence.
- Record every deletion, expiry, substitute-evidence decision and source-term limitation in the audit trail.
- Add tests proving that required evidence cannot expire while a dependent report/review remains retained.

### O4-04 — Tolerance policy needs an enforceable pre-registration and version-binding rule
**Severity: MINOR**

Section 11 assigns methodological ownership to SCIENCE and correctly blocks unresolved disagreements. It does not explicitly require tolerance policy to be registered and locked before the relevant result is calculated, nor does it define how a policy version is linked to each calculation and review artifact.

**Required correction:**
- Require tolerance definition, precision and rounding rules to be approved before calculation.
- Bind every calculation and review to the exact tolerance policy version.
- Treat post-result tolerance changes as a new policy version requiring recalculation and re-review.
- Record SCIENCE determination and Founder policy direction as separate decision types.

## 5. Cross-review finding register

| ID | Finding | Severity | Owner(s) |
|---|---|---|---|
| L4-01 | Canonical TaskState transition matrix missing | Major | LOGOS, ARCHIVE, GENESIS |
| L4-02 | Operation-state terminal and uncertain-commit semantics incomplete | Major | NEXUS, LOGOS, SENTINEL |
| L4-03 | Credential Broker protocol/projection contract not machine-testable | Major | NEXUS, SENTINEL, LOGOS |
| L4-04 | Conditional trigger changes do not fully specify run invalidation | Major | NEXUS, GENESIS, ARCHIVE |
| L4-05 | NOT_REQUIRED applicability and approval workflow not unified | Major | GENESIS, SCIENCE, SENTINEL |
| L4-06 | Checkpoint verification protocol and failure state incomplete | Major | ARCHIVE, SENTINEL |
| L4-07 | Broker capability lifecycle/revocation race incomplete | Major | SENTINEL, NEXUS |
| O4-01 | Blind-first technical proof protocol incomplete | Major | SENTINEL, OBSERVER, ARCHIVE |
| O4-02 | Source Registry schema/lifecycle/emergency suspension incomplete | Major | ARCHIVE, OBSERVER, SENTINEL |
| O4-03 | Evidence retention dependency graph/deletion enforcement incomplete | Major | ARCHIVE, ETHOS |
| O4-04 | Tolerance pre-registration and version binding incomplete | Minor | SCIENCE, LOGOS, OBSERVER |

## 6. What passed this review

The following v1.1.3 improvements are accepted as sound design directions:
- APPROVED task immutability and separate supersession relation.
- Lease expiry, heartbeat and fencing-token concept.
- Raw evidence and agent-visible projection separation.
- Explicit TRIGGERED / NOT_TRIGGERED / UNDETERMINED conditional outcomes.
- Gate-by-gate NOT_REQUIRED authority direction and non-waivable controls.
- Independent signed checkpoint trust boundary as a production prerequisite.
- Task-scoped, short-lived, audience-bound broker authorization.
- Separation of policy administration, orchestration, archive, security and observer responsibilities.
- New source onboarding and material-change governance.
- Linked evidence-package retention and legal-hold concept.
- SCIENCE ownership of tolerance suitability and Founder escalation for unresolved policy direction.

## 7. Implementation readiness decision

**Implementation readiness: NOT ESTABLISHED.**

Reasons:
1. Seven Major LOGOS findings remain open.
2. Three Major OBSERVER findings remain open.
3. The remaining gaps concern core state, authorization, evidence and audit controls, not cosmetic documentation.
4. The document itself lists unresolved runtime, storage, schema, cryptographic, retention and model-access decisions.
5. No executable implementation or automated proof has been produced.

### Conditions before implementation approval
- Close or explicitly disposition every Major finding with evidence and Founder decision.
- Publish a consolidated canonical specification, not only a sequence of amendments.
- Define machine-readable contracts for TaskState, RunState, operation lifecycle, broker, source registry, gate applicability and evidence package.
- Define test plans and acceptance criteria before implementation.
- Keep production release blocked until signed checkpoint trust, restore/tamper tests, blind-first access tests and security controls are implemented and independently verified.

## 8. Final Dual Review 004 decision

- **LOGOS:** Conditional pass for design direction; implementation readiness not established.
- **OBSERVER:** Conditional pass for governance direction; independent enforcement evidence not established.
- **Combined result:** **CONDITIONAL PASS / NOT APPROVED FOR IMPLEMENTATION.**
- **Prior Dual Review 003 findings:** 11/11 addressed at design level.
- **New findings:** 11 (10 Major, 1 Minor).
- **Application code changed:** No.
- **Executable agent runtime implemented:** No.
- **Automated tests run:** No; document-level review only.
- **Merge/deployment:** Not performed.
- **Founder implementation approval:** Not granted.

**Recommended next step:** Prepare v1.1.4 as a consolidated design amendment that closes the 10 Major and 1 Minor findings, then conduct Dual Review 005. Do not begin implementation or merge until the Founder separately approves the resulting specification.
