# Commands
- Everything: `./scripts/check.sh` (needs Docker)
- One backend test: `cd backend && ./mvnw test -Dtest=ContentFilesTest`
- One frontend test: `cd frontend && npx vitest run src/features/lesson/lessonSteps.test.ts`
- Browser tests: build the backend, then `./scripts/e2e.sh`, which builds the page itself
- Start the app: `./scripts/start.sh`, or with `--dev` to see unapproved words
- Fix formatting: `cd backend && ./mvnw spotless:apply`, `cd frontend && npm run format`

# Decisions that are not visible in the code
- New features copy the pattern in `backend/src/main/java/com/languagelearn/lesson` and `frontend/src/features/lesson`
- Never write to `content/approvals.json` or run `approve.sh` for the user, because only a person who knows Tamil can approve what children learn
- In Latin spelling, ழ is written `zh`, as the owner decided
- Tamil you write is a draft. Say so, and never describe it as correct
- A new kind of exercise is a file in `frontend/src/features/lesson/exercises/` plus a line in `lessonPlan.ts`. If it needs a change in `LessonPage` or `lessonSteps`, extend the `Exercise` type instead of adding a special case
- A new map, such as one for listening, starts with its id in `frontend/src/shared/track.ts`. The type checker shows what else it needs
- Tests use made-up words instead of Tamil, so nobody mistakes them for checked content
- Everything must be free with no risk of a bill: no paid services, and no free tiers that need a payment card
- Nothing about the child leaves the computer that runs the app: no analytics or requests to other sites. Accounts are optional, for adults only, and store as little as possible (ADR 6)
- New data about an account or a child also goes in `AccountData` and in `StoredData.tsx`, because the adult is promised to see everything that is stored

# Gotchas
- The database volume holds accounts and exists nowhere else. Never delete it, and never run `docker compose down -v` on the project `languagelearn`
- The database can hold unapproved words from development mode. `ContentImporter` must finish before the web server starts
- The page has a strict content security policy: no inline code, no `data:` pictures, nothing from other sites. `npm run dev` does not have it, so check with `./scripts/start.sh` or the browser tests
- A new address in the API must be listed in `EveryAddressTest`
- An address in the API needs login until it is listed as public in `SecurityConfig`
- TypeScript stays on 6.0 until typescript-eslint supports 7
- `ContentFiles.fingerprint` and `frontend/e2e/createContent.ts` must calculate the same fingerprint. Changing it removes every approval

What we are building: `docs/SPEC.md`. Why it is built this way: `docs/adr/`. How it looks: `docs/DESIGN.md`.
