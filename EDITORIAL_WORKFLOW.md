# PLURIBUS Journal — Editorial Workflow

This repository is the editorial source of truth for the first, zero-cost publishing workflow.

## Status model
1. **Draft** — an author is preparing the article. It is not public.
2. **Fact check** — factual claims, dates, figures and quotations are checked against primary or authoritative sources.
3. **Editorial review** — structure, clarity, balance, language and sourcing are reviewed by an editor.
4. **Approved** — the editor has explicitly approved the exact revision proposed for publication.
5. **Published** — the approved change is merged into the production branch and included in the public article index.

A draft must never become public merely because a file exists in the repository. Publication requires a reviewed pull request and an explicit merge decision by the editor-in-chief.

## Author workflow
1. Create a branch from the current default branch.
2. Copy content/templates/article-template.md into content/drafts/ and give it a stable kebab-case filename.
3. Complete the metadata and article in Turkish and/or English. Mark unsupported language fields clearly as pending rather than machine-translating silently.
4. Attach source URLs and access dates. Prefer original research, official datasets, primary documents and direct statements.
5. Open a pull request using the editorial review checklist.
6. Address review comments. Do not mark a claim verified unless the cited source directly supports it.
7. The editor-in-chief makes the final approval and merge decision.

## Evidence and claims
- Separate established findings, interpretations, hypotheses and speculation.
- Attribute quotations and provide enough bibliographic detail to identify the source.
- For numerical claims, state the unit, period, geography and methodology where relevant.
- Disclose material uncertainty, conflicting evidence and limitations.
- Never invent authors, citations, dates, quotations, statistics or research findings.
- AI assistance does not count as source verification or editorial approval.

## Publishing rule
The current public article list is maintained in lib/journal.ts. A draft is not public until an editor has reviewed it, its metadata and source list have been checked, and its approved entry is deliberately added with status: "published". Do not add draft content to the public list.

## Scope and security
This workflow uses GitHub branches and pull requests instead of a paid CMS or a custom login system. It is an editorial workflow, **not a private admin panel**: repository access is governed by GitHub permissions. Never put passwords, API keys, private notes or personal data in article files or browser code.
