---
name: Accounts and data ownership
description: Why personal data is scoped per user and how legacy data gets its owner
---
The owner (Josh) asked that people sign up with their own passwords and never see his data ("don't share my stuff").

**Why:** the repo is public on GitHub and the app may be used by others.

**How to apply:** any new table holding user data needs a `user_id` column and storage methods that filter by it; any server-side cache of user-derived results must include the user id in its key. Pre-account data (user_id NULL) is claimed by the first signup, so in dev never sign up a test account first without reverting the claim afterwards.
