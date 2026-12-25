import { chromium } from "playwright";
import { contentSchema } from "./index";
export async function renderPdf(content: string) {
  const text = contentSchema
    .parse(content)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      javaScriptEnabled: false,
      offline: true,
    });
    await page.setContent(
      `<meta charset="utf-8"><style>body{font:11pt/1.45 Arial,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}h2{font-size:13pt;break-after:avoid;margin:12pt 0 3pt}</style><body>${text
        .split("\n")
        .map((l) =>
          /^(summary|professional summary|skills|experience|work experience|projects|education|certifications|links|languages)$/i.test(
            l.trim(),
          )
            ? `<h2>${l}</h2>`
            : l,
        )
        .join("\n")}</body>`,
    );
    return await page.pdf({
      format: "A4",
      margin: { top: "16mm", bottom: "20mm", left: "18mm", right: "18mm" },
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate:
        '<div style="font:9px Arial;text-align:center;width:100%"><span class="pageNumber"></span></div>',
    });
  } finally {
    await browser.close();
  }
}
