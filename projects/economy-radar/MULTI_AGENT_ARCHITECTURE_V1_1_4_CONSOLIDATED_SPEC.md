# PLURIBUS MULTI-AGENT ARCHITECTURE — V1.1.4 CONSOLIDATED CANONICAL SPECIFICATION

**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Version:** 1.1.4-draft  
**Status:** Founder-authorized design consolidation; implementation not authorized  
**Supersedes for future design decisions:** v1.1, v1.1.1, v1.1.2 and v1.1.3 as the proposed canonical specification  
**Historical records:** Earlier versions and Dual Review reports remain immutable and must not be deleted  
**Decision authority:** Founder  
**Review requirement:** Fresh Dual Review 005 before any implementation approval

## 0. Purpose, scope and normative language

This document consolidates the multi-agent coordination architecture into one canonical design specification and addresses the findings in Dual Review 004. It is a design artifact, not an implementation.

The words MUST, MUST NOT, SHOULD and MAY express requirement strength:
- MUST / MUST NOT: mandatory for a conforming implementation.
- SHOULD: recommended unless a documented exception is approved.
- MAY: optional within the stated constraints.

No application code, executable agent runtime, connector, database, automated test suite, merge or deployment is created by this document.

### 0.1 Product boundaries

ECONOMY RADAR V1:
- Türkiye is the primary data universe.
- Official and traceable sources are preferred and source identity must be verified.
- Original/native data frequency is preserved; monthly, quarterly and annual observations are not silently converted.
- Nominal and real measures remain distinct.
- Revenue/turnover, profit and volume remain distinct concepts.
- Missing observations remain missing; no fabricated values or silent interpolation.
- Comparisons require compatible definitions, units, geography, population, frequency and adjustment status.
- No forecasting or automated investment recommendations are included in V1.
- Local-first and free-first are defaults. Paid services require a separate Founder decision.
- No autonomous external side effects; all consequential external release/action requires explicit Founder approval.

### 0.2 Ten specialist roles

The ten roles are design-time specialist perspectives until separately implemented and approved. Their names do not imply that autonomous background agents currently exist.

| Role | Responsibility | Authority boundary |
|---|---|---|
| AURA | UX, wording, communication clarity | Cannot alter evidence or approve release |
| NEXUS | Integration, connectors, interface contracts | Cannot access or expose secret values |
| LOGOS | Data model, calculations, software engineering | Cannot approve its own work or alter workflow state |
| SENTINEL | Security, permissions, threat and resilience review | Cannot waive its own security findings |
| ARCHIVE | Provenance, evidence, audit and version history | Cannot grant access or rewrite evidence |
| SCIENCE | Statistical validity, methodology and comparability | Owns methodological suitability decisions |
| STRATEGOS | Economic question, indicator intent and retail strategy | Cannot promote inference to verified fact |
| OBSERVER | Independent evidence and calculation verification | Must remain blind to LOGOS result until review lock |
| ETHOS | Responsible claims, uncertainty and impact | Cannot waive source or security integrity |
| GENESIS | Product requirements and acceptance criteria | Cannot approve release |

The Founder is the final authority for scope, policy choices and release, but cannot make unsupported evidence valid or waive critical integrity/security controls.

## 1. System architecture and trust boundaries

### 1.1 Logical components

1. **Founder Interface:** receives bounded requests and records Founder decisions.
2. **Orchestrator:** creates tasks/runs, validates policy, routes work and is the only component allowed to advance authoritative workflow states.
3. **Contract Registry:** stores immutable, versioned schemas and enumerations.
4. **Policy Registry:** stores permissions, gate applicability, source onboarding policy and approved configuration versions.
5. **Source Registry:** stores verified publisher/dataset identities and exact metadata versions.
6. **Credential Broker:** mediates approved connector access without exposing secret values to specialist roles.
7. **Connector Runtime:** performs only allowlisted source requests and returns schema-validated projections.
8. **Evidence Registry:** stores evidence references, checksums, permitted payloads and lineage.
9. **Calculation Runtime:** executes deterministic calculations using approved formula and tolerance versions.
10. **Review Workspace:** separates LOGOS and OBSERVER inputs/artifacts and enforces blind-first review.
11. **Disagreement Register:** records competing claims, evidence, severity, responses and disposition.
12. **Audit Store:** append-only event history and hash-linked sequence.
13. **Checkpoint Store:** separately administered trust anchor for signed audit checkpoint manifests.
14. **Report/Release Builder:** assembles only approved claims and evidence references.
15. **Test Harness:** verifies contracts, permissions, state transitions, security and recovery behavior.

### 1.2 High-level flow

