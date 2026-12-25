# Architecture

The Next.js App Router application owns HTTP rendering and future authenticated server operations. Auth.js verifies Google identity and restricts sign-in to the configured private owner. The independent worker exposes an Inngest cron handler that consumes durable database jobs. Playwright launch settings do not start a browser.

Packages use workspace imports and shared strict TypeScript settings. `config` owns validated configuration shapes; read service secrets only on the server. `database` creates Prisma lazily. `ai` owns provider translation. `integrations` contains contracts, not live adapters. `resume` owns profile validation, document parsing, history helpers and PDF rendering. `job-engine`, `automation`, and `shared` reserve package boundaries without pretending to implement behavior. Keep domain decisions out of route components and provider SDKs out of business logic.

Future deployments separate web and worker processes. Give each only the secrets it needs. Introduce tenant ownership, authorization and idempotent event handling before introducing durable personal data or side effects.
