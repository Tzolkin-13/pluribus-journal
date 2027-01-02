# PLURIBUS Journal Library V2
## Functional Verification & Knowledge Expansion

**Status:** Proposed implementation plan  
**Target branch:** `feature/library-v2-functional-verification`  
**Base:** `main`  
**Governance:** Founder / Editor-in-Chief retains final authority. No production promotion or public publication is implied by this plan.

## 1. Objective

Turn the existing Library foundation into a reliable, verifiable internal knowledge workspace. V2 prioritizes correctness, data integrity, safe administration, and a clear path from a stored record to a reviewed knowledge asset. It must extend the existing architecture rather than replace it.

## 2. Verified baseline and known gaps

The repository currently contains:
- Five development domains and eight public Journal collections.
- A JSON catalog and reusable record / experiment templates.
- An authenticated Library workspace with search, status and domain filters, record creation, and status transitions.
- GitHub-backed catalog and Markdown record writes.
- Admin session hardening, same-origin checks, distributed login throttling, security tests, dependency audit, and CI quality workflow.

The following gaps are visible in the current implementation and must be addressed before calling the Library production-ready:

1. **Branch targeting is hard-coded.** Both Library API routes read and write `feature/journal-library-foundation`, even though the Library foundation has since been merged into `main`. The canonical data branch must be explicit, configurable, and consistent across reads, writes, links, and deployment environments.
2. **Record detail is incomplete.** The workspace links directly to GitHub Markdown; there is no first-class authenticated record detail / review experience.
3. **Write concurrency needs end-to-end validation.** Non-fast-forward conflicts are mapped safely, but live concurrent GitHub writes have not been demonstrated.
4. **Authentication availability needs environment verification.** Distributed login throttling intentionally fails closed when Redis credentials or trusted client IP are unavailable. Preview configuration and the login flow need a documented check.
5. **Evidence and review metadata are not yet operationally enforced.** The catalog defines evidence labels and lifecycle transitions, but V2 must validate required record fields and prevent misleading status / approval semantics.
6. **Search and localization need stronger coverage.** Turkish case folding, diacritics, bilingual titles, empty states, and larger catalogs need tests.
7. **Quality status must be evidence-based.** CI passing, Preview verification, Production deployment, and human publication approval must be reported as separate states.

## 3. V2 workstreams

### V2.1 — Data source and branch integrity
- Introduce one server-side canonical Library ref configuration.
- Default development and Preview to a non-production branch; Production must use an explicitly configured ref.
- Remove duplicated hard-coded branch constants from API routes.
- Ensure catalog reads, record reads, writes, and GitHub links use the same ref.
- Validate that a configured ref exists and return safe, actionable errors.
- Preserve optimistic concurrency: reject stale writes and ask the editor to reload; never force-push.

**Acceptance:** automated tests prove that the selected ref is used consistently and a stale concurrent write cannot silently overwrite newer data.

### V2.2 — Record detail and review workspace
- Add an authenticated record detail view.
- Show identity, domain, collection, type, status, evidence label, owner, dates, summary, full Markdown content, sources, limitations, related records, and revision history where available.
- Distinguish internal workflow status from evidence strength and publication approval.
- Add explicit review checklist fields without granting AI or application code final publication authority.
- Keep public publication outside the scope of automated status changes.

**Acceptance:** an editor can open a record from the catalog, inspect its full content and provenance, and understand what is missing before review.

### V2.3 — Record schema and lifecycle validation
- Define a versioned schema for catalog records.
- Validate stable IDs, allowed domains, record types, statuses, dates, paths, evidence labels, and required metadata on both read and write.
- Prevent duplicate IDs and paths.
- Validate allowed lifecycle transitions on the server.
- Record status changes and review decisions in a durable revision trail.
- Make approval scope explicit; `approved` must not automatically mean `published`.

**Acceptance:** invalid, duplicate, or disallowed records are rejected with deterministic tests and safe messages.

### V2.4 — Search, navigation, and localization
- Normalize Turkish and English search terms consistently.
- Search IDs, titles, summaries, keywords, and selected metadata.
- Add useful filters for record type, evidence label, status, and domain.
- Improve pagination or incremental loading for larger catalogs.
- Ensure accessible labels, keyboard navigation, and clear empty / error states.

**Acceptance:** test cases cover Turkish dotted/dotless I, diacritics, bilingual records, filters, and no-result behavior.

### V2.5 — Security and operational verification
- Resolve the open admin-login 503 diagnostic work.
- Document Preview-only Redis setup and trusted edge IP requirements.
- Verify login, session expiry, password rotation, logout, same-origin enforcement, and rate-limit behavior.
- Add tests for API authorization, input validation, catalog parsing, ref configuration, and concurrent writes.
- Keep secrets out of logs and repository files.
- Retain free-tier / cost limitations in operational documentation.