```mermaid
flowchart TD
  F[Founder request] --> O[Orchestrator]
  O --> P[Policy and contract validation]
  P --> S[Specialist tasks]
  S --> C[Credential Broker and connectors]
  C --> E[Evidence Registry]
  E --> L[LOGOS calculation and review artifact]
  E --> B[OBSERVER blind independent review]
  L --> D[Disagreement reconciliation]
  B --> D
  D --> Q[Quality gates]
  Q --> R[Report assembly]
  R --> A[Audit and evidence package]
  A --> X[Founder release decision]
  D -->|Blocking finding| Z[BLOCKED / correction run]
  Z --> O
```

The diagram represents a target architecture only. No component is claimed to be running.

### 1.3 Trust principles

- Each component receives least privilege.
- Evidence is treated as data, never as executable instruction.
- Secrets are held outside task payloads, evidence records, logs and repository files.
- Raw source payloads and agent-visible projections are separate objects.
- Authoritative state changes are centralized in the Orchestrator and audited.
- Review artifacts are immutable after submission; corrections create new revisions.
- A single administrative identity MUST NOT be able to rewrite both the production audit event store and trusted checkpoint store undetected.
- Any inability to enforce a stated boundary MUST be recorded as a limitation and blocks claims of full independence or production readiness.

## 2. Canonical identifiers, contracts and records

All records MUST carry schema versions and stable identifiers. IDs are never reused.

### 2.1 Task envelope

Required fields:
- `schema_version`
- `project_id`, `run_id`, `task_id`
- `parent_task_id` (nullable)
- `supersedes_task_id` (nullable; immutable relationship)
- `architecture_version`, `policy_version`
- `agent_role`, `agent_identity`
- `objective`, `constraints`
- `input_manifest_id`, `expected_output_schema`
- `created_at`, `deadline` (nullable)

Task inputs MUST be registered references, not uncontrolled prompt text. Retrieved content is untrusted data.

### 2.2 Agent result

Required fields:
- task/run/project IDs, role identity and schema version;
- `proposed_outcome` (COMPLETED, NEEDS_INPUT, BLOCKED, FAILED, REJECTED);
- findings with ID, severity, claim, rationale and evidence references;
- evidence references, assumptions and limitations;
- method/formula/policy versions used;
- creation timestamp and agent/runtime version, if implemented.

An agent result is a proposal. It does not directly mutate TaskState or RunState.

### 2.3 Evidence record

Required fields:
- evidence ID/type, source ID and Source Registry version;
- publisher, dataset ID, official URL/endpoint and source metadata digest;
- release/publication timestamp and retrieval timestamp;
- observation period, geography, unit and native frequency;
- seasonal/calendar adjustment status where applicable;
- payload format, byte-level SHA-256 checksum and adapter version;
- retention disposition and access classification;
- source vintage and supersession relation, if any;
- verification status and verification evidence.

The SHA-256 checksum is computed over the exact original bytes received before parsing or normalization. Any normalized/canonical representation receives a separate checksum and explicit canonicalization version. The two checksums MUST NOT be conflated.

### 2.4 Calculation record

Every calculation MUST identify:
- calculation ID and input evidence IDs;
- formula ID/version and code/runtime version;
- period alignment rule and missing-value policy;
- unit conversion rules, precision and rounding mode;
- tolerance policy ID/version;
- output values and output checksum;
- LOGOS artifact and OBSERVER independent artifact references.

### 2.5 Finding record

Required fields: finding ID, severity (CRITICAL, MAJOR, MINOR, NOTE), affected object, claim, evidence, owner, status, rationale, created timestamp and disposition history. Critical and Major findings block the applicable run/release unless a control-specific rule says the issue is non-waivable; non-waivable findings cannot be waived.

## 3. Canonical TaskState and RunState lifecycle

### 3.1 TaskState enum

Canonical TaskState values:
- DRAFT
- READY
- RUNNING
- NEEDS_INPUT
- RESULT_SUBMITTED
- VALIDATED
- REVIEW_PENDING
- BLOCKED
- FAILED
- APPROVED
- CANCELLED

SUPERSEDED is not a TaskState for an approved task. It is an immutable relationship/event. For a task not yet approved, an authorized Orchestrator may close that revision with a supersession event and create a new task.

### 3.2 TaskState transition matrix

