# 8. The built page with strict headers, and backups in plain files

**Context:** Before version 2, the login and the children's data are checked as a whole. The page was served by Vite's development server, which puts code in the page and therefore cannot have a strict content security policy. The accounts existed only in one Docker volume.

**Choice:**

- `start.sh` builds the page and serves it with `vite preview`, on the same address as before, so that stars in the browser are kept. Its headers are in `frontend/vite.config.ts`, and only allow files from the app itself. The browser tests use the same.
- `backup.sh` saves the database as a plain SQL file for the user of the computer, without the logins. `restore.sh` saves what is there first, and then replaces everything.
- Accounts are recognised by id and not by username, since a username can be taken again after an account is deleted.

**Consequence:** Starting the app takes a few seconds more. Code in the page, `data:` pictures and files from other sites do not work. A deleted account is still in older backups. MySQL's log of all changes is off, since it kept deleted accounts for a month.

**Rejected:** Allowing inline code in the policy, because that removes most of the protection. Encrypted backups, because a lost password would make them useless, and `.env` and the database are readable on the same computer. Automatic backups, because they would keep deleted accounts without anyone noticing.

**Revisit if:** the app is put online. `vite preview` is not made for that.
