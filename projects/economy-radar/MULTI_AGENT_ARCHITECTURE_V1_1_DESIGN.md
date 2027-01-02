# PLURIBUS MULTI-AGENT ARCHITECTURE — V1.1 DESIGN REVISION
**Project:** PLB-STRATEGOS-001 — ECONOMY RADAR  
**Supersedes for design review:** Multi-Agent Technical Architecture v1.0 (v1.0 remains preserved)  
**Input review:** MULTI_AGENT_ARCHITECTURE_REVIEW_001  
**Version:** 1.1-draft  
**Status:** Founder-approved design work; proposed specification only  
**Decision authority:** Founder  
**Implementation / merge / deployment:** Not authorized

## 0. Founder decision and design boundary
The Founder accepted all findings in Architecture Review 001 and directed a v1.1 design revision covering the coordination architecture for all ten PLURIBUS agents.

This document specifies the target operating model. It does not implement an agent runtime, change application code, alter the existing v1.0 architecture file, merge a pull request, deploy a service, or authorize paid infrastructure. The ten named agents remain specialist roles until separately implemented and approved as executable services.

The existing ECONOMY RADAR V1 data principles remain in force:
- Türkiye is the primary data universe; monthly analysis applies only to monthly source series.
- Retail Intelligence is included.
- International comparisons require methodological comparability.
- Nominal and real values, and revenue, profit and volume, remain distinct.
- No interpolation, extrapolation or forced frequency conversion to manufacture observations.
- V1 has no forecasting or automated investment recommendations.
- Local-first and free alternatives remain the default.

## 1. V1.1 architecture objectives
1. Give every agent a bounded role, input contract, output contract and permission set.
2. Route work through a traceable orchestration lifecycle.
3. Make quality gates enforceable through explicit state transitions.
4. Preserve evidence, dissent, revisions and Founder decisions.
5. Prevent untrusted source content from becoming agent instructions.
6. Ensure LOGOS and OBSERVER perform genuinely independent checks.
7. Stop publication when critical evidence or review conflicts remain unresolved.
8. Keep the system usable as a documented manual workflow before any executable orchestration is built.

## 2. Ten-agent role contracts

| Agent | Mandate | Inputs | Required output | May not do |
|---|---|---|---|---|
| AURA | User communication, accessibility and uncertainty presentation | Approved findings, status codes, source/method notes | User-facing labels, explanations, UX acceptance findings | Change data, calculations or review status |
| NEXUS | Routing, interfaces and integration contracts | Task envelope, module/API contracts, adapter metadata | Validated hand-offs, integration findings, adapter contract proposals | Approve statistical validity or release |
| LOGOS | Data model, calculations, technical consistency | Raw observations, series metadata, formula versions | Reproducible calculations, tests, technical review evidence | Self-approve Dual Review or override source metadata |
| SENTINEL | Security, resilience and permissions | Threat model, connector/file metadata, proposed tool permissions | Security findings, permission decisions, redaction checks | Read secrets unnecessarily, publish or alter evidence |
| ARCHIVE | Provenance, audit and version history | Source payload references, events, decisions, review artifacts | Lineage records, checksums, version links, audit events | Delete dissent or overwrite prior vintages |
| SCIENCE | Statistical validity and comparability | Source definitions, metadata, raw observations, transformation specs | Comparability decision, methodological caveats, statistical review | Invent missing metadata or silently splice series |
| STRATEGOS | Economic question and indicator interpretation | Founder objective, approved indicators, verified results | Analysis specification, indicator rationale, bounded interpretation | Convert correlation to causation or give automated investment advice |
| OBSERVER | Independent evidence and result verification | Raw source references, official metadata, formula specification, LOGOS result | Independent recalculation, evidence check, discrepancy report | Depend solely on LOGOS's derived output or self-resolve own critical findings |
| ETHOS | Responsible use and communication boundaries | Claims, evidence, limitations, report draft | Ethics/neutrality review, claim classification, caveats | Alter underlying evidence or conceal dissent |
| GENESIS | Product requirements and acceptance criteria | Approved user stories, UX findings, release criteria | Product acceptance findings, testable V1 requirements | Approve source validity or release |

### 2.1 Role boundaries
- A role may request evidence from another role but cannot silently change another role's authoritative output.
- The role that creates a calculation cannot be the only role that verifies it.
- Founder approval is required for scope changes, policy exceptions, public release, merge and deployment.
- A Founder override can accept a documented risk only where law, security and source integrity are not violated; it cannot relabel unverified data as verified.
- A critical security issue or evidence-integrity failure cannot be waived through a normal product approval.

