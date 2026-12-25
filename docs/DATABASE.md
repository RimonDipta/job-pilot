# Database safety and migrations

Create a **new Neon project** named JobPilot and a development branch. Select the intended database and role in its connection dialog. Set `DATABASE_URL` from the pooled connection and `DIRECT_URL` from the unpooled connection for that same branch, role and database. Require TLS. Verify project ID, branch and host against Neon before any migration; never reuse an unknown connection string.

The Phase 1 schema and its offline-generated initial migration are described in [Career operations](CAREER.md). Client generation (`corepack pnpm generate`) is local. Do not run db push, reset or migrations during bootstrap. For the first approved model, use a disposable development branch and separate shadow database if needed. From the root use `corepack pnpm exec prisma migrate dev --create-only --schema packages/database/prisma/schema.prisma`, review the SQL, test on the disposable branch and commit the migration. Apply reviewed migrations using `migrate deploy` with the same schema option only after target verification and backup.

Design future tables around explicit owner IDs, per-owner uniqueness and authorization on every query. Distinguish verified facts from AI suggestions; store document versions, stage history and workflow idempotency keys. Define retention and account deletion before ingesting CVs.
