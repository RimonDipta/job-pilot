import { PrismaClient } from "../generated/client/client";
import { settings } from "@jobpilot/config";
const cache = globalThis as typeof globalThis & { jobpilotDb?: PrismaClient };
export function database() {
  const { DATABASE_URL } = settings.database.parse(process.env);
  return (cache.jobpilotDb ??= new PrismaClient({
    datasourceUrl: DATABASE_URL,
  }));
}
export async function closeDatabase() {
  await cache.jobpilotDb?.$disconnect();
  delete cache.jobpilotDb;
}
