// Settings (theme, language, currency) + translation. Imported by every page.
const KEY='rd_settings',DEF={lang:'en',theme:'light',skin:'modern',look:'clean',palette:'mahdi',easy:false,fs:'m',density:'cozy',radius:'auto',motion:true,gfx:'auto',accent:'',cur:{sym:'$',pos:'before',dec:2}};
let st={};try{st=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
export const S={...DEF,...st};S.cur={...DEF.cur,...(st.cur||{})};
const HOOKS=[];export const onSave=f=>{HOOKS.push(f)};
export const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}HOOKS.forEach(f=>{try{f()}catch(_){}})};
/* replace this user's settings with the ones saved in their account; returns true when the language changed */
export function adopt(n){const old=S.lang;Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,{...DEF,...n});S.cur={...DEF.cur,...(n.cur||{})};try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}apply();return S.lang!==old}
export const money=n=>{const v=Number(n)||0,d=S.cur.dec,s=v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});return S.cur.pos==='before'?S.cur.sym+s:s+' '+S.cur.sym};
/* ---------- Appearance (v75) ----------
   palette = colour theme (accent + tinted neutrals), look = interface style, theme = mode (light / dark / auto).
   Old settings (skins glass/material/pme, "calm" mode, "round" corners) are migrated in apply(). */
export const PALETTES={mahdi:['Mahdi blue','#1c93c2'],ocean:['Ocean','#0369a1'],sky:['Sky','#0ea5e9'],blue:['Royal blue','#2563eb'],indigo:['Indigo','#4f46e5'],violet:['Violet','#7c3aed'],berry:['Berry','#c026d3'],rose:['Rose','#e11d48'],sunset:['Sunset','#ea580c'],amber:['Amber','#d97706'],emerald:['Emerald','#059669'],teal:['Teal','#0f766e'],forest:['Forest','#3f7d3a'],graphite:['Graphite','#475569'],sand:['Sand (warm)','#b45309']};
export const LOOKS={clean:['Clean','Calm white cards, light shadows. Best for everyday work.'],soft:['Soft','Rounder, airy and gentle, with a soft coloured background.'],bold:['Bold','Coloured top bar and strong buttons. Easy to find things fast.'],glass:['Glass','Frosted see-through cards on a colour gradient.'],flat:['Flat','No shadows, thin lines, tight and fast. For heavy data work.'],contrast:['High contrast','Darker text and borders, thick focus ring. Easiest to read.']};
export const QUICK=[['Mahdi (default)',{look:'clean',palette:'mahdi',theme:'light'}],['Ocean glass',{look:'glass',palette:'ocean',theme:'light'}],['Midnight',{look:'clean',palette:'indigo',theme:'dark'}],['Warm sand',{look:'soft',palette:'sand',theme:'light'}],['Emerald bold',{look:'bold',palette:'emerald',theme:'light'}],['Graphite pro',{look:'flat',palette:'graphite',theme:'light'}],['Rose soft',{look:'soft',palette:'rose',theme:'light'}],['Night glass',{look:'glass',palette:'violet',theme:'dark'}],['Sunset bold',{look:'bold',palette:'sunset',theme:'light'}],['High contrast',{look:'contrast',palette:'blue',theme:'light'}]];
const hx=h=>{h=String(h||'').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16)||0;return [n>>16&255,n>>8&255,n&255]};
const mix=(a,b,w)=>{const A=hx(a),B=hx(b);return '#'+A.map((v,i)=>Math.round(v*w+B[i]*(1-w)).toString(16).padStart(2,'0')).join('')};
const WARM={light:{'--bg':'#f5f1e9','--card':'#fffdf8','--ink':'#22313a','--mut':'#677780','--line':'#e7dfd1','--sub':'#faf6ef'},dark:{'--bg':'#14110d','--card':'#1d1914','--ink':'#efe7da','--mut':'#a89b8a','--line':'#332c23','--sub':'#18140f'}};
function themeVars(pal,mode,accent){const ac=accent||(PALETTES[pal]||PALETTES.mahdi)[1];
 const V=mode==='dark'?{'--bg':mix(ac,'#0a0e14',.05),'--card':mix(ac,'#121821',.05),'--ink':'#e8edf4','--mut':'#97a3b6','--line':mix(ac,'#232d3b',.08),'--sub':mix(ac,'#0e141c',.04),'--hdr':'#080b10','--bad':'#ff8a80','--ok':'#47cd89','--warn':'#fdb022','--ac':mix(ac,'#ffffff',.86)}
  :{'--bg':mix(ac,'#f4f6f9',.035),'--card':'#ffffff','--ink':'#101828','--mut':'#5a6476','--line':mix(ac,'#e2e7ee',.06),'--sub':mix(ac,'#f8fafc',.03),'--hdr':mix(ac,'#0b1220',.35),'--bad':'#d92d20','--ok':'#079455','--warn':'#dc6803','--ac':ac};
 if(pal==='sand'&&!accent)Object.assign(V,WARM[mode==='dark'?'dark':'light']);
 return V}
