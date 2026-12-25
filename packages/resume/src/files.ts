import { unzipSync } from "fflate";
import { MAX_BYTES } from "./index";
export function validateFile(name: string, b: Uint8Array) {
  if (!b.length || b.length > MAX_BYTES)
    throw Error("Files must be nonempty and at most 4 MiB.");
  const buf = Buffer.from(b);
  if (
    /\.pdf$/i.test(name) &&
    buf.subarray(0, 5).toString() === "%PDF-" &&
    buf.subarray(-2048).includes("%%EOF")
  )
    return "pdf";
  if (/\.docx$/i.test(name) && buf.readUInt32LE(0) === 0x04034b50) {
    let total = 0,
      count = 0;
    const parts = unzipSync(b, {
      filter: (f) => {
        total += f.originalSize;
        if (
          ++count > 2000 ||
          total > 24 * 1024 * 1024 ||
          /vbaProject\.bin$/i.test(f.name)
        )
          throw Error("Unsupported or oversized Word archive.");
        return ["[Content_Types].xml", "word/document.xml"].includes(f.name);
      },
    });
    if (
      parts["word/document.xml"] &&
      Buffer.from(parts["[Content_Types].xml"] ?? []).includes(
        "wordprocessingml.document.main+xml",
      )
    )
      return "docx";
  }
  throw Error("File content does not match a supported PDF or DOCX.");
}
export async function parseFile(name: string, b: Uint8Array) {
  const kind = validateFile(name, b);
  let text = "",
    notice =
      "Text only: verify reading order, tables and any graphics against the original.";
  if (kind === "pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: b });
    try {
      text = (await parser.getText({ pageJoiner: "\n" })).text;
    } finally {
      await parser.destroy();
    }
  } else {
    const { extractRawText } = await import("mammoth");
    const result = await extractRawText({ buffer: Buffer.from(b) });
    text = result.value;
    if (result.messages.length)
      notice += " The Word parser reported unsupported elements.";
  }
  text = text.replace(/\u0000/g, "").trim();
  if (!text)
    throw Error(
      "No extractable text. A scanned CV needs a text-based PDF or DOCX; OCR is not enabled.",
    );
  if (text.length > 100000)
    throw Error("Text exceeds 100,000 characters; upload a shorter CV.");
  return {
    text,
    notice,
    sections: text
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter((x) =>
        /^(professional summary|summary|skills|(?:work |professional )?experience|education|projects|certifications|languages|links)$/i.test(
          x,
        ),
      ),
  };
}
