import { identity } from "@/lib/auth-config";
import { database } from "@jobpilot/database";
import { renderPdf } from "@jobpilot/resume/pdf";
export async function GET(
  _: Request,
  ctx: { params: Promise<{ type: string; id: string }> },
) {
  let owner;
  try {
    owner = await identity();
  } catch {
    return new Response(null, { status: 401 });
  }
  const { type, id } = await ctx.params;
  const where = { owner_id: { owner, id } };
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  try {
    if (type === "original") {
      const doc = await database().uploadedDocument.findUnique({
        where,
        select: { bytes: true, kind: true },
      });
      if (doc)
        return new Response(new Uint8Array(doc.bytes), {
          headers: {
            ...headers,
            "Content-Type": "application/octet-stream",
            "Content-Disposition": `attachment; filename="original.${doc.kind}"`,
          },
        });
    } else if (type === "pdf" || type === "preview") {
      const v = await database().resumeVersion.findUnique({ where });
      if (v?.approved)
        return new Response(new Uint8Array(await renderPdf(v.content)), {
          headers: {
            ...headers,
            "Content-Type": "application/pdf",
            "Content-Disposition": `${type === "pdf" ? "attachment" : "inline"}; filename="resume.pdf"`,
          },
        });
    }
    return new Response(null, { status: 404 });
  } catch {
    return new Response("File temporarily unavailable.", {
      status: 503,
      headers,
    });
  }
}
