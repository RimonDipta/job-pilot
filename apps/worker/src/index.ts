import express from "express";
import { processNext } from "./career";
import { Inngest } from "inngest";
import { serve } from "inngest/express";
import { settings } from "@jobpilot/config";
const env = settings.worker.parse(process.env);
const client = new Inngest({
  id: "jobpilot-worker",
  eventKey: env.INNGEST_EVENT_KEY,
});
const app = express();
app.use(
  "/api/inngest",
  express.json({ limit: "1mb" }),
  serve({
    client,
    functions: [
      client.createFunction(
        { id: "career-queue", concurrency: 1 },
        { cron: "* * * * *" },
        async () => {
          await processNext();
          return { checked: true };
        },
      ),
    ],
    signingKey: env.INNGEST_SIGNING_KEY,
  }),
);
const server = app.listen(env.WORKER_PORT, () =>
  console.info(
    JSON.stringify({ event: "worker.listening", port: env.WORKER_PORT }),
  ),
);
server.on("error", (error) => {
  console.error(JSON.stringify({ event: "worker.error", type: error.name }));
  process.exitCode = 1;
});
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => server.close());
