// HTML document helpers: wrap user markup in a complete page and provide starters.
export const HTML_STARTERS = Object.freeze([
  Object.freeze({
    id: "blank",
    label: "Blank page",
    title: "Untitled document",
    body: '<h1>Hello</h1>\n<p>Start writing your page here.</p>',
    css: "body { font-family: system-ui, sans-serif; margin: 40px; color: #0f172a; }\nh1 { color: #1687e8; }",
  }),
  Object.freeze({
    id: "letter",
    label: "Letter",
    title: "Letter",
    body: '<p class="date">17 December 2026</p>\n<p>Dear Sir,</p>\n<p>Write your letter here.</p>\n<p>Yours faithfully,<br>H M Alim Uddin</p>',
    css: "body { font-family: 'Noto Serif Bengali', Georgia, serif; margin: 50px auto; max-width: 720px; line-height: 1.7; color: #111827; }\n.date { text-align: right; color: #6b7280; }",
  }),
  Object.freeze({
    id: "invoice",
    label: "Invoice",
    title: "Invoice",
    body: '<h1>Invoice #001</h1>\n<p><strong>Bill to:</strong> Customer name</p>\n<table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody><tr><td>Service</td><td>1</td><td>5,000</td><td>5,000</td></tr></tbody></table>\n<p class="total">Total: 5,000 BDT</p>',
    css: "body { font-family: system-ui, sans-serif; margin: 40px; color: #0f172a; }\ntable { width: 100%; border-collapse: collapse; margin: 18px 0; }\nth, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }\nth { background: #f1f5f9; }\n.total { text-align: right; font-weight: 700; }",
  }),
  Object.freeze({
    id: "cv",
    label: "CV / Resume",
    title: "Curriculum Vitae",
    body: '<h1>H M Alim Uddin</h1>\n<p class="role">Software developer · Dhaka</p>\n<h2>Experience</h2>\n<p><strong>ALIMXL</strong> — Founder (2024–present)</p>\n<h2>Education</h2>\n<p>BSc in Computer Science</p>\n<h2>Skills</h2>\n<ul><li>JavaScript, TypeScript</li><li>Next.js, React</li></ul>',
    css: "body { font-family: 'Noto Sans Bengali', system-ui, sans-serif; margin: 44px auto; max-width: 760px; line-height: 1.6; color: #111827; }\nh1 { margin-bottom: 4px; }\n.role { color: #1687e8; margin-top: 0; }\nh2 { border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-top: 26px; }",
  }),
]);

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildDocument({ title = "Untitled document", body = "", css = "", lang = "en" } = {}) {
  const safeTitle = escapeHtml(title || "Untitled document");
  const safeLang = String(lang || "en").replace(/[^a-z-]/gi, "") || "en";
  return `<!DOCTYPE html>
<html lang="${safeLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<style>
${css || ""}
</style>
</head>
<body>
${body || ""}
</body>
</html>
`;
}
