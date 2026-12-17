// Small LaTeX-subset parser and HTML renderer for the Formula module.
// Supported: letters, digits, operators, ^{}, _{}, \frac{}{}, \sqrt{}, \text{},
// \sum / \int / \prod with limits, Greek letters, common relation symbols.
// Anything unknown is kept as literal text so a typo never blanks the formula.

const GREEK = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", zeta: "ζ", eta: "η",
  theta: "θ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ",
  omicron: "ο", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ", phi: "φ",
  chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ",
  Phi: "Φ", Psi: "Ψ", Omega: "Ω",
};

const SYMBOLS = {
  times: "×", div: "÷", pm: "±", mp: "∓", cdot: "·", ast: "∗",
  leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", ne: "≠", approx: "≈", equiv: "≡",
  infty: "∞", partial: "∂", nabla: "∇", degree: "°", angle: "∠", perp: "⊥",
  parallel: "∥", therefore: "∴", because: "∵", in: "∈", notin: "∉",
  subset: "⊂", supset: "⊃", cup: "∪", cap: "∩", emptyset: "∅",
  rightarrow: "→", leftarrow: "←", leftrightarrow: "↔", Rightarrow: "⇒",
  cdots: "⋯", ldots: "…", prime: "′", percent: "%",
};

const BIG = { sum: "∑", prod: "∏", int: "∫", oint: "∮", lim: "lim" };

export function tokenize(input) {
  const tokens = [];
  let i = 0;
  const src = String(input ?? "");
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      let j = i + 1;
      if (j < src.length && /[A-Za-z]/.test(src[j])) {
        while (j < src.length && /[A-Za-z]/.test(src[j])) j += 1;
        tokens.push({ type: "command", value: src.slice(i + 1, j) });
      } else {
        tokens.push({ type: "char", value: src[j] || "" });
        j += 1;
      }
      i = j;
      continue;
    }
    if (ch === "{") { tokens.push({ type: "open" }); i += 1; continue; }
    if (ch === "}") { tokens.push({ type: "close" }); i += 1; continue; }
    if (ch === "^") { tokens.push({ type: "sup" }); i += 1; continue; }
    if (ch === "_") { tokens.push({ type: "sub" }); i += 1; continue; }
    if (/\s/.test(ch)) { i += 1; continue; }
    tokens.push({ type: "char", value: ch });
    i += 1;
  }
  return tokens;
}

export function parseFormula(input) {
  const tokens = tokenize(input);
  let pos = 0;

  function parseGroup() {
    if (tokens[pos]?.type === "open") {
      pos += 1;
      const nodes = parseSequence(true);
      return { kind: "group", nodes };
    }
    if (tokens[pos]?.type === "close") return { kind: "group", nodes: [] };
    const token = tokens[pos];
    if (!token) return { kind: "group", nodes: [] };
    pos += 1;
    if (token.type === "command") {
      const ch = GREEK[token.value] ?? SYMBOLS[token.value] ?? token.value;
      return { kind: "atom", text: ch };
    }
    return { kind: "atom", text: token.value ?? "" };
  }

  function parseSequence(stopAtClose = false) {
    const nodes = [];
    while (pos < tokens.length) {
      const token = tokens[pos];
      if (token.type === "close" && stopAtClose) { pos += 1; break; }
      if (token.type === "close") { pos += 1; continue; }

      if (token.type === "open") {
        nodes.push(parseGroup());
        continue;
      }
      if (token.type === "sup" || token.type === "sub") {
        const base = nodes.pop() ?? { kind: "atom", text: "" };
        pos += 1;
        const script = parseGroup();
        const prev = base;
        if (prev.kind === "bigop") {
          if (token.type === "sup" && !prev.sup) prev.sup = script;
          else if (token.type === "sub" && !prev.sub) prev.sub = script;
          else nodes.push({ kind: "script", base, sup: token.type === "sup" ? script : null, sub: token.type === "sub" ? script : null });
          nodes.push(base);
          continue;
        }
        if (prev.kind === "script" && prev.base === base && token.type === "sub" && !prev.sub) {
          prev.sub = script;
        } else if (prev.kind === "script" && prev.base === base && token.type === "sup" && !prev.sup) {
          prev.sup = script;
        } else if (token.type === "sup") {
          nodes.push({ kind: "script", base, sup: script, sub: null });
        } else {
          nodes.push({ kind: "script", base, sup: null, sub: script });
        }
        continue;
      }
      if (token.type === "command") {
        pos += 1;
        const name = token.value;
        if (name === "frac") {
          const num = parseGroup();
          const den = parseGroup();
          nodes.push({ kind: "frac", num, den });
          continue;
        }
        if (name === "sqrt") {
          const body = parseGroup();
          nodes.push({ kind: "sqrt", body });
          continue;
        }
        if (name === "text") {
          const body = parseGroup();
          nodes.push({ kind: "text", value: plain(body) });
          continue;
        }
        if (BIG[name]) {
          const base = { kind: "bigop", op: BIG[name], sub: null, sup: null };
          nodes.push(base);
          continue;
        }
        if (name === "left" || name === "right") {
          const next = tokens[pos];
          if (next && next.type === "char") {
            nodes.push({ kind: "atom", text: next.value });
            pos += 1;
          }
          continue;
        }
        if (GREEK[name]) { nodes.push({ kind: "atom", text: GREEK[name], italic: true }); continue; }
        if (SYMBOLS[name]) { nodes.push({ kind: "atom", text: SYMBOLS[name] }); continue; }
        nodes.push({ kind: "atom", text: name });
        continue;
      }
      pos += 1;
      nodes.push({ kind: "atom", text: token.value ?? "" });
    }
    return nodes;
  }

  const nodes = parseSequence(false);
  return { kind: "row", nodes };
}