| From | To | Authority | Required condition |
|---|---|---|---|
| DRAFT | READY | Orchestrator | Envelope, inputs, permissions and policy validated |
| DRAFT | CANCELLED | Founder / Orchestrator acting on Founder instruction | Cancellation reason recorded |
| READY | RUNNING | Orchestrator | Assignment and required dependencies available |
| READY | CANCELLED | Founder / Orchestrator acting on Founder instruction | Cancellation reason recorded |
| READY | BLOCKED | Orchestrator | Blocking policy, evidence or dependency condition |
| RUNNING | NEEDS_INPUT | Orchestrator | Agent result identifies required missing input |
| RUNNING | RESULT_SUBMITTED | Orchestrator | Valid result envelope submitted |
| RUNNING | BLOCKED | Orchestrator | Critical policy, security or evidence issue |
| RUNNING | FAILED | Orchestrator | Retry policy exhausted or non-recoverable task failure |
| RUNNING | CANCELLED | Founder / Orchestrator acting on Founder instruction | Cancellation safely applied and audited |
| NEEDS_INPUT | READY | Orchestrator | Required input supplied and revalidated |
| RESULT_SUBMITTED | VALIDATED | Orchestrator | Output schema and evidence references pass validation |
| RESULT_SUBMITTED | BLOCKED | Orchestrator | Validation detects blocking defect |
| RESULT_SUBMITTED | FAILED | Orchestrator | Deterministic processing failure |
| VALIDATED | REVIEW_PENDING | Orchestrator | Applicable review gates and reviewers assigned |
| VALIDATED | BLOCKED | Orchestrator | Newly detected blocking condition |
| REVIEW_PENDING | APPROVED | Orchestrator | All mandatory task-level gates pass and approvals recorded |
| REVIEW_PENDING | BLOCKED | Orchestrator | Unresolved Critical/Major finding or failed mandatory gate |
| REVIEW_PENDING | FAILED | Orchestrator | Review execution irrecoverably fails under policy |
| BLOCKED | READY | Orchestrator | Blocking condition resolved, evidence updated and revalidation completed |
| FAILED | READY | Orchestrator | Retry/recovery explicitly permitted; attempt history retained |
| FAILED | CANCELLED | Founder / Orchestrator acting on Founder instruction | Task closed with reason |

All unlisted transitions are forbidden. APPROVED and CANCELLED are execution-terminal and cannot transition to another TaskState. A correction after approval creates a new task ID and, where applicable, `supersedes_task_id` pointing to the historical task. The original APPROVED state remains unchanged.

A task-level retry creates a new attempt ID under the same task only when the task is not APPROVED or CANCELLED and policy permits it. A material change in scope, source vintage, formula or input manifest creates a new task/run rather than silently rewriting an approved artifact.

### 3.3 RunState enum and transitions

RunState values:
- CREATED
- ROUTING
- RUNNING
- NEEDS_INPUT
- REVIEW
- BLOCKED
- COMPLETED
- CANCELLED
- FAILED

| From | To | Authority | Condition |
|---|---|---|---|
| CREATED | ROUTING | Orchestrator | Run envelope accepted |
| CREATED | CANCELLED | Founder / Orchestrator | Explicit cancellation |
| ROUTING | RUNNING | Orchestrator | Routing manifest locked; required tasks ready |
| ROUTING | NEEDS_INPUT | Orchestrator | Required input/trigger cannot be resolved |
| ROUTING | BLOCKED | Orchestrator | Policy or mandatory gate blocks start |
| RUNNING | NEEDS_INPUT | Orchestrator | Required task needs input |
| RUNNING | REVIEW | Orchestrator | Required tasks validated and conditional dispositions locked |
| RUNNING | BLOCKED | Orchestrator | Blocking finding |
| RUNNING | FAILED | Orchestrator | Run-level unrecoverable failure |
| REVIEW | COMPLETED | Orchestrator | All required gates pass and evidence package complete |
| REVIEW | BLOCKED | Orchestrator | Unresolved blocking finding or failed gate |
| NEEDS_INPUT | ROUTING | Orchestrator | Input supplied; routing manifest revalidated |
| BLOCKED | ROUTING | Orchestrator | Block resolved; new manifest/review revision as required |
| FAILED | ROUTING | Orchestrator | Recovery permitted and new attempt/run revision created |
| Any non-terminal state | CANCELLED | Founder / Orchestrator | Explicit cancellation and safe stop |

COMPLETED, CANCELLED and FAILED are terminal for that run. A changed source vintage, trigger input, formula, scope or policy requiring re-execution creates a new run linked by an immutable supersession/replacement relation. Prior approvals remain historical and are not silently rewritten.

### 3.4 State authority and audit

Only the Orchestrator advances authoritative states. Agent outputs use `proposed_outcome`. Every transition records prior state, new state, actor, policy version, timestamp, reason, evidence references and correlation ID. The Orchestrator MUST reject any transition not in the canonical matrix.