const mq=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;
export const modeOf=()=>S.theme==='auto'?(mq&&mq.matches?'dark':'light'):(S.theme==='dark'?'dark':'light');
function migrate(){let ch=false;const set=(k,v)=>{if(S[k]!==v){S[k]=v;ch=true}};
 if(S.skin&&S.skin!=='modern'){if(!st.look)set('look',{glass:'glass',material:'bold',pme:'flat'}[S.skin]||'clean');set('skin','modern')}
 if(S.theme==='calm'){set('theme','light');if(!S.accent&&(st.palette||'sky')==='sky')set('palette','sand')}
 if(!LOOKS[S.look])set('look','clean');if(!PALETTES[S.palette])set('palette','mahdi');if(S.radius==='round'&&!S.radiusSet)set('radius','auto');
 if(ch)try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
/* Graphics (v76): 'full', 'lite' or 'auto'. Auto switches to lite on computers with a weak or software graphics card,
   measured once and remembered on this computer (rd_gpu). Lite drops blur, glass and looping background effects. */
const GPU='rd_gpu',gpuGet=()=>{try{return localStorage.getItem(GPU)||''}catch(_){return ''}};
export const isLite=()=>S.gfx==='lite'||(S.gfx!=='full'&&gpuGet()==='low');
function gpuProbe(){if(S.gfx!=='auto'||gpuGet())return;const done=v=>{try{localStorage.setItem(GPU,v)}catch(_){}if(v==='low')apply()};
 try{const n=navigator,c=document.createElement('canvas'),g=c.getContext('webgl')||c.getContext('experimental-webgl');
  if(!g)return done('low');const i=g.getExtension('WEBGL_debug_renderer_info'),rn=i?String(g.getParameter(i.UNMASKED_RENDERER_WEBGL)):'';
  if(/swiftshader|llvmpipe|software|basic render/i.test(rn)||(n.hardwareConcurrency&&n.hardwareConcurrency<=2)||(n.deviceMemory&&n.deviceMemory<=2))return done('low')}catch(_){}
 /* frame-rate check while the page is animating: slow frames mean the graphics card struggles */
 setTimeout(()=>{if(document.hidden)return;const f=[];let l=0;const s=ts=>{if(l)f.push(ts-l);l=ts;if(f.length<60)requestAnimationFrame(s);
  else{f.sort((a,b)=>a-b);const med=f[30],slow=f.filter(x=>x>40).length;done(med>22||slow>9?'low':'ok')}};requestAnimationFrame(s)},1800)}
export function apply(){const r=document.documentElement;if(isLite())r.dataset.lite='1';else delete r.dataset.lite;['--bg','--card','--ink','--mut','--line','--ac','--hdr','--bad','--sub','--ok','--warn'].forEach(k=>r.style.removeProperty(k));
 // pages marked data-fixed-design (login) keep their own look: only the language follows the saved settings
 if(r.hasAttribute('data-fixed-design')){['theme','skin','easy','fs','density','radius','look','motion'].forEach(k=>delete r.dataset[k]);r.lang=S.lang;r.dir=S.lang==='ar'?'rtl':'ltr';return}
 migrate();const mode=modeOf(),V=themeVars(S.palette,mode,S.accent);
 if(S.look==='contrast')Object.assign(V,mode==='dark'?{'--ink':'#ffffff','--mut':'#cfd8e3','--line':'#5b6b80'}:{'--ink':'#000000','--mut':'#30394a','--line':'#8a95a6'});
 Object.entries(V).forEach(([k,v])=>r.style.setProperty(k,v));r.classList.toggle('embed',window.self!==window.top);if(new URLSearchParams(location.search).get('focus'))r.classList.add('pos-focus');
 r.dataset.theme=mode;r.dataset.skin='modern';r.dataset.look=S.look||'clean';r.dataset.easy=S.easy?'1':'0';r.dataset.fs=S.fs;r.dataset.density=S.density||'cozy';r.dataset.radius=S.radius||'auto';r.dataset.motion=S.motion===false?'off':'on';r.lang=S.lang;r.dir=S.lang==='ar'?'rtl':'ltr';
 const tc=document.querySelector('meta[name=theme-color]');if(tc)tc.content=mode==='dark'?'#0a0e14':V['--ac']}
if(mq&&mq.addEventListener)mq.addEventListener('change',()=>{if(S.theme==='auto')apply()});
apply();gpuProbe();
export const setLang=l=>{S.lang=l;save();location.reload()};
const css=`html[data-fs=s] body{font-size:13.5px!important}html[data-fs=l] body{font-size:17px!important}html[data-fs=xl] body{font-size:18.5px!important}
html[dir=rtl] th,html[dir=rtl] td{text-align:right!important}html[dir=rtl] body{font-family:Tahoma,"Segoe UI",system-ui,sans-serif}
html[data-easy="1"] body{font-size:17px!important;line-height:1.6}
html[data-easy="1"] main button,html[data-easy="1"] main input,html[data-easy="1"] main select,html[data-easy="1"] dialog input,html[data-easy="1"] dialog select,html[data-easy="1"] dialog button{padding:12px 15px!important;border-radius:12px!important}
html[data-easy="1"] .card,html[data-easy="1"] .tbl,html[data-easy="1"] .stat,html[data-easy="1"] .pr,html[data-easy="1"] .pt{border-radius:18px!important}
html[data-easy="1"] th,html[data-easy="1"] td{padding:15px 14px!important}html[data-easy="1"] .stat b{font-size:36px!important}html[data-easy="1"] .stats{gap:14px!important}
html[data-easy="1"] .tbl table{min-width:0!important}html[data-easy="1"] .tbl th:nth-child(3),html[data-easy="1"] .tbl td:nth-child(3),html[data-easy="1"] .tbl th:nth-child(7),html[data-easy="1"] .tbl td:nth-child(7){display:none}
html[data-theme=dark] main input,html[data-theme=dark] main select,html[data-theme=dark] main textarea,html[data-theme=dark] dialog input,html[data-theme=dark] dialog select,html[data-theme=dark] dialog textarea,html[data-theme=dark] #login input,html[data-theme=dark] main button:not(.p),html[data-theme=dark] dialog button:not(.p),html[data-theme=dark] .bt{background:var(--card);color:var(--ink);border-color:var(--line)}
html[data-theme=dark] .stat,html[data-theme=dark] .pr,html[data-theme=dark] .pt,html[data-theme=dark] .kp div,html[data-theme=dark] .card,html[data-theme=dark] .tbl,html[data-theme=dark] dialog,html[data-theme=dark] #login{background:var(--card);color:var(--ink)}
html[data-theme=dark] th{background:#1f2c35!important;color:var(--mut)}html[data-theme=dark] .bd{background:#26343e;color:var(--ink)}html[data-theme=dark] .tabs button.on{color:#fff}
.loc{display:inline-block;background:#e8f1ff;color:#0a3d91;border:1px solid #b9d0f5;border-radius:6px;padding:0 6px;font-size:12px;font-weight:700;white-space:nowrap;margin:1px 2px 1px 0}
.dvk{border:1px solid #cfd8e0;border-radius:10px;padding:10px;display:grid;gap:8px}.dvk label.ck{display:inline-flex;align-items:center;gap:6px;margin-inline-end:14px;color:inherit;font-size:inherit}.dvk label.ck input{width:auto;min-height:0}
html[data-skin=pme] body{font:13px/1.35 Tahoma,"Segoe UI",Arial,sans-serif!important;background:#fff;padding-bottom:28px}
html[data-skin=pme] header{background:#f3f3f3!important;color:#111!important;padding:4px 10px!important;border-bottom:1px solid #b9b9b9;position:static!important}
html[data-skin=pme] header h1{font-size:13px!important;color:#222}html.pme-nav header button[onclick]{display:none!important}
html[data-skin=pme] header button,html[data-skin=pme] header select{color:#111!important;background:#fff!important;border:1px solid #aaa!important;border-radius:2px!important;padding:3px 8px!important;min-height:0}
html[data-skin=pme] header .bd{background:#dbe7f6!important;color:#0a2a66!important}
.pm-bar{display:flex;flex-wrap:wrap;background:#f0f0f0;border-bottom:1px solid #c5c5c5;font-size:13px}.pm-menu{position:relative}.pm-menu>span{display:block;padding:5px 12px;cursor:pointer;user-select:none}.pm-menu:hover>span,.pm-menu.open>span{background:#cfe3f8}
.pm-dd{display:none;position:absolute;top:100%;inset-inline-start:0;min-width:230px;background:#fff;border:1px solid #999;box-shadow:2px 3px 6px #0004;z-index:60}.pm-menu:hover .pm-dd,.pm-menu.open .pm-dd{display:block}.pm-dd a{display:block;padding:6px 14px;color:#111;text-decoration:none}.pm-dd a:hover{background:#cfe3f8}
.pm-tabs{display:flex;background:#b7d1f2;padding:3px 6px 0}.pm-tabs span{padding:4px 22px;cursor:pointer;border:1px solid #8aa;border-bottom:0;margin-inline-end:2px;background:#d6e6fa;border-radius:3px 3px 0 0;color:#123}.pm-tabs span.on{background:#e9f2fd;font-weight:700}
.pm-ribwrap{display:flex;align-items:center;gap:6px;padding:6px 8px;background:linear-gradient(#eaf3fe,#c3d9f4);border-bottom:1px solid #8aa;overflow-x:auto}.pm-rib{display:none;gap:4px}.pm-rib.on{display:flex}
.pm-rib a,.pm-right a{display:flex;flex-direction:column;align-items:center;min-width:72px;padding:4px 6px;text-decoration:none;color:#0b2a66;font-size:12px;border:1px solid transparent;border-radius:3px;text-align:center;white-space:nowrap}.pm-rib a:hover,.pm-rib a.on,.pm-right a:hover{background:#fde7a0;border-color:#c9a53a}
.pm-rib a i,.pm-right a i{font-style:normal;font-size:26px;line-height:1.1}.pm-shop{margin:0 auto;font-weight:800;color:#0a2a8a;font-size:20px;letter-spacing:.5px;white-space:nowrap;padding:0 14px}.pm-right{display:flex;gap:2px}
.pm-status{position:fixed;bottom:0;left:0;right:0;background:#d6e6fa;border-top:1px solid #8aa;font-size:12px;padding:3px 10px;z-index:20;color:#123;white-space:nowrap;overflow:hidden}
html[data-skin=pme] th{background:#dbe7f6!important;color:#0a2a66!important;border:1px solid #b5c4d8!important;font-weight:700;padding:4px 6px!important}
html[data-skin=pme] td{border:1px solid #dfe6ee!important;padding:3px 6px!important}html[data-skin=pme] .card,html[data-skin=pme] .tbl{border-radius:0!important;border-color:#9fb4cf!important}
html[data-skin=pme] tr.psel td{background:#0a78d7!important;color:#fff!important}html[data-skin=pme] tr.psel td small{color:#dbe9ff}
html[data-skin=pme] button{border-radius:2px!important;background:linear-gradient(#fff,#e1e1e1)!important;color:#111!important;border:1px solid #9a9a9a!important}
html[data-skin=pme] button.p{background:linear-gradient(#eaf8ea,#b6e0b6)!important;color:#0a4a0a!important;border-color:#6aa86a!important}html[data-skin=pme] button.d{background:linear-gradient(#fff3f3,#f1c3c3)!important;color:#8a0f0f!important;border-color:#c98a8a!important}
html[data-skin=pme] .tabs button.on{background:#0a78d7!important;color:#fff!important}html[data-skin=pme] input,html[data-skin=pme] select,html[data-skin=pme] textarea{border-radius:2px!important;border-color:#9fb4cf!important}
html[data-skin=pme] td.pc-buy{background:#c8f2c8!important}html[data-skin=pme] td.pc-w{background:#c8dcf2!important}html[data-skin=pme] td.pc-rep{background:#d9c6f5!important}html[data-skin=pme] td.pc-sale{background:#f5c6c6!important}
html[data-skin=pme] #tb button{min-height:54px;font-weight:700}html[data-skin=pme] #tb button:nth-child(1){background:linear-gradient(#fde4e4,#f1a9a9)!important}html[data-skin=pme] #tb button:nth-child(2){background:linear-gradient(#fff8c8,#f1e07a)!important}html[data-skin=pme] #tb button:nth-child(3){background:linear-gradient(#e4f6e4,#a9dba9)!important}html[data-skin=pme] #tb button:nth-child(4){background:linear-gradient(#e0f2ff,#9fd0f2)!important}html[data-skin=pme] #tb button:nth-child(5){background:linear-gradient(#f1e4ff,#cda9f1)!important}html[data-skin=pme] #tb button:nth-child(6){background:linear-gradient(#d6f5ee,#7fd6c0)!important}
html[data-skin=pme] .tot{background:#d4b0ff;padding:6px 12px;border:1px solid #9a7ac4}html[data-skin=pme] #tt{font-size:48px;color:#e00000}
@media(max-width:700px){.pm-bar{display:none}.pm-shop{display:none}.pm-status{font-size:11px}}


.chip2{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;font-weight:600;font-size:12.5px;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);white-space:nowrap}.chip2 i{width:8px;height:8px;border-radius:50%;background:var(--c)}
html[data-skin=modern] body{background:var(--bg)}html[data-skin=modern] .card,html[data-skin=modern] .tbl,html[data-skin=modern] .kp div,html[data-skin=modern] .stat,html[data-skin=modern] .lane,html[data-skin=modern] .dc,html[data-skin=modern] .tk,html[data-skin=modern] .pr,html[data-skin=modern] .pt,html[data-skin=modern] .k2,html[data-skin=modern] .panel,html[data-skin=modern] dialog,html[data-skin=modern] #login{border-radius:16px;box-shadow:0 1px 2px rgba(16,24,40,.05),0 6px 20px rgba(16,24,40,.06)}html[data-skin=modern] th{background:transparent!important}
html[data-skin=glass]{--glass:rgba(255,255,255,.58);--glassb:rgba(255,255,255,.72)}html[data-skin=glass][data-theme=dark]{--glass:rgba(24,30,48,.52);--glassb:rgba(255,255,255,.13)}
html[data-skin=glass] body{background:radial-gradient(900px 600px at 6% -8%,color-mix(in srgb,var(--ac) 40%,transparent),transparent 62%),radial-gradient(800px 600px at 100% 8%,color-mix(in srgb,var(--ac) 22%,#ff7ad9 28%),transparent 56%),radial-gradient(900px 700px at 50% 112%,color-mix(in srgb,var(--ac) 28%,#59f0c4 26%),transparent 62%),var(--bg)!important;background-attachment:fixed}
html[data-skin=glass] .card,html[data-skin=glass] .tbl,html[data-skin=glass] .kp div,html[data-skin=glass] .stat,html[data-skin=glass] .lane,html[data-skin=glass] .dc,html[data-skin=glass] .tk,html[data-skin=glass] .pr,html[data-skin=glass] .pt,html[data-skin=glass] .k2,html[data-skin=glass] .panel,html[data-skin=glass] dialog,html[data-skin=glass] #login{background:var(--glass)!important;-webkit-backdrop-filter:blur(26px) saturate(180%);backdrop-filter:blur(26px) saturate(180%);border:1px solid var(--glassb)!important;border-radius:22px!important;box-shadow:0 12px 40px rgba(20,30,90,.14),inset 0 1px 0 rgba(255,255,255,.55)!important;color:var(--ink)}
html[data-skin=glass] .k2,html[data-skin=glass] .panel,html[data-skin=glass] .card,html[data-skin=glass] .stat,html[data-skin=glass] .dc,html[data-skin=glass] .tk,html[data-skin=glass] .pr{transition:transform .3s cubic-bezier(.2,.9,.3,1.2),box-shadow .3s;animation:rise .6s both cubic-bezier(.2,.9,.3,1)}
html[data-skin=glass] .k2:hover,html[data-skin=glass] .stat:hover,html[data-skin=glass] .pr:hover,html[data-skin=glass] .dc:hover{transform:translateY(-4px) scale(1.012)}
@keyframes rise{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}
html[data-skin=glass] dialog::backdrop{-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);background:rgba(15,20,45,.32)}html[data-skin=glass] th{background:transparent!important}
html[data-skin=glass] button:not(.p):not(.d){background:rgba(255,255,255,.5)!important;border:1px solid rgba(255,255,255,.75)!important;border-radius:14px!important;color:var(--ink)!important}html[data-skin=glass][data-theme=dark] button:not(.p):not(.d){background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.14)!important}
html[data-skin=glass] input,html[data-skin=glass] select,html[data-skin=glass] textarea{background:rgba(255,255,255,.5)!important;border:1px solid rgba(255,255,255,.75)!important;border-radius:14px!important;color:var(--ink)!important}html[data-skin=glass][data-theme=dark] input,html[data-skin=glass][data-theme=dark] select,html[data-skin=glass][data-theme=dark] textarea{background:rgba(255,255,255,.07)!important;border-color:rgba(255,255,255,.14)!important}
html[data-skin=material] body{background:color-mix(in srgb,var(--ac) 7%,var(--bg))!important}
html[data-skin=material] .card,html[data-skin=material] .tbl,html[data-skin=material] .kp div,html[data-skin=material] .stat,html[data-skin=material] .lane,html[data-skin=material] .dc,html[data-skin=material] .tk,html[data-skin=material] .pr,html[data-skin=material] .pt,html[data-skin=material] .k2,html[data-skin=material] .panel,html[data-skin=material] dialog,html[data-skin=material] #login{background:color-mix(in srgb,var(--ac) 8%,var(--card))!important;border:0!important;border-radius:28px!important;box-shadow:none!important}html[data-skin=material] dialog{border-radius:32px!important}html[data-skin=material] th{background:transparent!important}
html[data-skin=material] button{border-radius:999px!important;font-weight:600}html[data-skin=material] button:not(.p):not(.d){background:color-mix(in srgb,var(--ac) 14%,var(--card))!important;border-color:transparent!important;color:var(--ink)!important}html[data-skin=material] button.p{background:var(--ac)!important;border-color:var(--ac)!important;color:#fff!important}
html[data-skin=material] input,html[data-skin=material] select,html[data-skin=material] textarea{border-radius:18px!important;border:1.5px solid color-mix(in srgb,var(--ac) 25%,var(--line))!important;background:color-mix(in srgb,var(--ac) 5%,var(--card))!important;color:var(--ink)}html[data-skin=material] .tabs button.on{background:color-mix(in srgb,var(--ac) 28%,var(--card))!important;color:var(--ink)!important}
[hidden]{display:none!important}html.embed #tabs{display:none!important}html.embed header,html.embed .pm-bar,html.embed .pm-tabs,html.embed .pm-ribwrap,html.embed .pm-status{display:none!important}html.embed body{padding-bottom:0!important}html.embed main{max-width:none!important;padding:18px 22px!important}
html.pos-focus main{max-width:none!important;padding:10px 14px!important}html.pos-focus .pos{grid-template-columns:minmax(0,1fr) 470px!important}html.pos-focus #st{display:none}html.pos-focus #gr{max-height:calc(100vh - 300px);overflow:auto}html.pos-focus #cl2{max-height:calc(100vh - 470px);overflow:auto}html.pos-focus .grid{grid-template-columns:repeat(auto-fill,minmax(180px,1fr))}
.rdback{position:fixed;top:10px;inset-inline-start:12px;z-index:99;padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);box-shadow:0 4px 14px #0003;cursor:pointer;font-weight:600}
@media(max-width:700px){
 header{flex-wrap:nowrap!important;overflow-x:auto;white-space:nowrap;gap:8px!important;padding:10px 12px!important}header h1{font-size:16px!important;flex:none!important;margin-inline-end:6px}header button,header select,header span{flex:none}
 main{padding:12px!important}.tabs{flex-wrap:nowrap!important;overflow-x:auto}.tabs button{flex:none}
 input,select,textarea{font-size:16px!important}button,select,input{min-height:42px}input[type=checkbox]{min-height:0}
 dialog{width:100vw!important;max-width:100vw!important;max-height:100vh;border-radius:0!important;margin:0!important}.g,form.m{grid-template-columns:1fr!important;padding:14px!important}.fa{flex-wrap:wrap}
 .sticky{position:static!important}.pos{grid-template-columns:1fr!important}.kp{grid-template-columns:repeat(2,1fr)!important}.bar>*{min-width:0!important;flex:1 1 140px}
 main table.stack{min-width:0!important;display:block}main table.stack thead{display:none}main table.stack tbody{display:block}
 main table.stack tr{display:block;border:1px solid var(--line);border-radius:12px;margin:8px 0;padding:6px 8px;background:var(--card)}
 main table.stack td{display:flex;justify-content:space-between;align-items:center;gap:12px;border:0!important;padding:5px 2px!important;text-align:end!important}
 main table.stack td::before{content:attr(data-label);color:var(--mut);font-size:13px;text-align:start;flex:none}main table.stack td:not([data-label])::before{content:none}
 main table.stack td[colspan]{display:block;text-align:center!important}
 .tbl,.card{overflow-x:visible!important}.cols,.g2{grid-template-columns:1fr!important}
}`;
const RAW=`Scheduled reports|Rapports programmés|التقارير المجدولة
Daily report (every day)|Rapport quotidien (chaque jour)|التقرير اليومي (كل يوم)
Weekly report on|Rapport hebdomadaire le|التقرير الأسبوعي يوم
Monthly report (last day of the month)|Rapport mensuel (dernier jour du mois)|التقرير الشهري (آخر يوم في الشهر)
Phone notification to admins|Notification téléphone aux admins|إشعار الهاتف للمدير
Preview daily report|Aperçu du rapport quotidien|معاينة التقرير اليومي
Preview weekly report|Aperçu du rapport hebdomadaire|معاينة التقرير الأسبوعي
Preview monthly report|Aperçu du rapport mensuel|معاينة التقرير الشهري
Defaults|Valeurs par défaut|الافتراضيات
Default|Par défaut|افتراضي
Empty fields use your defaults|Les champs vides prennent vos valeurs par défaut|الحقول الفارغة تأخذ القيم الافتراضية
Where does the money go?|Où va l’argent ?|أين يذهب المال؟
Repairs|Réparations|الإصلاحات
Accounting|Comptabilité|المحاسبة
Reports|Rapports|التقارير
Send the receipt by WhatsApp|Envoyer le reçu par WhatsApp|إرسال الإيصال عبر واتساب
📎 Share PDF|📎 Partager le PDF|📎 مشاركة PDF
💬 WhatsApp customer|💬 WhatsApp client|💬 واتساب العميل
This customer has no phone number.|Ce client n’a pas de numéro de téléphone.|هذا العميل ليس لديه رقم هاتف.
Excel|Excel|Excel
Export to Excel (CSV)|Exporter vers Excel (CSV)|تصدير إلى Excel (CSV)
KPIs|Indicateurs clés|المؤشرات
Printers|Imprimantes|الطابعات
Receipts|Reçus|الإيصالات
Device tickets & labels|Étiquettes appareils|ملصقات الأجهزة
Special invoices|Factures spéciales|الفواتير الخاصة
Reports & statistics|Rapports et statistiques|التقارير والإحصائيات
Customer receipts, sale tickets, credit notes (thermal 80 mm)|Reçus clients, tickets de vente, avoirs (thermique 80 mm)|إيصالات العملاء وتذاكر البيع (حرارية 80 مم)
Sticker glued to the device, part labels (45 × 35 mm)|Étiquette collée sur l’appareil, étiquettes pièces (45 × 35 mm)|ملصق على الجهاز وملصقات القطع (45 × 35 مم)
Sales and purchase invoices, delivery notes (A4)|Factures de vente et d’achat, bons de livraison (A4)|فواتير البيع والشراء ووصولات التسليم (A4)
Proforma and credit note invoices (A4)|Factures proforma et avoirs (A4)|الفواتير الأولية وفواتير الإرجاع (A4)
Dashboards, KPIs, statistics, staff reports (A4)|Tableaux de bord, KPI, statistiques, rapports (A4)|لوحات المتابعة والمؤشرات والإحصائيات (A4)
Default printer|Imprimante par défaut|الطابعة الافتراضية
Print directly (QZ Tray)|Imprimer directement (QZ Tray)|طباعة مباشرة (QZ Tray)
Test|Tester|تجربة
Test print|Impression de test|طباعة تجريبية
Save printers|Enregistrer les imprimantes|حفظ الطابعات
🔍 Find printers|🔍 Chercher les imprimantes|🔍 البحث عن الطابعات
Saved ✓ (this computer)|Enregistré ✓ (cet ordinateur)|تم الحفظ ✓ (هذا الجهاز)
QZ Tray not found|QZ Tray introuvable|لم يتم العثور على QZ Tray
printers found.|imprimantes trouvées.|طابعات.
QZ Tray is running. Documents print straight to the chosen printer, without the print window.|QZ Tray est actif. Les documents partent directement vers l’imprimante choisie, sans fenêtre d’impression.|QZ Tray يعمل. تُطبع المستندات مباشرة على الطابعة المختارة دون نافذة الطباعة.
Direct printing needs the free QZ Tray app on this computer. Without it, the print window opens and a message tells you which printer to pick.|L’impression directe nécessite l’application gratuite QZ Tray sur cet ordinateur. Sans elle, la fenêtre d’impression s’ouvre et un message indique l’imprimante à choisir.|الطباعة المباشرة تحتاج تطبيق QZ Tray المجاني على هذا الجهاز. بدونه تُفتح نافذة الطباعة وتظهر رسالة باسم الطابعة المطلوبة.
is not in the problem list yet.|n’est pas encore dans la liste des pannes.|غير موجود في قائمة الأعطال بعد.
Add it for everyone?|L’ajouter pour tout le monde ?|إضافته للجميع؟
Add to list|Ajouter à la liste|أضف إلى القائمة
Only this ticket|Seulement ce ticket|لهذه التذكرة فقط
Added to the problem list|Ajouté à la liste des pannes|أضيف إلى قائمة الأعطال
Saved on this computer only. Ask the admin to publish the new Firestore rules to share it.|Enregistré sur cet ordinateur seulement. Demandez à l’admin de publier les nouvelles règles Firestore pour le partager.|حُفظ على هذا الجهاز فقط. اطلب من المسؤول نشر قواعد Firestore الجديدة لمشاركته.
Add photos of what you find during the repair, like water damage or a swollen battery.|Ajoutez des photos de ce que vous trouvez pendant la réparation, comme une oxydation ou une batterie gonflée.|أضف صور ما تجده أثناء الإصلاح، مثل أثر الماء أو بطارية منتفخة.
No camera found. Choose a picture instead.|Aucune caméra trouvée. Choisissez une image.|لم يتم العثور على كاميرا. اختر صورة بدلاً من ذلك.
Default device type|Type d'appareil par défaut|نوع الجهاز الافتراضي
Default repair level|Niveau de réparation par défaut|مستوى الإصلاح الافتراضي
Default problem|Panne par défaut|العطل الافتراضي
Default technician|Technicien par défaut|الفني الافتراضي
Default accessories|Accessoires par défaut|الملحقات الافتراضية
Standard defaults|Valeurs standard|القيم القياسية
Save as my defaults|Enregistrer comme mes valeurs|حفظ كقيم افتراضية لي
Customer & device|Client et appareil|الزبون والجهاز
Problem & condition|Panne et état|العطل والحالة
Price & planning|Prix et planning|السعر والتخطيط
Unknown device|Appareil inconnu|جهاز غير معروف
Edit ticket|Modifier le ticket|تعديل التذكرة
Optional|Facultatif|اختياري
Density|Densité|الكثافة
Compact|Compact|مضغوط
Comfortable|Confortable|مريح
Spacious|Aéré|واسع
Corners|Coins|الحواف
Sharp|Nets|حادة
Rounded|Arrondis|مستديرة
Soft|Doux|ناعمة
Layout|Disposition|التخطيط
Search pages and actions…|Rechercher pages et actions…|ابحث عن الصفحات والإجراءات…
Search|Rechercher|بحث
Favorites|Favoris|المفضلة
Recent|Récents|الأخيرة
All pages|Toutes les pages|كل الصفحات
Pin to favorites|Épingler aux favoris|تثبيت في المفضلة
Unpin|Désépingler|إلغاء التثبيت
No match|Aucun résultat|لا نتائج
to open|pour ouvrir|للفتح
to move|pour naviguer|للتنقل
Quick search|Recherche rapide|بحث سريع
Dashboard|Tableau de bord|لوحة التحكم
Inventory|Inventaire|المخزون
POS|Caisse|نقطة البيع
Sign out|Déconnexion|تسجيل الخروج
Sign in|Connexion|تسجيل الدخول
⚙ Settings|⚙ Paramètres|⚙ الإعدادات
Settings|Paramètres|الإعدادات
New quote|Nouveau devis|عرض سعر جديد
+ New ticket|+ Nouveau ticket|+ تذكرة جديدة
New ticket|Nouveau ticket|تذكرة جديدة
Wrong email or password.|E-mail ou mot de passe incorrect.|البريد أو كلمة المرور غير صحيحة.
Email|E-mail|البريد الإلكتروني
Password|Mot de passe|كلمة المرور
All tickets|Tous les tickets|كل التذاكر
Reception|Réception|الاستقبال
Diagnose|Diagnostic|التشخيص
Waiting approval|Attente d'accord|بانتظار الموافقة
Waiting parts|Attente de pièces|بانتظار القطع
Repair|Réparation|الإصلاح
Ready for pickup|Prêt à retirer|جاهز للاستلام
Returned|Restitué|تم التسليم
Search name, phone, model or code|Rechercher nom, téléphone, modèle ou code|ابحث بالاسم أو الهاتف أو الموديل أو الرمز
Hide returned|Masquer les restitués|إخفاء المسلّمة
Code|Code|الرمز
Customer|Client|العميل
Phone|Téléphone|الهاتف
Problem|Panne|العطل
Status|Statut|الحالة
Est. delivery|Livraison est.|التسليم المتوقع
Price|Prix|السعر
Edit|Modifier|تعديل
Parts & quote|Pièces & devis|القطع وعرض السعر
Receipt|Reçu|إيصال
Label|Étiquette|ملصق
Delete|Supprimer|حذف
First name|Prénom|الاسم
Last name|Nom|اللقب
Phone number|Numéro de téléphone|رقم الهاتف
Phone model|Modèle du téléphone|موديل الهاتف
Color|Couleur|اللون
Repair price|Prix de réparation|سعر الإصلاح
Date received|Date de réception|تاريخ الاستلام
Estimated delivery|Livraison estimée|التسليم المتوقع
Cancel|Annuler|إلغاء
Save|Enregistrer|حفظ
Save & print|Enregistrer et imprimer|حفظ وطباعة
No tickets here. Click “New ticket” to add one.|Aucun ticket. Cliquez sur « Nouveau ticket » pour en ajouter.|لا توجد تذاكر. اضغط «تذكرة جديدة» للإضافة.
Track your repair|Suivre votre réparation|تتبع إصلاحك
Enter your tracking code or the phone number you gave us.|Entrez votre code de suivi ou le numéro de téléphone donné.|أدخل رمز التتبع أو رقم الهاتف الذي زودتنا به.
Track|Suivre|تتبع
Return|Restitution|التسليم
Waiting for your approval|En attente de votre accord|بانتظار موافقتك
Waiting for parts|En attente de pièces|بانتظار القطع
Received|Reçu le|تاريخ الاستلام
Quotation|Devis|عرض السعر
Pending|En attente|قيد الانتظار
To be confirmed|À confirmer|سيتم التأكيد
No repair found. Check the code or phone number.|Aucune réparation trouvée. Vérifiez le code ou le numéro.|لم يتم العثور على إصلاح. تحقق من الرمز أو الرقم.
Could not load. Try again in a moment.|Chargement impossible. Réessayez.|تعذر التحميل. حاول مجدداً.
RD-XXXXXX or phone number|RD-XXXXXX ou numéro de téléphone|RD-XXXXXX أو رقم الهاتف
Parts catalog|Catalogue de pièces|كتالوج القطع
Receiving notes|Bons de réception|سندات الاستلام
Delivery notes|Bons de livraison|سندات التسليم
Movements|Mouvements|الحركات
Import|Importer|استيراد
Phone model, e.g. Samsung A17|Modèle, ex. Samsung A17|الموديل مثل Samsung A17
Search tracking no. or part name|Rechercher n° de suivi ou pièce|ابحث برقم التتبع أو اسم القطعة
+ New part|+ Nouvelle pièce|+ قطعة جديدة
+ Receiving note (supplier)|+ Bon de réception (fournisseur)|+ سند استلام (مورّد)
+ Delivery note (customer)|+ Bon de livraison (client)|+ سند تسليم (عميل)
No.|N°|الرقم
Date|Date|التاريخ
Supplier|Fournisseur|المورّد
Lines|Lignes|البنود
Total|Total|المجموع
Part|Pièce|القطعة
Type|Type|النوع
Qty|Qté|الكمية
Balance|Solde|الرصيد
Reference|Référence|المرجع
By|Par|بواسطة
Filter movements by part, model or reference|Filtrer les mouvements|تصفية الحركات
Import existing inventory (Excel or CSV)|Importer un inventaire (Excel ou CSV)|استيراد المخزون (Excel أو CSV)
Download CSV template|Télécharger le modèle CSV|تنزيل نموذج CSV
Tracking number|Numéro de suivi|رقم التتبع
Part name|Nom de la pièce|اسم القطعة
Part type|Type de pièce|نوع القطعة
Quality|Qualité|الجودة
Quantity (opening stock)|Quantité (stock initial)|الكمية (مخزون افتتاحي)
Expiry date|Date d'expiration|تاريخ الانتهاء
Purchase price|Prix d'achat|سعر الشراء
Wholesale price|Prix de gros|سعر الجملة
Normal sale price|Prix de vente normal|سعر البيع العادي
Shelf / location|Étagère / emplacement|الرف / الموقع
Tracking no.|N° de suivi|رقم التتبع
Buy|Achat|الشراء
Wholesale|Gros|جملة
Sale|Vente|البيع
Special|Spécial|خاص
Expiry|Expiration|الانتهاء
Adjust|Ajuster|تعديل الكمية
No items entered for this part.|Aucun article pour cette pièce.|لا توجد عناصر لهذه القطعة.
No parts yet. Add a part or import a file.|Aucune pièce. Ajoutez-en ou importez un fichier.|لا توجد قطع. أضف قطعة أو استورد ملفاً.
Open|Ouvrir|فتح
+ Add line|+ Ajouter une ligne|+ إضافة سطر
Confirm note|Confirmer le bon|تأكيد السند
Supplier / customer|Fournisseur / client|المورّد / العميل
Receiving note – from supplier|Bon de réception – fournisseur|سند استلام – من المورّد
Delivery note – to customer|Bon de livraison – client|سند تسليم – إلى العميل
Part (tracking no. / name)|Pièce (n° / nom)|القطعة (الرقم / الاسم)
Unit price|Prix unitaire|سعر الوحدة
No notes yet.|Aucun bon.|لا توجد سندات.
No movements.|Aucun mouvement.|لا توجد حركات.
Original|Original|أصلي
Third party|Compatible|تجاري
Refurbished|Reconditionné|مجدَّد
LCD|Écran|الشاشة
Battery|Batterie|البطارية
Back glass|Vitre arrière|الزجاج الخلفي
Upper housing|Châssis supérieur|الهيكل العلوي
Lower housing|Châssis inférieur|الهيكل السفلي
Sub board|Carte secondaire|اللوحة الفرعية
Charging port|Connecteur de charge|منفذ الشحن
Antenna|Antenne|الهوائي
Cables|Nappes|الكوابل
Rear camera|Caméra arrière|الكاميرا الخلفية
Front camera|Caméra avant|الكاميرا الأمامية
Camera lens|Vitre caméra|عدسة الكاميرا
Speaker|Haut-parleur|السماعة الخارجية
Earpiece|Écouteur interne|سماعة الأذن
Buttons|Boutons|الأزرار
SIM tray|Tiroir SIM|حامل الشريحة
Vibration motor|Vibreur|محرك الاهتزاز
Fingerprint sensor|Capteur d'empreinte|مستشعر البصمة
Find parts|Trouver des pièces|البحث عن القطع
Quote|Devis|عرض السعر
Item|Article|العنصر
Add service|Ajouter un service|إضافة خدمة
Service price|Prix du service|سعر الخدمة
Cleaning service|Nettoyage|خدمة التنظيف
Software service|Service logiciel|خدمة البرمجيات
Cosmetic service|Service esthétique|خدمة تجميلية
Other…|Autre…|أخرى…
Nothing quoted yet.|Rien dans le devis.|لا شيء في عرض السعر بعد.
Add to quote|Ajouter au devis|أضف إلى العرض
Request|Demander|طلب
Use (deduct)|Utiliser (déduire)|استخدام (خصم)
Return to stock|Remettre en stock|إرجاع للمخزون
quoted|proposé|مُسعَّر
requested|demandé|مطلوب
used|utilisé|مستخدم
Service|Service|خدمة
No inventory items for this part and model.|Aucun article en stock pour cette pièce et ce modèle.|لا توجد عناصر في المخزون لهذه القطعة والموديل.
Type a phone model to see its parts.|Saisissez un modèle pour voir ses pièces.|اكتب موديل الهاتف لعرض قطعه.
Out of stock|Rupture de stock|نفد من المخزون
Ticket not found.|Ticket introuvable.|التذكرة غير موجودة.
OK|OK|موافق
Type the phone model and press OK.|Saisissez le modèle puis appuyez sur OK.|اكتب موديل الهاتف ثم اضغط موافق.
Quote summary|Récapitulatif du devis|ملخص عرض السعر
Nothing added yet.|Rien d'ajouté.|لم تتم إضافة شيء.
Add|Ajouter|إضافة
+ Add service|+ Ajouter un service|+ إضافة خدمة
Customer approved – submit|Client d'accord – valider|وافق العميل – إرسال
New repair ticket|Nouveau ticket de réparation|تذكرة إصلاح جديدة
Back to quote|Retour au devis|العودة لعرض السعر
Create ticket & print receipt|Créer le ticket et imprimer le reçu|إنشاء التذكرة وطباعة الإيصال
No compatible items in inventory.|Aucun article compatible.|لا توجد عناصر متوافقة.
POS – Selling point|Caisse – Point de vente|نقطة البيع
Customer (name or phone) – empty = walk-in|Client (nom ou téléphone) – vide = passage|العميل (الاسم أو الهاتف) – فارغ = زبون عابر
+ New customer|+ Nouveau client|+ عميل جديد
Retail prices|Prix détail|أسعار التجزئة
Wholesale prices|Prix de gros|أسعار الجملة
Walk-in|Client de passage|زبون عابر
Paid in full at the counter|Payé en totalité au comptoir|مدفوع بالكامل عند الصندوق
Delivery notes total|Total des bons de livraison|مجموع سندات التسليم
Received (paid)|Reçu (payé)|المستلَم (المدفوع)
Current debt|Dette actuelle|الدين الحالي
Receive payment|Encaisser un paiement|استلام دفعة
Search name or scan barcode, then Enter|Nom ou code-barres puis Entrée|ابحث بالاسم أو امسح الباركود ثم Enter
All items|Tous les articles|كل العناصر
Accessories|Accessoires|الإكسسوارات
Repair parts (wholesale)|Pièces de réparation (gros)|قطع الإصلاح (جملة)
Current sale|Vente en cours|عملية البيع الحالية
Scan or click an item to add it.|Scannez ou cliquez sur un article.|امسح أو اضغط على عنصر لإضافته.
Discount|Remise|الخصم
Payment|Paiement|الدفع
Cash|Espèces|نقدي
Card|Carte|بطاقة
Transfer|Virement|تحويل
Amount paid now|Montant payé maintenant|المبلغ المدفوع الآن
Clear|Vider|مسح
Complete sale|Valider la vente|إتمام البيع
Customers & debts|Clients et dettes|العملاء والديون
Sales|Ventes|المبيعات
Sales today|Ventes du jour|مبيعات اليوم
Revenue|Chiffre d'affaires|الإيرادات
Collected|Encaissé|المحصّل
Sold on credit|Vendu à crédit|مباع بالآجل
Gross profit|Marge brute|إجمالي الربح
Top item|Article phare|الأكثر مبيعاً
Search accessories|Rechercher un accessoire|ابحث عن إكسسوار
+ New accessory|+ Nouvel accessoire|+ إكسسوار جديد
Barcode / no.|Code-barres / n°|الباركود / الرقم
Name|Nom|الاسم
Category|Catégorie|الفئة
Debt|Dette|الدين
Sell|Vendre|بيع
Reprint|Réimprimer|إعادة الطباعة
New accessory|Nouvel accessoire|إكسسوار جديد
Barcode / tracking no.|Code-barres / n° de suivi|الباركود / رقم التتبع
Opening quantity|Quantité initiale|الكمية الافتتاحية
Sale price|Prix de vente|سعر البيع
Create|Créer|إنشاء
Items|Articles|العناصر
Paid|Payé|المدفوع
Retail|Détail|تجزئة
New customer|Nouveau client|عميل جديد
Import accessories (Excel / CSV)|Importer des accessoires (Excel / CSV)|استيراد الإكسسوارات (Excel / CSV)
Thank you!|Merci !|شكراً لكم!
TOTAL|TOTAL|المجموع
Account balance due|Solde dû|الرصيد المستحق
Mahdi Repair – Reception|Mahdi Repair – Réception|Mahdi Repair – الاستقبال
Mahdi Repair – Technician|Mahdi Repair – Technicien|Mahdi Repair – الفني
Mahdi Repair – Manager|Mahdi Repair – Direction|Mahdi Repair – المدير
Mahdi Repair – Admin|Mahdi Repair – Administration|Mahdi Repair – الإدارة
Technician|Technicien|فني
Manager|Responsable|المدير
Admin|Administrateur|المسؤول
You do not have access to this page.|Vous n'avez pas accès à cette page.|ليس لديك صلاحية الدخول إلى هذه الصفحة.
Your account is waiting for an administrator to give it a role.|Votre compte attend qu'un administrateur lui attribue un rôle.|حسابك بانتظار أن يمنحه المسؤول دوراً.
This account has been disabled.|Ce compte a été désactivé.|تم تعطيل هذا الحساب.
Back|Retour|رجوع
Forgot password?|Mot de passe oublié ?|نسيت كلمة المرور؟
Devices & brands|Appareils et marques|الأجهزة والعلامات
Mahdi Repair – Devices & brands|Mahdi Repair – Appareils et marques|Mahdi Repair – الأجهزة والعلامات
Brands and models typed at reception that are not in the built-in list are saved here. Fix or delete a misspelled one so it stops appearing in the suggestions. Every model also shows in the parts catalog, even before it has parts.|Les marques et modèles saisis à la réception qui ne sont pas dans la liste intégrée sont enregistrés ici. Corrigez ou supprimez une faute de frappe pour qu'elle ne soit plus proposée. Chaque modèle apparaît aussi dans le catalogue de pièces, même sans pièce.|العلامات والموديلات التي تُكتب في الاستقبال وليست في القائمة المدمجة تُحفظ هنا. صحّح أو احذف الخطأ الإملائي حتى لا يظهر في الاقتراحات. كل موديل يظهر أيضًا في كتالوج القطع حتى قبل إضافة قطع له.
📱 Phones|📱 Téléphones|📱 هواتف
📟 Tablets|📟 Tablettes|📟 أجهزة لوحية
💻 Laptops|💻 Ordinateurs portables|💻 حواسيب محمولة
Phones|Téléphones|هواتف
Tablets|Tablettes|أجهزة لوحية
Laptops|Ordinateurs portables|حواسيب محمولة
Model|Modèle|الموديل
＋ Add|＋ Ajouter|＋ إضافة
Find a brand or model|Chercher une marque ou un modèle|ابحث عن علامة أو موديل
Show built-in list|Afficher la liste intégrée|إظهار القائمة المدمجة
Could not load the saved devices:|Impossible de charger les appareils enregistrés :|تعذّر تحميل الأجهزة المحفوظة:
device(s) from this computer were added to the shared list.|appareil(s) de cet ordinateur ajouté(s) à la liste partagée.|جهاز/أجهزة من هذا الحاسوب أُضيفت إلى القائمة المشتركة.
Nothing matches.|Aucun résultat.|لا توجد نتائج.
No devices have been added yet. Models typed at reception that are not in the built-in list will appear here.|Aucun appareil ajouté pour l'instant. Les modèles saisis à la réception qui ne sont pas dans la liste intégrée apparaîtront ici.|لم تتم إضافة أجهزة بعد. الموديلات المكتوبة في الاستقبال وغير الموجودة في القائمة المدمجة ستظهر هنا.
Built-in brand|Marque intégrée|علامة مدمجة
Added|Ajouté|مضاف
models|modèles|موديلات
parts|pièces|قطع
Rename brand|Renommer la marque|إعادة تسمية العلامة
Delete brand|Supprimer la marque|حذف العلامة
(brand only)|(marque seule)|(العلامة فقط)
This computer only|Cet ordinateur seulement|هذا الحاسوب فقط
built-in|intégré|مدمج
Open in the parts catalog|Ouvrir dans le catalogue de pièces|فتح في كتالوج القطع
Could not save:|Impossible d'enregistrer :|تعذّر الحفظ:
Enter a brand.|Saisissez une marque.|أدخل العلامة.
Fixed: this model is already in the built-in list, so the misspelled one was removed.|Corrigé : ce modèle est déjà dans la liste intégrée, la version mal écrite a été supprimée.|تم التصحيح: هذا الموديل موجود في القائمة المدمجة، لذلك حُذفت النسخة الخاطئة.
It will no longer be suggested at reception. Tickets and parts are not changed.|Il ne sera plus proposé à la réception. Les tickets et les pièces ne changent pas.|لن يُقترح بعد الآن في الاستقبال. التذاكر والقطع لا تتغير.
New brand name|Nouveau nom de marque|الاسم الجديد للعلامة
Remove the brand|Supprimer la marque|حذف العلامة
and all its saved models? Tickets and parts are not changed.|et tous ses modèles enregistrés ? Les tickets et les pièces ne changent pas.|وكل موديلاتها المحفوظة؟ التذاكر والقطع لا تتغير.
Already in the built-in list.|Déjà dans la liste intégrée.|موجود بالفعل في القائمة المدمجة.
Already in the list.|Déjà dans la liste.|موجود بالفعل في القائمة.
Sign in to your workspace|Connectez-vous à votre espace|سجّل الدخول إلى مساحة العمل
⌨ On-screen keyboard|⌨ Clavier à l'écran|⌨ لوحة المفاتيح على الشاشة
On-screen keyboard|Clavier à l'écran|لوحة المفاتيح على الشاشة
← Online shop|← Boutique en ligne|← المتجر الإلكتروني
Show password|Afficher le mot de passe|إظهار كلمة المرور
Graphics|Graphismes|الرسوميات
Fast mode for computers with a weak graphics card: no blur or moving background. Auto picks it by itself on slow computers.|Mode rapide pour les ordinateurs avec une carte graphique faible : sans flou ni fond animé. Auto le choisit seul sur les ordinateurs lents.|وضع سريع للأجهزة ذات بطاقة الرسوميات الضعيفة: بدون ضبابية أو خلفية متحركة. «تلقائي» يختاره وحده على الأجهزة البطيئة.
Auto|Auto|تلقائي
Fast|Rapide|سريع
Full|Complet|كامل
If this email has an account, a reset link was sent.|Si cet e-mail a un compte, un lien de réinitialisation a été envoyé.|إذا كان هذا البريد مسجلاً فقد أُرسل رابط إعادة التعيين.
Checking access…|Vérification de l'accès…|جارٍ التحقق من الصلاحيات…
Users|Utilisateurs|المستخدمون
Audit log|Journal d'audit|سجل التدقيق
Access rights|Droits d'accès|صلاحيات الوصول
+ Add staff|+ Ajouter un employé|+ إضافة موظف
Add staff|Ajouter un employé|إضافة موظف
Role|Rôle|الدور
Active|Actif|نشط
Reset password|Réinitialiser le mot de passe|إعادة تعيين كلمة المرور
Temporary password|Mot de passe temporaire|كلمة مرور مؤقتة
Time|Heure|الوقت
User|Utilisateur|المستخدم
Action|Action|الإجراء
Detail|Détail|التفاصيل
To diagnose|À diagnostiquer|للتشخيص
Waiting|En attente|قيد الانتظار
In repair|En réparation|قيد الإصلاح
Late|En retard|متأخر
Parts requested|Pièces demandées|القطع المطلوبة
Open tickets|Tickets ouverts|التذاكر المفتوحة
Late tickets|Tickets en retard|التذاكر المتأخرة
Avg. repair time|Durée moyenne|متوسط مدة الإصلاح
Repair revenue (month)|Revenus réparation (mois)|إيرادات الإصلاح (الشهر)
POS sales (month)|Ventes caisse (mois)|مبيعات نقطة البيع (الشهر)
Customer debts|Créances clients|ديون العملاء
Stock value (cost)|Valeur du stock (coût)|قيمة المخزون (التكلفة)
Stock value (special price)|Valeur du stock (prix spécial)|قيمة المخزون (السعر الخاص)
Tickets by status|Tickets par statut|التذاكر حسب الحالة
Received, last 14 days|Reçus, 14 derniers jours|المستلمة، آخر 14 يوماً
Stock alerts|Alertes de stock|تنبيهات المخزون
Low stock (2 or less)|Stock faible (2 ou moins)|مخزون منخفض (2 أو أقل)
Expiring within 60 days|Expire sous 60 jours|تنتهي خلال 60 يوماً
Top debts|Plus grosses dettes|أكبر الديون
Recent activity|Activité récente|النشاط الأخير
Reception desk|Accueil|مكتب الاستقبال
Technician board|Atelier|لوحة الفني
Manager overview|Vue direction|نظرة المدير
Admin panel|Administration|لوحة الإدارة
Nothing to show.|Rien à afficher.|لا شيء لعرضه.
Nothing to do here.|Rien à faire ici.|لا شيء هنا.
Filter the log|Filtrer le journal|تصفية السجل
Sessions end automatically after a period of inactivity.|Les sessions se ferment après une période d'inactivité.|تنتهي الجلسات تلقائياً بعد فترة من عدم النشاط.
New sale [F1]|Nouvelle vente [F1]|بيع جديد [F1]
Hold [F8]|Mettre en attente [F8]|تعليق [F8]
Customer [F9]|Client [F9]|العميل [F9]
Repair price [F12]|Prix réparation [F12]|سعر الإصلاح [F12]
Complete [F3]|Valider [F3]|إتمام [F3]
Held sales|Ventes en attente|المبيعات المعلقة
Resume|Reprendre|استئناف
Close|Fermer|إغلاق
The sale is empty.|La vente est vide.|عملية البيع فارغة.
Replace the current sale?|Remplacer la vente en cours ?|استبدال عملية البيع الحالية؟
Delete this held sale?|Supprimer cette vente en attente ?|حذف عملية البيع المعلقة؟
On credit|À terme (crédit)|بالآجل
Repair prices|Prix réparation|أسعار الإصلاح
Price 3|Prix 3|السعر 3
Brand|Marque|الماركة
All families|Toutes les familles|كل الفئات
All brands|Toutes les marques|كل الماركات
All locations|Tous les emplacements|كل المواقع
Any stock|Tout stock|أي مخزون
In stock|En stock|متوفر
Margin|Marge|الهامش
Seller|Vendeur|البائع
Mahdi Repair – Treasury|Mahdi Repair – Trésorerie|Mahdi Repair – الخزينة
Treasury|Trésorerie|الخزينة
Registers|Caisses|الصناديق
Expenses|Charges|المصاريف
Losses|Pertes|الخسائر
Daily closing|Clôture journalière|الإقفال اليومي
+ New register|+ Nouvelle caisse|+ صندوق جديد
Create default registers|Créer les caisses par défaut|إنشاء الصناديق الافتراضية
Register|Caisse|الصندوق
Total balance|Solde total|الرصيد الإجمالي
+ Cash in|+ Encaissement|+ إيداع
+ Cash out|+ Décaissement|+ سحب
Cash in|Encaissement|إيداع
Cash out|Décaissement|سحب
Staff performance|Performance du personnel|أداء الموظفين
Yes|Oui|نعم
No|Non|لا
Fault|Défaut|عطل
Touch|Tactile|اللمس
Loudspeaker|Haut-parleur|مكبر الصوت
Microphone|Microphone|الميكروفون
Vibration|Vibreur|الاهتزاز
Charging|Charge|الشحن
Wi-Fi / Bluetooth|Wi-Fi / Bluetooth|واي فاي / بلوتوث
Network / SIM|Réseau / SIM|الشبكة / الشريحة
Face ID / fingerprint|Face ID / empreinte|Face ID / البصمة
Proximity / sensors|Proximité / capteurs|الحساسات
Device & history|Appareil & historique|الجهاز والسوابق
IMEI / serial|IMEI / numéro de série|IMEI / الرقم التسلسلي
Dropped or hit|Tombé ou choc|سقط أو تعرض لضربة
Liquid contact|Contact avec un liquide|تعرض لسائل
Died while charging|Mort pendant la charge|توقف أثناء الشحن
Non-original charger|Chargeur non original|شاحن غير أصلي
After an update / flash|Après une mise à jour / flash|بعد تحديث / تفليش
Opened / repaired elsewhere|Ouvert / réparé ailleurs|فُتح / أُصلح في مكان آخر
Important data to keep|Données importantes à garder|بيانات مهمة يجب حفظها
Fault since|Panne depuis|العطل منذ
Outside|Extérieur|الخارج
Screen / glass|Écran / vitre|الشاشة / الزجاج
Back cover|Coque arrière|الغطاء الخلفي
Frame|Châssis|الإطار
Power / volume buttons|Boutons power / volume|أزرار التشغيل / الصوت
Cameras|Caméras|الكاميرات
Speaker / earpiece / mic grille|Grilles haut-parleur / écouteur / micro|شبكات السماعة والميكروفون
Screws / factory seals|Vis / scellés d’usine|البراغي / أختام المصنع
Function test before repair|Test des fonctions avant réparation|اختبار الوظائف قبل الإصلاح
If the phone turns on, test each function now: it is the baseline you compare with after the repair.|Si le téléphone s’allume, testez chaque fonction maintenant : c’est la référence à comparer après la réparation.|إذا كان الهاتف يشتغل، اختبر كل وظيفة الآن: هذه هي المرجعية للمقارنة بعد الإصلاح.
Battery health|Santé de la batterie|صحة البطارية
Charge cycles|Cycles de charge|دورات الشحن
Inside|Intérieur|الداخل
Liquid / corrosion|Liquide / oxydation|سائل / أكسدة
None|Aucune|لا يوجد
Heavy|Important|شديد
Liquid indicator (LCI)|Indicateur de liquide (LCI)|مؤشر السوائل (LCI)
Red / pink|Rouge / rose|أحمر / وردي
Swollen|Gonflée|منتفخة
Main board|Carte mère|اللوحة الأم
Burnt or missing components|Composants brûlés ou manquants|مكونات محروقة أو مفقودة
Connectors / flex cables|Connecteurs / nappes|الموصلات / الفلاتات
Shields / screws|Blindages / vis|الدروع / البراغي
Signs of a previous repair|Traces d’une réparation précédente|آثار إصلاح سابق
Tests|Tests|الاختبارات
Session|Séance|الجلسة
Final check|Contrôle final|الفحص النهائي
No power|Ne s’allume pas|لا يشتغل
Liquid damage|Dégât des eaux|ضرر سوائل
Software / firmware|Logiciel / firmware|البرمجيات
Battery voltage first, then the charger, then the lab power supply (4.0–4.2 V, current limit 2–3 A) in place of the battery.|D’abord la tension batterie, puis le chargeur, puis l’alimentation de labo (4,0–4,2 V, limite 2–3 A) à la place de la batterie.|أولاً جهد البطارية، ثم الشاحن، ثم مزود الطاقة (4.0–4.2 فولت، حد التيار 2–3 أمبير) مكان البطارية.
Battery voltage|Tension batterie|جهد البطارية
USB charge reaction|Réaction à la charge USB|الاستجابة للشحن USB
Nothing|Rien|لا شيء
Vibrates|Vibre|يهتز
Logo|Logo|الشعار
Charges|Charge|يشحن
Charge current (USB meter)|Courant de charge (testeur USB)|تيار الشحن (مقياس USB)
Current on the power supply, phone off|Courant sur l’alimentation, téléphone éteint|التيار على مزود الطاقة والهاتف مطفأ
Current when pressing Power|Courant en appuyant sur Power|التيار عند الضغط على زر التشغيل
Current behaviour|Comportement du courant|سلوك التيار
Normal start|Démarrage normal|إقلاع عادي
Rises then stays|Monte puis reste fixe|يرتفع ثم يثبت
Rises then drops|Monte puis retombe|يرتفع ثم ينخفض
Short circuit|Court-circuit|قصر في الدارة
Seen on PC (COM / BROM / EDL)|Vu sur PC (COM / BROM / EDL)|يظهر على الحاسوب (COM / BROM / EDL)
Hot spot (thermal camera / rosin)|Point chaud (caméra thermique / colophane)|نقطة ساخنة (كاميرا حرارية / قلفونية)
Measurements|Mesures|القياسات
Disconnect the battery before anything else and do not charge. Clean with 99 % isopropyl alcohol or the ultrasonic bath, dry completely, then test. Corrosion can keep growing: tell the customer the result is not guaranteed.|Débranchez la batterie avant tout et ne chargez pas. Nettoyez à l’alcool isopropylique 99 % ou au bac à ultrasons, séchez complètement, puis testez. L’oxydation peut continuer : prévenez le client que le résultat n’est pas garanti.|افصل البطارية قبل أي شيء ولا تشحن. نظّف بكحول الأيزوبروبيل 99٪ أو حوض الموجات فوق الصوتية، جفّف تماماً ثم اختبر. قد تستمر الأكسدة: أخبر الزبون أن النتيجة غير مضمونة.
Liquid type|Type de liquide|نوع السائل
Time since contact|Temps depuis le contact|الوقت منذ التعرض
Switched on or charged after contact|Allumé ou chargé après le contact|شُغّل أو شُحن بعد التعرض
Dried by the customer|Séché par le client|جففه الزبون
Zones|Zones|المناطق
Treatment done|Traitement effectué|المعالجة المنجزة
Strip-down|Démontage complet|تفكيك كامل
Ultrasonic bath|Bac à ultrasons|حوض الموجات فوق الصوتية
Isopropyl alcohol|Alcool isopropylique|كحول الأيزوبروبيل
Drying|Séchage|التجفيف
Works after cleaning|Fonctionne après nettoyage|يعمل بعد التنظيف
Screen|Écran|الشاشة
Charge|Charge|الشحن
Sound|Son|الصوت
Mic|Micro|الميكروفون
Wi-Fi / BT|Wi-Fi / BT|واي فاي / بلوتوث
Network|Réseau|الشبكة
Fingerprint|Empreinte|البصمة
Before flashing: write down the original IMEI (box or sticker), try to back up the data, and get the customer’s agreement to lose it.|Avant de flasher : notez l’IMEI d’origine (boîte ou étiquette), essayez de sauvegarder les données et obtenez l’accord du client pour les perdre.|قبل التفليش: سجّل IMEI الأصلي (العلبة أو الملصق)، حاول نسخ البيانات احتياطياً، واحصل على موافقة الزبون على فقدانها.
Symptoms|Symptômes|الأعراض
Bootloop|Redémarre en boucle|إعادة تشغيل متكررة
Stuck in recovery / fastboot|Bloqué en recovery / fastboot|عالق في recovery / fastboot
Forgotten password|Mot de passe oublié|كلمة سر منسية
IMEI null|IMEI nul|IMEI فارغ
No network|Pas de réseau|لا توجد شبكة
Failed update / bricked|Mise à jour échouée / briqué|تحديث فاشل / معطل
Slow / virus|Lent / virus|بطيء / فيروس
Android / ROM version|Version Android / ROM|إصدار أندرويد / ROM
Security patch|Correctif de sécurité|تصحيح الأمان
Chipset|Chipset|المعالج
Bootloader|Bootloader|محمّل الإقلاع
Unlocked|Déverrouillé|مفتوح
Reachable modes|Modes accessibles|الأوضاع المتاحة
Original IMEI from the box|IMEI d’origine (boîte)|IMEI الأصلي من العلبة
Data backup|Sauvegarde des données|النسخ الاحتياطي للبيانات
Impossible|Impossible|مستحيل
Refused|Refusée|مرفوض
Customer agrees to data loss|Le client accepte la perte des données|الزبون يوافق على فقدان البيانات
Operations|Opérations|العمليات
What was tested|Ce qui a été testé|ما تم اختباره
Charging connector|Connecteur de charge|منفذ الشحن
Battery connector|Connecteur batterie|موصل البطارية
CPU / memory|CPU / mémoire|المعالج / الذاكرة
Screen connector|Connecteur écran|موصل الشاشة
Cameras / speaker / mic|Caméras / haut-parleur / micro|الكاميرات / السماعة / الميكروفون
SIM / SD reader|Lecteur SIM / SD|قارئ الشريحة / الذاكرة
✓ In range|✓ Dans la norme|✓ ضمن المجال
✗ Out of range|✗ Hors norme|✗ خارج المجال
Expected|Attendu|المتوقع
Not tested|Non testé|لم يُختبر
Cleaned|Nettoyé|نُظّف
What I did|Ce que j’ai fait|ما قمت به
Next step|Prochaine étape|الخطوة التالية
Fault found|Panne trouvée|العطل المكتشف
Decision|Décision|القرار
Repairable|Réparable|قابل للإصلاح
Needs parts|Pièces nécessaires|يحتاج قطعاً
Needs a new quote|Nouveau devis nécessaire|يحتاج عرض سعر جديد
✓ OK|✓ OK|✓ سليم
✗ Fault|✗ Défaut|✗ عطل
Next ›|Suivant ›|التالي ›
‹ Back|‹ Retour|‹ رجوع
✓ Done|✓ Terminé|✓ تم
‹ Technician board|‹ Tableau technicien|‹ لوحة الفني
✓ Saved|✓ Enregistré|✓ تم الحفظ
⚠ Not saved|⚠ Non enregistré|⚠ لم يُحفظ
Write what you did first.|Écrivez d’abord ce que vous avez fait.|اكتب أولاً ما قمت به.
Diagnosis|Diagnostic|التشخيص
🩺 Diagnosis|🩺 Diagnostic|🩺 التشخيص
Test point|Point de test|نقطة القياس
Measured|Mesuré|المقاس
Tool|Outil|الأداة
Firmware version|Version du firmware|إصدار البرنامج الثابت
Operation|Opération|العملية
＋ Add a row|＋ Ajouter une ligne|＋ إضافة سطر
💾 Save this session|💾 Enregistrer cette séance|💾 حفظ هذه الجلسة
Earlier sessions|Séances précédentes|الجلسات السابقة
Fault type|Type de panne|نوع العطل
Before|Avant|قبل
⚠ Check again:|⚠ À revérifier :|⚠ أعد الفحص:
✓ Everything tested is OK|✓ Tout ce qui a été testé est OK|✓ كل ما تم اختباره سليم
After the repair, test every function again before|Après la réparation, testez à nouveau chaque fonction avant|بعد الإصلاح، اختبر كل وظيفة مجدداً قبل
Then use|Utilisez ensuite|ثم استخدم
on the technician board.|sur le tableau du technicien.|في لوحة الفني.
Healthy Li-ion: 3.4–4.45 V. Below 3.0 V = deeply discharged; 0 V = protection tripped or dead cell.|Li-ion en bon état : 3,4–4,45 V. Sous 3,0 V = décharge profonde ; 0 V = protection déclenchée ou cellule morte.|بطارية ليثيوم سليمة: 3.4–4.45 فولت. أقل من 3.0 = تفريغ عميق؛ 0 فولت = حماية مفعّلة أو خلية ميتة.
USB meter while charging a low battery: about 0.3–3 A (5 V; 9 V on fast charge). 0 A = not charging.|Testeur USB sur une batterie faible : environ 0,3–3 A (5 V ; 9 V en charge rapide). 0 A = ne charge pas.|مقياس USB مع بطارية فارغة: حوالي 0.3–3 أمبير (5 فولت؛ 9 فولت في الشحن السريع). 0 = لا يشحن.
Lab supply set to 4.0–4.2 V with a 2–3 A limit, phone off: about 0 A. Several tens of mA or more while off = leak or short.|Alimentation réglée à 4,0–4,2 V, limite 2–3 A, téléphone éteint : environ 0 A. Plusieurs dizaines de mA ou plus à l’arrêt = fuite ou court-circuit.|مزود الطاقة على 4.0–4.2 فولت بحد 2–3 أمبير والهاتف مطفأ: حوالي 0 أمبير. عشرات الميلي أمبير أو أكثر = تسريب أو قصر.
Pressing Power: current climbs in steps (power chip → CPU/RAM → screen) then moves while booting.|En appuyant sur Power : le courant monte par paliers (circuit d’alimentation → CPU/RAM → écran) puis varie pendant le démarrage.|عند الضغط على التشغيل: يرتفع التيار على مراحل (دارة الطاقة ← المعالج/الذاكرة ← الشاشة) ثم يتغير أثناء الإقلاع.
Battery health under 80 % = worn (replacement advised).|Santé batterie sous 80 % = usée (remplacement conseillé).|صحة البطارية أقل من 80٪ = مستهلكة (يُنصح بتغييرها).
Charge cycles: batteries are rated about 500 (older phones) to 1000 cycles (recent ones) before 80 %.|Cycles : les batteries sont prévues pour environ 500 (anciens téléphones) à 1000 cycles (récents) avant 80 %.|دورات الشحن: البطاريات مصممة لحوالي 500 (هواتف قديمة) إلى 1000 دورة (حديثة) قبل 80٪.
0 A, no reaction: the phone does not see the Power button. Check the power button / flex, the fuse or filter on the main line, then the power chip (PMIC).|0 A, aucune réaction : le téléphone ne voit pas le bouton Power. Vérifiez le bouton / la nappe, le fusible ou filtre de la ligne principale, puis le circuit d’alimentation (PMIC).|0 أمبير بدون استجابة: الهاتف لا يرى زر التشغيل. افحص الزر / الفلات، الفيوز أو الفلتر على الخط الرئيسي، ثم دارة الطاقة (PMIC).
Low current that stays fixed (a few tens of mA): the power chip starts but the CPU does not run. Look for a missing voltage, clock (crystal) or CPU / memory fault.|Courant faible et fixe (quelques dizaines de mA) : le circuit d’alimentation démarre mais pas le CPU. Cherchez une tension manquante, l’horloge (quartz) ou un défaut CPU / mémoire.|تيار ضعيف ثابت (عشرات الميلي أمبير): دارة الطاقة تعمل لكن المعالج لا. ابحث عن جهد مفقود، الساعة (الكريستال) أو عطل المعالج / الذاكرة.
Rises then drops back again and again: the phone restarts by itself. Often a sensor or flex cable, storage, or software (try without the flexes connected).|Monte puis retombe en boucle : le téléphone redémarre seul. Souvent un capteur ou une nappe, le stockage ou le logiciel (essayez sans les nappes).|يرتفع ثم ينخفض مراراً: الهاتف يعيد التشغيل وحده. غالباً حساس أو فلات، الذاكرة أو البرنامج (جرّب بدون الفلاتات).
Rises then stays at one value: stuck while starting. Often storage (eMMC/UFS) or software: check if the PC sees it (COM / BROM / EDL).|Monte puis reste à une valeur : bloqué au démarrage. Souvent le stockage (eMMC/UFS) ou le logiciel : vérifiez si le PC le voit (COM / BROM / EDL).|يرتفع ثم يثبت عند قيمة: عالق أثناء الإقلاع. غالباً الذاكرة (eMMC/UFS) أو البرنامج: تحقق إن كان الحاسوب يراه (COM / BROM / EDL).
High current as soon as it is connected: short circuit on the main line. Find it with the thermal camera or rosin, diode mode 0.000–0.005 confirms it. Often a single capacitor.|Courant élevé dès le branchement : court-circuit sur la ligne principale. Trouvez-le à la caméra thermique ou à la colophane ; le mode diode 0,000–0,005 le confirme. Souvent un seul condensateur.|تيار عالٍ بمجرد التوصيل: قصر على الخط الرئيسي. حدّده بالكاميرا الحرارية أو القلفونية، ووضع الديود 0.000–0.005 يؤكده. غالباً مكثف واحد.
Normal start: current climbs in steps, moves while booting, then settles at the lock screen. The fault is elsewhere (screen, flex, software).|Démarrage normal : le courant monte par paliers, varie pendant le démarrage puis se stabilise à l’écran de verrouillage. La panne est ailleurs (écran, nappe, logiciel).|إقلاع عادي: يرتفع التيار على مراحل ثم يستقر عند شاشة القفل. العطل في مكان آخر (الشاشة، الفلات، البرنامج).
3.4–4.45 V (battery / supply voltage)|3,4–4,45 V (tension batterie / alimentation)|3.4–4.45 فولت (جهد البطارية / المزود)
≈ VBAT (3.4–4.45 V)|≈ VBAT (3,4–4,45 V)|≈ VBAT (3.4–4.45 فولت)
4.75–5.25 V with a charger (9 V on fast charge)|4,75–5,25 V avec un chargeur (9 V en charge rapide)|4.75–5.25 فولت مع الشاحن (9 فولت في الشحن السريع)
1.8 V or ≈ VBAT, drops to 0 when pressed|1,8 V ou ≈ VBAT, tombe à 0 à l’appui|1.8 فولت أو ≈ VBAT، ينزل إلى 0 عند الضغط
1.71–1.89 V|1,71–1,89 V|1.71–1.89 فولت
Diode mode, red probe on GND: about 0.25–0.75. 0.000–0.005 = short|Mode diode, pointe rouge sur la masse : environ 0,25–0,75. 0,000–0,005 = court-circuit|وضع الديود، المجس الأحمر على الأرضي: حوالي 0.25–0.75. ‏0.000–0.005 = قصر
Diode mode, red probe on GND: about 0.30–0.80. 0.000–0.005 = short|Mode diode, pointe rouge sur la masse : environ 0,30–0,80. 0,000–0,005 = court-circuit|وضع الديود، المجس الأحمر على الأرضي: حوالي 0.30–0.80. ‏0.000–0.005 = قصر
💾 Backup & restore|💾 Sauvegarde & restauration|💾 النسخ الاحتياطي والاستعادة
⬇ Download a backup now|⬇ Télécharger une sauvegarde|⬇ تنزيل نسخة احتياطية الآن
↺ Restore a backup…|↺ Restaurer une sauvegarde…|↺ استعادة نسخة احتياطية…
Restore|Restaurer|استعادة
✅ Backup restored|✅ Sauvegarde restaurée|✅ تمت استعادة النسخة الاحتياطية
🔍 Search by device (iPhone 11, A52…), part name or barcode|🔍 Recherche par appareil (iPhone 11, A52…), pièce ou code-barres|🔍 ابحث بالجهاز (iPhone 11، A52…) أو القطعة أو الباركود
🔍 Device (iPhone 11, A52…), name or barcode|🔍 Appareil (iPhone 11, A52…), nom ou code-barres|🔍 الجهاز (iPhone 11، A52…) أو الاسم أو الباركود
📱 Also:|📱 Aussi :|📱 أيضاً:
Click a device to see all its parts|Cliquez sur un appareil pour voir toutes ses pièces|انقر على جهاز لعرض كل قطعه
📱 Device: type iPhone 11, A52, Redmi Note 12…|📱 Appareil : tapez iPhone 11, A52, Redmi Note 12…|📱 الجهاز: اكتب iPhone 11 أو A52 أو Redmi Note 12…
📱 Devices|📱 Appareils|📱 الأجهزة
Import from PME Pro|Importer depuis PME Pro|استيراد من PME Pro
📥 Import from PME Pro|📥 Importer depuis PME Pro|📥 استيراد من PME Pro
📄 Choose the import file|📄 Choisir le fichier d’import|📄 اختر ملف الاستيراد
What is in the file|Contenu du fichier|محتوى الملف
🔎 Check these products|🔎 Produits à vérifier|🔎 منتجات يجب التحقق منها
Before importing|Avant d’importer|قبل الاستيراد
Delete the test data first|Supprimer d’abord les données de test|حذف بيانات التجربة أولاً
Continue the last import|Reprendre le dernier import|متابعة آخر استيراد
✅ Import finished|✅ Import terminé|✅ اكتمل الاستيراد
Customers owe|Dû par les clients|ديون الزبائن
We owe suppliers|Dû aux fournisseurs|ديون الموردين
Stock value (buy price)|Valeur du stock (prix d’achat)|قيمة المخزون (سعر الشراء)
Register history|Historique des caisses|سجل الصناديق
PV3 corrected|PV3 corrigé|تم تصحيح PV3
Same name twice|Même nom deux fois|نفس الاسم مرتين
Wholesale below cost|Gros sous le prix d’achat|سعر الجملة أقل من التكلفة
Negative stock|Stock négatif|مخزون سالب
No buy price|Sans prix d’achat|بدون سعر شراء
📊 Overview|📊 Vue d’ensemble|📊 نظرة عامة
🛒 Sales by type|🛒 Ventes par type|🛒 المبيعات حسب النوع
🔧 Repairs & technicians|🔧 Réparations & techniciens|🔧 الإصلاحات والفنيون
Repairs & technicians|Réparations & techniciens|الإصلاحات والفنيون
🏪 In-shop retail|🏪 Détail en magasin|🏪 البيع بالتجزئة في المحل
🏢 Wholesale|🏢 Gros|🏢 البيع بالجملة
🌐 Online|🌐 En ligne|🌐 عبر الإنترنت
In-shop retail|Détail en magasin|التجزئة في المحل
Online|En ligne|عبر الإنترنت
Top products|Meilleurs produits|أكثر المنتجات مبيعاً
Average sale|Vente moyenne|متوسط البيع
Best seller (staff)|Meilleur vendeur|أفضل بائع
Number of sales|Nombre de ventes|عدد المبيعات
🏅 Bonus per repair level|🏅 Prime par niveau de réparation|🏅 المكافأة حسب مستوى الإصلاح
Bonus per repair level|Prime par niveau de réparation|المكافأة حسب مستوى الإصلاح
Save amounts|Enregistrer les montants|حفظ المبالغ
Parts|Pièces|القطع
↺ Clear filters|↺ Effacer les filtres|↺ مسح الفلاتر
(empty = this year)|(vide = cette année)|(فارغ = هذه السنة)
↩ warranty|↩ garantie|↩ ضمان
All levels|Tous les niveaux|كل المستويات
All faults|Toutes les pannes|كل الأعطال
No fault written|Panne non indiquée|عطل غير مكتوب
Most frequent faults|Pannes les plus fréquentes|الأعطال الأكثر تكراراً
Most frequent faults (all technicians)|Pannes les plus fréquentes (tous les techniciens)|الأعطال الأكثر تكراراً (كل الفنيين)
All technicians by level|Tous les techniciens par niveau|كل الفنيين حسب المستوى
Repairs by level|Réparations par niveau|الإصلاحات حسب المستوى
Repair list|Liste des réparations|قائمة الإصلاحات
Show the full list|Afficher toute la liste|عرض القائمة كاملة
Share|Part|النسبة
L0 · Basic|L0 · Basique|L0 · بسيط
L1 · Normal|L1 · Normal|L1 · عادي
L2 · Difficult|L2 · Difficile|L2 · صعب
L3 · Most difficult|L3 · Très difficile|L3 · الأصعب
✕ Close|✕ Fermer|✕ إغلاق
Loading…|Chargement…|جارٍ التحميل…
No delivered repairs in this period.|Aucune réparation remise dans cette période.|لا توجد إصلاحات مسلّمة في هذه الفترة.
Repairs handed over in the period above. Click a technician to see their most frequent faults, revenue and bonus. Profit = price − parts used (purchase price) − bonus; warranty returns count as cost.|Réparations remises au client dans la période ci-dessus. Cliquez sur un technicien pour voir ses pannes les plus fréquentes, le chiffre d'affaires et la prime. Bénéfice = prix − pièces utilisées (prix d'achat) − prime ; les retours garantie comptent comme un coût.|الإصلاحات المسلّمة للزبون في الفترة المختارة أعلاه. اضغط على فني لرؤية أكثر الأعطال التي أصلحها والإيرادات والمكافأة. الربح = السعر − القطع المستعملة (سعر الشراء) − المكافأة؛ ورجوع الضمان يُحسب كتكلفة.
A repair with several faults is counted once under each of its faults, so the fault lines can add up to more than the total.|Une réparation avec plusieurs pannes est comptée une fois pour chacune ; la somme des lignes peut donc dépasser le total.|الإصلاح الذي فيه عدة أعطال يُحسب مرة تحت كل عطل، لذلك قد يفوق مجموع الأسطر المجموع الكلي.
Set the amounts in Statistics → Repairs & technicians|Régler les montants dans Statistiques → Réparations & techniciens|حدد المبالغ في الإحصائيات ← الإصلاحات والفنيون
Postal account (CCP)|Compte postal (CCP)|حساب بريدي (CCP)
Destination|Destination|الوجهة
Comes from|Provenance|المصدر
Old balance|Ancien solde|الرصيد السابق
New balance|Nouveau solde|الرصيد الجديد
Amount received|Montant encaissé|المبلغ المستلم
Amount paid out|Montant de décaissement|المبلغ المسحوب
Outside (money brought in)|Extérieur (apport)|من الخارج (إيداع)
Outside (spent / withdrawn)|Extérieur (dépense / retrait)|إلى الخارج (صرف / سحب)
Bank transfer|Virement bancaire|تحويل بنكي
Ticket deposit|Acompte réparation|عربون التذكرة
Customer payment|Règlement client|دفعة زبون
Customer refund|Remboursement client|استرجاع للزبون
Supplier payment|Règlement fournisseur|دفعة للمورد
Supplier refund|Remboursement fournisseur|استرجاع من المورد
Manual|Manuel|يدوي
Edit Cash in|Modifier l’encaissement|تعديل الإيداع
Edit Cash out|Modifier le décaissement|تعديل السحب
Only the administrator can change registers.|Seul l’administrateur peut modifier les caisses.|المسؤول فقط يمكنه تعديل الصناديق.
Transfer between registers|Transfert entre caisses|تحويل بين الصناديق
Source|Source|المصدر
Mode|Mode|الطريقة
Remark|Remarque|ملاحظة
Today|Aujourd'hui|اليوم
Last 7 days|7 derniers jours|آخر 7 أيام
Show more|Afficher plus|عرض المزيد
Last month|Mois dernier|الشهر الماضي
Choose a day…|Choisir un jour…|اختر يوماً…
Choose a month…|Choisir un mois…|اختر شهراً…
Tickets shown|Tickets affichés|التذاكر المعروضة
Other open repairs|Autres réparations en cours|إصلاحات مفتوحة أخرى
Search all tickets|Chercher dans tous les tickets|البحث في كل التذاكر
Not found? Search every ticket (slower).|Pas trouvé ? Chercher dans tous les tickets (plus lent).|لم تجدها؟ ابحث في كل التذاكر (أبطأ).
Picked-up tickets go by their pickup date; the others by the date received.|Les tickets retirés sont classés par date de retrait ; les autres par date de réception.|التذاكر المسلّمة حسب تاريخ الاستلام من طرف الزبون؛ والباقي حسب تاريخ الإيداع.
Picked up|Retiré|استلمه الزبون
Delivery|Livraison|التسليم
This month|Ce mois|هذا الشهر
All|Tout|الكل
Total cash in:|Total encaissements :|إجمالي الإيداعات:
Total cash out:|Total décaissements :|إجمالي السحوبات:
Initial balance|Solde initial|الرصيد الابتدائي
Default for POS cash|Par défaut pour la caisse (espèces)|الافتراضي لنقد نقطة البيع
Cash register|Caisse espèces|صندوق نقدي
Bank account|Compte bancaire|حساب بنكي
Day register|Caisse journée|صندوق اليوم
Safe|Coffre|الخزنة
+ New expense|+ Nouvelle charge|+ مصروف جديد
New expense|Nouvelle charge|مصروف جديد
Edit expense|Modifier la charge|تعديل المصروف
Designation|Désignation|البيان
Expense type|Type de charge|نوع المصروف
Sub-type|Sous-type|النوع الفرعي
Payment mode|Mode de paiement|طريقة الدفع
Amount excl. tax|Montant HT|المبلغ دون ضريبة
VAT|TVA|الضريبة
Stamp duty|Timbre|رسم الطابع
Total incl. tax|Montant TTC|المبلغ الإجمالي
Paid from register|Payé depuis la caisse|مدفوع من الصندوق
Visible to administrators only|Visible uniquement par les administrateurs|ظاهر للمسؤولين فقط
Observation|Observation|ملاحظة
Total (incl. tax):|Total TTC :|الإجمالي:
+ New loss|+ Nouvelle perte|+ خسارة جديدة
New loss|Nouvelle perte|خسارة جديدة
Loss type|Type de perte|نوع الخسارة
Product|Produit|المنتج
Unit cost|Coût unitaire|تكلفة الوحدة
Breakage|Casse|كسر
Theft|Vol|سرقة
Expired|Périmé|منتهي الصلاحية
Damaged|Endommagé|تالف
Other|Autre|أخرى
Opening|Ouverture|الافتتاح
Expected closing|Clôture prévue|الإقفال المتوقع
Counted cash|Espèces comptées|النقد المعدود
Gap|Écart|الفرق
Observations|Observations|ملاحظات
Save closing|Enregistrer la clôture|حفظ الإقفال
Lock day|Verrouiller la journée|إقفال اليوم
Unlock day|Déverrouiller la journée|فتح اليوم
Locked|Verrouillé|مقفل
This day is locked.|Cette journée est verrouillée.|هذا اليوم مقفل.
Day summary|Résumé de la journée|ملخص اليوم
POS sales|Ventes caisse|مبيعات نقطة البيع
Customer payments|Versements clients|دفعات العملاء
Purchases received|Achats reçus|المشتريات المستلمة
Recent closings|Dernières clôtures|آخر عمليات الإقفال
Delete this record?|Supprimer cet enregistrement ?|حذف هذا السجل؟
Select a register first.|Sélectionnez d'abord une caisse.|اختر صندوقاً أولاً.
Amount|Montant|المبلغ
From register|De la caisse|من الصندوق
To register|Vers la caisse|إلى الصندوق
Not enough stock.|Stock insuffisant.|المخزون غير كافٍ.
This register has entries.|Cette caisse contient des écritures.|هذا الصندوق يحتوي على قيود.
This entry belongs to another record.|Cette écriture dépend d'un autre enregistrement.|هذا القيد تابع لسجل آخر.
Enter the counted cash first.|Saisissez d'abord les espèces comptées.|أدخل النقد المعدود أولاً.
Cash in registers|Argent en caisse|النقد في الصناديق
Expenses (month)|Charges (mois)|المصاريف (الشهر)
Losses (month)|Pertes (mois)|الخسائر (الشهر)
All types|Tous les types|كل الأنواع
Search…|Rechercher…|بحث…
Stock now|Stock actuel|المخزون الحالي
Mahdi Repair – Statistics|Mahdi Repair – Statistiques|Mahdi Repair – الإحصائيات
Statistics|Statistiques|الإحصائيات
From|Du|من
To|Au|إلى
Month|Mois|شهر
Year|Année|سنة
Period|Période|الفترة
Purchases|Achats|المشتريات
POS & delivery sales|Ventes caisse et livraisons|مبيعات نقطة البيع والتسليم
Repair revenue|Revenus des réparations|إيرادات الإصلاح
Total sales|Total des ventes|إجمالي المبيعات
Inventory gap|Écart d'inventaire|فرق الجرد
Gross profit|Bénéfice brut|الربح الإجمالي
Net profit|Bénéfice net|الربح الصافي
Gross %|Brut %|إجمالي %
Net %|Net %|صافي %
Export Excel|Exporter Excel|تصدير Excel
Print / PDF|Imprimer / PDF|طباعة / PDF
Gross profit = total sales − cost of goods sold (parts and products at buy price). Net profit = gross profit − expenses − losses − inventory gaps. Repairs count when the ticket is returned.|Bénéfice brut = ventes − coût des marchandises vendues (pièces et produits au prix d'achat). Bénéfice net = bénéfice brut − charges − pertes − écarts d'inventaire. Les réparations comptent à la restitution du ticket.|الربح الإجمالي = المبيعات − تكلفة البضاعة المباعة (القطع والمنتجات بسعر الشراء). الربح الصافي = الربح الإجمالي − المصاريف − الخسائر − فروق الجرد. تُحتسب الإصلاحات عند تسليم التذكرة.
Suppliers|Fournisseurs|الموردون
Mahdi Repair – Suppliers|Mahdi Repair – Fournisseurs|Mahdi Repair – الموردون
Payments|Règlements|الدفعات
Returns|Retours|المرتجعات
+ New supplier|+ Nouveau fournisseur|+ مورّد جديد
New supplier|Nouveau fournisseur|مورّد جديد
Edit supplier|Modifier le fournisseur|تعديل المورّد
Phone|Téléphone|الهاتف
Address|Adresse|العنوان
Family|Famille|الفئة
Notes|Notes|ملاحظات
Balance due|Solde dû|الرصيد المستحق
Statement|Situation|كشف الحساب
Pay|Payer|دفع
Return|Restitution|التسليم
Return to supplier|Retour fournisseur|إرجاع للمورّد
Total supplier balances|Total des soldes fournisseurs|إجمالي أرصدة الموردين
Total customer balances|Total des soldes clients|إجمالي أرصدة العملاء
Customers − suppliers|Clients − fournisseurs|العملاء − الموردون
Pay supplier|Régler le fournisseur|دفع للمورّد
Supplier statement|Situation fournisseur|كشف حساب المورّد
Opening balance|Solde d'ouverture|الرصيد الافتتاحي
Receiving note|Bon de réception|سند استلام
Payment|Règlement|دفعة
Purchase return|Retour d'achat|مرتجع مشتريات
Refund received|Remboursement reçu|استرداد مستلم
Debit|Débit|مدين
Credit|Crédit|دائن
Print|Imprimer|طباعة
Close|Fermer|إغلاق
Paid now|Payé maintenant|المدفوع الآن
Pay from register|Payer depuis la caisse|الدفع من الصندوق
Supplier refunds in cash now|Remboursement fournisseur en espèces|استرداد نقدي من المورّد
Initial balance (we owe)|Solde initial (dû)|الرصيد الابتدائي (علينا)
+ New return|+ Nouveau retour|+ مرتجع جديد
New return|Nouveau retour|مرتجع جديد
Save return|Enregistrer le retour|حفظ المرتجع
Customer (empty = walk-in)|Client (vide = passage)|العميل (فارغ = زبون عابر)
Refund|Remboursement|الاسترداد
Credit to customer account|Crédit sur le compte client|رصيد في حساب العميل
Cash refund|Remboursement en espèces|استرداد نقدي
Walk-in returns must be refunded in cash.|Les retours de passage sont remboursés en espèces.|مرتجعات الزبون العابر تُسترد نقداً.
Create a cash register first.|Créez d'abord une caisse.|أنشئ صندوقاً نقدياً أولاً.
Unknown item. Pick it from the list.|Article inconnu. Choisissez dans la liste.|عنصر غير معروف. اختره من القائمة.
Credit note|Avoir|إشعار دائن
Reprint|Réimprimer|إعادة الطباعة
Fixed price (admin) = (normal + repair) / 2|Prix fixe (admin) = (normal + réparation) / 2|السعر الثابت (للمسؤول) = (العادي + الإصلاح) / 2
Fixed|Fixe|ثابت
Stock value (fixed price)|Valeur du stock (prix fixe)|قيمة المخزون (السعر الثابت)
Mahdi Repair – Invoices|Mahdi Repair – Factures|Mahdi Repair – الفواتير
Invoices|Factures|الفواتير
Orders|Commandes|الطلبيات
+ New order|+ Nouvelle commande|+ طلبية جديدة
New order|Nouvelle commande|طلبية جديدة
Edit order|Modifier la commande|تعديل الطلبية
Expected date|Date prévue|التاريخ المتوقع
Unit cost|Coût unitaire|تكلفة الوحدة
Open|Ouverte|مفتوحة
Partially received|Partiellement reçue|مستلمة جزئياً
Received|Reçu|مستلمة
Cancelled|Annulée|ملغاة
Receive|Réceptionner|استلام
Receive goods|Réception de marchandises|استلام البضاعة
Receive now|Réceptionner maintenant|استلم الآن
Confirm note|Confirmer le bon|تأكيد السند
Create a supplier first.|Créez d'abord un fournisseur.|أنشئ مورّداً أولاً.
Purchase order|Bon de commande fournisseur|أمر شراء
Proforma invoice|Facture proforma|فاتورة مبدئية
Sales invoice|Facture de vente|فاتورة مبيعات
Credit note invoice|Facture d'avoir|فاتورة إشعار دائن
Purchase invoice|Facture d'achat|فاتورة مشتريات
Purchase credit note|Avoir d'achat|إشعار دائن مشتريات
+ New invoice|+ Nouvelle facture|+ فاتورة جديدة
New invoice|Nouvelle facture|فاتورة جديدة
Reference|Référence|المرجع
Due date|Date d'échéance|تاريخ الاستحقاق
Discount|Remise|الخصم
VAT rate %|Taux de TVA %|نسبة الضريبة %
Total excl. tax|Total HT|الإجمالي دون ضريبة
Issued|Émise|صادرة
Void|Annulée|ملغاة
Cancel|Annuler|إلغاء
Save & print|Enregistrer et imprimer|حفظ وطباعة
An invoice already exists for this document. Create another?|Une facture existe déjà pour ce document. En créer une autre ?|توجد فاتورة لهذا المستند. إنشاء أخرى؟
Unit price|Prix unitaire|سعر الوحدة
Mahdi Repair – Stock|Mahdi Repair – Stock|Mahdi Repair – المخزون
Stock counts|Inventaires|جرد المخزون
Merge products|Fusionner des produits|دمج المنتجات
+ New count|+ Nouvel inventaire|+ جرد جديد
New count|Nouvel inventaire|جرد جديد
Title|Titre|العنوان
Scope|Périmètre|النطاق
Accessories & repair parts|Accessoires et pièces|الإكسسوارات وقطع الإصلاح
Repair parts|Pièces de réparation|قطع الإصلاح
Include out-of-stock items|Inclure les ruptures de stock|تضمين المنتجات النافدة
Create count|Créer l'inventaire|إنشاء الجرد
Counted|Compté|المعدود
System qty|Qté système|كمية النظام
Difference|Écart|الفرق
Value|Valeur|القيمة
Scan or type code, then Enter|Scannez ou saisissez le code puis Entrée|امسح أو اكتب الرمز ثم Enter
Uncounted|Non comptés|غير معدودة
Differences|Écarts|فروقات
Validate count|Valider l'inventaire|اعتماد الجرد
Validated|Validé|معتمد
Print differences|Imprimer les écarts|طباعة الفروقات
Counted items|Articles comptés|العناصر المعدودة
Shortage|Manquants|نقص
Surplus|Excédent|فائض
Validate this count and adjust the stock? Uncounted items stay unchanged.|Valider cet inventaire et ajuster le stock ? Les articles non comptés restent inchangés.|اعتماد الجرد وتعديل المخزون؟ العناصر غير المعدودة تبقى دون تغيير.
Showing the first 150 rows. Refine the search.|Affichage des 150 premières lignes. Affinez la recherche.|عرض أول 150 صفاً. حدّد البحث.
Item to keep|Article à conserver|العنصر المراد الإبقاء عليه
Item to merge into it (will be removed)|Article à fusionner (sera supprimé)|العنصر المراد دمجه (سيُحذف)
Merge|Fusionner|دمج
Possible duplicates|Doublons possibles|تكرارات محتملة
Merge these two items? Stock moves to the kept item, the other is removed.|Fusionner ces deux articles ? Le stock passe à l'article conservé, l'autre est supprimé.|دمج هذين العنصرين؟ ينتقل المخزون إلى العنصر المُبقى ويُحذف الآخر.
Both items must be of the same kind.|Les deux articles doivent être du même type.|يجب أن يكون العنصران من النوع نفسه.
No duplicates found.|Aucun doublon trouvé.|لا توجد تكرارات.
Merged.|Fusionné.|تم الدمج.
Interface style|Style d'interface|نمط الواجهة
Modern|Moderne|عصري
PME classic|PME classique|PME الكلاسيكي
File|Fichier|ملف
Stock|Stock|المخزون
Workshop|Maintenance|الورشة
Customers|Clients|العملاء
Costs & losses|Charges et pertes|المصاريف والخسائر
General|Général|عام
Additional|Supplémentaire|إضافي
Products|Produits|المنتجات
Counter sale|Vente au comptoir|بيع بالتجزئة
Sales journal|Journal des ventes|سجل المبيعات
Supplier list|Liste des fournisseurs|قائمة الموردين
Supplier orders|Commandes fournisseur|طلبيات الموردين
Supplier returns|Retours fournisseur|مرتجعات الموردين
Proforma invoices|Factures proforma|فواتير مبدئية
Sales invoices|Factures de vente|فواتير المبيعات
Credit note invoices|Factures d'avoir|فواتير الإشعار الدائن
Purchase invoices|Factures d'achat|فواتير المشتريات
Purchase credit notes|Avoirs d'achat|إشعارات دائنة للمشتريات
Server: Firebase|Serveur : Firebase|الخادم: Firebase
User:|Utilisateur :|المستخدم:
Role:|Rôle :|الدور:
My devices|Mes appareils|أجهزتي
History|Historique|السجل
My stats|Mes statistiques|إحصائياتي
Request parts|Demander des pièces|طلب قطع
New quote|Nouveau devis|عرض سعر جديد
Mark repaired|Marquer réparé|تم الإصلاح
Send to reception|Envoyer à l'accueil|إرسال إلى الاستقبال
New total price|Nouveau prix total|السعر الإجمالي الجديد
Current price|Prix actuel|السعر الحالي
Note|Note|ملاحظة
Level|Niveau|المستوى
Device|Appareil|الجهاز
Repair level|Niveau de réparation|مستوى الإصلاح
Technician|Technicien|الفني
Unassigned|Non assigné|غير معيّن
0 – Basic|0 – Basique|0 – أساسي
1 – Normal|1 – Normal|1 – عادي
2 – Difficult|2 – Difficile|2 – صعب
3 – Most difficult|3 – Très difficile|3 – الأصعب
Basic|Basique|أساسي
Difficult|Difficile|صعب
Most difficult|Très difficile|الأصعب
Level 0 – Basic|Niveau 0 – Basique|المستوى 0 – أساسي
Level 1 – Normal|Niveau 1 – Normal|المستوى 1 – عادي
Level 2 – Difficult|Niveau 2 – Difficile|المستوى 2 – صعب
Level 3 – Most difficult|Niveau 3 – Très difficile|المستوى 3 – الأصعب
Price change requests|Demandes de changement de prix|طلبات تغيير السعر
Old price:|Ancien prix :|السعر القديم:
New price:|Nouveau prix :|السعر الجديد:
Mark contacted|Marquer contacté|تم الاتصال
✓ Customer contacted|✓ Client contacté|✓ تم الاتصال بالعميل
Approve new price|Approuver le nouveau prix|الموافقة على السعر الجديد
Reject|Refuser|رفض
Confirmed new price:|Nouveau prix confirmé :|السعر الجديد المؤكد:
Reject ?|Refuser ?|رفض ؟
Repair bonuses|Primes de réparation|مكافآت الإصلاح
Amount paid per repaired device, for each repair level.|Montant versé par appareil réparé, selon le niveau.|المبلغ المدفوع لكل جهاز مُصلَح حسب المستوى.
Per-technician override|Valeurs par technicien|قيم خاصة بكل فني
Saved|Enregistré|تم الحفظ
Bonus report|Rapport des primes|تقرير المكافآت
Mahdi Repair – Bonus report|Mahdi Repair – Rapport des primes|Mahdi Repair – تقرير المكافآت
Parts queue|File des pièces|طلبات القطع
Mahdi Repair – Parts queue|Mahdi Repair – File des pièces|Mahdi Repair – طلبات القطع
Requests|Demandes|الطلبات
Issued|Émise|صادرة
Stock now|Stock actuel|المخزون الحالي
Requested|Demandé|مطلوب
Issue|Remettre|تسليم
Decline|Refuser|رفض
Take back|Reprendre|استرجاع
Out of stock|Rupture de stock|نفد من المخزون
Bonus|Prime|المكافأة
Inventory|Inventaire|المخزون
issued|remis|مسلّم
declined|refusé|مرفوض
Mark this device as repaired and waiting for return to the customer?|Marquer cet appareil comme réparé et en attente de restitution ?|تأكيد أن الجهاز تم إصلاحه وبانتظار التسليم للعميل؟
Some requested parts were not issued yet. Mark repaired anyway?|Certaines pièces demandées n'ont pas encore été remises. Marquer réparé quand même ?|بعض القطع المطلوبة لم تُسلَّم بعد. تأكيد الإصلاح رغم ذلك؟
Inventory|Inventaire|المخزون
↩ Return after repair|↩ Retour après réparation|↩ إرجاع بعد الإصلاح
Return after repair|Retour après réparation|إرجاع بعد الإصلاح
Customer name or phone|Nom ou téléphone du client|اسم العميل أو هاتفه
Return reason|Motif du retour|سبب الإرجاع
Same problem|Même panne|نفس العطل
Another problem|Autre panne|عطل آخر
Create ticket & print receipt|Créer le ticket et imprimer le reçu|إنشاء التذكرة وطباعة الإيصال
↩ Return|↩ Retour|↩ إرجاع
Request a part|Demander une pièce|طلب قطعة
Part|Pièce|القطعة
Parts needed|Pièces à commander|قطع مطلوبة
Requested parts arrived|Pièces demandées arrivées|وصلت القطع المطلوبة
Done|Terminé|تم
Return without repair|Restitution sans réparation|إرجاع دون إصلاح
Returned without repair|Restitué sans réparation|أُعيد دون إصلاح
Unrepairable|Irréparable|غير قابل للإصلاح
Customer decision|Décision du client|قرار العميل
Customer declined|Client a refusé|رفض العميل
High price|Prix élevé|سعر مرتفع
Customer doesn't want to lose data|Le client ne veut pas perdre ses données|العميل لا يريد فقدان بياناته
Part unavailable – customer does not want to wait|Pièce indisponible – le client ne veut pas attendre|القطعة غير متوفرة – العميل لا يريد الانتظار
Customer wants diagnosis only|Le client veut seulement le diagnostic|العميل يريد التشخيص فقط
Reason|Motif|السبب
Diagnosis fee (0 if none):|Frais de diagnostic (0 si aucun) :|رسوم التشخيص (0 إن لم توجد):
Out of stock – flagged to inventory.|Rupture de stock – signalé à l'inventaire.|نفد من المخزون – تم إبلاغ المخزون.
Return without repair ?|Restitution sans réparation ?|إرجاع دون إصلاح ؟
Create purchase order|Créer un bon de commande|إنشاء أمر شراء
Repaired|Réparés|المُصلَحة
Returns|Retours|المرتجعات
Return rate|Taux de retour|نسبة الإرجاع
Data loss|Perte de données|فقدان البيانات
Part unavailable|Pièce indisponible|قطعة غير متوفرة
Diagnosis only|Diagnostic seulement|التشخيص فقط
Returns after repair (month)|Retours après réparation (mois)|المرتجعات بعد الإصلاح (الشهر)
Returned without repair (month)|Restitués sans réparation (mois)|المُعادة دون إصلاح (الشهر)
Ordered|Commandée|تم الطلب
Closed|Clôturée|مغلقة
Device type|Type d'appareil|نوع الجهاز
Smartphone|Smartphone|هاتف ذكي
Tablet|Tablette|لوحي
Other|Autre|أخرى
No SIM card|Sans carte SIM|بدون شريحة
1 SIM card|1 carte SIM|شريحة واحدة
2 SIM cards|2 cartes SIM|شريحتان
SIM tray present|Tiroir SIM présent|حامل الشريحة موجود
Phone cover|Coque du téléphone|غطاء الهاتف
Plastic cover|Film plastique|غلاف بلاستيكي
SIM tray opener|Outil d'ouverture SIM|أداة فتح حامل الشريحة
Charger present|Chargeur présent|الشاحن موجود
Shelf (1–36)|Étagère (1–36)|رف (1–36)
Drawer (1–300)|Tiroir (1–300)|درج (1–300)
Charging drawer (1–300)|Tiroir connecteurs de charge (1–300)|درج منافذ الشحن (1–300)
Next free|Prochain libre|التالي الشاغر
Select a type first.|Choisissez d'abord un type.|اختر النوع أولاً.
No free location.|Aucun emplacement libre.|لا يوجد موقع شاغر.
Movement|Mouvement|الحركة
Analysis|Analyse|التحليل
Stock analysis|Analyse du stock|تحليل المخزون
Total in|Total entrées|إجمالي الوارد
Total out|Total sorties|إجمالي الصادر
Last price by supplier|Dernier prix par fournisseur|آخر سعر لكل مورّد
Purchase price history|Historique des prix d'achat|سجل أسعار الشراء
Price changes|Changements de prix|تغيّرات الأسعار
Last purchase|Dernier achat|آخر شراء
Average purchase price|Prix d'achat moyen|متوسط سعر الشراء
Lowest / highest|Plus bas / plus haut|الأدنى / الأعلى
Total purchased|Total acheté|إجمالي المشتريات
Total sold / used|Total vendu / utilisé|إجمالي المبيعات / المستخدم
Change|Variation|التغيّر
Received (purchase)|Reçu (achat)|مستلم (شراء)
Delivered / out|Livré / sorti|مسلّم / صادر
POS sale|Vente caisse|بيع نقطة البيع
Used in repair|Utilisé en réparation|مستخدم في الإصلاح
Issued to technician|Remis au technicien|مسلّم للفني
Taken back from technician|Repris du technicien|مسترجع من الفني
Adjustment|Ajustement|تعديل
Storage map|Plan de stockage|خريطة التخزين
Mahdi Repair – Storage map|Mahdi Repair – Plan de stockage|Mahdi Repair – خريطة التخزين
Shelves|Étagères|الرفوف
Drawers|Tiroirs|الأدراج
Charging drawers|Tiroirs connecteurs de charge|أدراج منافذ الشحن
Find a part|Trouver une pièce|ابحث عن قطعة
Free|Libres|شاغرة
Print labels|Imprimer les étiquettes|طباعة الملصقات
Other locations|Autres emplacements
Live board|Tableau en direct|اللوحة المباشرة
Mahdi Repair – Live board|Mahdi Repair – Tableau en direct|Mahdi Repair – اللوحة المباشرة
All technicians|Tous les techniciens|كل الفنيين
Only late|Seulement en retard|المتأخرة فقط
Received with|Reçu avec|استُلم مع
History|Historique|السجل
Open in reception desk|Ouvrir à l'accueil|فتح في مكتب الاستقبال
Dashboard|Tableau de bord|لوحة التحكم
Good day|Bonne journée|يوم سعيد
Tickets today|Tickets du jour|تذاكر اليوم
In progress|En cours|قيد التنفيذ
Waiting approval|Attente d'accord|بانتظار الموافقة
Due today|À livrer aujourd'hui|مستحقة اليوم
Late|En retard|متأخر
Repaired today|Réparés aujourd'hui|مُصلَحة اليوم
Parts needed|Pièces à commander|قطع مطلوبة
Sales today|Ventes du jour|مبيعات اليوم
Refunds today|Remboursements du jour|مرتجعات اليوم
Cash in registers|Argent en caisse|النقد في الصناديق
Receivables|Créances|المستحقات
Devices in repair|Appareils en réparation|الأجهزة قيد الإصلاح
Devices by technician|Appareils par technicien
Received, last 14 days|Reçus, 14 derniers jours|المستلمة، آخر 14 يوماً
Current repairs|Réparations en cours|الإصلاحات الجارية
List|Liste|قائمة
Board|Tableau|لوحة
Device|Appareil|الجهاز
New|Nouveau|جديد
Ready|Prêt|جاهز
Edit ticket|Modifier le ticket|تعديل التذكرة
Parts & quote|Pièces & devis|القطع وعرض السعر
Close|Fermer|إغلاق
Technician|Technicien|الفني
Status|Statut|الحالة
Exit|Quitter|خروج
Exit POS|Quitter la caisse|الخروج من نقطة البيع
Exit full screen|Quitter le plein écran|الخروج من ملء الشاشة
Workshop|Atelier|الورشة
Sales|Ventes|المبيعات
Finance|Finance|المالية
Inventory|Inventaire|المخزون
Menu|Menu|القائمة
Interface style|Style d'interface|نمط الواجهة
Modern|Moderne|عصري
iOS glass|Verre iOS|زجاج iOS
Android 16|Android 16|Android 16
PME classic|PME classique|PME الكلاسيكي
Color palette|Palette de couleurs|لوحة الألوان
Custom color|Couleur personnalisée|لون مخصص
Mode|Mode|الوضع
Back|Retour|رجوع
← Back|← Retour|→ رجوع
WhatsApp|WhatsApp|واتساب
SMS|SMS|رسالة نصية
Copy message|Copier le message|نسخ الرسالة
Ready – not notified|Prêt – non notifié|جاهز – لم يُبلَّغ
CRM dashboard|Tableau de bord CRM|لوحة علاقات العملاء
Mahdi Repair – CRM dashboard|Mahdi Repair – Tableau de bord CRM|Mahdi Repair – لوحة علاقات العملاء
Customers|Clients|العملاء
Customer messages|Messages clients|رسائل العملاء
Country code (digits, e.g. 213)|Indicatif pays (chiffres, ex. 213)|رمز الدولة (أرقام، مثل 213)
Default customer language|Langue par défaut du client|لغة العميل الافتراضية
Scan to track|Scannez pour suivre|امسح للتتبع
How was our service?|Comment était notre service ?|كيف كانت خدمتنا؟
Your comment (optional)|Votre commentaire (facultatif)|تعليقك (اختياري)
Send|Envoyer|إرسال
Please choose a rating|Veuillez choisir une note|الرجاء اختيار تقييم
Thank you for your feedback!|Merci pour votre avis !|شكراً لملاحظاتك!
Customers served|Clients servis|العملاء المخدومون
Repeat customers|Clients fidèles|العملاء المتكررون
Incomplete repairs|Réparations non abouties|إصلاحات غير مكتملة
Completion rate|Taux d'achèvement|نسبة الإنجاز
Quote approval|Acceptation des devis|قبول عروض الأسعار
Avg repair time|Durée moyenne|متوسط مدة الإصلاح
On-time delivery|Livraison à temps|التسليم في الوقت
Average rating|Note moyenne|متوسط التقييم
Satisfied (4–5 ★)|Satisfaits (4–5 ★)|راضون (4–5 ★)
Review rate|Taux d'avis|نسبة التقييم
Customers notified|Clients notifiés|العملاء المُبلَّغون
Satisfaction|Satisfaction|الرضا
Top customers|Meilleurs clients|أفضل العملاء
Customer comments|Commentaires clients|تعليقات العملاء
Visits|Visites|الزيارات
Rating|Note|التقييم
Supplier payments|Règlements fournisseurs|دفعات الموردين
Copy|Copie|نسخة
Part details editor|Éditeur de fiches pièces|محرر تفاصيل القطع
Not reviewed|Non vérifié|غير مراجَع
No image|Sans image|بدون صورة
Reviewed|Vérifié|تمت مراجعته
Reference|Référence|المرجع
Compatible devices|Appareils compatibles|الأجهزة المتوافقة
Tidy spelling|Corriger l'orthographe|تصحيح الإملاء
Save & next|Enregistrer et suivant|حفظ والتالي
Skip ▶|Passer ▶|تخطي ◀
Notes|Notes|ملاحظات
Save|Enregistrer|حفظ
Discard changes|Annuler les modifications|تجاهل التغييرات
Unsaved changes|Modifications non enregistrées|تغييرات غير محفوظة
Saved ✓|Enregistré ✓|تم الحفظ ✓
Toolbar|Barre d'outils|شريط الأدوات
Parts requests|Demandes de pièces|طلبات القطع
Issued parts|Pièces remises|القطع المسلّمة
System|Système|النظام
Users|Utilisateurs|المستخدمون
Demo data|Données de démo|بيانات تجريبية
Image|Image|الصورة
📷 Take photo|📷 Prendre une photo|📷 التقاط صورة
Upload|Téléverser|رفع
…or paste an image link (https://…)|…ou collez un lien d'image (https://…)|…أو الصق رابط الصورة (https://…)
Remove|Retirer|إزالة
Language|Langue|اللغة
Theme|Thème|المظهر
Light|Clair|فاتح
Calm (easy on the eyes)|Doux (reposant)|هادئ (مريح للعين)
Dark|Sombre|داكن
Accent color|Couleur d'accent|اللون الرئيسي
Text size|Taille du texte|حجم النص
Small|Petit|صغير
Normal|Normal|عادي
Large|Grand|كبير
Easy view – bigger text and a simpler dashboard|Vue simple – texte plus grand, tableau de bord épuré|العرض المبسط – نص أكبر ولوحة أبسط
Currency|Devise|العملة
Preset|Préréglage|قائمة جاهزة
Custom|Personnalisée|مخصص
Symbol|Symbole|الرمز
Position|Position|الموضع
Before the amount|Avant le montant|قبل المبلغ
After the amount|Après le montant|بعد المبلغ
Decimals|Décimales|الخانات العشرية
Preview|Aperçu|معاينة
Reset to defaults|Réinitialiser|إعادة الضبط
These settings are saved on this device.|Ces paramètres sont enregistrés sur cet appareil.|تُحفظ هذه الإعدادات على هذا الجهاز.
Display|Affichage|العرض
Analytics (AI)|Analyses (IA)|التحليلات (ذكاء اصطناعي)
Daily stock check|Contrôle de stock quotidien|الجرد اليومي
Blind count (hide app quantity)|Comptage à l’aveugle (masquer la quantité de l’app)|جرد أعمى (إخفاء كمية التطبيق)
＋ 5 more items|＋ 5 articles de plus|＋ 5 عناصر أخرى
Search or scan an item to check it now…|Chercher ou scanner un article à vérifier…|ابحث أو امسح عنصراً لجرده الآن…
Accuracy (30 days)|Précision (30 jours)|الدقة (30 يوماً)
Catalog checked (30 days)|Catalogue vérifié (30 jours)|الكتالوج المجرود (30 يوماً)
Net difference today|Écart net aujourd’hui|صافي الفرق اليوم
Fix stock|Corriger le stock|تصحيح المخزون
Check now|Vérifier|جرد الآن
✓ Same|✓ Identique|✓ نفسه
Last 14 days|14 derniers jours|آخر 14 يوماً
Checked|Vérifiés|تم جردها
Matched|Conformes|مطابقة
Value of differences|Valeur des écarts|قيمة الفروقات
Items that are most often wrong|Articles les plus souvent faux|العناصر الأكثر خطأً
Annual leave|Congé annuel|إجازة سنوية
Sick leave|Congé maladie|إجازة مرضية
Unpaid leave|Congé sans solde|إجازة بدون أجر
Attendance|Présence|الحضور
Hours worked|Heures travaillées|ساعات العمل
Expected so far|Prévu jusqu’ici|المتوقع حتى الآن
Overtime|Heures supplémentaires|ساعات إضافية
Late arrivals|Retards|التأخيرات
Absences|Absences|الغيابات
Leave requests|Demandes de congé|طلبات الإجازة
My week|Ma semaine|أسبوعي
Not clocked in|Pas encore pointé|لم تسجّل الحضور
Point the camera at the code shown on the shop screen.|Pointez la caméra vers le code affiché sur l’écran du magasin.|وجّه الكاميرا نحو الرمز المعروض على شاشة المحل.
Request leave|Demander un congé|طلب إجازة
Scan the QR code|Scanner le code QR|امسح رمز QR
Send request|Envoyer la demande|إرسال الطلب
＋ Request leave|＋ Demander un congé|＋ طلب إجازة
📷 Scan the shop QR code|📷 Scanner le code QR du magasin|📷 امسح رمز QR الخاص بالمحل
Scanner could not load (check your connection)|Le scanner n’a pas pu se charger (vérifiez la connexion)|تعذّر تحميل الماسح (تحقق من الاتصال)
The end date is before the start date.|La date de fin est avant la date de début.|تاريخ النهاية قبل تاريخ البداية.
The scanner is being installed by Google Play services. Try again in a few seconds.|Le scanner est en cours d’installation par Google Play. Réessayez dans quelques secondes.|يجري تثبيت الماسح عبر خدمات Google Play. حاول مجدداً بعد ثوانٍ.
The shop code is missing or expired. Scan the QR code on the shop screen again (the screen must stay open).|Le code du magasin est absent ou expiré. Scannez à nouveau le code QR sur l’écran du magasin (l’écran doit rester ouvert).|رمز المحل غير موجود أو منتهي. امسح رمز QR على شاشة المحل مجدداً (يجب أن تبقى الشاشة مفتوحة).
This is not the shop attendance code.|Ce n’est pas le code de pointage du magasin.|هذا ليس رمز حضور المحل.
To clock in or out, scan the QR code shown at the shop with your phone camera (or tap “Scan”).|Pour pointer, scannez le code QR affiché au magasin avec la caméra de votre téléphone (ou touchez « Scanner »).|لتسجيل الحضور أو الانصراف امسح رمز QR المعروض في المحل بكاميرا هاتفك (أو اضغط «مسح»).
✔ Shop code received — you can clock now.|✔ Code du magasin reçu — vous pouvez pointer.|✔ تم استلام رمز المحل — يمكنك التسجيل الآن.
Cancel this request?|Annuler cette demande ?|إلغاء هذا الطلب؟
Clock in|Pointer l’arrivée|تسجيل الحضور
Clock out|Pointer le départ|تسجيل الانصراف
Break started|Pause commencée|بدأت الاستراحة
Break ended|Pause terminée|انتهت الاستراحة
▶ Clock in|▶ Pointer l’arrivée|▶ تسجيل الحضور
■ Clock out|■ Pointer le départ|■ تسجيل الانصراف
☕ Start break|☕ Commencer la pause|☕ بدء الاستراحة
▶ End break|▶ Terminer la pause|▶ إنهاء الاستراحة
No records yet today.|Aucun enregistrement aujourd’hui.|لا توجد تسجيلات اليوم بعد.
Home|Accueil|الرئيسية
Alerts|Alertes|التنبيهات
Clock|Pointage|الحضور
Cheque|Chèque|شيك
Scan the barcode here (or type code / phone / name)…|Scannez le code-barres ici (ou saisissez code / téléphone / nom)…|امسح الباركود هنا (أو اكتب الرمز / الهاتف / الاسم)…
Scan the barcode on the receipt or on the sticker behind the device.|Scannez le code-barres du reçu ou de l’autocollant au dos de l’appareil.|امسح الباركود الموجود على الوصل أو على الملصق خلف الجهاز.
The ticket opens here and you can hand the device over and collect the payment.|Le ticket s’ouvre ici et vous pouvez remettre l’appareil et encaisser le paiement.|تُفتح التذكرة هنا ويمكنك تسليم الجهاز وقبض المبلغ.
Enter the customer’s national ID number for the certificate.|Saisissez le numéro de la carte d’identité nationale du client pour l’attestation.|أدخل رقم بطاقة التعريف الوطنية للزبون من أجل الشهادة.
📤 Hand over|📤 Remise|📤 تسليم
📷 Camera|📷 Caméra|📷 الكاميرا
Photos of the device|Photos de l’appareil|صور الجهاز
Take photo|Prendre une photo|التقاط صورة
Urgency|Urgence|الأولوية
Critical|Critique|حرجة
1 – Low · can wait|1 – Faible · peut attendre|1 – منخفضة · يمكن أن ينتظر
2 – Normal|2 – Normale|2 – عادية
3 – High|3 – Haute|3 – عالية
4 – Urgent|4 – Urgente|4 – عاجلة
5 – Critical · repair first|5 – Critique · réparer en premier|5 – حرجة · يُصلَّح أولاً
Higher urgency is repaired first|Les plus urgents sont réparés en premier|الأجهزة الأكثر استعجالاً تُصلَّح أولاً
🛡 Add a screen protector with the screen replacement|🛡 Ajouter une protection d’écran avec le remplacement|🛡 إضافة واقي شاشة مع تغيير الشاشة
🛡 Screen protector|🛡 Protection d’écran|🛡 واقي الشاشة
Saving…|Enregistrement…|جارٍ الحفظ…
Sending to the server…|Envoi au serveur…|جارٍ الإرسال إلى الخادم…
Not saved on the server:|Non enregistré sur le serveur :|لم يُحفظ على الخادم:
Photos|Photos|الصور
Deposit|Acompte|العربون
Data export|Export des données|تصدير البيانات
📤 Data export|📤 Export des données|📤 تصدير البيانات
Products & stock|Produits et stock|المنتجات والمخزون
Customers & balances|Clients et soldes|العملاء والأرصدة
Customer statement|Relevé client|كشف حساب العميل
Suppliers & balances|Fournisseurs et soldes|الموردون والأرصدة
⬇ Excel|⬇ Excel|⬇ Excel
⬇ CSV|⬇ CSV|⬇ CSV
One row per note|Une ligne par bon|سطر لكل وصل
One row per item|Une ligne par article|سطر لكل منتج
Both (two sheets)|Les deux (deux feuilles)|الاثنان (ورقتان)
Preparing…|Préparation…|جارٍ التحضير…
✓ Downloaded|✓ Téléchargé|✓ تم التنزيل
Appearance|Apparence|المظهر
Language & currency|Langue et devise|اللغة والعملة
Repairs & tickets|Réparations et tickets|الإصلاحات والتذاكر
Security & access|Sécurité et accès|الأمان والصلاحيات
About|À propos|حول التطبيق
✨ Quick themes|✨ Thèmes rapides|✨ سمات جاهزة
One click sets the style, colours and mode together. Fine-tune below.|Un clic règle le style, les couleurs et le mode. Affinez plus bas.|نقرة واحدة تضبط النمط والألوان والوضع معاً. عدّل التفاصيل في الأسفل.
🧩 Style|🧩 Style|🧩 النمط
How cards, buttons and the top bar look.|L’apparence des cartes, des boutons et de la barre du haut.|شكل البطاقات والأزرار والشريط العلوي.
🎨 Colour|🎨 Couleur|🎨 اللون
The main colour of buttons, highlights and the menu. Backgrounds are tuned to match.|La couleur principale des boutons, des sélections et du menu. Les fonds s’accordent automatiquement.|اللون الرئيسي للأزرار والتحديد والقائمة. تتناسق الخلفيات معه تلقائياً.
Your own colour|Votre couleur|لونك الخاص
Use the theme colour|Utiliser la couleur du thème|استخدام لون السمة
🌗 Mode|🌗 Mode|🌗 الوضع
☀️ Light|☀️ Clair|☀️ فاتح
🌙 Dark|🌙 Sombre|🌙 داكن
🖥 Automatic|🖥 Automatique|🖥 تلقائي
Extra large|Très grand|كبير جداً
Density (space between things)|Densité (espacement)|الكثافة (المسافات)
Style default|Selon le style|حسب النمط
⚙ Comfort|⚙ Confort|⚙ الراحة
Animations|Animations|الحركات
Smooth movements and transitions. Turn off on slow computers.|Mouvements et transitions fluides. À couper sur les ordinateurs lents.|حركات وانتقالات سلسة. أوقفها على الأجهزة البطيئة.
Easy view|Affichage simplifié|العرض المبسّط
Bigger text and a simpler dashboard.|Texte plus grand et tableau de bord simplifié.|نص أكبر ولوحة متابعة أبسط.
Reset appearance|Réinitialiser l’apparence|إعادة ضبط المظهر
Back to Mahdi blue, Clean, Light.|Retour au bleu Mahdi, style Net, mode clair.|العودة إلى أزرق مهدي، النمط النظيف، الوضع الفاتح.
Changes show here and on this page at once. Press Save to keep them on all your devices.|Les changements s’affichent ici tout de suite. Cliquez sur Enregistrer pour les garder sur tous vos appareils.|تظهر التغييرات هنا فوراً. اضغط حفظ للاحتفاظ بها على كل أجهزتك.
Clean|Net|نظيف
Calm white cards, light shadows. Best for everyday work.|Cartes blanches sobres, ombres légères. Idéal au quotidien.|بطاقات بيضاء هادئة وظلال خفيفة. الأفضل للعمل اليومي.
Rounder, airy and gentle, with a soft coloured background.|Plus arrondi, aéré et doux, avec un fond légèrement coloré.|أكثر استدارة وهدوءاً مع خلفية ملونة خفيفة.
Bold|Affirmé|بارز
Coloured top bar and strong buttons. Easy to find things fast.|Barre du haut colorée et boutons marqués. On trouve tout vite.|شريط علوي ملون وأزرار واضحة. تجد كل شيء بسرعة.
Glass|Verre|زجاجي
Frosted see-through cards on a colour gradient.|Cartes translucides sur un dégradé de couleurs.|بطاقات شفافة مثلجة على تدرج لوني.
Flat|Plat|مسطّح
No shadows, thin lines, tight and fast. For heavy data work.|Sans ombres, lignes fines, compact. Pour beaucoup de données.|بدون ظلال، خطوط رفيعة ومضغوط. للعمل الكثيف بالبيانات.
High contrast|Contraste élevé|تباين عالٍ
Darker text and borders, thick focus ring. Easiest to read.|Texte et bordures plus foncés, contour épais. Le plus lisible.|نص وحدود أغمق وإطار تركيز سميك. الأسهل قراءة.
Mahdi (default)|Mahdi (par défaut)|مهدي (افتراضي)
Ocean glass|Verre océan|زجاج المحيط
Warm sand|Sable chaud|رمل دافئ
Emerald bold|Émeraude affirmé|زمردي بارز
Graphite pro|Graphite pro|جرافيت احترافي
Rose soft|Rose doux|وردي ناعم
Night glass|Verre de nuit|زجاج ليلي
Sunset bold|Couchant affirmé|غروب بارز
Mahdi blue|Bleu Mahdi|أزرق مهدي
Ocean|Océan|المحيط
Royal blue|Bleu roi|أزرق ملكي
Berry|Baie|توتي
Sunset|Couchant|غروب
Forest|Forêt|غابة
Sand (warm)|Sable (chaud)|رملي (دافئ)
🌐 Language|🌐 Langue|🌐 اللغة
The language of menus, buttons and messages.|La langue des menus, boutons et messages.|لغة القوائم والأزرار والرسائل.
💱 Currency|💱 Devise|💱 العملة
How amounts are written everywhere in the app.|La façon d’écrire les montants dans l’application.|طريقة كتابة المبالغ في كل التطبيق.
🔔 Alerts on the Reception desk|🔔 Alertes à la réception|🔔 تنبيهات مكتب الاستقبال
Sound for new quote answers|Son pour les réponses aux devis|صوت عند الرد على عروض الأسعار
Beep when a customer accepts or refuses a price.|Bip quand un client accepte ou refuse un prix.|تنبيه صوتي عند قبول أو رفض العميل للسعر.
📝 New ticket defaults|📝 Valeurs par défaut des tickets|📝 القيم الافتراضية للتذاكر
🔒 Session|🔒 Session|🔒 الجلسة
Sign out automatically after|Déconnexion automatique après|تسجيل الخروج تلقائياً بعد
Shop default|Réglage de la boutique|إعداد المحل
Never|Jamais|أبداً
Fix display problems|Corriger les problèmes d’affichage|إصلاح مشاكل العرض
Clear and reload|Vider et recharger|مسح وإعادة التحميل
🛡 Access rights|🛡 Droits d’accès|🛡 الصلاحيات
Access rights by role|Droits d’accès par rôle|الصلاحيات حسب الدور
Users and roles|Utilisateurs et rôles|المستخدمون والأدوار
ℹ About|ℹ À propos|ℹ حول التطبيق
↺ Reset|↺ Réinitialiser|↺ إعادة الضبط
Reset all my settings|Réinitialiser tous mes réglages|إعادة ضبط كل إعداداتي
Reset everything|Tout réinitialiser|إعادة ضبط الكل
Reset all your settings to the defaults?|Réinitialiser tous vos réglages ?|إعادة كل إعداداتك إلى الافتراضي؟
Saved ✓ (your account)|Enregistré ✓ (votre compte)|تم الحفظ ✓ (حسابك)
Saved to your account and used on every device.|Enregistré dans votre compte et utilisé sur tous vos appareils.|يُحفظ في حسابك ويُستخدم على كل أجهزتك.
Signed in as|Connecté en tant que|متصل باسم
Who can open each page|Qui peut ouvrir chaque page|من يمكنه فتح كل صفحة
Save access rights|Enregistrer les droits|حفظ الصلاحيات
Restore defaults|Rétablir par défaut|استعادة الافتراضي
💬 WhatsApp PDF|💬 PDF par WhatsApp|💬 PDF عبر واتساب
PDF saved. Drag it into the WhatsApp chat that just opened.|PDF enregistré. Glissez-le dans la discussion WhatsApp qui vient de s’ouvrir.|تم حفظ PDF. اسحبه إلى محادثة واتساب التي فُتحت.
PDF saved. This customer has no phone number.|PDF enregistré. Ce client n’a pas de numéro de téléphone.|تم حفظ PDF. هذا العميل ليس لديه رقم هاتف.
Desk camera|Caméra du comptoir|كاميرا المكتب
Take picture|Capturer|التقاط
No photos yet|Aucune photo pour l’instant|لا توجد صور بعد
Camera error:|Erreur caméra :|خطأ في الكاميرا:
Maximum 8 photos per ticket|Maximum 8 photos par ticket|الحد الأقصى 8 صور لكل تذكرة
🎥 Desk camera|🎥 Caméra du comptoir|🎥 كاميرا المكتب
🖼 Upload|🖼 Importer|🖼 رفع صورة
Add at least one problem|Ajoutez au moins un problème|أضف عطلاً واحداً على الأقل
Choose a problem – you can add several|Choisissez un problème – vous pouvez en ajouter plusieurs|اختر عطلاً – يمكنك إضافة عدة أعطال
Your settings are saved to your account and follow you on every device.|Vos paramètres sont enregistrés dans votre compte et vous suivent sur chaque appareil.|إعداداتك محفوظة في حسابك وتتبعك على كل جهاز.
Open ticket|Ouvrir le ticket|فتح التذكرة
Hand over (scan)|Remise (scan)|تسليم (مسح)
Hand over to customer|Remise au client|التسليم للزبون
Amount due|Montant dû|المبلغ المستحق
Amount collected now|Montant encaissé maintenant|المبلغ المقبوض الآن
Payment method|Mode de paiement|طريقة الدفع
Customer rating (optional)|Note du client (facultatif)|تقييم الزبون (اختياري)
✔ Hand over the device|✔ Remettre l’appareil|✔ تسليم الجهاز
Put the whole amount on credit (pay next time)|Mettre tout le montant à crédit (paiement la prochaine fois)|وضع كامل المبلغ كدَين (يدفع لاحقاً)
Customer will pay by (date)|Le client paiera avant le (date)|يدفع الزبون قبل (التاريخ)
Parts used|Pièces utilisées|القطع المستعملة
National ID number *|N° de carte d’identité nationale *|رقم بطاقة التعريف الوطنية *
IMEI / serial (optional)|IMEI / série (facultatif)|IMEI / الرقم التسلسلي (اختياري)
Repair done|Réparation effectuée|التصليح المنجز
Customer has no receipt (lost / forgotten) → sign a certificate|Le client n’a pas son reçu (perdu / oublié) → faire signer une attestation|الزبون ليس لديه وصل (ضائع / منسي) ← توقيع شهادة
🖨 Print hand-over certificate|🖨 Imprimer l’attestation de remise|🖨 طباعة شهادة التسليم
+ Add item|+ Ajouter un élément|+ إضافة عنصر
+ New task|+ Nouvelle tâche|+ مهمة جديدة
All projects|Tous les projets|كل المشاريع
Assigned to|Assigné à|مُسنَد إلى
Checklist|Liste de contrôle|قائمة المراجعة
Comments|Commentaires|التعليقات
Delete this project?|Supprimer ce projet ?|حذف هذا المشروع؟
Delete this task?|Supprimer cette tâche ?|حذف هذه المهمة؟
Description|Description|الوصف
Edit project|Modifier le projet|تعديل المشروع
New project|Nouveau projet|مشروع جديد
Edit task|Modifier la tâche|تعديل المهمة
New task|Nouvelle tâche|مهمة جديدة
Everyone|Tout le monde|الجميع
High|Haute|عالية
Low|Basse|منخفضة
Urgent|Urgente|عاجلة
In review|En révision|قيد المراجعة
To do|À faire|للإنجاز
Later / no date|Plus tard / sans date|لاحقاً / بدون تاريخ
Linked ticket / order (optional)|Ticket / commande liée (facultatif)|تذكرة / طلب مرتبط (اختياري)
My tasks|Mes tâches|مهامي
No project|Aucun projet|بدون مشروع
Only the assignee or a manager can change this task.|Seul le responsable ou un manager peut modifier cette tâche.|يمكن للمُسنَد إليه أو المدير فقط تعديل هذه المهمة.
Overdue|En retard|متأخرة
Priority|Priorité|الأولوية
Project|Projet|المشروع
Projects|Projets|المشاريع
Task|Tâche|مهمة
Team workload|Charge de l’équipe|عبء عمل الفريق
This project still has tasks. Delete or move them first.|Ce projet contient encore des tâches. Supprimez-les ou déplacez-les d’abord.|لا يزال في هذا المشروع مهام. احذفها أو انقلها أولاً.
This week|Cette semaine|هذا الأسبوع
Write a comment…|Écrire un commentaire…|اكتب تعليقاً…
✅ Tasks|✅ Tâches|✅ المهام
Tasks|Tâches|المهام
Devices by technician|Appareils par technicien|الأجهزة حسب الفني
Done this week|Terminées cette semaine|المنجزة هذا الأسبوع
My next tasks|Mes prochaines tâches|مهامي القادمة
Open Tasks|Ouvrir les tâches|فتح المهام
Project progress|Avancement des projets|تقدم المشاريع
✅ Tasks &amp; projects|✅ Tâches et projets|✅ المهام والمشاريع
Catalog builder|Constructeur de catalogue|منشئ الكتالوج
Clock-in QR (kiosk)|QR de pointage (borne)|رمز QR للحضور (الشاشة)
Counter dashboard|Tableau du comptoir|لوحة المبيعات
Import products|Importer des produits|استيراد المنتجات
Marketing|Marketing|التسويق
My attendance|Ma présence|حضوري
Notifications|Notifications|الإشعارات
Online orders|Commandes en ligne|الطلبات الإلكترونية
Online shop|Boutique en ligne|المتجر الإلكتروني
Staff attendance|Présence du personnel|حضور الموظفين
Wholesale clients|Clients grossistes|زبائن الجملة
✕ Exit full screen|✕ Quitter le plein écran|✕ إنهاء ملء الشاشة
Cracked screen|Écran fissuré|شاشة مكسورة
Screen not working|Écran ne fonctionne pas|الشاشة لا تعمل
Touch not responding|Tactile ne répond pas|اللمس لا يستجيب
Display lines / spots|Lignes / taches sur l'écran|خطوط / بقع على الشاشة
Battery drains fast|Batterie se décharge vite|البطارية تنفد بسرعة
Does not charge|Ne charge pas|لا يشحن
Does not power on|Ne s'allume pas|لا يعمل / لا يشتغل
Water damage|Dégât des eaux|تضرر بالماء
Broken back glass|Vitre arrière cassée|الزجاج الخلفي مكسور
Camera not working|Caméra ne fonctionne pas|الكاميرا لا تعمل
Speaker not working|Haut-parleur ne fonctionne pas|مكبّر الصوت لا يعمل
Microphone not working|Microphone ne fonctionne pas|الميكروفون لا يعمل
Earpiece not working|Écouteur interne ne fonctionne pas|سماعة المكالمات لا تعمل
No network / no signal|Pas de réseau / pas de signal|لا توجد شبكة / لا إشارة
Wi-Fi / Bluetooth not working|Wi-Fi / Bluetooth ne fonctionne pas|الواي فاي / البلوتوث لا يعمل
Buttons not working|Boutons ne fonctionnent pas|الأزرار لا تعمل
Overheating|Surchauffe|سخونة زائدة
Software / system problem|Problème logiciel / système|مشكل في النظام / البرمجيات
Forgot password / locked|Mot de passe oublié / verrouillé|نسيان كلمة السر / الجهاز مقفل
Slow / freezing|Lent / se fige|بطيء / يتجمد
Rebooting by itself|Redémarre tout seul|يعيد التشغيل لوحده
Fell / physical damage|Chute / dommage physique|سقوط / ضرر مادي
Fingerprint / Face ID not working|Empreinte / Face ID ne fonctionne pas|البصمة / Face ID لا تعمل
Vibration not working|Vibreur ne fonctionne pas|الاهتزاز لا يعمل
SIM not detected|SIM non détectée|الشريحة غير مكتشفة
Needs diagnosis|Nécessite un diagnostic|يحتاج إلى تشخيص
No display|Pas d'affichage|لا توجد صورة
Display lines / flickering|Lignes / scintillement de l'écran|خطوط / وميض في الشاشة
Overheating / loud fan|Surchauffe / ventilateur bruyant|سخونة / مروحة مزعجة
Windows / system problem|Problème Windows / système|مشكل في ويندوز / النظام
Virus / malware|Virus / logiciel malveillant|فيروس / برمجيات خبيثة
Blue screen|Écran bleu|شاشة زرقاء
Keyboard not working|Clavier ne fonctionne pas|لوحة المفاتيح لا تعمل
Touchpad not working|Pavé tactile ne fonctionne pas|لوحة اللمس لا تعمل
Hard drive / SSD failure|Panne disque dur / SSD|عطل القرص الصلب / SSD
Needs more RAM / upgrade|Besoin de plus de RAM / mise à niveau|يحتاج رام إضافية / ترقية
Wi-Fi not working|Wi-Fi ne fonctionne pas|الواي فاي لا يعمل
No sound|Pas de son|لا يوجد صوت
USB / ports not working|USB / ports ne fonctionnent pas|منافذ USB لا تعمل
Hinge / body broken|Charnière / boîtier cassé|المفصلة / الهيكل مكسور
Black|Noir|أسود
White|Blanc|أبيض
Silver|Argent|فضي
Gray|Gris|رمادي
Space Gray|Gris sidéral|رمادي فلكي
Gold|Or|ذهبي
Rose Gold|Or rose|ذهبي وردي
Blue|Bleu|أزرق
Dark Blue|Bleu foncé|أزرق غامق
Light Blue|Bleu clair|أزرق فاتح
Green|Vert|أخضر
Dark Green|Vert foncé|أخضر غامق
Mint|Menthe|نعناعي
Red|Rouge|أحمر
Pink|Rose|وردي
Purple|Violet|بنفسجي
Violet|Mauve|أرجواني
Orange|Orange|برتقالي
Yellow|Jaune|أصفر
Titanium|Titane|تيتانيوم
Graphite|Graphite|جرافيت
Midnight|Minuit|منتصف الليل
Starlight|Lumière stellaire|ضوء النجوم
Bronze|Bronze|برونزي
Brown|Marron|بني
Beige|Beige|بيج
Cream|Crème|كريمي
Lavender|Lavande|لافندر
Coral|Corail|مرجاني
Turquoise|Turquoise|فيروزي
Multicolor|Multicolore|متعدد الألوان
Client database|Base clients|قاعدة العملاء
Repair shop|Atelier de réparation|ورشة الإصلاح
Wholesale & counter|Gros et comptoir|الجملة والمحل
Search by first name, last name or phone…|Rechercher par prénom, nom ou téléphone…|ابحث بالاسم أو اللقب أو الهاتف…
⤓ Import from tickets|⤓ Importer depuis les tickets|⤓ استيراد من التذاكر
🎁 Loyalty|🎁 Fidélité|🎁 الولاء
All clients|Tous les clients|كل العملاء
With a balance due|Avec un solde dû|عليهم دين
With a loyalty discount|Avec remise fidélité|لهم خصم الولاء
Device in the shop|Appareil à l'atelier|جهاز في الورشة
Wholesale price list|Tarif gros|سعر الجملة
Retail price list|Tarif détail|سعر التجزئة
With orders|Avec commandes|لديهم طلبيات
Wholesale access|Accès gros|صلاحية الجملة
Select a client to see their full history.|Sélectionnez un client pour voir tout son historique.|اختر عميلاً لعرض سجله الكامل.
No clients found.|Aucun client trouvé.|لا يوجد عملاء.
‹ Clients|‹ Clients|‹ العملاء
Edit client|Modifier le client|تعديل العميل
+ Add payment|+ Ajouter un paiement|+ إضافة دفعة
Finished|Terminées|المنتهية
In the shop now|À l'atelier|في الورشة الآن
Spent on repairs|Dépensé en réparations|المصروف على الإصلاح
Saved (loyalty)|Économisé (fidélité)|التوفير (الولاء)
Account statement|Relevé de compte|كشف الحساب
Ticket|Ticket|التذكرة
No repairs yet.|Pas encore de réparation.|لا توجد إصلاحات بعد.
Delivered|Livrées|تم التسليم
Spent (delivered)|Dépensé (livré)|المصروف (المسلَّم)
No orders yet.|Pas encore de commande.|لا توجد طلبيات بعد.
＋ Create client file|＋ Créer la fiche client|＋ إنشاء ملف العميل
🎁 Loyalty discounts|🎁 Remises fidélité|🎁 خصومات الولاء
Loyalty discounts are on|Remises fidélité activées|خصومات الولاء مفعّلة
+ Add a level|+ Ajouter un niveau|+ إضافة مستوى
After|Après|بعد
finished repair(s) →|réparation(s) terminée(s) →|إصلاح(ات) منتهية ←
% off|% de remise|% خصم
Registered clients — pick one to fill the ticket|Clients enregistrés — choisissez-en un pour remplir le ticket|عملاء مسجلون — اختر واحداً لملء التذكرة
repair(s)|réparation(s)|إصلاح(ات)
from past tickets|depuis les anciens tickets|من التذاكر السابقة
Client file|Fiche client|ملف العميل
Unlink|Délier|فك الربط
linked on save|lié à l'enregistrement|يُربط عند الحفظ
Known phone number|Numéro connu|رقم هاتف معروف
a client file is created on save|une fiche client est créée à l'enregistrement|يُنشأ ملف العميل عند الحفظ
finished repair(s)|réparation(s) terminée(s)|إصلاح(ات) منتهية
more and the next repair gets|de plus et la prochaine réparation a|إضافية وسيحصل الإصلاح التالي على
off|de remise|خصم
Loyal client|Client fidèle|عميل وفيّ
Apply the loyalty discount|Appliquer la remise fidélité|تطبيق خصم الولاء
Loyal clients|Clients fidèles|العملاء الأوفياء
Loyalty discounts|Remises fidélité|خصومات الولاء
discount on their next repair|remise sur leur prochaine réparation|خصم على إصلاحهم القادم
☑ Select|☑ Sélectionner|☑ تحديد
selected|sélectionné(s)|محدد
Select all|Tout sélectionner|تحديد الكل
Set|Appliquer|تطبيق
Choose an action…|Choisir une action…|اختر إجراءً…
Change status|Changer le statut|تغيير الحالة
Assign technician|Assigner un technicien|تعيين فني
Change urgency|Changer l'urgence|تغيير الأولوية
Hand over (one after another)|Remettre (l'un après l'autre)|التسليم (واحداً تلو الآخر)
Print receipts|Imprimer les reçus|طباعة الإيصالات
Delete tickets|Supprimer les tickets|حذف التذاكر
ticket(s)|ticket(s)|تذكرة/تذاكر
This cannot be undone.|Action irréversible.|لا يمكن التراجع عن هذا.
These tickets are already returned.|Ces tickets sont déjà remis.|هذه التذاكر سُلّمت بالفعل.
Some tickets were not changed:|Certains tickets n'ont pas été modifiés :|لم يتم تغيير بعض التذاكر:
Close to go to the next ticket|Fermez pour passer au ticket suivant|أغلق للانتقال إلى التذكرة التالية
Stop|Arrêter|إيقاف
Default phone number|Téléphone par défaut|رقم الهاتف الافتراضي
When the customer gives no phone|Quand le client ne donne pas de téléphone|عندما لا يعطي العميل رقم هاتف
default|par défaut|افتراضي
Device lock|Verrouillage de l'appareil|قفل الجهاز
No lock|Aucun|بدون قفل
Pattern|Schéma|نمط
PIN (numbers)|Code PIN (chiffres)|رمز PIN (أرقام)
Redraw|Redessiner|أعد الرسم
Keep drawing…|Continuez à dessiner…|أكمل الرسم…
dots|points|نقاط
Draw the pattern with the mouse or your finger|Dessinez le schéma avec la souris ou le doigt|ارسم النمط بالفأرة أو بإصبعك
e.g. 1234|ex. 1234|مثال 1234
Type the password|Tapez le mot de passe|اكتب كلمة السر
Draw or type the device lock, or choose “No lock”.|Dessinez ou tapez le verrouillage, ou choisissez « Aucun ».|ارسم أو اكتب قفل الجهاز، أو اختر « بدون قفل ».
Show the device lock|Voir le verrouillage|عرض قفل الجهاز
🔒 Pattern|🔒 Schéma|🔒 نمط
🔒 PIN|🔒 PIN|🔒 رمز PIN
🔒 Password|🔒 Mot de passe|🔒 كلمة السر
Use Hand over to give the device back|Utilisez « Remettre » pour rendre l’appareil|استعمل « التسليم » لإرجاع الجهاز
Handed over|Remis au client|تم التسليم
Next: Hand over|Suite : remettre|التالي: التسليم
A device is returned only through Hand over (payment and customer).|Un appareil n’est remis qu’avec « Remettre » (paiement et client).|لا يُسلَّم الجهاز إلا عبر « التسليم » (الدفع والعميل).
This status change is not allowed: a ticket only moves forward.|Changement non autorisé : un ticket avance seulement.|هذا التغيير غير مسموح: التذكرة تتقدم فقط.
not allowed (|non autorisé (|غير مسموح (
Screen protector|Protection d’écran|واقي الشاشة
Add a screen protector with the screen replacement|Ajouter une protection d’écran avec le remplacement de l’écran|إضافة واقي شاشة مع تغيير الشاشة
Defaults not saved:|Valeurs par défaut non enregistrées :|لم يتم حفظ القيم الافتراضية:
Technician list|Liste des techniciens|قائمة التقنيين
Name in lists|Nom dans les listes|الاسم في القوائم
Login|Identifiant|اسم الدخول
Login active|Connexion active|الدخول مفعّل
Show in ticket lists|Afficher dans les tickets|إظهار في التذاكر
Tickets|Tickets|التذاكر
No technician logins.|Aucun compte technicien.|لا توجد حسابات تقنيين.
Cannot be repaired|Irréparable|لا يمكن إصلاحه
After diagnosis: the device goes back without repair (reason), then through Hand over|Après diagnostic : l’appareil repart sans réparation (motif), puis passe par « Remettre »|بعد التشخيص: يعود الجهاز بدون إصلاح (السبب)، ثم عبر « التسليم »
📲 Let the customer enter it on the tablet|📲 Le client le saisit sur la tablette|📲 يُدخله العميل على اللوحة
Let the customer enter it on the tablet|Le client le saisit sur la tablette|يُدخله العميل على اللوحة
Waiting for the customer…|En attente du client…|في انتظار العميل…
Received from the tablet|Reçu de la tablette|تم الاستلام من اللوحة
Ask again on the tablet|Redemander sur la tablette|اطلب مرة أخرى على اللوحة
The tablet is not connected.|La tablette n’est pas connectée.|اللوحة غير متصلة.
Rating asked on the customer tablet|Avis demandé sur la tablette client|تم طلب التقييم على لوحة العميل
⭐ Rating asked on the customer tablet|⭐ Avis demandé sur la tablette client|⭐ تم طلب التقييم على لوحة العميل
Counter tablet (customer screen)|Tablette comptoir (écran client)|لوحة الكاونتر (شاشة العميل)
Team|Équipe|الفريق
People|Personnel|الموظفون
Attendance today|Présence aujourd’hui|الحضور اليوم
Timesheets|Feuilles de temps|سجلات الدوام
Shifts & schedule|Horaires et planning|الورديات والجدول
Leaves|Congés|الإجازات
Pay & bonuses|Paie et primes|الأجور والمكافآت
Staff insights|Analyse du personnel|تحليل الموظفين
Staff reports|Rapports du personnel|تقارير الموظفين
Features|Fonctionnalités|الميزات
＋ Staff file only|＋ Fiche seule (sans accès)|＋ ملف فقط (بدون دخول)
no app login|sans accès à l’app|بدون دخول للتطبيق
🗑 Delete login|🗑 Supprimer l’accès|🗑 حذف حساب الدخول
Delete login|Supprimer l’accès|حذف حساب الدخول
🏅 Bonus rates|🏅 Taux des primes|🏅 قيم المكافآت
Save rates|Enregistrer les taux|حفظ القيم
Only an admin can change the rates.|Seul un admin peut modifier les taux.|المدير فقط يمكنه تغيير القيم.
Clients|Clients|العملاء
Shop content|Contenu de la boutique|محتوى المتجر
Quick estimate|Estimation rapide|تقدير سريع
Ticket parts & price|Pièces et prix du ticket|قطع وسعر التذكرة
Parts to order|Pièces à commander|قطع للطلب
My preferences|Mes préférences|تفضيلاتي
📱 Repair parts|📱 Pièces de réparation|📱 قطع الإصلاح
🎧 Accessories|🎧 Accessoires|🎧 الإكسسوارات
📸 Guided builder (new items)|📸 Assistant (nouveaux articles)|📸 المساعد (منتجات جديدة)
🖼️ Editor (corrections)|🖼️ Éditeur (corrections)|🖼️ المحرر (تصحيحات)
Warranty (days)|Garantie (jours)|الضمان (أيام)
Default warranty (days)|Garantie par défaut (jours)|الضمان الافتراضي (أيام)
Warranty by problem|Garantie par problème|الضمان حسب العطل
(days after hand over)|(jours après la remise)|(أيام بعد التسليم)
(problems not in the list)|(problèmes absents de la liste)|(الأعطال غير الموجودة في القائمة)
Each problem on a ticket gets the days of its line. A line matches a problem with the same name or whose name contains its words: “Battery” matches “Battery replacement”. The ticket keeps the longest warranty of its problems, and the receipt prints each one.|Chaque problème du ticket reçoit les jours de sa ligne. Une ligne correspond à un problème du même nom ou dont le nom contient ses mots : « Battery » correspond à « Battery replacement ». Le ticket garde la plus longue garantie de ses problèmes, et le reçu les imprime toutes.|كل عطل في التذكرة يأخذ أيام سطره. السطر يطابق العطل الذي له نفس الاسم أو الذي يحتوي اسمه على كلماته: «Battery» يطابق «Battery replacement». التذكرة تأخذ أطول ضمان بين أعطالها، والإيصال يطبع كل واحد.
e.g. Charging connector, LCD, Battery|ex. Connecteur de charge, LCD, Batterie|مثال: موصل الشحن، LCD، البطارية
Days|Jours|أيام
＋ Add problem|＋ Ajouter un problème|＋ إضافة عطل
No problems: every repair gets the default warranty.|Aucun problème : chaque réparation reçoit la garantie par défaut.|لا أعطال: كل إصلاح يأخذ الضمان الافتراضي.
Set by hand. By problem:|Saisie à la main. Par problème :|مدخل يدويًا. حسب العطل:
Use warranty by problem|Utiliser la garantie par problème|استعمال الضمان حسب العطل
day|jour|يوم
Deposit paid now|Acompte payé maintenant|العربون المدفوع الآن
(cash, into the register; Hand over asks only for the rest)|(espèces, en caisse ; la remise ne demande que le reste)|(نقداً، في الصندوق؛ عند التسليم يُطلب الباقي فقط)
Deposit already taken on|Acompte déjà pris le|تم أخذ العربون بتاريخ
The deposit is more than the repair price.|L’acompte dépasse le prix de la réparation.|العربون أكبر من سعر الإصلاح.
Deposit saved on the ticket, but not in the register:|Acompte enregistré sur le ticket, mais pas en caisse :|تم حفظ العربون في التذكرة لكن ليس في الصندوق:
No warranty on this repair|Pas de garantie sur cette réparation|لا ضمان على هذا الإصلاح
Under warranty until|Sous garantie jusqu’au|تحت الضمان حتى
New devices to review|Nouveaux appareils à valider|أجهزة جديدة للمراجعة
Typed at reception and not in the list yet. They are not suggested at reception until approved: check the type, brand and model, edit if needed, then approve. Reject removes the suggestion (tickets are not changed).|Saisis à la réception et absents de la liste. Ils ne sont proposés à la réception qu’après validation : vérifiez le type, la marque et le modèle, corrigez si besoin, puis validez. Refuser supprime la suggestion (les tickets ne changent pas).|أُدخلت في الاستقبال وليست في القائمة بعد. لا تُقترح في الاستقبال قبل الموافقة: تحقق من النوع والعلامة والطراز، عدّل إن لزم ثم وافق. الرفض يحذف الاقتراح (التذاكر لا تتغير).
The device list used at reception:|La liste d’appareils utilisée à la réception :|قائمة الأجهزة المستعملة في الاستقبال:
Each type only shows its own brands. Built-in models are the phones, tablets and laptops common in Algeria; approved models are added to them.|Chaque type n’affiche que ses marques. Les modèles intégrés sont les téléphones, tablettes et PC portables courants en Algérie ; les modèles validés s’y ajoutent.|كل نوع يعرض علاماته فقط. الطرازات المدمجة هي الهواتف واللوحات والحواسيب الشائعة في الجزائر؛ وتُضاف إليها الطرازات الموافق عليها.
Save & approve|Enregistrer et valider|حفظ وموافقة
Approve|Valider|موافقة
Waiting for a manager|En attente d’un responsable|في انتظار المسؤول
is a brand of|est une marque de|علامة خاصة بـ
Did you mean|Vouliez-vous dire|هل تقصد
Same as built-in|Identique au modèle intégré|مطابق للطراز المدمج
Use|Utiliser|استعمال
Approved ✓|Validé ✓|تمت الموافقة ✓
approved|validé|موافق عليه
Suggest|Proposer|اقتراح
Sent for review ✓|Envoyé pour validation ✓|أُرسل للمراجعة ✓
No approved models yet. Tick “Show built-in list” to see the built-in brands and models.|Aucun modèle validé. Cochez « Afficher la liste intégrée » pour voir les marques et modèles intégrés.|لا توجد طرازات موافق عليها بعد. فعّل «إظهار القائمة المدمجة» لرؤية العلامات والطرازات.
🛡 Warranty & receipt|🛡 Garantie et reçu|🛡 الضمان والإيصال
For every repair ticket: printed at the bottom of the reception receipt. Only the admin can save.|Pour chaque ticket de réparation : imprimé en bas du reçu de dépôt. Seul l’admin peut enregistrer.|لكل تذكرة إصلاح: يُطبع أسفل إيصال الاستلام. المدير العام فقط يمكنه الحفظ.
Warranty (days after hand over)|Garantie (jours après la remise)|الضمان (أيام بعد التسليم)
The warranty does not cover|La garantie ne couvre pas|الضمان لا يشمل
＋ Add condition|＋ Ajouter une condition|＋ إضافة شرط
Text at the bottom of the receipt|Texte en bas du reçu|نص أسفل الإيصال
(optional, any language)|(facultatif, toute langue)|(اختياري، بأي لغة)
Customer signature on the tablet|Signature du client sur la tablette|توقيع العميل على اللوحة
Adds “Customer signs the conditions on the tablet” to the ticket form. Off until you switch it on.|Ajoute « Le client signe les conditions sur la tablette » au formulaire du ticket. Désactivé tant que vous ne l’activez pas.|يضيف «العميل يوقّع الشروط على اللوحة» إلى نموذج التذكرة. معطّل حتى تفعّله.
Deposits go to this cash register|Les acomptes vont dans cette caisse|العربون يذهب إلى هذا الصندوق
Every deposit taken at reception is written there; count it each evening in Accounting → Daily closing.|Chaque acompte pris à la réception y est enregistré ; comptez-le chaque soir dans Comptabilité → Clôture du jour.|كل عربون يُؤخذ في الاستقبال يُسجَّل هناك؛ احسبه كل مساء في المحاسبة ← إغلاق اليوم.
＋ Create a “Deposits” register|＋ Créer une caisse « Acomptes »|＋ إنشاء صندوق «العربون»
Save warranty & receipt|Enregistrer garantie et reçu|حفظ الضمان والإيصال
No conditions: only the warranty days are printed.|Aucune condition : seuls les jours de garantie sont imprimés.|لا شروط: تُطبع أيام الضمان فقط.
Default cash register|Caisse par défaut|الصندوق الافتراضي
Deposits|Acomptes|العربون
Register created: press Save.|Caisse créée : cliquez sur Enregistrer.|تم إنشاء الصندوق: اضغط حفظ.
Could not save (admin only):|Enregistrement impossible (admin uniquement) :|تعذّر الحفظ (للمدير العام فقط):
Deposits today|Acomptes du jour|عربون اليوم
From quick estimate|Depuis le devis rapide|من التقدير السريع
Complete the customer and device, then Save: the parts stay reserved on the ticket.|Complétez le client et l’appareil, puis Enregistrer : les pièces restent sur le ticket.|أكمل بيانات العميل والجهاز ثم احفظ: تبقى القطع محجوزة في التذكرة.
The deposit is saved on the ticket, but there is no cash register yet. Create one in Settings → Repairs & tickets.|L’acompte est enregistré sur le ticket, mais il n’y a pas encore de caisse. Créez-en une dans Paramètres → Réparations et tickets.|تم حفظ العربون في التذكرة، لكن لا يوجد صندوق بعد. أنشئ واحداً في الإعدادات ← الإصلاحات والتذاكر.
✓ Customer agrees → New ticket|✓ Le client accepte → Nouveau ticket|✓ العميل موافق ← تذكرة جديدة
Opens the Reception desk “New ticket” form with this estimate.|Ouvre le formulaire « Nouveau ticket » de la réception avec ce devis.|يفتح نموذج «تذكرة جديدة» في الاستقبال بهذا التقدير.
Supplier invoice N°|N° facture fournisseur|رقم فاتورة المورد
Invoice|Facture|فاتورة
receiving notes without a purchase invoice|bons de réception sans facture d’achat|وصولات استلام بدون فاتورة شراء
Every receiving note has its purchase invoice.|Chaque bon de réception a sa facture d’achat.|كل وصل استلام له فاتورة شراء.
Create invoice|Créer la facture|إنشاء الفاتورة
Purchase invoices (supplier purchases are kept as receiving notes; old purchase invoices stay saved)|Factures d’achat (les achats fournisseurs restent des bons de réception ; les anciennes factures d’achat sont conservées)|فواتير الشراء (مشتريات المورد تبقى وصولات استلام؛ فواتير الشراء القديمة محفوظة)
Warranty ended on|Garantie terminée le|انتهى الضمان في
devices waiting for pickup for 7+ days|appareils en attente de retrait depuis 7 jours ou plus|أجهزة تنتظر الاستلام منذ 7 أيام أو أكثر
over 14 days|plus de 14 jours|أكثر من 14 يوماً
over 30 days|plus de 30 jours|أكثر من 30 يوماً
days|jours|أيام
Last reminder|Dernier rappel|آخر تذكير
No reminder yet|Pas encore de rappel|لا تذكير بعد
Remind|Rappeler|تذكير
✍ Customer signs the conditions on the tablet|✍ Le client signe les conditions sur la tablette|✍ يوقّع العميل على الشروط في اللوحة
Customer signs the conditions on the tablet|Le client signe les conditions sur la tablette|يوقّع العميل على الشروط في اللوحة
Sign again on the tablet|Signer à nouveau sur la tablette|التوقيع مجدداً على اللوحة
Signed|Signé|تم التوقيع
🔧 Repair profit|🔧 Bénéfice des réparations|🔧 أرباح الإصلاح
Least profitable repairs|Réparations les moins rentables|الإصلاحات الأقل ربحاً
Bonuses|Primes|المكافآت
Profit|Bénéfice|الربح
Per repair|Par réparation|لكل إصلاح
Set automatically from the problems|Défini automatiquement selon les pannes|يُحدَّد تلقائيًا حسب الأعطال
No fault in the list: default level|Panne hors liste : niveau par défaut|عطل غير موجود في القائمة: المستوى الافتراضي
⚙️ Bonus settings|⚙️ Réglages des primes|⚙️ إعدادات المكافآت
Each repaired device earns the technician the amount of its repair level. The level is set automatically on each new ticket from its problems (list below). Only the administrator can change these settings.|Chaque appareil réparé rapporte au technicien le montant de son niveau. Le niveau est défini automatiquement sur chaque nouvelle fiche selon ses pannes (liste ci-dessous). Seul l'administrateur peut modifier ces réglages.|كل جهاز يتم إصلاحه يمنح التقني مبلغ مستواه. يُحدَّد المستوى تلقائيًا في كل وصل جديد حسب أعطاله (القائمة أدناه). المدير وحده يمكنه تغيير هذه الإعدادات.
💰 Bonus per repair level|💰 Prime par niveau de réparation|💰 المكافأة حسب مستوى الإصلاح
🧩 Levels by fault|🧩 Niveaux par panne|🧩 المستويات حسب العطل
Choose which fault goes to which level. A ticket with several problems takes the highest level.|Choisissez le niveau de chaque panne. Une fiche avec plusieurs pannes prend le niveau le plus élevé.|اختر مستوى كل عطل. الوصل الذي فيه عدة أعطال يأخذ أعلى مستوى.
＋ Add a fault|＋ Ajouter une panne|＋ إضافة عطل
Level when no fault matches|Niveau si aucune panne ne correspond|المستوى إذا لم يطابق أي عطل
Save settings|Enregistrer les réglages|حفظ الإعدادات
Base salary|Salaire de base|الراتب الأساسي
Total pay|Total à payer|مجموع الأجر
Bonus per repair|Prime par réparation|المكافأة لكل إصلاح
Warranty returns (no bonus)|Retours sous garantie (sans prime)|مرتجعات الضمان (بدون مكافأة)
warranty|garantie|ضمان
Only the administrator can change the settings.|Seul l'administrateur peut modifier les réglages.|المدير وحده يمكنه تغيير الإعدادات.
No faults yet.|Aucune panne pour l'instant.|لا توجد أعطال بعد.
Set the amounts and levels in Team → Pay & bonuses|Régler montants et niveaux dans Équipe → Paie & primes|اضبط المبالغ والمستويات في الفريق ← الأجور والمكافآت
Charging port replacement|Changement du connecteur de charge|تغيير منفذ الشحن
Back door replacement|Changement de la porte arrière|تغيير الغطاء الخلفي
Charging fault (board)|Panne de charge (carte mère)|عطل شحن كبير (اللوحة الأم)
CPU fault|Panne processeur (CPU)|عطل المعالج
RAM / memory fault|Panne RAM / mémoire|عطل الرام / الذاكرة
Technician (own amounts)|Technicien (montants propres)|التقني (مبالغ خاصة)`;
const D=new Map();RAW.split('\n').forEach(l=>{const [e,f,a]=l.split('|');D.set(e,{fr:f,ar:a})});
const PAT=[[/^(\d+) in stock( · .*)?$/,'$1 en stock$2','$1 في المخزون$2'],[/^Out of stock( · .*)?$/,'Rupture de stock$1','نفد من المخزون$1'],[/^(\d+) available$/,'$1 disponible(s)','$1 متوفر'],[/^Held \((\d+)\)$/,'En attente ($1)','معلّق ($1)'],[/^(\d+) items$/,'$1 articles','$1 عنصر'],[/^Quote total: (.*)$/,'Total du devis : $1','إجمالي العرض: $1'],[/^Total: (.*)$/,'Total : $1','المجموع: $1'],[/^(.*) \(late\)$/,'$1 (en retard)','$1 (متأخر)'],[/^Quote (.+)$/,'Devis $1','عرض $1'],[/^Clocked out · (.*) worked$/,'Parti · $1 travaillées','تم الانصراف · عمل $1'],[/^On break since (.*)$/,'En pause depuis $1','في استراحة منذ $1'],[/^Working since (.*) · (.*)$/,'Au travail depuis $1 · $2','يعمل منذ $1 · $2'],[/^Camera not available: (.*)$/,'Caméra indisponible : $1','الكاميرا غير متاحة: $1'],[/^Could not complete the hand-over: (.*)$/,'Impossible de terminer la remise : $1','تعذّر إتمام التسليم: $1'],[/^Print failed: (.*)$/,'Échec de l’impression : $1','فشلت الطباعة: $1'],[/^Role: (.*)$/,'Rôle : $1','الدور: $1'],[/^User: (.*)$/,'Utilisateur : $1','المستخدم: $1'],[/^(.*) – repair tracking$/,'$1 – suivi des réparations','$1 – تتبع الإصلاح']];
export function t(s){if(S.lang==='en')return s;const k=String(s).trim();if(!k)return s;const e=D.get(k);if(e&&e[S.lang])return String(s).replace(k,()=>e[S.lang]);
 for(const [re,fr,ar] of PAT)if(re.test(k)){const v=k.replace(re,S.lang==='fr'?fr:ar);return String(s).replace(k,()=>v)}return s}
function walk(n){if(n.nodeType===3){const v=t(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;else if(S.lang==='ar'&&n.parentElement&&/[A-Za-z]{3}/.test(v)&&!/[\u0600-\u06FF]/.test(v)&&!n.parentElement.hasAttribute('dir')&&!/^(OPTION|SCRIPT|STYLE|TEXTAREA|CODE)$/.test(n.parentElement.tagName))n.parentElement.setAttribute('dir','auto');return}
 if(n.nodeType!==1||/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName))return;
 for(const a of ['placeholder','title','data-label']){const x=n.getAttribute&&n.getAttribute(a);if(x){const v=t(x);if(v!==x)n.setAttribute(a,v)}}
 n.childNodes.forEach(walk)}
function chrome(){const h=document.querySelector('header');if(!h||h.dataset.ui||h.classList.contains('sh-top'))return;h.dataset.ui=1;
 const sel=document.createElement('select');sel.style.cssText='width:auto;padding:6px;background:transparent;color:#fff;border:1px solid #4a5b68;border-radius:8px';
 [['en','EN'],['fr','FR'],['ar','AR']].forEach(([v,l])=>{const o=new Option(l,v);o.style.color='#000';sel.add(o)});sel.value=S.lang;sel.onchange=()=>setLang(sel.value);
 const b=document.createElement('button');b.className='uic';sel.className='uic';b.textContent='⚙ Settings';b.onclick=()=>location.href=new URL('../pages/admin/settings.html',import.meta.url).href;
 const lo=h.querySelector('#lo');if(lo){h.insertBefore(b,lo);h.insertBefore(sel,lo)}else h.append(b,sel)}
function labelTables(){document.querySelectorAll('main table').forEach(t=>{const hs=[...t.querySelectorAll('thead th')].map(h=>h.textContent.trim());if(!hs.length)return;t.classList.add('stack');
 t.querySelectorAll('tbody tr').forEach(tr=>[...tr.children].forEach((td,i)=>{if(td.colSpan===1&&hs[i]&&td.getAttribute('data-label')!==hs[i])td.setAttribute('data-label',hs[i])}))})}
function embedKit(){const emb=window.self!==window.top;
 if(emb&&(window.name||'').startsWith('rd:')&&window.name.slice(3)!==location.pathname.split('/').pop()){const b=document.createElement('button');b.className='rdback';b.textContent='← Back';b.onclick=()=>history.back();document.body.append(b)}
 if(emb)['click','keydown','mousemove','touchstart'].forEach(e=>addEventListener(e,()=>{const n=Date.now();if(n-(window.__fw||0)>5000){window.__fw=n;try{window.top.dispatchEvent(new Event('mousemove'))}catch(x){}}},{passive:true}))}
addEventListener('storage',e=>{if(e.key!==KEY)return;try{const n=JSON.parse(e.newValue||'{}'),old=S.lang;Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,{...DEF,...n});S.cur={...DEF.cur,...(n.cur||{})};apply();if(S.lang!==old)location.reload()}catch(x){}});
/* v74: no browser autofill in the app. Chrome ignores autocomplete="off" on name/phone/address fields, but it does
   not fill a field whose autocomplete value it does not know. The app's own suggestion lists (<datalist>) keep working.
   A field can opt back in with the attribute data-autofill (the login name). */
