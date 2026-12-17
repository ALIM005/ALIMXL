export const DRAW_CSS = `
.dr-root{min-height:100vh;background:#E9F4EC;color:#0F1F17;font-family:system-ui,-apple-system,"Segoe UI",Inter,sans-serif}
.dr-top{display:flex;align-items:center;gap:14px;padding:0 16px;height:48px;background:#04290F}
.dr-top a,.dr-top button.dr-link{display:flex;align-items:center;gap:6px;color:#E9F4EC;text-decoration:none;font-size:14px;background:transparent;border:none;cursor:pointer;padding:0}
.dr-top a:hover,.dr-top button.dr-link:hover{color:#F2B705}
.dr-brand{font-weight:800;color:#F2B705}
.dr-name{height:30px;min-width:160px;max-width:320px;padding:0 10px;border:1px solid #107C41;border-radius:6px;background:#0a3a18;color:#fff;font-size:14px}
.dr-spacer{flex:1}
.dr-wrap{max-width:1100px;margin:0 auto;padding:32px 20px}
.dr-wrap h1{margin:0;font-size:26px;color:#04290F}
.dr-actions{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
.dr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:22px;margin-top:22px}
.dr-new{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;aspect-ratio:4/3;border:2px dashed #107C41;border-radius:12px;background:#fff;color:#107C41;font-weight:700;font-size:15px;cursor:pointer}
.dr-new:hover{background:#f4fbf6;border-color:#04290F;color:#04290F}
.dr-card{position:relative;display:flex;flex-direction:column}
.dr-open{border:none;background:transparent;padding:0;text-align:left;cursor:pointer;color:inherit;width:100%}
.dr-thumb{border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 4px 14px rgba(4,41,15,.18);transition:transform .12s,box-shadow .12s}
.dr-thumb svg{display:block;width:100%;height:auto}
.dr-open:hover .dr-thumb{transform:translateY(-2px);box-shadow:0 8px 20px rgba(4,41,15,.25)}
.dr-cardname{margin-top:10px;font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dr-meta{font-size:12px;color:#40594a;margin-top:2px}
.dr-del{position:absolute;top:8px;right:8px;width:32px;height:32px;display:grid;place-items:center;border:none;border-radius:8px;background:rgba(255,255,255,.92);color:#8a1c1c;cursor:pointer;opacity:0;transition:opacity .12s}
.dr-card:hover .dr-del,.dr-del:focus{opacity:1}
@media (hover:none){.dr-del{opacity:1}}
.dr-note{margin-top:18px;font-size:14px;color:#40594a}
.dr-err{margin-top:18px;font-size:14px;color:#8a1c1c}
.dr-btn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border:1px solid #107C41;border-radius:8px;background:#fff;color:#04290F;font-size:14px;font-weight:600;cursor:pointer}
.dr-btn:hover:not(:disabled){background:#e6f4ea}
.dr-btn:disabled{opacity:.4;cursor:default}
.dr-btn[aria-pressed="true"]{background:#107C41;color:#fff}
.dr-btn.dr-gold{background:#F2B705;border-color:#F2B705}
.dr-editor{display:flex;flex-direction:column;height:100vh;outline:none}
.dr-bar{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#fff;border-bottom:1px solid #c9ddd0;flex-wrap:wrap}
.dr-group{display:flex;gap:4px;padding-right:8px;margin-right:4px;border-right:1px solid #dbe8df}
.dr-group:last-child{border-right:none}
.dr-icon{width:34px;padding:0;justify-content:center}
.dr-select{height:34px;border:1px solid #107C41;border-radius:8px;background:#fff;padding:0 8px;font-size:14px;color:#04290F}
.dr-main{display:flex;flex:1;min-height:0}
.dr-stage{flex:1;overflow:auto;background:#cfe0d5;padding:24px;display:flex}
.dr-page{position:relative;margin:auto;background:#fff;box-shadow:0 6px 24px rgba(4,41,15,.25);flex:none}
.dr-art,.dr-art svg{display:block;width:100%;height:100%}
.dr-art{position:absolute;inset:0;pointer-events:none}
.dr-overlay{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none}
.dr-panel{width:272px;flex:none;overflow-y:auto;background:#fff;border-left:1px solid #c9ddd0;padding:14px;display:flex;flex-direction:column;gap:14px}
.dr-panel h2{margin:0;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#40594a}
.dr-field{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:14px}
.dr-field input[type=color]{width:44px;height:30px;padding:0;border:1px solid #107C41;border-radius:6px;background:#fff}
.dr-field input[type=range]{width:120px}
.dr-field input[type=number]{width:72px;height:30px;border:1px solid #107C41;border-radius:6px;padding:0 6px}
.dr-textarea{width:100%;min-height:72px;border:1px solid #107C41;border-radius:8px;padding:8px;font:inherit;font-size:14px;resize:vertical}
.dr-status{margin-top:auto;font-size:12px;color:#40594a}
.dr-row{display:flex;gap:6px;flex-wrap:wrap}
@media (max-width:820px){.dr-main{flex-direction:column}.dr-panel{width:auto;max-height:40vh;border-left:none;border-top:1px solid #c9ddd0}}
`;
