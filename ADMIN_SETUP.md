# Editorial admin setup

The admin workspace is available at /admin after deployment. It is a private draft-entry tool, not a public publishing switch.

## Required Vercel environment variables

Set these for Production (and Preview only if you intentionally want an admin panel there):

- JOURNAL_ADMIN_PASSWORD — a unique password with at least 16 characters.
- JOURNAL_SESSION_SECRET — a random secret with at least 32 characters. Generate one locally with: `openssl rand -base64 48`.
- GITHUB_CONTENTS_TOKEN — a GitHub fine-grained personal access token limited to this repository, with Contents: Read and write permission.

Create the GitHub token for Tzolkin-13/pluribus-journal only. Do not use a classic token with broad repository access if a fine-grained token is available. Never commit real values to the repository, paste them into chat, or expose them with a NEXT_PUBLIC_ prefix.

After adding or changing environment variables, redeploy the project.

## What the panel can do

- Authenticate an editor with a server-validated password and an HTTP-only, Secure-in-production, SameSite=Strict signed session cookie.
- List JSON drafts from content/drafts.
- Create bilingual Turkish/English JSON drafts in content/drafts.

The GitHub token is read only by server route handlers. It is never sent to browser code. Drafts are not read by the public article loader.

## What the panel cannot do

- It cannot publish an article or change a draft to published.
- It does not replace GitHub repository permissions or pull-request review.
- It is a single-password editor gate, not multi-user identity management or an audit-grade CMS.

Publication remains a separate human-controlled review and merge process described in EDITORIAL_WORKFLOW.md.

## Operational note

The editor password and session secret must be kept private. If either is exposed, rotate it in Vercel immediately. Rotate the GitHub token if it is exposed.
