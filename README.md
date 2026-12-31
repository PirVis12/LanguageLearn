# தமிழ்லிங்கோ (Tamizhlingo)

An app where children aged 6-10 learn everyday Sri Lankan Tamil by reading, writing and translating words. It runs on your own computer, is free, and stores nothing about the child anywhere else. Adults can create an account, but the app works without one.

## Start

You need Docker, Java 25 or newer, and Node 24.

```sh
./scripts/start.sh        # what children see: only approved words
./scripts/start.sh --dev  # also shows words that are not approved, clearly marked
```

Then open http://127.0.0.1:5173.

## Accounts and passwords

Accounts are stored in a database on your computer. The first start creates a random password for the database in the file `.env`. Do not share that file, and do not delete it.

**If you forget the password of an account**, run `./scripts/reset-password.sh` on the computer that runs the app. It asks for a new password and logs the account out everywhere.

**If `.env` is lost**, the database cannot be opened. If you have a backup, you can bring the accounts back:

1. Delete the old database. This also deletes everything that is newer than the backup: `docker rm -f languagelearn-mysql-1 && docker volume rm languagelearn_database`
2. Run `./scripts/start.sh`, which creates a new `.env` and an empty database, and stop it with Ctrl+C
3. Run `./scripts/restore.sh` with the backup

Without a backup, do only the first two steps, and start again without the old accounts. Then also delete the data the browser has stored for the app, so that old stars do not end up with a new child.

## Backup

```sh
./scripts/backup.sh                    # saves accounts, children and stars in the folder backups
./scripts/restore.sh backups/<file>    # replaces everything with what is in the file
```

Take a backup now and then, and before you update the app. Keep a copy outside the computer, for example on a USB stick, because a backup on the same disk is lost with it.

Only restore files that you made yourself, because a file from others can contain anything.

A backup is not encrypted. It has nicknames, stars, usernames and password hashes, so keep it as safe as the computer itself. An account that is deleted in the app is still in older backups until you delete those files.

## How the data is protected

- Everything is stored on the computer that runs the app, and only that computer can open it. Nothing is sent to others.
- About a child, the app stores a nickname, an animal and stars. About an adult, it stores a username and a password hash. It also stores where the account is logged in, and when that was last used. The account page shows this in simple words, and the download has every detail.
- Passwords are stored as bcrypt hashes. After five wrong ones, each new attempt has to wait. A restart of the app starts the count again.
- The login is a random cookie that the code on the page cannot read. It ends after 30 days without use, and when the password is changed.
- Every address needs login unless it is listed as public, and an account only reaches its own children and classrooms. A test finds every address and checks this.
- A teacher sees a child only after a parent has used the code of the classroom. Then the teacher sees the nickname and the animal, and has to accept before the stars can be shown. Both can end it at any time.
- The browser refuses to load anything that does not come from the app, and other sites cannot show the app inside theirs.
- GitHub warns about known security holes in the libraries, and stops known kinds of keys from being pushed. Git ignores `.env` and the backups.

Whoever can use your user on the computer can read `.env`, the database and the backups. Use a password on the computer, and turn on disk encryption.

**Before the app is ever put online**, these must be in place. None of them are today:

- HTTPS, and login cookies that are only sent over it
- A real web server for the page instead of `vite preview`
- A limit on attempts and new accounts for each visitor, that survives a restart
- Encrypted backups that are taken automatically
- A privacy statement, and a new look at what the law says about data on children
- A new security review, and a new version of [ADR 5](docs/adr/0005-hosting.md) and [ADR 6](docs/adr/0006-accounts.md)

## More

- Add or approve words: [content/README.md](content/README.md)
- Add a new kind of exercise: make a file in `frontend/src/features/lesson/exercises/` and add it to `lessonPlan.ts`
- What we are building: [docs/SPEC.md](docs/SPEC.md)
- Check that everything works: `./scripts/check.sh`. The first time, and after an update of Playwright, get its test browsers with `cd frontend && npx playwright install chromium firefox webkit`