const AF_SKIP=/^(checkbox|radio|file|hidden|button|submit|reset|range|color|image)$/i;
function noAutofill(root){if(!root||root.nodeType!==1)return;const L=root.matches&&root.matches('input,textarea,select,form')?[root]:[];if(root.querySelectorAll)L.push(...root.querySelectorAll('input,textarea,select,form'));
 for(const el of L){if(el.hasAttribute('data-autofill')||el.dataset.afx)continue;el.dataset.afx='1';
  if(el.tagName==='FORM'){el.setAttribute('autocomplete','off');continue}
  if(el.tagName==='INPUT'&&AF_SKIP.test(el.type))continue;
  if(el.type==='password'){el.setAttribute('autocomplete','new-password')}else el.setAttribute('autocomplete','rd-'+(el.name||el.id||'f')+'-off');
  el.setAttribute('data-lpignore','true');el.setAttribute('data-1p-ignore','true');el.setAttribute('data-bwignore','true');el.setAttribute('data-form-type','other')}}
const LITE=`html[data-lite] *,html[data-lite] *::before,html[data-lite] *::after,html[data-lite] ::backdrop{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html[data-lite]:not([data-fixed-design]) :is(header,.sh-top,.sh-tabs,.sh-ribbon,.sh-status,#bn,.dd-pop,.pt,.k2,.panel,dialog,.kp div,.stat,#login){background:var(--card)!important}
html[data-lite] dialog::backdrop,html[data-lite] #rd-cp::backdrop{background:rgb(10 15 25/.55)!important}`;
function init(){const st=document.createElement('style');st.textContent=LITE+css+`
@media(max-width:900px){html.embed header{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;white-space:nowrap;gap:8px!important;padding:8px 10px!important;background:var(--card)!important;color:var(--ink)!important;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:6;-webkit-overflow-scrolling:touch}
html.embed header h1,html.embed header .uic,html.embed header #lo{display:none!important}
html.embed header button,html.embed header select{flex:none;background:var(--card)!important;color:var(--ink)!important;border:1px solid var(--line)!important;font-size:14px;padding:8px 12px}
html.embed header button.p,html.embed header button[id=nw]{background:var(--ac)!important;color:#fff!important;border-color:var(--ac)!important}
.bar>label{flex:0 0 auto!important}.bar>input:not([type]),.bar>input[type=text],.bar>input[type=search]{flex:1 1 100%!important;min-width:100%!important}}`;document.head.appendChild(st);chrome();embedKit();
 const mob=matchMedia('(max-width:700px)');let q=0;const later=()=>{if(!mob.matches||q)return;q=requestAnimationFrame(()=>{q=0;labelTables()})};
 if(S.lang!=='en')walk(document.body);later();
 if(S.skin==='pme')document.addEventListener('click',e=>{const tr=e.target.closest('main table tbody tr');if(tr&&!e.target.closest('button,input,select,a')){document.querySelectorAll('tr.psel').forEach(x=>x.classList.remove('psel'));tr.classList.add('psel')}});
 noAutofill(document.body);new MutationObserver(ms=>ms.forEach(m=>{const el=m.target,v=el.getAttribute('autocomplete');if(el.tagName==='FORM'||el.hasAttribute('data-autofill')||el.type==='password'||(el.tagName==='INPUT'&&AF_SKIP.test(el.type))||/-off$/.test(v||''))return;delete el.dataset.afx;noAutofill(el)})).observe(document.body,{subtree:true,attributes:true,attributeFilter:['autocomplete']});new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(noAutofill));if(S.lang!=='en')ms.forEach(m=>{m.addedNodes.forEach(walk);if(m.type==='characterData')walk(m.target)});later()}).observe(document.body,{childList:true,subtree:true,characterData:true});
 if(S.lang!=='en')for(const f of ['alert','confirm','prompt']){const o=window[f].bind(window);window[f]=(m,...r)=>o(t(String(m)),...r)}}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
