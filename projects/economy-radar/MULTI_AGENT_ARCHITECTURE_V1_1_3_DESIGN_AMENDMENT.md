# PLURIBUS MULTI-AGENT ARCHITECTURE — V1.1.3 DESIGN AMENDMENT

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Canonical parent:** MULTI_AGENT_ARCHITECTURE_V1_1_2_DESIGN_AMENDMENT.md  
**Review basis:** MULTI_AGENT_ARCHITECTURE_V1_1_2_DUAL_REVIEW_003.md  
**Version:** 1.1.3-draft  
**Status:** Founder-authorized design amendment; implementation not authorized  
**Decision authority:** Founder

## 0. Purpose and precedence

This amendment addresses the 11 findings in Dual Review 003. It supplements v1.1.2 and takes precedence wherever the two documents conflict. V1.1.2 remains preserved as the historical parent; v1.1.3 is the proposed canonical specification for the next review. No application code, executable agent, connector, database, test suite, merge or deployment is created by this document.

The ten PLURIBUS roles remain specialist design/review perspectives until separately implemented and approved. Existing ECONOMY RADAR principles remain unchanged: official and traceable sources; native frequency; no fabricated observations or interpolation; distinct nominal/real and revenue/profit/volume concepts; comparability checks; local-first/free-first; no forecasting or automated investment recommendations in V1.

## 1. Canonical state semantics (L3-01)

### 1.1 State categories

Task states are divided into:
- **Active states:** DRAFT, READY, RUNNING, NEEDS_INPUT, RESULT_SUBMITTED, VALIDATED, REVIEW_PENDING, BLOCKED, FAILED.
- **Execution-closed states:** APPROVED, CANCELLED.
- **Supersession relation:** SUPERSEDED is not a mutable state transition of an already approved task. It is a separate immutable relation/event linking a replacement task/run to the historical task.

### 1.2 Approved task immutability

- Once a task reaches APPROVED, its TaskState remains APPROVED permanently.
- A material replacement creates a new task ID and records `supersedes_task_id=<old_task_id>` on the new task.
- The prior task remains APPROVED as a historical fact; it is not rewritten to SUPERSEDED.
- For tasks that have not been approved, an authorized Orchestrator may close the old revision as SUPERSEDED and create a replacement task.
- CANCELLED is terminal and cannot be reopened. Any restart creates a new task ID.
- This rule supersedes the v1.1.2 transition row APPROVED -> SUPERSEDED and removes it from the valid transition matrix.

### 1.3 Canonical terminal interpretation

APPROVED and CANCELLED are execution-terminal states. A task in either state cannot resume execution. Supersession is represented by a separate relationship and audit event, avoiding contradictory state semantics.

## 2. Durable idempotency lease and fencing model (L3-02)

### 2.1 Operation record additions

Every idempotency operation record must include:
- `operation_id`, scope, idempotency key and input payload digest,
- `operation_state`,
- `lease_owner_id`,
- `lease_expires_at`,
- monotonically increasing `fencing_token`,
- `last_heartbeat_at`,
- `attempt_id` and attempt history,
- result/evidence reference,
- recovery status and audit references.

### 2.2 Lease lifecycle

- An atomic reservation creates RESERVED state, a unique lease owner and a fencing token.
- The owner periodically renews the lease through an authenticated heartbeat.
- Lease duration, heartbeat interval and maximum renewal window are deployment parameters requiring policy approval; no numeric values are invented here.
- A worker may transition RESERVED -> IN_PROGRESS only while its lease is valid.
- If the lease expires, the operation becomes RECOVERY_REQUIRED. The expired owner loses commit authority.
- Recovery creates a new lease owner and increments the fencing token.
- Every write/commit checks that the caller's fencing token equals the current token and that its lease remains valid.
- A stale worker with an old token is rejected even if it resumes after a pause.

### 2.3 Recovery transitions

