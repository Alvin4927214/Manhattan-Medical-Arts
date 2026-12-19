# Manhattan Medical Arts — Staff Compliance Training 2026

In-house training portal for Manhattan and Forest Hills staff. Modules are read in the browser. Quizzes are graded on the server. The manager dashboard uses `MMA_MANAGER_ACCESS_CODE` from the environment.

```bash
npm install
npm run dev
```

Local preview opens the manager dashboard without that code. The published app requires it. Staff progress is stored in Postgres when `DATABASE_URL` is set, and in `.pglite/` during local development.