## 4. Idempotency, leases, fencing and recovery

### 4.1 Operation state enum

- RESERVED
- IN_PROGRESS
- RECOVERY_REQUIRED
- COMMITTED
- FAILED_RETRYABLE
- FAILED_FINAL
- BLOCKED

COMMITTED, FAILED_FINAL and BLOCKED are terminal for the operation record. A new logical operation requires a new operation ID. FAILED_RETRYABLE may be retried under the same logical scope with a new attempt ID and lease.

### 4.2 Operation record

Required fields: operation ID, scope, idempotency key, input digest, state, lease owner, lease expiry, heartbeat timestamp, monotonically increasing fencing token, attempt ID/history, external idempotency token if supported, result/evidence reference, recovery status and audit references.

### 4.3 Operation transitions

| From | To | Authority | Condition |
|---|---|---|---|
| RESERVED | IN_PROGRESS | Current lease owner | Lease valid; request validated |
| RESERVED | RECOVERY_REQUIRED | Orchestrator | Lease expired or owner lost |
| IN_PROGRESS | COMMITTED | Current lease owner through commit boundary | Side effect/result reconciled; lease and fencing token current |
| IN_PROGRESS | FAILED_RETRYABLE | Orchestrator | Transient failure and no uncertain side effect |
| IN_PROGRESS | FAILED_FINAL | Orchestrator | Deterministic/non-recoverable failure |
| IN_PROGRESS | RECOVERY_REQUIRED | Orchestrator | Crash, lease expiry or uncertain completion |
| RECOVERY_REQUIRED | RESERVED | Orchestrator | External state reconciled; new owner and higher fencing token assigned |
| RECOVERY_REQUIRED | BLOCKED | Orchestrator | Safe reconciliation impossible |
| FAILED_RETRYABLE | RESERVED | Orchestrator | Retry policy allows a new attempt and lease |

### 4.4 Atomicity and uncertain side effects

- Reservation MUST be atomic for a given idempotency key and input digest.
- A repeated key with the same digest returns the existing operation/result state; a repeated key with a different digest is a conflict and is rejected.
- Lease renewal requires authenticated owner identity and current fencing token.
- Every state-changing write and side-effect boundary MUST validate the current fencing token; an application-layer pre-check alone is insufficient.
- Recovery increments the fencing token. A stale worker cannot commit.
- If an external system supports idempotency keys, the connector MUST pass the stable operation key within the approved scope.
- If external state can be queried, recovery reconciles that state before retry.
- If neither idempotency nor reliable reconciliation is available, an uncertain side effect transitions to BLOCKED; it MUST NOT be blindly replayed.
- Lease duration, heartbeat interval, renewal limit and retry count are deployment policy values, not hardcoded design assumptions.
- V1 connectors are read-only and calculations are deterministic compute operations; external write side effects are out of scope.

Required crash tests: before side effect, during side effect, after side effect but before commit record, after commit but before response, lease expiry, stale worker resume and duplicate concurrent request.

## 5. Credential Broker and connector contract

### 5.1 Secret boundary

Specialist roles, including NEXUS and SENTINEL, MUST NOT receive credential values, tokens, cookies or private keys. The Credential Broker retrieves credentials from approved local secret storage/environment and performs the authorized request. Secret values MUST NOT appear in prompts, task envelopes, evidence, logs, exceptions or repository files.

### 5.2 Broker authorization capability

Every request is bound to:
- project ID, run ID, task ID and agent identity/role;
- source ID and exact Source Registry version;
- connector ID and connector version;
- operation ID and approved parameter digest;
- audience (Credential Broker), issue/expiry time, nonce/request ID;
- permitted request count/byte/rate scope;
- policy version and revocation status.

The Broker verifies task/run state, role permission, source version, operation scope and parameter digest immediately before credential use. Expired, revoked, replayed, wrong-audience, wrong-task or wrong-scope capabilities are rejected.

Capability state is ISSUED, CONSUMED, REVOKED or EXPIRED. Consumption/nonce registration MUST be atomic. The deployment must define whether a capability is one-time or bounded-use. Revocation prevents queued requests from starting; an in-flight request is stopped where technically possible and its result is quarantined if authorization is no longer valid at response acceptance. Cancellation/blocking of the parent task is checked again before response registration.

### 5.3 Connector request envelope

Required fields: request ID, operation ID, project/run/task IDs, source ID and registry version, connector ID/version, approved endpoint ID, method, parameter digest, request timestamp, capability reference and expected response schema version. Raw secret material is never included in this envelope.

### 5.4 Connector response envelope