| From | To | Authority | Condition |
|---|---|---|---|
| RESERVED | IN_PROGRESS | Current lease owner | Lease valid; request contract validated |
| RESERVED | RECOVERY_REQUIRED | Orchestrator | Lease expired or owner lost |
| IN_PROGRESS | COMMITTED | Current lease owner | Side effect/result reconciled and fencing token valid |
| IN_PROGRESS | FAILED_RETRYABLE | Orchestrator | Transient failure; no uncertain side effect |
| IN_PROGRESS | FAILED_FINAL | Orchestrator | Deterministic or non-recoverable failure |
| IN_PROGRESS | RECOVERY_REQUIRED | Orchestrator | Lease expiry, crash or uncertain completion |
| RECOVERY_REQUIRED | RESERVED | Orchestrator | New lease and incremented fencing token assigned after reconciliation |
| RECOVERY_REQUIRED | BLOCKED | Orchestrator | External state cannot be reconciled safely |
| FAILED_RETRYABLE | RESERVED | Orchestrator | Retry policy permits a new lease/attempt |
| FAILED_FINAL | terminal | Orchestrator | No automatic retry; new logical operation required if scope changes |

The operation registry is append-audited. A lease timeout alone never authorizes repeating an uncertain non-idempotent side effect. V1 ingestion/calculation remain read/compute-only.

## 3. Credential Broker response minimization (L3-03)

### 3.1 Per-connector response contract

Each connector registration must include:
- versioned response schema,
- explicit agent-visible field allowlist,
- field-level data classification,
- permitted raw-evidence fields,
- redaction/transformation rules,
- rejection/quarantine behavior for unknown fields,
- maximum response size and parsing limits.

No connector may return an unrestricted raw response body to a specialist agent by default.

### 3.2 Separation of raw evidence and agent-visible payload

- Raw official payload, where retention is permitted, is stored in a restricted evidence zone with immutable object reference and checksum.
- Agent-visible output is a separately generated, schema-validated projection containing only approved fields.
- Specialist agents receive the projected payload and evidence reference, not credential-bearing headers or unfiltered response bodies.
- Raw evidence access is granted only to explicitly authorized roles and only when necessary for review; secret-bearing or session-bearing fields are excluded or redacted before evidence registration where technically possible.
- If a raw response contains echoed credentials, tokens, cookies, session identifiers or other prohibited secret material, it is quarantined, excluded from agent access and triggers a Critical security finding.
- If safe minimization cannot be demonstrated, connector output is rejected and the run remains blocked.

### 3.3 Mandatory tests

Tests must cover:
- credentials echoed in response bodies,
- cookies/session identifiers in JSON, XML, CSV or text error responses,
- authorization headers accidentally embedded in diagnostics,
- unknown/unclassified response fields,
- oversized/nested payloads,
- parser exceptions and trace output,
- redaction correctness without corrupting required statistical values.

## 4. Conditional task trigger evaluation (L3-04)

Each CONDITIONAL task must define a versioned trigger record before run start:
- `trigger_id` and policy version,
- Boolean/typed trigger expression,
- input evidence references and digest,
- evaluation phase/time,
- authorized evaluator role,
- evaluation result: `TRIGGERED`, `NOT_TRIGGERED` or `UNDETERMINED`,
- rationale and audit event.

Rules:
- Evaluate the trigger at the earliest phase when all declared inputs are available and before run completion.
- A trigger must be deterministic and reproducible from registered inputs; free-form judgement alone is insufficient for automated routing.
- For a judgement-based trigger, require two-person review (owner plus OBSERVER or another independent authorized reviewer) and record both rationales.
- TRIGGERED makes the conditional task REQUIRED for that run.
- NOT_TRIGGERED excludes it from completion only when the evaluator and evidence are valid and recorded.
- UNDETERMINED blocks completion if the task could be mandatory. It cannot be silently treated as NOT_TRIGGERED.
- Trigger result is locked in the routing manifest. A material input change creates a new manifest revision and invalidates downstream completion/review.
- No evaluator may change a trigger result after observing the final output merely to bypass a failed gate.

## 5. Gate-by-gate NOT_REQUIRED authority matrix (L3-05)

The artifact-class matrix in v1.1.2 remains the applicability baseline. This section defines who may approve a gate's non-applicability. A NOT_REQUIRED decision is permitted only before the gate produces a finding, with reason, policy version, evidence and timestamp.

