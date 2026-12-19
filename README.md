# Manhattan Medical Arts — Staff Compliance Training 2026

The portal lives in `mma-training`. Staff open it with the shared access password (`MMA_TRAINING_STAFF_ACCESS_PASSWORD`), then sign in with first name, last name, and work email. The manager dashboard uses `MMA_TRAINING_MANAGER_ACCESS_CODE`.

```bash
cd mma-training
npm install
npm run dev
```

Quizzes are graded on the server. Progress is stored in Postgres when `DATABASE_URL` is set, and in `.pglite/` during local development. The portal stays locked until the staff access password is configured.