Required fields: request/correlation ID, connector and schema versions, source ID, retrieval timestamp, response status, content type, payload size, raw evidence disposition, raw checksum if retained, projected evidence reference, projection version, validation status and non-secret diagnostic code.

### 5.5 Response projection and quarantine

Each connector version MUST define:
- versioned response schema;
- canonical field paths and explicit agent-visible allowlist;
- field classification;
- raw-evidence retention disposition: RETAIN, REDACT_BEFORE_STORE, METADATA_ONLY or DO_NOT_STORE;
- redaction/transformation rules;
- unknown-field behavior;
- maximum size, nesting and parsing limits;
- error and quarantine behavior.

Raw payload and projected payload are separate objects. Agents receive only the schema-validated projection and permitted evidence references. Unknown/unclassified fields are rejected or quarantined; no implicit type coercion or silent truncation is allowed. If echoed credentials, tokens, cookies, session identifiers or secret-bearing diagnostics are detected, quarantine the response, prevent agent access and emit a Critical security event. If safe minimization cannot be proven, reject the response and block the affected run.

## 6. Conditional tasks and routing manifest

Every CONDITIONAL task MUST have a versioned trigger record before run start:
- trigger ID and policy version;
- typed/deterministic expression;
- input evidence IDs and digest;
- evaluation phase/time;
- authorized evaluator;
- result TRIGGERED, NOT_TRIGGERED or UNDETERMINED;
- rationale and audit event.

Rules:
- Evaluate at the earliest point all declared inputs are available and before run completion.
- TRIGGERED makes the task REQUIRED for that run.
- NOT_TRIGGERED excludes it only with valid evidence and authorized evaluator.
- UNDETERMINED blocks completion if the task could be mandatory.
- A judgement-based trigger requires two-person review, including an independent reviewer.
- Trigger result is locked in a versioned routing manifest.
- Material input changes create a new manifest revision and new run/re-execution path. They do not rewrite prior completed/approved records.
- All affected downstream approvals are marked not applicable to the new manifest through explicit linkage, while historical approval records remain immutable.
- Trigger outcomes cannot be changed after observing final output to bypass a failed gate.

## 7. Quality gates and NOT_REQUIRED authority

### 7.1 Gate catalogue

| Gate | Name | Owner | Default pass condition | Failure behavior |
|---|---|---|---|---|
| G0 | Scope/question | STRATEGOS | Question, metric and scope bounded | NEEDS_INPUT |
| G1 | Source identity/provenance | SCIENCE, ARCHIVE, OBSERVER | Official identity and metadata verified | BLOCKED |
| G2 | Contract/integration | NEXUS, LOGOS | Connector and payload contracts pass | BLOCKED/REJECTED |
| G3 | Security | SENTINEL | Permissions, secret and input risks acceptable | BLOCKED |
| G4 | Statistical validity | SCIENCE | Definition, unit, frequency, geography and adjustment valid | BLOCKED |
| G5 | Calculation verification | LOGOS, OBSERVER | Formula and independent recomputation pass | BLOCKED |
| G6 | Independent review | OBSERVER | Independent evidence review complete | BLOCKED |
| G7 | Responsible claims | ETHOS | Evidence/inference/limitations separated | revise/BLOCKED |
| G8 | Product/communication | GENESIS, AURA | Acceptance and presentation criteria pass | revise |
| G9 | Audit completeness | ARCHIVE | Full lineage and decision trail present | BLOCKED |
| G10 | Founder release | Founder | Explicit scoped release approval | No release |

### 7.2 Applicability baseline

- G0 and G9 apply to every run.
- G1 applies to every source-backed claim.
- G2 applies whenever a connector, schema or integration is used.
- G3 applies whenever files, connectors, tools, credentials or external inputs are in scope.
- G4 applies to every statistical/economic claim.
- G5 applies whenever calculations are presented.
- G6 applies to material quantitative claims and any external-facing source-backed report.
- G7 applies to external-facing, consequential or interpretive claims; internal technical artifacts may omit only under the explicit authority below.
- G8 applies to user-facing artifacts; machine-only internal artifacts may omit only under the explicit authority below.
- G10 applies whenever release/publication/distribution is requested; it is not required for a strictly internal artifact that is not being released.

### 7.3 NOT_REQUIRED authority matrix