| Gate | Permitted NOT_REQUIRED authority | Conditions |
|---|---|---|
| G0 Scope/question | Never NOT_REQUIRED | Scope is mandatory for every run |
| G1 Source identity/provenance | Never for source-backed claims | No source-backed claim may proceed without verified provenance |
| G2 Contract/integration | NEXUS proposes; LOGOS verifies; Orchestrator records | Only if no connector/schema integration is used in the artifact |
| G3 Security | SENTINEL proposes; Founder authorizes only if no security-relevant files/connectors/tools are in scope | A known security finding cannot be waived |
| G4 Statistical validity | Never for statistical claims | Any statistical claim requires SCIENCE review |
| G5 Calculation verification | Never when calculations are presented | If no calculation is presented, omission must be supported by artifact manifest |
| G6 Independent OBSERVER review | Never for material quantitative claims | Non-material/non-quantitative internal notes may omit only under approved artifact policy; no publication claim |
| G7 Responsible claims/ETHOS | ETHOS proposes; Founder authorizes | Only for strictly internal, non-consequential technical artifacts with no external-facing claims |
| G8 Product/AURA/GENESIS communication | GENESIS proposes; AURA verifies where user-facing | May be omitted for machine-only internal artifacts with no user-facing content |
| G9 Audit completeness | Never NOT_REQUIRED | Audit event/evidence lineage is mandatory for every run |
| G10 Founder release | NOT_REQUIRED only if no release is requested | Any external release requires explicit Founder approval |

Additional controls:
- A specialist role cannot exempt its own mandatory gate.
- Founder approval cannot relabel unverified evidence as verified or waive source-integrity, legal or critical security requirements.
- A blocking finding cannot be converted into NOT_REQUIRED.
- Orchestrator records but does not invent the authorization basis.
- Any exception outside this matrix requires a new Founder-approved policy version before the run starts.

## 6. Independent audit checkpoint trust (L3-06)

### 6.1 Trust boundary

The event store and checkpoint store must not share the same administrative identity or mutable permission boundary in production. A single compromised application/admin identity must not be able to rewrite both stores undetected.

### 6.2 Signed checkpoint manifest

Before production:
- Each checkpoint manifest includes project/run scope, latest sequence number, event-chain digest, evidence-manifest digest, timestamp, canonicalization version and signer key ID.
- The manifest is signed using a Founder-approved cryptographic signing scheme.
- Signing key custody is separated from the event-store administrator and routine Orchestrator identity.
- Public verification material is retained independently and distributed to authorized verifiers.
- Key rotation, revocation, compromise response and historical signature verification are documented.
- Checkpoint exports are stored in a separately administered or offline-capable location with restricted write access.
- Missed checkpoint cadence, invalid signature or digest mismatch creates a Critical integrity finding and blocks affected runs.

### 6.3 Production gate

No production release is permitted until SENTINEL and OBSERVER verify the checkpoint trust design, key custody, signature verification, restore and tamper-detection tests. Until then, the local prototype remains explicitly non-production.

## 7. Task-scoped Credential Broker authorization (L3-07)

Every broker request must carry an authorization context bound to:
- project ID,
- run ID,
- task ID,
- agent role identity,
- source ID and connector version,
- exact approved operation ID/scope,
- permitted request parameters or their digest,
- issue and expiry time,
- unique nonce/request ID,
- audience identifying the Credential Broker.

Controls:
- Authorization context is short-lived and audience-bound; exact expiry is set by deployment policy.
- Broker verifies task state, role permission, source registry version and operation scope before credential retrieval.
- Per-task request count, response-byte and rate limits apply.
- Expired, revoked, replayed or mismatched authorization contexts are rejected.
- A task cannot use its capability for another source, connector version, task or operation.
- Authorization decisions are logged without secret values.
- Capability issuance and revocation are auditable; SENTINEL reviews the policy and test evidence.

## 8. Blind-first separation of duties and proof tests (O3-01)

### 8.1 Separate responsibilities