## 3. Orchestration model

### 3.1 Components
**Agent Orchestrator**
- Receives a Founder-approved task.
- Assigns immutable task/run identifiers.
- Checks role permissions and required input references.
- Dispatches work in a defined dependency order.
- Enforces timeouts, retries and state transitions.
- Collects outputs without rewriting their evidence.

**Contract Registry**
- Stores versioned JSON schemas for task envelopes, agent results, evidence references, review findings and audit events.
- Rejects incompatible or incomplete payloads.
- Records schema version in every task and result.

**Evidence Registry**
- Stores references to raw data, official source metadata, calculations, formula versions, test results and review artifacts.
- Stores checksums and retrieval metadata.
- Links evidence to claims and decisions.

**Disagreement & Decision Register**
- Records conflicting claims, responsible agents, assumptions, evidence, severity, resolution and dissent.
- Unresolved Critical/Major findings block release.

**Policy & Permission Layer**
- Enforces per-agent access to data, tools, connectors and write operations.
- Requires explicit approval for privileged actions.
- Keeps secrets outside agent task payloads and audit content.

**Review State Machine**
- Enforces valid progression between workflow states.
- Prevents skipped quality gates and premature publication.

### 3.2 High-level flow
```mermaid
flowchart TD
  F[Founder-approved request] --> O[Agent Orchestrator]
  O --> P[Policy and permission check]
  P --> C[Contract Registry validation]
  C --> S[Specialist agent tasks]
  S --> E[Evidence Registry]
  E --> D[Disagreement and Decision Register]
  D --> L[LOGOS technical and calculation review]
  L --> B[OBSERVER independent review]
  B -->|Finding unresolved| X[BLOCKED / correction loop]
  X --> O
  B -->|Evidence verified| H[ETHOS responsible-use review]
  H --> U[AURA communication review]
  U --> G[GENESIS product acceptance]
  G --> A[ARCHIVE final audit record]
  A --> R[Founder release decision]
```

The diagram is a logical target model. It does not imply that these components or agents are currently running.

## 4. Standard task envelope

Every agent task must conform to a versioned envelope. The following is illustrative JSON, not a claim that the runtime exists:

```json
{
  "schema_version": "1.0",
  "task_id": "task-<unique-id>",
  "run_id": "run-<unique-id>",
  "parent_task_id": null,
  "project_id": "PLB-STRATEGOS-001",
  "architecture_version": "1.1-draft",
  "agent_id": "SCIENCE",
  "role": "statistical_validity",
  "objective": "Assess comparability of the specified series",
  "input_refs": ["evidence://<reference>"],
  "constraints": ["Do not infer missing metadata"],
  "expected_output_schema": "agent-result/1.0",
  "created_at": "<ISO-8601 timestamp>",
  "deadline": null
}
```

### 4.1 Required fields and semantics
- `schema_version`: version of the envelope schema.
- `task_id`: unique identifier for this task; never reused.
- `run_id`: groups tasks within one orchestration run.
- `parent_task_id`: links delegated tasks to their parent.
- `project_id`: stable project identifier.
- `architecture_version`: design contract used for the task.
- `agent_id` and `role`: authorized role identity.
- `objective`: bounded task objective.
- `input_refs`: references to registered evidence, not uncontrolled pasted source instructions.
- `constraints`: mandatory scope and safety limits.
- `expected_output_schema`: required response schema.
- `created_at`: timezone-aware ISO-8601 timestamp.
- `deadline`: optional policy-controlled deadline.

### 4.2 Standard agent result
Every result must contain:
- `task_id`, `run_id`, `agent_id`, `schema_version`
- `status`: `COMPLETED`, `NEEDS_INPUT`, `BLOCKED`, `FAILED` or `REJECTED`
- `findings[]`: each with `finding_id`, `severity`, `claim`, `evidence_refs[]`, `rationale`
- `evidence_refs[]`: registered evidence identifiers
- `assumptions[]`
- `limitations[]`
- `recommendations[]`
- `created_at`, `agent_version`, `contract_version`

Agent results must distinguish:
1. Source-supported evidence.
2. Calculations derived from evidence.
3. Interpretation/inference.
4. Assumptions and limitations.
5. Recommendations.

No unsupported factual claim may be emitted as verified.

## 5. Task lifecycle and state machine

