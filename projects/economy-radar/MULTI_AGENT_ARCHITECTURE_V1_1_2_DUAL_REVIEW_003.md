# PLURIBUS MULTI-AGENT ARCHITECTURE V1.1.2 — DUAL REVIEW 003

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Reviewed document:** `MULTI_AGENT_ARCHITECTURE_V1_1_2_DESIGN_AMENDMENT.md`  
**Review scope:** Lifecycle correctness, security boundaries, audit integrity, independent review enforceability, gate applicability and production readiness  
**Review method:** LOGOS technical consistency review + OBSERVER independent evidence/governance review  
**Status:** Completed — findings proposed  
**Authority:** Founder  
**Execution boundary:** Design review only; no application code, automated tests, merge or deployment performed

## 1. Executive result

**Combined result: CONDITIONAL PASS FOR DESIGN DIRECTION / NOT APPROVED FOR IMPLEMENTATION.**

V1.1.2 substantially improves the design and directly addresses all 12 findings from Dual Review 002 at specification level. It now provides explicit TaskState and RunState transition tables, a canonical lifecycle precedence rule, connector allowlists, canonical audit serialization, idempotency conflict handling, access-controlled blind-first review phases, source registry governance, an artifact-class gate matrix, tolerance ownership and a mandatory production recovery gate.

The review nevertheless identifies further details that should be resolved before implementation approval. The principal gaps are: an internal contradiction in TaskState terminal semantics; an undefined recovery/lease model for operations left IN_PROGRESS; insufficient specification of response-body secret/data minimization; ambiguity around gate authority and conditional-task disposition; and missing operational proof requirements for the blind-review access boundary and audit checkpoint trust.

No executable implementation or automated test suite was run. The findings below are document-level design findings, not claims of runtime defects.

## 2. LOGOS technical review

### L3-01 — TaskState terminal semantics conflict with the transition table
**Severity: MAJOR**

The transition table explicitly permits `APPROVED -> SUPERSEDED`. The text immediately below says `APPROVED`, `CANCELLED` and `SUPERSEDED` are terminal for the specific task revision. If “terminal” means no further state transition, APPROVED is not terminal. If it means no further execution while allowing administrative supersession, that exception is not stated.

**Required correction:**
- Define terminal execution states separately from lifecycle closure/supersession.
- State whether APPROVED may be superseded only by a new parent run, and whether the original task state remains APPROVED with a separate supersession relation or changes to SUPERSEDED.
- Align the transition table, aggregation rules and acceptance tests to one interpretation.

### L3-02 — Idempotency registry can leave operations indefinitely IN_PROGRESS
**Severity: MAJOR**

The durable operation registry includes RESERVED and IN_PROGRESS, but no lease, owner heartbeat, expiry, fencing token or crash-recovery transition is specified for an operation whose worker disappears. The partial-side-effect section says to reconcile after a crash, but does not define how the system detects the abandoned operation or prevents an old worker from committing after a replacement worker takes over.

**Required correction:**
- Add an owner/lease identifier, lease expiry and monotonically increasing fencing token.
- Define heartbeat/renewal and stale-lease detection.
- Require the commit path to validate the current fencing token.
- Define recovery transitions for RESERVED and IN_PROGRESS after worker loss.
- If external state cannot be reconciled safely, keep the operation blocked rather than replaying it.

### L3-03 — Credential Broker response-body minimization is underspecified
**Severity: MAJOR**

The connector contract limits host, path, method, parameters, content type and response size. The broker returns a “scoped response payload,” but the response schema/field allowlist is not required for every connector. Redaction of secret values in response bodies is also not operationally defined. A source may echo submitted credentials or return session-bearing fields in an error body.

**Required correction:**
- Require a versioned response schema and field allowlist per connector.
- Define whether raw payloads may contain sensitive fields and how they are classified, retained and redacted from agent-visible output.
- Ensure raw evidence storage is separated from agent-visible scoped payloads.
- Add tests for echoed credentials, session identifiers, authorization data and sensitive error bodies.
- Reject or quarantine responses that cannot be safely minimized.

### L3-04 — RunState aggregation does not fully define conditional-task disposition
**Severity: MAJOR**

The routing manifest distinguishes REQUIRED, CONDITIONAL and NOT_REQUIRED. The aggregation rules require triggered CONDITIONAL tasks to succeed, but do not define the exact point at which each conditional trigger is evaluated, who attests that it did not trigger, or how a false/missing trigger evaluation is represented. Without this, a conditional task could be silently excluded from completion accounting.