- **Policy Administrator:** maintains access-control policy but cannot alter evidence or review artifacts.
- **Orchestrator:** executes approved policy but cannot unilaterally modify policy or erase access logs.
- **ARCHIVE:** preserves immutable review artifacts and access events but cannot grant access.
- **SENTINEL:** independently reviews policy implementation and privileged overrides.
- **OBSERVER:** verifies the access log and evidence manifest for its own blind-review task.
- **Founder:** approves material policy changes; approval does not replace technical verification.

Where deployment architecture cannot technically separate these identities, the run must record the limitation and cannot claim full blind-first independence.

### 8.2 Mandatory negative and positive tests

Before implementation acceptance:
1. OBSERVER attempts to read a LOGOS artifact before OBSERVER_REVIEW_LOCKED; access is denied and logged.
2. OBSERVER attempts to enumerate the full run workspace; access is denied and logged.
3. LOGOS output is not present in OBSERVER's task input manifest or accessible references before lock.
4. After immutable OBSERVER artifact commit, Orchestrator grants only the required reconciliation references.
5. A privileged override attempt creates a Critical audit event and cannot erase the denied-access record.
6. SENTINEL independently reviews test execution and policy configuration.
7. OBSERVER verifies the access log, manifest digest and lock timestamp.
8. Any pre-lock disclosure invalidates the independent-pass status and requires a new isolated review task.

## 9. Source Registry onboarding and refresh governance (O3-02)

### 9.1 New entry rule

A new publisher, domain, endpoint or dataset entry is a material registry change by default. It requires:
- ARCHIVE proposal and evidence,
- OBSERVER source-identity verification,
- SENTINEL endpoint/security review,
- Founder approval of the new registry version.

A future Founder-approved onboarding policy may delegate narrowly defined low-risk additions, but no such delegation exists by default in this design.

### 9.2 Routine refresh versus material change

Routine refresh may update only non-definitional operational metadata such as last-checked timestamp, availability status or a documented publication calendar URL where publisher/dataset identity and semantics are unchanged.

The following are material changes requiring a new registry version and re-review:
- publisher/domain/endpoint or redirect host,
- dataset identifier or dimension structure,
- indicator definition, unit, geography, population/coverage or frequency,
- seasonal/calendar adjustment method,
- authentication method or permission scope,
- licence/terms that affect retention or reuse.

Prior registry versions remain immutable. Each evidence item and run records the exact registry version used. A material change invalidates affected comparability/source approvals.

## 10. Linked evidence-package retention (O3-03)

Retention is defined for the complete evidence package, not as unrelated object expiry.

A package may include:
- raw source payload or documented substitute evidence,
- source registry version and metadata,
- evidence manifest and checksums,
- calculation/formula artifact,
- LOGOS and OBSERVER review artifacts,
- disagreement/decision records,
- audit events and checkpoint manifests,
- final report/release artifact.

Rules:
- A released artifact must not outlive the minimum retention of the evidence, review and audit records required to substantiate it, unless a legal/source-licence constraint requires an approved archival substitute.
- Retention schedules must preserve referential integrity across the package.
- Legal hold suspends ordinary deletion for the scoped records and is logged.
- If source terms prohibit raw-payload retention, preserve permitted metadata, checksums where available, official references, retrieval timestamps and a clear reproducibility limitation.
- If evidence must expire while a report remains legally required, ARCHIVE proposes a documented substitute package and ETHOS reviews the disclosure; Founder approves the exception before expiry.
- Exact retention periods remain a pre-production policy decision.

## 11. Tolerance disagreement authority (O3-04)

- **SCIENCE** owns the statistical/methodological suitability decision for tolerance definitions.
- **LOGOS** implements the approved tolerance exactly and records precision/rounding behavior.
- **OBSERVER** independently checks that the tolerance was defined before comparison and correctly applied.
- Any disagreement between LOGOS and OBSERVER is recorded as a Major finding and blocks the affected review.
- SCIENCE issues a reasoned methodological determination against the source precision and metric definition.
- If disagreement remains unresolved, the matter is escalated to the Founder for policy direction; the Founder cannot override a factual source-precision limitation or declare an unsupported numerical equivalence.
- Any approved tolerance change creates a new policy version and requires affected results to be recalculated/re-reviewed.