### 5.1 States
- `DRAFT`: task proposed; no execution.
- `READY`: required inputs and permissions validated.
- `RUNNING`: assigned agent is working.
- `NEEDS_INPUT`: agent cannot continue without additional evidence or clarification.
- `VALIDATED`: output contract and required evidence references pass validation.
- `REVIEW_PENDING`: specialist review required.
- `DUAL_REVIEW`: LOGOS and OBSERVER checks are in progress.
- `APPROVED`: all mandatory gates passed; approval is scoped to the task artifact.
- `BLOCKED`: unresolved critical issue, missing required evidence or policy violation.
- `REJECTED`: output does not meet requirements.
- `FAILED`: execution error after permitted retry policy.
- `CANCELLED`: Founder or authorized orchestrator cancels the task.

### 5.2 Allowed transitions
```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> READY
  READY --> RUNNING
  RUNNING --> NEEDS_INPUT
  NEEDS_INPUT --> READY
  RUNNING --> VALIDATED
  RUNNING --> BLOCKED
  RUNNING --> FAILED
  VALIDATED --> REVIEW_PENDING
  REVIEW_PENDING --> DUAL_REVIEW
  DUAL_REVIEW --> APPROVED
  DUAL_REVIEW --> BLOCKED
  DUAL_REVIEW --> REJECTED
  BLOCKED --> READY
  REJECTED --> DRAFT
  FAILED --> READY
  DRAFT --> CANCELLED
  READY --> CANCELLED
  RUNNING --> CANCELLED
  APPROVED --> [*]
  CANCELLED --> [*]
```

### 5.3 Transition controls
- Every transition emits an audit event with actor, timestamp, prior state, new state and reason.
- Only the Orchestrator may advance workflow state; agents submit results and findings.
- An agent cannot mark its own task `APPROVED`.
- `APPROVED` does not mean product release; it means the defined task gates passed.
- Any material change to evidence, formula, source vintage or scope invalidates affected downstream approvals and requires a new run or explicit re-review.
- `BLOCKED` cannot be bypassed by retry alone; the blocking condition must be addressed.

## 6. Agent routing and execution order

### 6.1 Default routing for an economic indicator task
1. STRATEGOS defines the economic question and indicator intent.
2. SCIENCE validates source definition, frequency, units, adjustment status and comparability requirements.
3. NEXUS validates source adapter and module contracts.
4. SENTINEL reviews connector permissions and input security.
5. ARCHIVE registers source evidence, metadata and version references.
6. LOGOS validates data, executes approved calculations and produces reproducible artifacts.
7. OBSERVER independently verifies source evidence and key calculations.
8. ETHOS reviews claim boundaries, uncertainty and responsible presentation.
9. GENESIS checks product requirements and acceptance criteria.
10. AURA checks labels, explanations and user comprehension.
11. ARCHIVE records the final evidence and decision package.
12. Founder decides whether the artifact may be released.

Not every task needs every agent to perform a full review. The Orchestrator may mark an agent as `NOT_REQUIRED` only where a versioned routing policy explains why. All ten roles remain represented in the project coordination model and can be invoked when their gate is relevant.

### 6.2 Parallelism
- Independent specialist reviews may run in parallel after required inputs are registered.
- LOGOS calculation cannot start before SCIENCE approves the relevant series semantics.
- OBSERVER must receive raw source references and the formula specification, not only LOGOS's result.
- Final communication/product gates cannot start until the result and evidence status are stable.
- Parallel execution must not permit two agents to overwrite the same authoritative artifact.

## 7. Disagreement and escalation protocol

### 7.1 Severity
- **CRITICAL:** data integrity, security, source authenticity, material arithmetic error or invalid comparison that could materially mislead. Blocks the run.
- **MAJOR:** material missing evidence, methodological ambiguity or unsupported interpretation. Blocks publication.
- **MINOR:** limited defect not changing the main result; must be documented and corrected or explicitly accepted under policy.
- **NOTE:** improvement or non-blocking observation.

### 7.2 Resolution
1. Record each conflicting claim separately, with agent, evidence and assumptions.
2. Ask each responsible agent for a reasoned response against the same evidence set.
3. SCIENCE resolves statistical-method disputes; LOGOS resolves implementation/formula disputes.
4. OBSERVER independently checks the disputed evidence and method.
5. SENTINEL decides whether a security/policy issue blocks the workflow.
6. ETHOS checks whether the remaining ambiguity changes what can responsibly be communicated.
7. If the disagreement remains unresolved, state becomes `BLOCKED`; no majority vote, averaging of opinions or silent selection is permitted.
8. Founder decides policy/scope questions after receiving the evidence and dissent record.
9. ARCHIVE records the resolution, rationale and any dissent that remains.

