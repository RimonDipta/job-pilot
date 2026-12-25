# Local setup

Use Node 22.12+ and Corepack. In the repository root run:

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm generate
corepack pnpm env:check --example
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm build
```

Enable pnpm on PATH (`corepack enable pnpm`) for Turbo subprocesses. Run `corepack pnpm dev` or filter to `@jobpilot/web` or `@jobpilot/worker`. The web app listens on localhost:3000 and the worker defaults to port 3101. Use Inngest's local dev server with `http://localhost:3101/api/inngest` when adding the first workflow. Phase 1 PDF export and tests require Chromium on the web/test host. Install with `corepack pnpm --filter @jobpilot/worker exec playwright install chromium`.

`.env.example` contains intentionally unusable values. `env:check --example` tests shapes, not connectivity. For a full local configuration copy it to `.env`, replace values, and run `corepack pnpm env:check`. Standalone processes and Prisma need variables exported in their process environments; Next also reads `apps/web/.env.local`. Do not assume a root `.env` is automatically shared by all workspaces. In production inject secrets separately per service. Never prefix secrets with `NEXT_PUBLIC_`. Rotate any previously exposed key at its provider.

Enable services separately: provision a dedicated Neon project; generate a random Auth.js secret; provision fresh AI credentials with a spending cap; create a Google Cloud OAuth client and enable Sheets only when implementing consent; configure an Inngest environment and its signing and event keys; create a private S3-compatible bucket with narrowly scoped credentials. Configure the Google callback and Phase 1 services as described in [Career operations](CAREER.md).