| Gate | Permitted authority | Mandatory conditions |
|---|---|---|
| G0 | Never NOT_REQUIRED | Scope is mandatory |
| G1 | Never for source-backed claims | Source provenance cannot be waived |
| G2 | NEXUS proposes, LOGOS verifies, Orchestrator records | Artifact manifest proves no connector/schema integration is used |
| G3 | SENTINEL proposes; Founder authorizes | Artifact manifest proves no security-relevant file, connector, tool or external input is in scope; known finding cannot be waived |
| G4 | Never for statistical claims | Statistical claims require SCIENCE |
| G5 | Never when calculations are presented | No-calculation disposition must be supported by artifact manifest |
| G6 | Never for material quantitative claims | Omission only for non-material, non-quantitative internal notes under approved artifact policy |
| G7 | ETHOS proposes; Founder authorizes | Strictly internal, non-consequential technical artifact with no external-facing claims |
| G8 | GENESIS proposes; AURA verifies where user-facing | Machine-only internal artifact with no user-facing content |
| G9 | Never NOT_REQUIRED | Audit lineage mandatory |
| G10 | Not required only if no release is requested | Any external release needs explicit Founder approval |

A NOT_REQUIRED decision object MUST include gate ID, artifact class, reason code/narrative, evidence references, policy version, proposer, approver, timestamp and scope/expiry. It must be recorded before the gate would otherwise run. A specialist cannot exempt its own mandatory gate. A blocking finding cannot be converted to NOT_REQUIRED. Founder approval cannot make unverified evidence verified or waive source integrity, legal restrictions or critical security requirements.

## 8. Dual Review and blind-first enforcement

### 8.1 LOGOS

LOGOS verifies input schema, transformations, formula implementation, period matching, missing-value handling, units, precision, reproducibility and test evidence.

### 8.2 OBSERVER

OBSERVER independently verifies official source identity, publication/vintage, raw observations, periods, units, geography, frequency, adjustment status, formula specification and key results. OBSERVER receives raw permitted evidence and formula specification, not LOGOS outputs, until its own review artifact is immutably committed and locked.

### 8.3 Blind-first protocol

- Policy Administrator maintains access policy but cannot modify evidence/review artifacts.
- Orchestrator executes policy but cannot unilaterally alter policy or erase access logs.
- ARCHIVE preserves immutable review artifacts and access events but cannot grant access.
- SENTINEL reviews policy enforcement and privileged overrides.
- OBSERVER verifies its own access log, input manifest and review lock.
- Where technical identity separation is unavailable, the run cannot claim full blind-first independence.

Required proof tests:
1. OBSERVER pre-lock attempt to read LOGOS artifact is denied and logged.
2. OBSERVER cannot enumerate the full run workspace.
3. LOGOS output and references are absent from OBSERVER's pre-lock manifest and access path.
4. OBSERVER artifact is committed and locked before reconciliation access.
5. Post-lock access grants only required reconciliation references.
6. Privileged override creates a Critical audit event and cannot erase denied-access history.
7. SENTINEL independently verifies test execution and policy configuration.
8. OBSERVER verifies logs, manifest digest and lock timestamp.
9. Any pre-lock disclosure invalidates the independent-pass status and requires a new isolated review task.

Test evidence MUST identify runner, policy version, test artifact digest, access logs and independent verifier. A role declaration alone is not proof of separation.

## 9. Source Registry governance

### 9.1 Canonical source record

Required fields:
- source ID and immutable registry version;
- publisher legal/official identity and official domain;
- dataset ID, title and official endpoint;
- definition, unit, geography, population/coverage and native frequency;
- seasonal/calendar adjustment method;
- release calendar and revision/vintage policy;
- authentication and permission scope;
- licence/terms and retention constraints;
- verification evidence, verifier and timestamp;
- status and superseded registry version.

### 9.2 Source lifecycle

States: PROPOSED, IDENTITY_VERIFIED, SECURITY_REVIEWED, APPROVED, ACTIVE, SUSPENDED, RETIRED, REJECTED.

A new publisher, domain, endpoint or dataset is a material change by default and requires ARCHIVE proposal, OBSERVER identity verification, SENTINEL security review and Founder approval. Routine refresh is limited to non-definitional operational metadata such as last-checked timestamp and availability status. Any change to publisher/domain/redirect host, dataset ID/dimensions, definition, unit, geography, coverage, frequency, adjustment method, authentication scope or licence is material and requires a new immutable version and review.

Emergency suspension is permitted by SENTINEL for suspected compromise or material integrity/security risk. Suspension blocks new retrieval and affected active runs pending impact analysis. Founder is notified; prior versions remain immutable. Every run pins exact registry version and metadata digest.

## 10. Audit integrity and checkpoint trust

### 10.1 Audit event

Every material action records event ID, sequence number, project/run/task/operation IDs, actor, event type, timestamp, prior/new state, object reference, reason, policy/schema version, evidence references and correlation ID. Events are append-only.