**Acceptance:** a Preview verification report records each test as pass, fail, blocked, or not run. No untested behavior is described as complete.

### V2.6 — Knowledge expansion
- Add structured templates and catalog examples for Knowledge, Experiment, Capability, Technical Project, Dataset, and Editorial Asset records.
- Add cross-record links using stable IDs.
- Add source provenance, claim-to-source mapping, methods, assumptions, uncertainty, limitations, and negative results as first-class metadata.
- Keep the initial Invisible Universe dossier in its current review state until evidence and editorial checks are complete.

**Acceptance:** one representative record of each supported type can be created, indexed, opened, and validated without weakening evidence or publication safeguards.

## 4. Delivery sequence

| Stage | Deliverable | Gate |
|---|---|---|
| 0 | Baseline tests and environment inventory | No code changes until current behavior is recorded |
| 1 | Canonical ref + data integrity | Tests pass; no hard-coded legacy branch |
| 2 | Record detail and review UI | Authenticated end-to-end Preview check |
| 3 | Schema, lifecycle, revision trail | Invalid transitions and concurrent writes rejected |
| 4 | Search, filters, localization, accessibility | Automated test suite passes |
| 5 | Knowledge templates and pilot records | Dual Review of representative records |
| 6 | Preview verification report | Human review before any Production promotion |

## 5. Dual Review and quality gates

Every material V2 change receives:
- **Review A — Engineering:** correctness, security, maintainability, tests, and operational behavior.
- **Review B — Product / Knowledge Governance:** usability, traceability, evidence integrity, uncertainty, and human authority.

A change is not accepted merely because it builds. The record must identify what was implemented, what was tested, what remains blocked, and the evidence supporting each claim.

## 6. Out of scope

- No automatic public publishing.
- No automatic final editorial approval.
- No Production deployment or environment-secret changes as part of this planning change.
- No paid infrastructure requirement. Prefer free/open-source options and disclose service quotas or limits.
- No broad redesign that discards the existing Library foundation.

## 7. Immediate implementation order

1. Audit all references to the legacy feature branch and establish the canonical ref contract.
2. Add tests for ref selection, authorization, lifecycle transitions, and write conflicts.
3. Implement the record detail route and review view.
4. Complete Preview-only admin login verification and close the 503 diagnostic gap.
5. Expand structured record metadata and knowledge templates.

## 8. Definition of done

V2 is complete only when:
- The application reads and writes the intended Library ref consistently.
- Editors can search, filter, create, open, and review records.
- Server-side validation protects IDs, metadata, and lifecycle transitions.
- Concurrent writes cannot silently lose data.
- Turkish / English search and accessibility checks pass.
- Security, test, typecheck, lint, dependency audit, and production build gates pass.
- Preview behavior is verified and documented.
- Production promotion and public publication remain explicit human decisions.


## 9. Implementation update — 2027-01-02

The first implementation slice is now present on `feature/library-v2-functional-verification`:

- Added `lib/library-config.ts` as the single source for Library Git ref selection and safe GitHub contents URLs.
- Library API routes now use `LIBRARY_GITHUB_REF`; the safe default is `main`. Preview environments can explicitly select a non-production ref through that environment variable.
- Added authenticated record-detail API retrieval with catalog membership and repository-path validation.
- Added an internal record detail page and routed catalog records to it instead of linking every record directly to a legacy feature branch.
- Added focused tests for ref validation, URL construction, and record-path boundaries.
- Added detail-page layout styles.

### Environment contract

- `LIBRARY_GITHUB_REF` is optional and defaults to `main`.
- Set it to a dedicated non-production branch in Preview if Preview must isolate writes.
- Do not use a feature branch as the Production ref.
- Existing `GITHUB_CONTENTS_TOKEN`, admin password, session secret, and Redis settings remain deployment-managed secrets; this change does not create or modify them.

### Verification state

These changes are committed to the feature branch, but they are **not yet verified by a completed CI run or live Preview test**. Do not call the work production-ready until GitHub Actions passes and the Preview checklist is completed. The implementation remains subject to Dual Review and human approval.


### CI observations and current blockers

- The first Library Quality Gate run completed dependency installation and `npm audit --audit-level=high` with **zero reported vulnerabilities**.
- Its automated tests reported 13/14 passing. The single failure was a test that expected a whitespace-padded ref to be rejected, while the implementation intentionally trims environment values. The test was corrected to assert the documented normalization behavior.
- A separate Verify Journal workflow completed lint and production build successfully on the preceding PR revision.
- The corrected Library Quality Gate has not yet produced a new run result for the latest branch revision; therefore the full gate remains **unverified**.
- Vercel currently reports no project linked to `Tzolkin-13/pluribus-journal`, so there is no Preview deployment available for end-to-end UI verification.

Do not merge or describe V2 as production-ready until the latest full test, typecheck, lint, audit, and build results are green and a Preview environment is available for the operational checks.
