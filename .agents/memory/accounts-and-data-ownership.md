---
name: Accounts and data ownership
description: Why personal data is scoped per user and how pre-account data gets an owner
---
The owner (Josh) wants the app open to the public, with each person's data private ("don't share my stuff").

**Why:** the repo is public on GitHub and strangers can sign up on the live site. Dev and production databases are separate copies, each holding Josh's pre-account data with no owner.

**How to apply:**
- Any new table holding user data needs a user id column and storage methods that filter by it; any server-side cache of user-derived results must include the user id in its key.
- Never auto-assign unowned data to "the first signup": on the live site that could be a stranger. Claiming requires the LEGACY_CLAIM_CODE secret.
- If you test claiming in dev, revert the claim afterwards so the data stays unowned.