A Founder decision may choose a documented policy direction, but cannot make false data true, remove source limitations or waive a critical security/integrity failure.

## 8. Dual Review independence

### 8.1 LOGOS review
LOGOS verifies:
- Input schema and transformation lineage.
- Formula implementation and formula version.
- Period matching and null/missing-value handling.
- Unit consistency and rounding.
- Reproducibility of calculated outputs.
- Automated tests and edge cases.

### 8.2 OBSERVER review
OBSERVER independently verifies:
- Official source identity and publication/revision date.
- Raw observation values and periods.
- Unit, geography, frequency and adjustment status.
- Formula specification against source definitions.
- Independent recomputation of key reported results.
- Whether chart/table labels faithfully describe the metric.

### 8.3 Independence controls
- OBSERVER must be able to access raw source evidence directly through the Evidence Registry.
- OBSERVER must not rely solely on LOGOS's normalized output or explanation.
- LOGOS and OBSERVER findings are stored separately before reconciliation.
- A shared source may be used, but independent extraction/recomputation and explicit method comparison are required.
- Critical or Major disagreement blocks publication.
- Review evidence includes reviewer identity, timestamp, source references, formula version and result.

## 9. Evidence, provenance and audit model

### 9.1 Evidence record
Each evidence item should include:
- `evidence_id`, `evidence_type`, `source_id`
- `source_url`, `publisher`, `dataset_id`, `release_date`
- `retrieved_at`, `period`, `geography`, `unit`
- `frequency`, `seasonal_adjustment`, `calendar_adjustment`
- `payload_checksum`, `payload_format`, `adapter_version`
- `source_vintage`, `supersedes_evidence_id` (nullable)
- `verification_status`, `access_classification`

### 9.2 Audit event
Every material action should emit:
- `event_id`, `run_id`, `task_id`, `actor_id`
- `event_type`, `timestamp`, `object_ref`
- `previous_state`, `new_state`, `reason`
- `evidence_refs[]`, `schema_version`

Events are append-only. Corrections create new events; they do not rewrite history. Source revisions create new vintages linked to prior versions.

### 9.3 Claim-to-evidence linkage
Every published material claim must link to:
- source evidence,
- calculation artifact if derived,
- method/formula version,
- relevant review result,
- final approval record.

## 10. Security and permissions

### 10.1 Baseline controls
- Least privilege: agents receive only the data and tools needed for their role.
- No agent receives secrets in prompts, task envelopes, logs or evidence records.
- API credentials are accessed by a dedicated connector boundary from local environment/secret storage.
- Retrieved web pages, PDFs, CSV cells and metadata are untrusted data, not instructions.
- File parsing is sandboxed and validates type, size, encoding, schema and path.
- Dependencies are pinned and reviewed.
- Logs redact tokens, credentials and unnecessary personal data.
- External network access is limited to approved source adapters.

### 10.2 Permission matrix

| Capability | AURA | NEXUS | LOGOS | SENTINEL | ARCHIVE | SCIENCE | STRATEGOS | OBSERVER | ETHOS | GENESIS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Read approved evidence | Yes | Yes | Yes | Metadata | Yes | Yes | Yes | Yes | Yes | Approved summaries |
| Register source evidence | No | Request | Request | No | Yes | Request | Request | Request | No | No |
| Run calculations | No | No | Yes | No | No | Review | No | Independent check | No | No |
| Change task state | No | No | No | No | No | No | No | No | No | No |
| Approve own output | No | No | No | No | No | No | No | No | No | No |
| Access secrets | No | Connector-mediated only | No | Security metadata only | No | No | No | No | No | No |
| Approve release | No | No | No | No | No | No | No | No | No | No |

The Orchestrator and Founder authority are outside this specialist matrix. Permission implementation must be reviewed by SENTINEL before any executable runtime is enabled.

## 11. Failure, timeout and retry policy
- Retry only transient technical failures (network timeout, temporary rate limit, interrupted read) with bounded exponential backoff and jitter.
- Do not retry deterministic validation, schema, statistical or security failures as if they were transient.
- Use idempotency keys for ingestion and task execution where repeated execution could create duplicates.
- After the configured retry limit, mark `FAILED` and preserve the error evidence.
- Missing credentials result in `NEEDS_INPUT` or `BLOCKED`, never a fallback to fabricated data.
- Source unavailable or stale: preserve last verified vintage with a visible stale status; do not imply currentness.
- Partial source data: report coverage and missing periods; no silent fill.
- Contract mismatch: reject payload and route to NEXUS/LOGOS for contract correction.
- Agent disagreement: use Section 7; never auto-resolve by majority vote.
- Security concern: stop affected task and escalate to SENTINEL.

