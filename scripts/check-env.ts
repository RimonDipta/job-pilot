import { settings } from "@jobpilot/config";
import { existsSync } from "node:fs";
const example = process.argv.includes("--example");
if (example || existsSync(".env"))
  process.loadEnvFile(example ? ".env.example" : ".env");
for (const [group, schema] of Object.entries(settings)) {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    console.error(
      group,
      result.error.issues.map((i) => i.path.join(".") || i.message),
    );
    process.exitCode = 1;
  } else console.log(`${group}: valid configuration shape`);
}