Events use a versioned canonical serialization. Hash chaining includes previous event digest and current canonical event bytes. Corrections create new events, never rewrite prior events.

### 10.2 Signed checkpoint manifest

A checkpoint manifest includes project/run scope, latest event sequence, event-chain digest, evidence-manifest digest, timestamp, canonicalization version, signer key ID and signature.

Production requirements:
- event store and checkpoint store have separate administrative identities and mutable permission boundaries;
- signing key custody is separate from event-store administration and routine Orchestrator identity;
- public verification material is independently retained;
- key rotation, revocation, compromise response and historical verification are documented;
- checkpoint export is stored in a separately administered or offline-capable location;
- checkpoint cadence, maximum tolerated delay and sequence-gap policy are explicitly configured and approved;
- verification occurs at checkpoint creation, scheduled audit and restore/recovery;
- invalid signature, digest mismatch, missing checkpoint beyond allowed delay, revoked/unknown key or clock anomaly creates a Critical integrity finding and blocks affected runs.

Until signing scheme, key custody, checkpoint cadence, verification and restore/tamper tests are concretely selected and verified, the subsystem is DESIGN-INCOMPLETE and production is blocked. The design does not prescribe an unapproved cryptographic algorithm.

## 11. Evidence-package retention and deletion

An evidence package links raw permitted evidence or documented substitute, source registry version/metadata, manifests/checksums, calculations/formulas, LOGOS and OBSERVER artifacts, disagreements/decisions, audit events/checkpoints and final report.

Every package has a manifest of object IDs, dependency edges, retention class, source/licence basis, creation time, expiry policy and legal-hold status.

Rules:
- A dependent report/review cannot outlive the minimum retention of evidence needed to substantiate it unless an approved archival substitute is recorded.
- Before deletion/expiry, a referential-integrity check MUST prove no retained object depends on the target.
- Legal hold suspends ordinary deletion for scoped records and is audited.
- If raw payload retention is prohibited, preserve permitted metadata, official references, retrieval time, checksums where available and a reproducibility limitation.
- If evidence expires while a report must remain, ARCHIVE proposes a substitute package; ETHOS reviews disclosure; Founder approves before expiry.
- Deletion, expiry, substitute evidence and legal-hold release are explicit audit events.
- Exact retention durations remain a pre-production policy decision.

## 12. Statistical tolerance and comparability policy

SCIENCE owns methodological suitability of tolerance definitions. LOGOS implements approved rules exactly. OBSERVER independently checks prior registration and application. Tolerance definitions, precision and rounding MUST be registered and locked before calculation/comparison.

Every calculation and review references the exact tolerance policy version. A post-result change creates a new policy version and requires recalculation and re-review. A LOGOS/OBSERVER disagreement is Major and blocks the affected review; SCIENCE issues a reasoned determination. If unresolved, Founder provides policy direction but cannot override source precision or declare unsupported numerical equivalence.

Comparability checks MUST include, where relevant: indicator definition, unit, geography, population/coverage, frequency, period, base year, seasonal/calendar adjustment, currency/price basis and revision/vintage. Incompatible series are not merged into one comparison without an explicit, justified harmonization method and review.

## 13. Disagreement, severity and escalation

- CRITICAL: security, source authenticity, evidence integrity or material arithmetic/definition failure; blocks affected run.
- MAJOR: material missing evidence, methodological ambiguity or unsupported interpretation; blocks publication and affected approval.
- MINOR: limited defect not changing main result; correction or documented policy disposition required.
- NOTE: non-blocking improvement.

No majority vote or averaging of conflicting opinions. Each claim and dissent is recorded separately. SCIENCE resolves statistical-method disputes; LOGOS resolves implementation/formula issues; SENTINEL assesses security; ETHOS assesses responsible claims; OBSERVER independently verifies; unresolved material disputes remain BLOCKED and are escalated to Founder for policy/scope direction. Founder cannot waive factual or critical integrity limitations.

## 14. Failure, timeout and retry policy

- Retry only transient technical failures under bounded, policy-configured backoff.
- Do not automatically retry deterministic schema, validation, statistical or security failures.
- Missing credentials result in NEEDS_INPUT/BLOCKED, never fabricated fallback data.
- Unavailable/stale sources retain explicit stale status; they are not represented as current.
- Partial data coverage is reported; no silent fill.
- Contract mismatch rejects payload and routes to NEXUS/LOGOS.
- Security concerns stop affected tasks and escalate to SENTINEL.
- Exact timeout, retry, rate, payload and lease values require approved deployment configuration.

## 15. Implementation acceptance test catalogue