**Required correction:**
- Define a versioned trigger expression/input and evaluation time for each conditional task.
- Record trigger result as `TRIGGERED`, `NOT_TRIGGERED` or `UNDETERMINED`.
- Assign an authorized evaluator and evidence requirement.
- Treat UNDETERMINED as blocking when the task could be mandatory.
- Lock the trigger result in the routing manifest before run completion.

### L3-05 — Gate applicability matrix lacks explicit approval authority per NOT_REQUIRED gate
**Severity: MAJOR**

The matrix lists required/conditional gates, and the text requires reason, policy, authority and timestamp for NOT_REQUIRED. However, it does not identify which role is authorized to approve each gate's omission. “Authorized authority” remains an open interpretation, especially for G3 security, G4 statistical validity, G6 independent review and G9 audit completeness.

**Required correction:**
- Add a gate-by-gate authority matrix.
- Prohibit specialist-role self-exemption from their own mandatory control.
- Make G1, G4, G9 and G10 non-waivable for their applicable artifact classes; G5 and G6 remain mandatory whenever calculations/material quantitative claims are presented.
- Define any permitted exception for G2/G3/G7/G8 and require the relevant independent control owner or Founder approval as appropriate.
- Ensure no NOT_REQUIRED disposition can override law, source integrity, security or an existing blocking finding.

### L3-06 — Audit checkpoint trust anchor is not sufficiently defined
**Severity: MAJOR**

The amendment requires checkpoints in a separately permissioned location and defers signing/key management. This is a good control direction, but a separately permissioned location alone does not establish an independently trusted checkpoint. The same administrator or compromised identity might alter both the event store and checkpoint store.

**Required correction:**
- Define the trust boundary and independent administrative control for checkpoint storage.
- Require authenticated/signed checkpoint manifests before production.
- Define signer identity, key custody, rotation, revocation and verification procedure before production approval.
- Record checkpoint export/verification evidence and alert on missed checkpoint cadence.
- Keep the system explicitly non-production until these controls are implemented and tested.

### L3-07 — Credential Broker identity and caller authorization need binding to a specific task
**Severity: MAJOR**

The broker validates caller identity, task permission and source registration, but the request contract does not explicitly bind the authorized operation to a run/task ID, approved source vintage, and one-time or bounded operation scope. A valid agent identity might otherwise reuse a broad connector permission outside the task that justified it.

**Required correction:**
- Bind each broker request to run ID, task ID, source ID, connector version and approved operation scope.
- Use short-lived, audience-bound authorization claims or an equivalent local capability token.
- Enforce per-task request count/volume limits and expiry.
- Record the authorization decision without logging secret values.
- Reject replay of expired or revoked task capabilities.

## 3. OBSERVER independent review

### O3-01 — Blind-first review needs a verifiable access-control test and separation of duties
**Severity: MAJOR**

The amendment specifies access labels, allowlisted input manifests, denied access logging and invalidation on leakage. It does not define who administers those controls, how the access policy is independently verified, or whether an Orchestrator administrator can override the restriction without detection. The same orchestration identity appears to control both the access gate and release of LOGOS outputs.

**Required correction:**
- Define a separation-of-duties model for policy administration, Orchestrator execution and audit verification.
- Require a negative access test proving OBSERVER cannot read LOGOS outputs before lock.
- Require a positive post-lock test proving reconciliation access is granted only after the immutable OBSERVER artifact is committed.
- Log policy changes and privileged overrides as Critical audit events.
- Require SENTINEL review of the access-control implementation and OBSERVER verification of the access logs.

### O3-02 — Source Registry approval process has a gap for new entries and routine refreshes
**Severity: MAJOR**

The amendment states that Founder approves initial registry policy and material changes, while routine metadata refreshes may occur under an approved policy. It does not define who may add a new publisher/dataset entry under that policy, what qualifies as routine versus material, or how a routine refresh that changes a series definition is escalated.

**Required correction:**
- Define entry creation as a material registry change unless a narrowly scoped Founder-approved onboarding policy explicitly delegates it.
- Enumerate routine refresh fields and material-change triggers.
- Require a new registry version and review when definitions, dimensions, unit, frequency, geography, endpoint or authentication change.
- Preserve old registry versions and link affected evidence/run records to the exact version used.

