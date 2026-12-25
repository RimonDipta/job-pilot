"use server";
import { database } from "@jobpilot/database";
import {
  MAX_BYTES,
  categories,
  fields,
  recordData,
  review,
  restore,
  snapshot,
} from "@jobpilot/resume";
import { validateFile } from "@jobpilot/resume/files";
import { currentUser } from "./auth-config";
import { z } from "zod";
import { revalidatePath } from "next/cache";
export async function change(_: string, form: FormData) {
  try {
    const owner = await currentUser(),
      db = database();
    const get = (k: string) => String(form.get(k) ?? "");
    const id = get("id");
    const where = { owner_id: { owner, id } };
    switch (get("action")) {
      case "upload": {
        const file = form.get("file");
        if (!(file instanceof File) || !file.size || file.size > MAX_BYTES)
          return "Choose a PDF or DOCX up to 4 MiB.";
        if (!form.has("consent"))
          return "Consent is required for provider processing.";
        const bytes = new Uint8Array(await file.arrayBuffer());
        let kind;
        try {
          kind = validateFile(file.name, bytes);
        } catch {
          return "Invalid or unsupported file. Choose a valid PDF or DOCX.";
        }
        await db.$transaction(async (tx) => {
          const doc = await tx.uploadedDocument.create({
            data: { owner, name: file.name.slice(-150), bytes, kind },
            select: { id: true },
          });
          await tx.resumeJob.create({
            data: { owner, target: doc.id, kind: "parse" },
          });
        });
        break;
      }
      case "fact": {
        const category = z.enum(categories).parse(get("category"));
        const data = recordData(
          category,
          Object.fromEntries(fields[category].map((k) => [k, get(k)])),
        );
        const status = review.parse(get("status"));
        if (id)
          await db.resumeFact.update({
            where,
            data: { data, status, category },
          });
        else
          await db.resumeFact.create({
            data: { owner, data, status, category },
          });
        break;
      }
      case "delete":
        await db.resumeFact.delete({ where });
        break;
      case "retry": {
        const n = await db.resumeJob.updateMany({
          where: { id, owner, state: "failed" },
          data: { state: "queued", message: null },
        });
        if (!n.count) return "Only failed operations can be retried.";
        break;
      }
      case "audit":
      case "rewrite":
      case "optimize": {
        const kind = get("action");
        if (
          kind === "audit" &&
          !(
            await db.uploadedDocument.findUnique({
              where,
              select: { text: true },
            })
          )?.text
        )
          return "Select a parsed original.";
        await db.resumeJob.create({
          data: { owner, kind, target: kind === "audit" ? id : null },
        });
        break;
      }
      case "save": {
        if (id)
          await db.resumeVersion.findUniqueOrThrow({
            where,
            select: { id: true },
          });
        await db.resumeVersion.create({
          data: snapshot(
            owner,
            get("content"),
            "manual",
            get("title"),
            id || null,
            form.has("approve"),
          ),
        });
        break;
      }
      case "rename":
      case "restore": {
        const prior = await db.resumeVersion.findUniqueOrThrow({ where });
        await db.resumeVersion.create({
          data:
            get("action") === "restore"
              ? restore(owner, prior)
              : snapshot(
                  owner,
                  prior.content,
                  "rename",
                  get("title"),
                  id,
                  prior.approved,
                ),
        });
        break;
      }
      default:
        return "Unsupported operation.";
    }
    revalidatePath("/", "layout");
    return "Saved. Background operations appear in the library.";
  } catch {
    return "Unable to save. Check the fields, sign-in and service configuration, then retry.";
  }
}