## 12. Updated acceptance tests

Before implementation approval, automated tests and evidence must prove:
1. APPROVED task state remains immutable; supersession is a separate relation/event.
2. No transition exists from APPROVED to SUPERSEDED in the canonical TaskState matrix.
3. Expired operation leases enter RECOVERY_REQUIRED and invalidate the old worker's commit authority.
4. Fencing tokens increase on recovery and stale-token commits are rejected.
5. Response schemas and field allowlists are enforced per connector version.
6. Echoed credentials/session data in response bodies are quarantined and never exposed to agents.
7. Conditional trigger results are recorded as TRIGGERED, NOT_TRIGGERED or UNDETERMINED with evidence and evaluator.
8. UNDETERMINED mandatory conditional tasks block run completion.
9. Every gate's NOT_REQUIRED authority is enforced and self-exemption is rejected.
10. No mandatory gate or existing blocking finding can be downgraded to NOT_REQUIRED.
11. Checkpoint signing, independent key custody and signature verification work as specified.
12. Event store and checkpoint store cannot be rewritten by one shared production admin identity.
13. Broker authorization is bound to run/task/source/connector/operation and rejects replay, expiry and scope mismatch.
14. OBSERVER pre-lock negative access tests fail closed and post-lock reconciliation tests pass.
15. Privileged policy overrides are logged as Critical events and cannot erase access history.
16. New source registry entries and material changes require the defined approvals and new immutable versions.
17. Routine refreshes cannot alter dataset semantics.
18. Evidence-package retention preserves report-to-evidence referential integrity and legal holds.
19. Tolerance disagreement blocks review and follows SCIENCE/Founder escalation.
20. All prior v1.1.2 acceptance tests remain required unless explicitly superseded by this amendment.
21. Production release remains blocked until signed checkpoint trust, recovery controls and restore/tamper tests pass.

## 13. Disposition of Dual Review 003 findings

| Finding | Disposition |
|---|---|
| L3-01 | Addressed: APPROVED is immutable; supersession is a separate relation |
| L3-02 | Addressed: lease, heartbeat, expiry and fencing-token recovery |
| L3-03 | Addressed: response schema, field allowlist and raw/projected evidence separation |
| L3-04 | Addressed: deterministic conditional trigger result and evaluator evidence |
| L3-05 | Addressed: gate-by-gate NOT_REQUIRED authority matrix |
| L3-06 | Addressed: signed checkpoint manifest and independent trust boundary |
| L3-07 | Addressed: task-scoped, short-lived broker authorization |
| O3-01 | Addressed: separation of duties and mandatory negative/positive access tests |
| O3-02 | Addressed: source onboarding and material refresh governance |
| O3-03 | Addressed: linked evidence-package retention and legal hold |
| O3-04 | Addressed: SCIENCE authority and escalation path for tolerance disputes |

“Addressed” means specified in the design; it does not mean implemented or test-passed.

## 14. Remaining implementation decisions

Still open and requiring separate technical proposals:
- runtime language/framework and process isolation,
- storage/queue implementation and transaction semantics,
- exact lease, heartbeat, expiry, retry and rate-limit values,
- concrete response schemas and per-source field allowlists,
- signing algorithm and key custody implementation,
- checkpoint export cadence and trusted storage location,
- retention periods and legal/source-licence handling,
- backup provider, encryption and restore topology,
- agent model/tool access, cost and licensing.

Default remains local-first, free-first, minimal dependencies and no autonomous external side effects.

## 15. Decision record

- Founder authorized preparation of v1.1.3 design amendment: **Yes**.
- All 11 Dual Review 003 findings addressed at design level: **Yes, as specification proposals**.
- Application code changed: **No**.
- Executable agent runtime implemented: **No**.
- Automated tests run: **No; this is a design document**.
- Merge/deployment: **Not performed**.
- Founder implementation approval: **Pending fresh Dual Review and separate decision**.