### O3-03 — Audit and evidence retention rules need a cross-reference to the actual source-vintage lifecycle
**Severity: MINOR**

The amendment says source revisions create new evidence and runs, and that retention policy is a pre-production gate. It does not state the minimum retention dependency between raw payloads, evidence manifests, review artifacts, audit events and the final released report. A report could remain available after the evidence needed to reproduce or audit it has expired.

**Required correction:**
- Define retention as a linked evidence package, not independent object expiry.
- A released artifact must not outlive the minimum retention of its required evidence/review/audit references unless a documented legal or source-term constraint is handled through an approved archival substitute.
- Define legal-hold and source licence constraints and record any resulting reproducibility limitation.

### O3-04 — Tolerance approval process lacks a final dispute authority
**Severity: MINOR**

LOGOS maintains the catalogue, SCIENCE reviews, and OBSERVER concurs. The amendment does not state what happens when OBSERVER and LOGOS disagree on tolerance, or who resolves the methodological question without allowing the calculation author to set the acceptance threshold alone.

**Required correction:**
- SCIENCE owns the statistical/methodological suitability decision.
- LOGOS owns the implementation representation of an approved tolerance.
- OBSERVER independently checks application and evidence.
- Unresolved disagreement blocks the review and is escalated to the Founder for policy direction; the Founder cannot override a factual precision limitation.

## 4. Cross-review finding register

| ID | Finding | Severity | Owner(s) |
|---|---|---|---|
| L3-01 | TaskState terminal semantics conflict | Major | LOGOS, ARCHIVE |
| L3-02 | Idempotency lease/fencing and abandoned operation recovery missing | Major | NEXUS, LOGOS |
| L3-03 | Broker response schema/field minimization and body redaction missing | Major | SENTINEL, NEXUS |
| L3-04 | Conditional-task trigger evaluation/disposition incomplete | Major | NEXUS, GENESIS |
| L3-05 | NOT_REQUIRED gate authority matrix missing | Major | GENESIS, SENTINEL, SCIENCE |
| L3-06 | Audit checkpoint trust anchor/key controls incomplete | Major | ARCHIVE, SENTINEL |
| L3-07 | Broker authorization not bound tightly to run/task operation | Major | SENTINEL, NEXUS |
| O3-01 | Blind-first access control needs independent enforcement tests | Major | SENTINEL, OBSERVER, NEXUS |
| O3-02 | Source registry new-entry/routine-refresh approval gap | Major | ARCHIVE, OBSERVER |
| O3-03 | Evidence package retention dependencies incomplete | Minor | ARCHIVE, ETHOS |
| O3-04 | Tolerance disagreement authority unclear | Minor | SCIENCE, LOGOS, OBSERVER |

## 5. What passed this review

The following v1.1.2 design improvements are accepted:
- A clear precedence rule establishes v1.1.2 as the canonical lifecycle specification.
- TaskState and RunState have explicit transition tables.
- Run completion is blocked by unresolved required tasks and mandatory gates.
- Credential Broker is constrained by source-specific host/path/method/parameter allowlists.
- Audit events use a versioned canonical serialization and ordered hash chain.
- Idempotency key conflicts and duplicate concurrent requests are explicitly addressed.
- Partial payloads cannot be parsed or used in calculations.
- OBSERVER receives a restricted initial input manifest and LOGOS outputs are withheld until review lock.
- Source registry changes, artifact-class gate applicability and tolerance versioning are recognized as governed processes.
- Production retention/recovery and restore evidence are explicit release prerequisites.

## 6. Final Dual Review 003 decision

- **LOGOS:** Conditional pass for design direction; implementation readiness not established.
- **OBSERVER:** Conditional pass for governance/evidence direction; operational enforcement evidence remains necessary.
- **Combined result:** **CONDITIONAL PASS / NOT APPROVED FOR IMPLEMENTATION.**
- **New findings:** 11 (9 Major, 2 Minor).
- **Application code changed:** No.
- **Automated tests run:** No; document review only.
- **Merge/deployment:** Not performed.
- **Founder implementation approval:** Not granted.

**Recommended next step:** Prepare a v1.1.3 design amendment addressing the 11 findings. Before implementation approval, require a consolidated canonical specification and testable contracts for the broker, access control, state machines, audit checkpoints and conditional routing. All Major findings must be closed or explicitly dispositioned by the Founder with documented rationale.
