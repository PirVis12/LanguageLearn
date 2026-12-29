# 2. Content files in the repository, served from MySQL

**Context:** Wrong Tamil reaching a child is the worst failure. Content changes need a history and an approval that cannot silently go stale.

**Choice:** Words, pictures and audio live as files in the repository, which is the source of truth. The backend loads them into MySQL at startup and serves them through a read-only API. Each approval stores a fingerprint of the approved content, so any later change invalidates it. Flyway manages the database schema.

**Rejected:** Editing directly in the database, because changes would have no review or history. An admin website, because it needs login and security that version 1 does not otherwise need.

**Revisit if:** someone who does not use Git needs to edit content.
