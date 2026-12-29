# 1. React and TypeScript with Spring Boot

**Context:** The app must run in the browser on the owner's computer, cost nothing, and be built with a stack the owner chose.

**Choice:** One repository. `frontend/` is React 19, TypeScript and Vite as a web app. `backend/` is Spring Boot 4.2 targeting Java 25, the long-term support version. TypeScript stays on 6.0 because typescript-eslint does not support 7 yet (checked 2026-12-29).

**Rejected:** Native apps, because of store accounts, fees and review. A frontend without a server, which would be simpler for version 1, but the owner wants Spring Boot and MySQL, and it prepares for accounts.

**Revisit if:** running Java and MySQL locally becomes a hassle. The content could then be exported as static files.
