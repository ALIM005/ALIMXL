// ALIMXL Creative: styles (prefix cr-). Dark studio layout, matches the approved design.
export const CREATIVE_CSS = `
@font-face{font-family:"Noto Sans Bengali";src:url(/fonts/noto-bn-400.ttf);font-weight:400}
@font-face{font-family:"Noto Sans Bengali";src:url(/fonts/noto-bn-700.ttf);font-weight:700}
.cr-root{display:grid;grid-template-rows:auto auto auto minmax(0,1fr) auto;height:100vh;background:#1b1f27;color:#d5dae3;font:12px/1.3 system-ui,"Noto Sans Bengali",sans-serif;outline:none}
.cr-bar{position:relative;z-index:40;display:flex;align-items:center;gap:2px;padding:3px 8px;background:#262b36;border-bottom:1px solid #11141a;min-height:30px;flex-wrap:wrap}
.cr-brand{font-weight:700;margin-right:10px;color:#fff}
.cr-menu{position:relative}
.cr-menu>button,.cr-btn{background:transparent;border:0;color:inherit;padding:4px 8px;border-radius:4px;cursor:pointer;font:inherit}
.cr-menu>button:hover,.cr-btn:hover:not(:disabled){background:#364050}
.cr-btn:disabled{opacity:.35;cursor:default}
.cr-btn.on{background:#3b82f6;color:#fff}
.cr-drop{position:absolute;top:100%;left:0;z-index:30;min-width:250px;max-height:80vh;overflow:auto;background:#2b313d;border:1px solid #11141a;border-radius:6px;padding:4px;box-shadow:0 8px 24px #0008}
.cr-drop button{display:flex;justify-content:space-between;gap:16px;width:100%;background:transparent;border:0;color:inherit;padding:5px 8px;text-align:left;cursor:pointer;font:inherit;border-radius:4px}
.cr-drop button:hover:not(:disabled){background:#3b82f6}.cr-drop button:disabled{opacity:.4;cursor:default}
.cr-drop hr{border:0;border-top:1px solid #11141a;margin:3px 0}
.cr-key{opacity:.6}
.cr-spacer{flex:1}
.cr-mod{padding:3px 8px;border-radius:12px;background:#1b1f27;border:1px solid #3a4352;color:#d5dae3;cursor:pointer;font:inherit}
.cr-mod.cur{background:#16a34a;border-color:#16a34a;color:#fff;cursor:default}
.cr-tabs{display:flex;gap:2px;padding:4px 8px 0;background:#1b1f27}
.cr-tab{padding:4px 12px;background:#2b313d;border-radius:6px 6px 0 0;color:#fff}
.cr-ctx{display:flex;gap:12px;align-items:center;padding:4px 8px;background:#2b313d;border-bottom:1px solid #11141a;flex-wrap:wrap}
.cr-ctx label{display:flex;gap:4px;align-items:center;white-space:nowrap}
.cr-ctx input[type=number]{width:58px}
.cr-main{display:grid;grid-template-columns:44px minmax(0,1fr) 270px;min-height:0}
.cr-tools{display:flex;flex-direction:column;gap:2px;padding:6px 4px;background:#262b36;border-right:1px solid #11141a;overflow:auto}
.cr-tools .cr-btn{height:28px;padding:0;font-size:14px;flex:none}
.cr-fillstroke{position:relative;height:44px;margin-top:8px;flex:none}
.cr-fillstroke input{position:absolute;width:24px;height:24px;padding:0;border:1px solid #fff4;background:none}
.cr-canvas{position:relative;min-width:0;min-height:0;background:#11141a;overflow:hidden}
.cr-canvas .cr-stage{position:absolute;left:18px;top:18px;right:0;bottom:0}
.cr-canvas svg.cr-svg{width:100%;height:100%;display:block;touch-action:none}
.cr-ruler{position:absolute;background:#262b36;color:#9aa4b5;z-index:2;pointer-events:none}
.cr-ruler.top{left:18px;top:0;right:0;height:18px;border-bottom:1px solid #11141a}
.cr-ruler.left{left:0;top:18px;bottom:0;width:18px;border-right:1px solid #11141a}
.cr-corner{position:absolute;left:0;top:0;width:18px;height:18px;background:#262b36;z-index:3}
.cr-side{overflow:auto;background:#262b36;border-left:1px solid #11141a}
.cr-panel{border-bottom:1px solid #11141a}
.cr-panel>h3{margin:0;padding:5px 10px;font-size:11px;letter-spacing:.04em;text-transform:uppercase;background:#2e3541;color:#aeb7c6;cursor:pointer;display:flex;justify-content:space-between}
.cr-body{padding:6px 10px;display:grid;gap:6px}
.cr-grid2{display:grid;grid-template-columns:1fr 1fr;gap:4px 6px}
.cr-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
.cr-body label{display:flex;gap:6px;align-items:center;justify-content:space-between}
.cr-side input,.cr-side select,.cr-ctx input,.cr-ctx select{background:#1b1f27;color:#e5e7eb;border:1px solid #3a4352;border-radius:4px;padding:2px 5px;min-width:0;font:inherit}
.cr-side input[type=number]{width:66px}.cr-side input[type=color],.cr-ctx input[type=color]{padding:0;width:30px;height:20px}
.cr-layer{display:flex;gap:2px;align-items:center;padding:1px 4px;border-radius:4px;cursor:pointer}
.cr-layer.act{background:#364b6b}
.cr-layer .cr-btn{padding:1px 4px}
.cr-sw{display:flex;flex-wrap:wrap;gap:4px}
.cr-sw button{width:22px;height:22px;border:1px solid #fff5;border-radius:4px;cursor:pointer;padding:0}
.cr-tpl{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.cr-tpl button{background:#1b1f27;color:inherit;border:1px solid #3a4352;border-radius:6px;padding:5px 3px;cursor:pointer;font:11px/1.2 inherit}
.cr-tpl button:hover{border-color:#3b82f6}
.cr-status{display:flex;gap:16px;padding:3px 10px;background:#262b36;border-top:1px solid #11141a;color:#9aa4b5;align-items:center}
.cr-modal{position:fixed;inset:0;background:#000a;display:grid;place-items:center;z-index:50}
.cr-modal>div{background:#2b313d;padding:18px 22px;border-radius:10px;max-width:560px;max-height:80vh;overflow:auto}
.cr-new{background:#2563eb;color:#fff;margin-right:8px;font-weight:700}
.cr-backdrop{position:fixed;inset:0;z-index:35}
.cr-home{padding:24px;min-height:100vh;background:#1b1f27;color:#e5e7eb}
.cr-home .cr-tpl{grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.cr-home .cr-tpl button{padding:12px;font-size:14px}
.cr-popover{position:fixed;left:50%;top:calc(50% + 18px);transform:translate(-50%,-50%);z-index:45;width:min(860px,94vw);max-height:calc(100vh - 110px);display:flex;flex-direction:column;background:#ffffff;color:#111827;border-radius:14px;box-shadow:0 24px 64px #000b;overflow:hidden}
.cr-pop-head{padding:14px 18px;background:linear-gradient(90deg,#1d4ed8,#06b6d4);color:#fff;display:flex;align-items:baseline;gap:12px}
.cr-pop-head h3{margin:0;font-size:17px}
.cr-pop-close{margin-left:auto;background:#ffffff26;color:#fff;border:0;width:30px;height:30px;border-radius:50%;font-size:16px;line-height:1;cursor:pointer;align-self:center}
.cr-pop-close:hover{background:#ffffff55}
.cr-pop-body{overflow:auto;padding:6px 18px 14px;flex:1}
.cr-pop-body h4{margin:14px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
.cr-popover .cr-tpl{grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.cr-popover .cr-tpl button{display:flex;align-items:center;gap:10px;text-align:left;background:#1b1f27;color:#e5e7eb;border:1px solid #3a4352;border-radius:8px;padding:8px 10px;cursor:pointer;font-size:13px;line-height:1.25;font-family:inherit}
.cr-popover .cr-tpl button:hover{background:#273244;border-color:#3b82f6;box-shadow:0 4px 12px #0004}
.cr-tpl-text{display:grid;gap:2px}
.cr-tpl-text small{opacity:.7}
.cr-thumb{flex:none;width:52px;height:40px;display:grid;place-items:center}
.cr-thumb i{display:block;border:2px solid;border-radius:2px}
.cr-pop-foot{padding:10px 18px;border-top:1px solid #e5e7eb;background:#f8fafc;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:12px;color:#111827}
`;