function plain(node) {
  if (!node) return "";
  if (node.kind === "atom" || node.kind === "text") return node.text ?? node.value ?? "";
  if (node.kind === "row" || node.kind === "group") return (node.nodes || []).map(plain).join("");
  if (node.kind === "frac") return `${plain(node.num)}/${plain(node.den)}`;
  return "";
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function renderHtml(ast) {
  const row = (nodes) => nodes.map(renderNode).join("");
  function renderNode(node) {
    switch (node.kind) {
      case "atom": return `<i>${esc(node.text)}</i>`;
      case "text": return `<span class="fx-text">${esc(node.value)}</span>`;
      case "group": return `<span class="fx-group">${row(node.nodes)}</span>`;
      case "frac": return `<span class="fx-frac"><span class="fx-num">${renderNode(node.num)}</span><span class="fx-den">${renderNode(node.den)}</span></span>`;
      case "sqrt": return `<span class="fx-sqrt"><span class="fx-radical">√</span><span class="fx-radicand">${renderNode(node.body)}</span></span>`;
      case "script": {
        const sup = node.sup ? `<sup>${renderNode(node.sup)}</sup>` : "";
        const sub = node.sub ? `<sub>${renderNode(node.sub)}</sub>` : "";
        return `<span class="fx-script">${renderNode(node.base)}${sup}${sub}</span>`;
      }
      case "bigop": {
        const limits = `${node.sup ? `<span class="fx-limit">${renderNode(node.sup)}</span>` : ""}${node.sub ? `<span class="fx-limit">${renderNode(node.sub)}</span>` : ""}`;
        return `<span class="fx-bigop"><span class="fx-op">${esc(node.op)}</span><span class="fx-limits">${limits}</span></span>`;
      }
      case "row": return row(node.nodes);
      default: return "";
    }
  }
  return `<span class="fx-root">${renderNode(ast)}</span>`;
}

export const FORMULA_CSS = `
.fx-root { display: inline-flex; align-items: center; line-height: 1.25; font-family: "Cambria Math", "Times New Roman", serif; }
.fx-root i { font-style: italic; }
.fx-text { font-style: normal; font-family: "Noto Sans Bengali", system-ui, sans-serif; }
.fx-group { display: inline-flex; align-items: center; }
.fx-frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; margin: 0 0.15em; }
.fx-frac .fx-num { border-bottom: 0.06em solid currentColor; padding: 0 0.25em 0.08em; }
.fx-frac .fx-den { padding: 0.08em 0.25em 0; }
.fx-sqrt { display: inline-flex; align-items: stretch; margin: 0 0.1em; }
.fx-radical { transform: scaleY(1.25); transform-origin: bottom; }
.fx-radicand { border-top: 0.06em solid currentColor; padding: 0.05em 0.15em 0 0.1em; display: inline-flex; align-items: center; }
.fx-script sup, .fx-script sub { font-size: 0.68em; line-height: 1; }
.fx-bigop { display: inline-flex; align-items: center; gap: 0.12em; margin: 0 0.1em; }
.fx-bigop .fx-op { font-size: 1.55em; line-height: 1; }
.fx-limits { display: inline-flex; flex-direction: column; font-size: 0.62em; line-height: 1.1; }
`;

export function plainText(ast) {
  return plain(ast);
}
