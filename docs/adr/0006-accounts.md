# 6. Optional accounts for adults, stored on the computer that runs the app

**Status:** Approved by the owner 2026-12-30. Replaces [ADR 3](0003-progress-on-device.md).

**Context:** Stars kept only in the browser are lost when browser data is cleared, and children who share a browser share their stars. Fixing that means storing something about children on the server, and then nobody else may read or change it.

**Choice:**

- An account is optional and belongs to an adult. Without one, the app works as before and keeps everything in the browser.
- An account has a username and a password. The app asks for no email address or real name. Later a child on the account can have a nickname, an animal and stars, and nothing more.
- Everything is stored in MySQL on the computer that runs the app. Nothing is sent to anyone else, and [ADR 5](0005-hosting.md) still applies.
- Spring Security handles login. Passwords are stored as bcrypt hashes, are at least 12 characters, and at most 72 bytes because bcrypt ignores the rest.
- The browser holds only a random session cookie that JavaScript cannot read. Sessions are stored in MySQL with Spring Session, so a restart of the app does not log anyone out. A session ends after 30 days without use. It also belongs to one account id and one password, which is checked on every request, so that it never works after a new password or for somebody who takes the username of a deleted account.
- After five wrong passwords for a username, the next attempts have to wait, longer each time. This applies to usernames that do not exist too, so the wait does not reveal which ones do.
- Every address in the API needs login unless it is on a short list of public ones.
- MySQL gets a permanent volume. `start.sh` creates a random database password in `.env` the first time.

**Consequence:** The database is no longer only a copy of the content folder, so deleting its volume deletes the accounts. If `.env` is lost, the database cannot be opened with a new password. A forgotten account password cannot be reset by email, so `scripts/reset-password.sh` replaces it. Whoever can read `.env` can use that script, but they can already read the database. Creating an account shows whether a username is taken.

**Rejected:** Login with Google or others, because it sends data to them. Tokens in browser storage, because any script on the page could read them. Sessions in memory, because every restart would log everyone out. Argon2, because it needs one more library and bcrypt is good enough here.

**Revisit if:** the app is put online. It then needs HTTPS and a new look at all of this.
