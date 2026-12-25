import { database } from "@jobpilot/database";
import { snapshot } from "@jobpilot/resume";
import { parseFile } from "@jobpilot/resume/files";
import {
  extractFacts,
  auditResume,
  rewrite,
  optimize,
} from "@jobpilot/ai/career";
import { randomUUID } from "node:crypto";
export async function processNext() {
  const db = database();
  const stale = new Date(Date.now() - 15 * 60 * 1000);
  await db.resumeJob.updateMany({
    where: { state: "working", updatedAt: { lt: stale } },
    data: {
      state: "failed",
      lease: null,
      message: "Worker interrupted. Retry this operation.",
    },
  });
  const job = await db.resumeJob.findFirst({
    where: { state: "queued" },
    orderBy: { createdAt: "asc" },
  });
  if (!job) return;
  const { id, owner, kind, target } = job;
  const lease = randomUUID();
  if (
    !(
      await db.resumeJob.updateMany({
        where: { id, state: "queued" },
        data: { state: "working", lease },
      })
    ).count
  )
    return;
  const owned = { owner_id: { owner, id: target ?? "" } };
  let message = "Operation failed. Check service configuration, then retry.";
  try {
    let commit: (
      tx: Parameters<Parameters<typeof db.$transaction>[0]>[0],
    ) => Promise<void>;
    if (kind === "parse") {
      const doc = await db.uploadedDocument.findUniqueOrThrow({ where: owned });
      message = "Document could not be parsed; check the original file.";
      let parsed;
      try {
        parsed = await parseFile(doc.name, doc.bytes);
      } catch (e) {
        if (
          e instanceof Error &&
          /^(No extractable text|Text exceeds)/.test(e.message)
        )
          message = e.message;
        throw e;
      }
      const { text, notice, sections } = parsed;
      commit = async (tx) => {
        await tx.uploadedDocument.update({
          where: owned,
          data: {
            text,
            notice:
              notice + " Detected headings: " + (sections.join(", ") || "none"),
          },
        });
        await tx.resumeVersion.create({
          data: snapshot(owner, text, "upload", doc.name, null),
        });
        await tx.resumeJob.create({ data: { owner, kind: "extract", target } });
      };
    } else if (kind === "extract" || kind === "audit") {
      const doc = await db.uploadedDocument.findUniqueOrThrow({
        where: owned,
        select: { text: true },
      });
      if (!doc.text) throw Error();
      const text = doc.text;
      if (kind === "extract") {
        const records = await extractFacts(text);
        commit = async (tx) => {
          await tx.resumeFact.createMany({
            data: records.map((r) => ({
              ...r,
              source: target,
              status: "EXTRACTED",
              owner,
            })),
          });
        };
      } else {
        const result = await auditResume(
          text.replace(/[\w.+-]+@[\w.-]+\.[a-z]+/gi, "[email]"),
        );
        commit = async (tx) => {
          await tx.resumeJob.update({ where: { id, owner }, data: { result } });
        };
      }
    } else {
      const facts = await db.resumeFact.findMany({
        where: {
          owner,
          status: "USER_VERIFIED",
          category: { not: "Preferences" },
        },
        orderBy: { id: "asc" },
      });
      if (!facts.length) {
        message = "Verify at least one profile record first.";
        throw Error();
      }
      const records = facts.map((f) => ({
        id: f.id,
        category: f.category,
        text: Object.values(f.data as Record<string, string>)
          .filter(Boolean)
          .join(" · "),
      }));
      if (kind === "rewrite") {
        const result = await rewrite(
          records.filter((r) => !["Personal", "Links"].includes(r.category)),
        );
        commit = async (tx) => {
          await tx.resumeJob.update({ where: { id, owner }, data: { result } });
        };
      } else if (kind === "optimize") {
        const content = await optimize(
          records.map((r) =>
            r.category === "Personal" || r.category === "Links"
              ? { ...r, text: r.id }
              : r,
          ),
        );
        let output = content;
        for (const r of records.filter((r) =>
          ["Personal", "Links"].includes(r.category),
        ))
          output = output.replace(r.id, () => r.text);
        commit = async (tx) => {
          await tx.resumeVersion.create({
            data: snapshot(owner, output, "ai", "Master resume draft"),
          });
        };
      } else throw Error();
    }
    await db.$transaction(async (tx) => {
      if (
        !(
          await tx.resumeJob.updateMany({
            where: { id, owner, lease, state: "working" },
            data: { state: "done", lease: null },
          })
        ).count
      )
        throw Error();
      await commit(tx);
    });
  } catch {
    await db.resumeJob.updateMany({
      where: { id, owner, lease },
      data: { state: "failed", message, lease: null },
    });
  }
}
