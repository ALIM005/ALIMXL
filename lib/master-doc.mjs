// Master Document, step 1: a master file that holds many sub-documents (sections).
// Pure functions. A section body is plain text: blank line = new paragraph, "# Title" line = sub-heading.

export function createMaster(title = "Untitled master document", author = "") {
  return { title: String(title).trim() || "Untitled master document", author: String(author).trim(), nextId: 1, sections: [] };
}

export function addSection(master, title = "", body = "") {
  const id = master.nextId;
  const section = { id, title: String(title).trim() || `Section ${master.sections.length + 1}`, body: String(body ?? ""), locked: false };
  return { ...master, nextId: id + 1, sections: [...master.sections, section] };
}

export function updateSection(master, id, patch) {
  const target = master.sections.find((s) => s.id === id);
  if (!target) return master;
  const touchesContent = "title" in patch || "body" in patch;
  if (target.locked && touchesContent) return master;
  const next = { ...target };
  if ("title" in patch) next.title = String(patch.title);
  if ("body" in patch) next.body = String(patch.body);
  if ("locked" in patch) next.locked = Boolean(patch.locked);
  return { ...master, sections: master.sections.map((s) => (s.id === id ? next : s)) };
}

export function removeSection(master, id) {
  const target = master.sections.find((s) => s.id === id);
  if (!target || target.locked) return master;
  return { ...master, sections: master.sections.filter((s) => s.id !== id) };
}

export function moveSection(master, id, delta) {
  const index = master.sections.findIndex((s) => s.id === id);
  const to = index + delta;
  if (index < 0 || to < 0 || to >= master.sections.length) return master;
  const sections = [...master.sections];
  const [item] = sections.splice(index, 1);
  sections.splice(to, 0, item);
  return { ...master, sections };
}

export function parseBody(body) {
  const blocks = [];
  let paragraph = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: "p", text: paragraph.join(" ") });
    paragraph = [];
  };
  String(body ?? "").replace(/\r\n?/g, "\n").split("\n").forEach((raw) => {
    const line = raw.trim();
    if (line === "") return flush();
    const heading = /^#\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      blocks.push({ type: "h", text: heading[1].trim() });
    } else paragraph.push(line);
  });
  flush();
  return blocks;
}

export function wordCount(text) {
  const t = String(text ?? "").trim();
  return t === "" ? 0 : t.split(/\s+/).length;
}

export function totalWords(master) {
  return master.sections.reduce((sum, s) => sum + wordCount(s.title) + wordCount(s.body.replace(/^#\s+/gm, "")), 0);
}

export function buildToc(master) {
  const toc = [];
  master.sections.forEach((section, i) => {
    const number = String(i + 1);
    toc.push({ number, title: section.title, level: 1, anchor: `s${section.id}` });
    let sub = 0;
    parseBody(section.body).forEach((b) => {
      if (b.type === "h") {
        sub += 1;
        toc.push({ number: `${number}.${sub}`, title: b.text, level: 2, anchor: `s${section.id}-${sub}` });
      }
    });
  });
  return toc;
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function compileHtml(master, options = {}) {
  const withToc = options.toc !== false;
  const toc = buildToc(master);
  const tocHtml = withToc && toc.length
    ? `<section class="toc"><h2>Contents</h2><ul>${toc.map((t) => `<li class="l${t.level}"><a href="#${t.anchor}">${escapeHtml(t.number)}&nbsp; ${escapeHtml(t.title)}</a></li>`).join("")}</ul></section>`
    : "";
  const body = master.sections.map((section, i) => {
    let sub = 0;
    const inner = parseBody(section.body).map((b) => {
      if (b.type === "h") {
        sub += 1;
        return `<h3 id="s${section.id}-${sub}">${i + 1}.${sub}&nbsp; ${escapeHtml(b.text)}</h3>`;
      }
      return `<p>${escapeHtml(b.text)}</p>`;
    }).join("");
    return `<section class="chapter" id="s${section.id}"><h2>${i + 1}&nbsp; ${escapeHtml(section.title)}</h2>${inner}</section>`;
  }).join("");
  const author = master.author ? `<p class="author">${escapeHtml(master.author)}</p>` : "";
  const css = "body{font-family:Georgia,'Times New Roman',serif;color:#111;line-height:1.6;margin:0}"
    + ".page{max-width:760px;margin:0 auto;padding:40px 32px}"
    + ".title{text-align:center;padding:120px 0 80px;page-break-after:always}.title h1{font-size:34px;margin:0 0 12px}.author{color:#555;font-size:16px}"
    + ".toc{page-break-after:always}.toc ul{list-style:none;padding:0}.toc li{margin:4px 0}.toc li.l2{margin-left:22px;font-size:14px}.toc a{color:#111;text-decoration:none}"
    + ".chapter{page-break-before:always}.chapter:first-of-type{page-break-before:auto}h2{font-size:24px;border-bottom:1px solid #ccc;padding-bottom:6px}h3{font-size:18px;margin-top:22px}p{margin:10px 0;text-align:justify}"
    + "@media print{.page{padding:0}}";
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(master.title)}</title><style>${css}</style></head><body><div class="page"><section class="title"><h1>${escapeHtml(master.title)}</h1>${author}</section>${tocHtml}${body}</div></body></html>`;
}
