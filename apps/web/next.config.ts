import type { NextConfig } from "next";
import { settings } from "@jobpilot/config";
settings.web.parse(process.env);
const config: NextConfig = {
  transpilePackages: [
    "@jobpilot/config",
    "@jobpilot/resume",
    "@jobpilot/database",
  ],
  serverExternalPackages: [
    "pdf-parse",
    "mammoth",
    "playwright",
    "playwright-core",
    "@prisma/client",
  ],
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
};
export default config;
