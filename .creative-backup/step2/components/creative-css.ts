// ALIMXL Creative: styles (prefix cr-). Dark studio layout.
export const CREATIVE_CSS = `
@font-face{font-family:"Noto Sans Bengali";src:url(/fonts/noto-bn-400.ttf);font-weight:400}
@font-face{font-family:"Noto Sans Bengali";src:url(/fonts/noto-bn-700.ttf);font-weight:700}
.cr-root{display:grid;grid-template-rows:auto auto auto 1fr auto;height:100vh;background:#1b1f27;color:#d5dae3;font:12px/1.3 system-ui,"Noto Sans Bengali",sans-serif;outline:none}
.cr-bar{display:flex;align-items:center;gap:2px;padding:3px 8px;background:#262b36;border-bottom:1px solid #11141a;min-height:30px}
.cr-brand{font-weight:700;margin-right:10px;color:#fff}
.cr-menu{position:relative}
.cr-menu>button,.cr-btn{background:transparent;border:0;color:inherit;padding:4px 8px;border-radius:4px;cursor:pointer;font:inherit}
.cr-menu>button:hover,.cr-btn:hover:not(:disabled){background:#364050}
.cr-btn:disabled{opacity:.4;cursor:default}
.cr-btn.on{background:#3b82f6;color:#fff}
.cr-drop{position:absolute;top:100%;left:0;z-index:20;min-width:190px;background:#2b313d;border:1px solid #11141a;border-radius:6px;padding:4px;box-shadow:0 8px 24px #0008}
.cr-drop button{display:flex;justify-content:space-between;width:100%;background:transparent;border:0;color:inherit;padding:5px 8px;text-align:left;cursor:pointer;font:inherit;border-radius:4px}
.cr-drop button:hover:not(:disabled){background:#3b82f6}.cr-drop button:disabled{opacity:.4}
.cr-spacer{flex:1}
.cr-mod{padding:3px 8px;border-radius:12px;background:#1b1f27;border:1px solid #3a4352;color:#d5dae3;text-decoration:none;cursor:pointer;font:inherit}
.cr-mod.cur{background:#16a34a;border-color:#16a34a;color:#fff}
.cr-tabs{display:flex;gap:2px;padding:4px 8px 0;background:#1b1f27}
.cr-tab{padding:4px 12px;background:#2b313d;border-radius:6px 6px 0 0;color:#fff}
.cr-ctx{display:flex;gap:10px;align-items:center;padding:4px 8px;background:#2b313d;border-bottom:1px solid #11141a;flex-wrap:wrap}
.cr-ctx label{display:flex;gap:4px;align-items:center}
.cr-ctx input[type=number]{width:62px}
.cr-main{display:grid;grid-template-columns:44px 1fr 270px;min-height:0}
.cr-tools{display:flex;flex-direction:column;gap:3px;padding:6px 4px;background:#262b36;border-right:1px solid #11141a}
.cr-tools .cr-btn{height:32px;padding:0;font-size:15px}
.cr-canvas{position:relative;min-width:0;background:#11141a}
.cr-canvas svg{width:100%;height:100%;display:block;touch-action:none}
.cr-side{overflow:auto;background:#262b36;border-left:1px solid #11141a}
.cr-panel{border-bottom:1px solid #11141a}
.cr-panel>h3{margin:0;padding:6px 10px;font-size:11px;letter-spacing:.04em;text-transform:uppercase;background:#2e3541;color:#aeb7c6}
.cr-body{padding:8px 10px;display:grid;gap:6px}
.cr-grid2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.cr-body label{display:flex;gap:6px;align-items:center;justify-content:space-between}
.cr-side input,.cr-side select,.cr-ctx input,.cr-ctx select{background:#1b1f27;color:#e5e7eb;border:1px solid #3a4352;border-radius:4px;padding:3px 5px;min-width:0;font:inherit}
.cr-side input[type=number]{width:70px}.cr-side input[type=color],.cr-ctx input[type=color]{padding:0;width:34px;height:22px}
.cr-layer{display:flex;gap:4px;align-items:center;padding:3px 6px;border-radius:4px;cursor:pointer}
.cr-layer.act{background:#364b6b}
.cr-tpl{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.cr-tpl button{background:#1b1f27;color:inherit;border:1px solid #3a4352;border-radius:6px;padding:8px 4px;cursor:pointer;font:inherit}
.cr-tpl button:hover{border-color:#3b82f6}
.cr-status{display:flex;gap:16px;padding:3px 10px;background:#262b36;border-top:1px solid #11141a;color:#9aa4b5}
.cr-home{padding:24px;min-height:100vh;background:#1b1f27;color:#e5e7eb}
.cr-home .cr-tpl{grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
`;
