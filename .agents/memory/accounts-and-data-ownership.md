---
name: Accounts and data ownership
description: Why personal data is scoped per user and what happens to rows with no owner
---
The owner (Josh) wants the app open to the public, with each person's data private ("don't share my stuff"). On 2026-12-13 he asked for his pre-account data to be deleted rather than kept.

**Why:** the repo is public on GitHub and strangers can sign up on the live site. Dev and production databases are separate copies.

**How to apply:**
- Any new table holding user data needs a user id column and storage methods that filter by it; any server-side cache of user-derived results must include the user id in its key.
- Rows with no owner are deleted at server startup. Never insert user data without a user id, or it will be wiped on the next restart.
