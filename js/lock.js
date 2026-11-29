// Device lock on a repair ticket: none, pattern, PIN (numbers) or password.
// A pattern is drawn with the mouse, a finger or a pen on 3×3 dots and saved as the order of the dots (0–8, row by row);
// it is shown again as a small looping animation. Stored on the ticket as lock:{type,value}; never on receipts or the public tracking page.
export const LOCK_TYPES=[['none','No lock'],['pattern','Pattern'],['pin','PIN (numbers)'],['password','Password']];
const NS='http://www.w3.org/2000/svg',S=150,G=[25,75,125],XY=i=>[G[i%3],G[Math.floor(i/3)]];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CSS=`.lk-pad{width:180px;height:180px;touch-action:none;user-select:none;-webkit-user-select:none;background:var(--card,#fff);border:1px solid var(--line,#d9e0e6);border-radius:16px;cursor:crosshair;display:block}
.lk-pad .d{fill:var(--mut,#94a3b8)}.lk-pad .d.on{fill:var(--ac,#0f7b7b)}.lk-pad .ln{fill:none;stroke:var(--ac,#0f7b7b);stroke-width:7;stroke-linecap:round;stroke-linejoin:round;opacity:.85}
.lk-pad .st{fill:none;stroke:#16a34a;stroke-width:3}.lk-pad .n{font:700 11px system-ui,sans-serif;fill:#fff;text-anchor:middle;dominant-baseline:central;pointer-events:none}
.lk-v{display:inline-flex;flex-direction:column;align-items:center;gap:6px}.lk-v .lk-pad{width:150px;height:150px;cursor:default}
.lk-code{font:800 22px ui-monospace,Menlo,Consolas,monospace;letter-spacing:3px;padding:6px 12px;border-radius:10px;background:color-mix(in srgb,var(--ac,#0f7b7b) 10%,transparent);user-select:all;word-break:break-all}
.lk-chip{display:inline-flex;gap:4px;align-items:center;border-radius:99px;padding:2px 9px;font-size:12.5px;font-weight:700;background:#f59e0b22;color:#b45309;border:0;cursor:pointer}
.lk-ed{display:flex;flex-direction:column;gap:8px}.lk-ed .lk-row{display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap}.lk-ed .lk-h{color:var(--mut,#5d6b77);font-size:13px}.lk-ed .lk-b{display:flex;flex-direction:column;gap:6px}
dialog.lk-dlg{border:0;border-radius:18px;padding:20px 22px;min-width:260px;text-align:center;background:var(--card,#fff);color:var(--ink,#14212b)}dialog.lk-dlg::backdrop{background:#0008}`;
function css(){if(!document.getElementById('lk-css')){const s=document.createElement('style');s.id='lk-css';s.textContent=CSS;document.head.appendChild(s)}}
if(typeof document!=='undefined'&&document.head)css();
export const parsePattern=v=>String(v||'').split(/[^0-9]+/).filter(Boolean).map(Number).filter(n=>n>=0&&n<9);
export const hasLock=t=>!!(t&&t.lock&&t.lock.type&&t.lock.type!=='none'&&String(t.lock.value||'').length);
export const lockLabel=l=>({pattern:'🔒 Pattern',pin:'🔒 PIN',password:'🔒 Password'}[l&&l.type]||'');
/* the dot crossed when going from a to b (0→2 passes 1, 0→8 passes 4…), like on phones */
const between=(a,b)=>{const [ax,ay]=[a%3,Math.floor(a/3)],[bx,by]=[b%3,Math.floor(b/3)];if((ax+bx)%2||(ay+by)%2)return -1;return ((ay+by)/2)*3+(ax+bx)/2};
function svg(seq,{numbers=true}={}){const e=document.createElementNS(NS,'svg');e.setAttribute('viewBox',`0 0 ${S} ${S}`);e.classList.add('lk-pad');
 e.innerHTML=`<polyline class="ln" points="${seq.map(i=>XY(i).join(',')).join(' ')}"/>`+[...Array(9)].map((_,i)=>{const [x,y]=XY(i),k=seq.indexOf(i);return `<circle class="d ${k>=0?'on':''}" cx="${x}" cy="${y}" r="${k>=0?10:6}"/>${k===0?`<circle class="st" cx="${x}" cy="${y}" r="15"/>`:''}${numbers&&k>=0?`<text class="n" x="${x}" y="${y}">${k+1}</text>`:''}`}).join('');return e}
