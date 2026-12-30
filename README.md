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

**If `.env` is lost**, the accounts cannot be opened. If you have no copy, start again without the old accounts. This deletes all of them: `docker rm -f languagelearn-mysql-1 && docker volume rm languagelearn_database`.

## More

- Add or approve words: [content/README.md](content/README.md)
- Add a new kind of exercise: make a file in `frontend/src/features/lesson/exercises/` and add it to `lessonPlan.ts`
- What we are building: [docs/SPEC.md](docs/SPEC.md)
- Check that everything works: `./scripts/check.sh`. The first time, and after an update of Playwright, get its test browsers with `cd frontend && npx playwright install chromium firefox webkit`
