import test from "node:test";
import assert from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import { recordData, review, snapshot, restore } from "../src/index";
import { renderPdf } from "../src/pdf";
import { validateFile, parseFile } from "../src/files";
import { dimensions, validateAudit } from "../../ai/src/career";
test("records allow only category fields and require an explicit review decision", () => {
  assert.throws(() => recordData("Skills", { Company: "bad" }));
  assert.throws(() => recordData("Skills", { Skill: "  " }));
  assert.deepEqual(recordData("Skills", { Skill: " SQL " }), { Skill: "SQL" });
  assert.equal(review.parse("USER_VERIFIED"), "USER_VERIFIED");
  assert.throws(() => review.parse("EXTRACTED"));
});
test("restoring produces a separate unapproved version and refuses another owner", () => {
  const v = {
    ...snapshot("a", "Original", "manual", "First", null, true),
    id: "old",
  };
  assert.throws(() => restore("b", v));
  const next = restore("a", v);
  assert.equal(next.content, v.content);
  assert.equal(next.parent, v.id);
  assert.equal(next.approved, false);
  assert.equal(v.approved, true);
  assert.throws(() => snapshot("a", " ", "manual", "Empty"));
});
test("file validation rejects a renamed file, arbitrary ZIP and oversized input", () => {
  for (const bytes of [
    strToU8("not PDF"),
    zipSync({ foo: strToU8("test") }),
    new Uint8Array(4194305),
  ])
    assert.throws(() => validateFile("cv.docx", bytes));
});
test("DOCX parsing reads document XML and identifies sections", async () => {
  const doc = zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "word/document.xml": strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Education</w:t></w:r></w:p></w:body></w:document>',
    ),
  });
  const parsed = await parseFile("input.docx", doc);
  assert.deepEqual(parsed.sections, ["Education"]);
});
test("real A4 PDF round-trips selectable text and literal markup", async () => {
  const pdf = await renderPdf("Experience\nA selectable line <not html>");
  assert.equal(validateFile("test.pdf", pdf), "pdf");
  const result = await parseFile("test.pdf", pdf);
  assert.match(result.text, /selectable line <not html>/);
  assert.ok(result.sections.includes("Experience"));
});
test("audit checks reject incomplete categories and unsupported evidence", () => {
  const r = {
    categories: dimensions.map((dimension) => ({
      dimension,
      score: 62,
      explanation: "Limited evidence",
      excerpt: "Skills",
    })),
    strengths: [],
    weaknesses: [],
    missing: [],
    recommendations: [],
  };
  assert.equal(validateAudit(r, "Skills").overall, 62);
  assert.throws(() => validateAudit(r, "Education"));
  assert.throws(() => validateAudit({ ...r, categories: [] }, ""));
});