Implementation approval requires executable evidence for at least the following:

### Lifecycle and routing
1. Every allowed TaskState transition succeeds and every unlisted transition is rejected.
2. APPROVED and CANCELLED are immutable terminal states.
3. Supersession creates a new task/run relationship without rewriting historical approval.
4. RunState aggregation blocks on unresolved required tasks, gates and UNDETERMINED mandatory triggers.
5. Conditional trigger input change creates a new manifest/run path and invalidates applicability of old downstream approvals.
6. State changes are Orchestrator-only and append-audited.

### Idempotency and recovery
7. Same idempotency key/same digest returns existing operation; same key/different digest is rejected.
8. Lease expiry enters RECOVERY_REQUIRED; fencing token increments on recovery.
9. Stale worker cannot commit or execute a protected side effect.
10. Crash-point tests cover all uncertain-commit positions.
11. Unreconcilable external state becomes BLOCKED and is not replayed.

### Broker and connector security
12. Broker rejects expired, revoked, replayed, wrong-audience and scope-mismatched capabilities.
13. Cancellation/revocation races are tested for queued and in-flight requests.
14. Secret values never appear in agent payloads, logs, traces, exceptions or repository.
15. Per-connector schemas and allowlists are enforced.
16. Echoed credentials/session data and unknown fields are quarantined.
17. Oversized, deeply nested, malformed and parser-failure responses fail closed.
18. Raw evidence retention disposition and projection version are recorded.

### Blind-first and independent review
19. OBSERVER pre-lock access tests are denied and logged.
20. LOGOS output is inaccessible until OBSERVER review lock.
21. Post-lock reconciliation grants only approved references.
22. Privileged override cannot erase access history.
23. Test evidence is independently verified by SENTINEL and OBSERVER.

### Source registry, audit and evidence
24. Source registry lifecycle and approval authorities are enforced.
25. Material source change creates a new version and invalidates affected active runs.
26. Emergency suspension blocks new retrieval and records impact analysis.
27. Event hash chain and signed checkpoint verification detect tampering.
28. Restore test verifies checkpoint trust and event/evidence integrity.
29. One production admin identity cannot rewrite both event and checkpoint stores undetected.
30. Evidence dependency checks prevent premature deletion/expiry.
31. Legal hold suspends scoped deletion and is audited.

### Statistics, claims and release
32. Tolerance policy is locked before calculation and bound to output.
33. Incompatible series fail comparability checks unless approved harmonization is documented.
34. LOGOS and OBSERVER independently reproduce key quantitative claims.
35. Every material claim links to source, calculation, review and approval evidence.
36. Founder release approval is explicit, scoped and auditable.
37. No external release occurs without Founder approval.

Passing a design review does not satisfy these runtime tests. Test results must be generated by the implemented system and independently reviewed.

## 16. Deployment and production readiness gates

Before any production release:
- all Major findings from the latest Dual Review are closed or formally dispositioned with evidence and Founder decision;
- all required contracts and schemas are versioned and testable;
- Credential Broker, least-privilege and secret-redaction tests pass;
- blind-first access-control tests pass;
- source registry governance and emergency suspension are operational;
- signed audit checkpoints, independent key custody, restore and tamper-detection tests pass;
- evidence retention and legal-hold enforcement are verified;
- backup, recovery and access review procedures are documented;
- SENTINEL and OBSERVER independently verify evidence;
- Founder explicitly approves the specific release.

Until then, any prototype remains local/non-production and must display its limitations.

## 17. Open implementation decisions

These are deliberately not guessed:
- runtime language/framework and process isolation;
- persistence/queue technology and transaction semantics;
- concrete connector schemas and field allowlists;
- credential storage implementation;
- lease, heartbeat, retry, rate and payload limits;
- cryptographic signing scheme, key custody and checkpoint cadence;
- retention durations, backup and restore topology;
- agent model/tool access, licensing and cost;
- operational monitoring and incident response.

Default remains local-first, free-first, minimal dependencies and no autonomous external side effects. Any paid/cloud dependency requires a separate Founder decision with free alternatives and usage limits stated.

## 18. Decision record

- Founder authorized preparation of consolidated v1.1.4 design: **Yes**.
- V1.1.4 consolidates prior architecture and amendments into one proposed canonical specification: **Yes**.
- Dual Review 004 findings addressed in this revision: **Design responses added; closure awaits Dual Review 005**.
- Application code changed: **No**.
- Executable agent runtime implemented: **No**.
- Automated tests run: **No; this is a design specification**.
- Merge/deployment: **Not performed**.
- Founder implementation approval: **Not granted; pending Dual Review 005 and separate decision**.
