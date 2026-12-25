import { z } from "zod";
export const fields = {
  Personal: ["Name", "Email", "Phone", "Location"],
  Headline: ["Headline"],
  Summary: ["Summary"],
  Skills: ["Skill"],
  Experience: [
    "Company",
    "Position",
    "Employment type",
    "Start date",
    "End date",
    "Current",
    "Responsibilities",
    "Achievements",
    "Technologies",
  ],
  Education: ["Institution", "Qualification", "Dates"],
  Projects: [
    "Project",
    "Description",
    "Technologies",
    "Project URL",
    "GitHub URL",
    "Responsibilities",
    "Achievements",
  ],
  Certifications: ["Certification", "Issuer", "Date"],
  Languages: ["Language", "Proficiency"],
  Links: ["Label", "URL"],
  Preferences: ["Preference"],
} as const;
export type Category = keyof typeof fields;
export const categories = Object.keys(fields) as [Category, ...Category[]];
export function recordData(category: Category, input: unknown) {
  const keys: readonly string[] = fields[category];
  const data = z.record(z.string().trim().max(8000)).parse(input);
  if (
    Object.keys(data).some((k) => !keys.includes(k)) ||
    !Object.values(data).some(Boolean)
  )
    throw Error("Provide at least one supported field.");
  return data;
}
export const review = z.enum(["NEEDS_REVIEW", "USER_VERIFIED", "REJECTED"]);
export const contentSchema = z.string().trim().min(1).max(100000);
export function snapshot(
  owner: string,
  content: string,
  origin: string,
  title: string,
  parent: string | null = null,
  approved = false,
) {
  return {
    owner,
    content: contentSchema.parse(content),
    origin,
    title: z.string().trim().min(1).max(160).parse(title),
    parent,
    approved,
  };
}
export function restore(
  owner: string,
  prior: { owner: string; id: string; title: string; content: string },
) {
  if (prior.owner !== owner) throw Error("Not found");
  return snapshot(owner, prior.content, "restore", "Restored resume", prior.id);
}
export const MAX_BYTES = 4 * 1024 * 1024;