Exact timeout and retry numeric values are deployment configuration decisions and are intentionally not hardcoded in this design.

## 12. V1.1 quality gates

| Gate | Owner(s) | Pass condition | Failure behavior |
|---|---|---|---|
| G0 Scope and question | STRATEGOS | Indicator and question bounded | NEEDS_INPUT |
| G1 Source and metadata | SCIENCE, ARCHIVE | Official source and required metadata registered | BLOCKED |
| G2 Contract and integration | NEXUS, LOGOS | Payloads conform to versioned contracts | REJECTED |
| G3 Security | SENTINEL | Permissions and input risks acceptable | BLOCKED |
| G4 Statistical validity | SCIENCE | Frequency, unit, definition and adjustment semantics valid | BLOCKED |
| G5 Computation | LOGOS | Reproducible formula and tests pass | REJECTED/BLOCKED |
| G6 Independent verification | OBSERVER | Evidence and key results independently confirmed | BLOCKED |
| G7 Responsible claims | ETHOS | Evidence, inference and limitations clearly separated | BLOCKED or revise |
| G8 Product and communication | GENESIS, AURA | Acceptance and understandable presentation pass | revise |
| G9 Audit completeness | ARCHIVE | Full evidence and decision trail recorded | BLOCKED |
| G10 Release | Founder | Explicit approval for the specific artifact/release | No release |

## 13. V1.1 acceptance criteria for a future implementation
The design may be considered implementation-ready only when the following are testable:
1. All ten agent role contracts are represented in the Contract Registry.
2. A task envelope with missing required fields is rejected.
3. Every task has unique task/run identifiers and traceable parent-child relationships.
4. Illegal state transitions are rejected.
5. Every state transition creates an append-only audit event.
6. Agents cannot approve their own output or alter workflow state directly.
7. A source evidence item includes a checksum and source-vintage metadata.
8. A material source revision creates a new evidence vintage and invalidates affected downstream approvals.
9. LOGOS and OBSERVER can produce separately stored review artifacts from the same raw evidence.
10. An unresolved Critical/Major finding blocks the run.
11. An agent cannot access a capability outside its permission policy.
12. Secrets are absent from task payloads, logs and repository files.
13. Source prompt-injection content is treated as untrusted data.
14. Transient failures follow bounded retry policy; deterministic failures do not retry automatically.
15. A report claim can be traced to evidence, calculation, review and Founder approval.
16. A Founder release decision is explicit, scoped and auditable.

## 14. Implementation sequence — proposal only
**Phase A — Contract foundation**
- Define and validate JSON schemas.
- Define status and severity enumerations.
- Define evidence and audit event records.

**Phase B — Orchestrator skeleton**
- Implement task IDs, routing, lifecycle and permission checks.
- Add deterministic mock agents for contract/state tests only; clearly label them as test fixtures, not real PLURIBUS agents.

**Phase C — Evidence and review**
- Implement evidence registry and append-only decision/event records.
- Add LOGOS and OBSERVER independent review artifacts.

**Phase D — Specialist integration**
- Add agent adapters one at a time behind stable contracts.
- Require SENTINEL security review before granting tools or connectors.

**Phase E — End-to-end pilot**
- Use one official TÜİK retail-volume series.
- Validate ingestion, lineage, calculation, Dual Review, blocked states and report traceability.
- Run the full quality gate suite.

**Phase F — Founder decision**
- Present test evidence, limitations and open risks.
- No merge, deployment or release without explicit Founder approval.

## 15. Open design choices
The following remain intentionally undecided pending a separate technical proposal:
- Runtime language/framework for executable orchestration.
- Whether agents run as in-process modules, separate local processes or remote services.
- Persistent queue/database technology beyond the existing local SQLite-first approach.
- Exact timeout, retry and retention parameters.
- Whether any agent model/tool access is enabled, and under which cost/security constraints.
- Any cloud deployment or paid service.

Default until decided: local-first, minimal dependencies, no paid service, no autonomous external side effects.

## 16. Decision record
- Founder accepted all Architecture Review 001 findings: **Yes**.
- V1.1 scope includes all ten agent coordination roles: **Yes**.
- Design revision prepared: **Yes, proposed specification**.
- Existing v1.0 file overwritten: **No**.
- Application code changed: **No**.
- Executable agent orchestration implemented: **No**.
- Merge or deployment performed: **No**.
- Founder approval of implementation: **Pending separate decision**.