/* draws the pattern again and again, dot by dot, like a short animation */
export function patternPlayer(value){css();const seq=parsePattern(value),wrap=document.createElement('div');wrap.className='lk-v';
 const pad=svg([],{numbers:false});wrap.appendChild(pad);const cap=document.createElement('small');cap.textContent=seq.map(i=>i+1).join(' → ');cap.style.color='var(--mut,#5d6b77)';wrap.appendChild(cap);
 let step=0,timer=null;const tick=()=>{if(!wrap.isConnected&&step>0){clearInterval(timer);return}const k=step%(seq.length+3),cur=seq.slice(0,Math.min(k,seq.length));const n=svg(cur,{numbers:true});pad.innerHTML=n.innerHTML;step++};
 tick();timer=setInterval(tick,450);return wrap}
/* read-only view of a lock (for the technician, the ticket form, the dialog) */
export function lockView(lock){css();const w=document.createElement('div');w.className='lk-v';if(!lock||!lock.type||lock.type==='none'){w.textContent='No lock';return w}
 if(lock.type==='pattern')return patternPlayer(lock.value);w.innerHTML=`<span class="lk-code" dir="ltr">${esc(lock.value)}</span>`;return w}
export function showLock(t,title){css();const d=document.createElement('dialog');d.className='lk-dlg';d.innerHTML=`<h3 style="margin:0 0 4px">${esc(lockLabel(t.lock))}</h3><small style="color:var(--mut,#5d6b77)">${esc(title||((t.code||'')+' · '+(t.model||'')))}</small><div style="margin:14px 0"></div><button type="button">OK</button>`;
 d.querySelector('div').appendChild(lockView(t.lock));d.querySelector('button').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());document.body.appendChild(d);d.showModal();return d}
/* editor in the ticket form: type selector + pattern pad / PIN / password field. get() returns {type,value} */
export function lockEditor(host,initial,tr=s=>s){css();host.classList.add('lk-ed');let L={type:'none',value:'',...(initial||{})};
 host.innerHTML=`<div class="lk-row"><select class="lk-t" aria-label="${esc(tr('Device lock'))}">${LOCK_TYPES.map(([k,l])=>`<option value="${k}">${esc(tr(l))}</option>`).join('')}</select><input class="lk-i" autocomplete="off" spellcheck="false" dir="ltr"></div><div class="lk-row lk-p"><div class="lk-b"><button type="button" class="lk-c">↺ ${esc(tr('Redraw'))}</button><small class="lk-h"></small></div></div>`;
 const sel=host.querySelector('.lk-t'),inp=host.querySelector('.lk-i'),box=host.querySelector('.lk-p'),hint=host.querySelector('.lk-h');let seq=[],pad=null,drawing=false;
 const paint=()=>{const n=svg(seq,{numbers:true});pad.innerHTML=n.innerHTML;hint.textContent=seq.length?(seq.length<2?tr('Keep drawing…'):`✓ ${seq.length} ${tr('dots')} · ${seq.map(i=>i+1).join(' → ')}`):tr('Draw the pattern with the mouse or your finger')};
 const dotAt=ev=>{const r=pad.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*S,y=(ev.clientY-r.top)/r.height*S;for(let i=0;i<9;i++){const [cx,cy]=XY(i);if(Math.hypot(x-cx,y-cy)<20)return i}return -1};
 const addDot=i=>{if(i<0||seq.includes(i))return;const l=seq[seq.length-1];if(l!=null){const m=between(l,i);if(m>=0&&!seq.includes(m))seq.push(m)}seq.push(i);paint()};
 function mount(){pad=svg(seq);box.prepend(pad);
  pad.addEventListener('pointerdown',e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);drawing=true;seq=[];addDot(dotAt(e));paint()});
  pad.addEventListener('pointermove',e=>{if(drawing)addDot(dotAt(e))});
  const end=()=>{if(!drawing)return;drawing=false;if(seq.length<2)seq=[];L={type:'pattern',value:seq.join('-')};paint()};pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end)}
 mount();host.querySelector('.lk-c').onclick=()=>{seq=[];L={type:'pattern',value:''};paint()};
 const show=()=>{const t=sel.value;inp.hidden=!['pin','password'].includes(t);box.hidden=t!=='pattern';inp.inputMode=t==='pin'?'numeric':'text';inp.placeholder=t==='pin'?tr('e.g. 1234'):tr('Type the password');if(t==='pattern'){seq=parsePattern(L.type==='pattern'?L.value:'');paint()}};
 sel.onchange=()=>{L={type:sel.value,value:sel.value===L.type?L.value:''};inp.value=['pin','password'].includes(L.type)?L.value:'';show()};
 inp.oninput=()=>{if(sel.value==='pin')inp.value=inp.value.replace(/\D/g,'');L={type:sel.value,value:inp.value}};
 const set=v=>{L={type:'none',value:'',...(v||{})};if(!LOCK_TYPES.some(x=>x[0]===L.type))L.type='none';sel.value=L.type;inp.value=['pin','password'].includes(L.type)?L.value:'';show()};set(L);
 return {get:()=>({type:L.type,value:L.type==='none'?'':String(L.value||'')}),set}}
