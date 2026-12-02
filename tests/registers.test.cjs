// Run: node tests/registers.test.cjs   (needs Playwright with Chromium)
// Browser test of Finance → Registers: Day register / Safe / CCP, PME-style cash in and cash out with defaults,
// role tags in the history, clickable sources, and only the admin may change registers or entries.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Mahdi',email:'admin@test.local'},'u-manager':{role:'manager',active:true,name:'Karim',email:'manager@test.local'}},technicians:{},
 tickets:{'RD-0042':{code:'RD-0042',firstName:'Amine',lastName:'B',phone:'0555000042',model:'Galaxy A52',problem:'Screen',status:'received',price:5000,level:1,urgency:2,receivedDate:'2026-12-01',createdAt:{seconds:1764600000,nanoseconds:0},history:[]}},registers:{},cashEntries:{}};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
const frameOf=async(page,re,sel='body')=>{for(let i=0;i<60;i++){const f=page.frames().find(x=>re.test(x.url()));if(f&&await f.$(sel).catch(()=>null))return f;await page.waitForTimeout(250)}throw new Error('page did not load: '+re)};
async function context(b,uid,role,seed){const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});
 await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}let x=null;try{x=JSON.parse(sessionStorage.getItem('__db')||'null')}catch(_){}if(!window.__DB)window.__DB=x||JSON.parse(s);setInterval(()=>{try{sessionStorage.setItem('__db',JSON.stringify(window.__DB))}catch(_){}},150)},JSON.stringify(seed));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?auth(uid,role):fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});
   let body=fs.readFileSync(p);/* receipts: keep the HTML instead of printing */
   if(p.endsWith('printkit.js'))body=String(body).replace('export async function printDoc(html,css,page,kind){','export async function printDoc(html,css,page,kind){(top.__PRINTS=top.__PRINTS||[]).push(html);return;');
   return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body})}
  if(u.host==='cdnjs.cloudflare.com'&&/qrcode/.test(u.pathname))return r.fulfill({contentType:'text/javascript',body:"window.qrcode=()=>({addData(){},make(){},createSvgTag(){return '<svg></svg>'}})"});
  if(u.host==='cdnjs.cloudflare.com'&&/JsBarcode/.test(u.pathname))return r.fulfill({contentType:'text/javascript',body:'window.JsBarcode=()=>{}'});
  return r.abort()});return ctx}
const TR=/\/pages\/finance\/treasury\.html/;
(async()=>{const b=await chromium.launch();let ctx=await context(b,'u-admin','admin',SEED);let page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(BASE+'app.html#treasury.html');let f=await frameOf(page,TR,'#dr:not([hidden])');
 await f.click('#dr');await page.waitForTimeout(700);
 const regs=await f.evaluate(()=>[...document.querySelectorAll('#rl tr')].map(r=>r.textContent));
 check(regs.length===3&&regs.some(r=>/CAISSE JOURNALIÈRE/.test(r))&&regs.some(r=>/COFFRE/.test(r)&&/🔒/.test(r))&&regs.some(r=>/CCP/.test(r)&&/Postal account \(CCP\)/.test(r)),'admin: "Create default registers" makes CAISSE JOURNALIÈRE, COFFRE (locked) and CCP (postal account)');
 check(await f.evaluate(()=>!document.getElementById('nr').hidden&&document.querySelectorAll('[data-re],[data-rx]').length===6),'admin: can add, edit and delete registers');
 // pick the day register, cash out → defaults to the safe
 await f.evaluate(()=>[...document.querySelectorAll('#rl tr')].find(r=>/CAISSE JOURNALIÈRE/.test(r.textContent)).click());
 await f.evaluate(async()=>{const m=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');const {db}=await import('/js/common.js?v=72');const day=window.__DB.registers&&Object.entries(window.__DB.registers).find(([,r])=>r.name==='CAISSE JOURNALIÈRE')[0];
  await m.setDoc(m.doc(db,'cashEntries','dep_RD-0042'),{registerId:day,date:new Date().toISOString().slice(0,10),time:'09:00:00',kind:'in',amount:2000,source:'DEPOSIT',ref:'RD-0042',mode:'Cash',remark:'Amine B',by:'reception@test.local'})});
 await page.waitForTimeout(500);
 await f.click('#co');await page.waitForTimeout(300);
 const d=await f.evaluate(()=>{const e=document.getElementById('ef').elements;return {rid:e.rid.selectedOptions[0].textContent,other:e.other.selectedOptions[0].textContent,date:e.date.value,mode:e.mode.value,ob:document.getElementById('eob').textContent,focus:document.activeElement.name}});
 check(d.rid==='CAISSE JOURNALIÈRE'&&d.other==='COFFRE'&&d.date===new Date().toISOString().slice(0,10)&&d.mode==='Cash'&&d.focus==='amount','one click on Cash out: today, Cash, from the Day register to the Safe, cursor on the amount ('+JSON.stringify(d)+')');
 check(/2[\s,.  ]?000/.test(d.ob),'cash out shows the old balance ('+d.ob+')');
 await f.fill('#ef [name=amount]','1500');const nb=await f.textContent('#enb');check(/500/.test(nb)&&!/1[\s,.  ]?500/.test(nb),'…and the new balance as you type ('+nb+')');
 await f.click('#ef button.p');await page.waitForTimeout(600);
 const tr=await f.evaluate(()=>Object.values(window.__DB.cashEntries).filter(e=>e.source==='TRANSFER'));
 check(tr.length===2&&tr.every(e=>e.amount===1500&&e.byRole==='admin')&&tr.some(e=>e.kind==='out')&&tr.some(e=>e.kind==='in'),'cash out to the Safe is saved as a transfer (out of the day register, into the safe), tagged Admin');
 // history: role tag + clickable source
 const rows=await f.evaluate(()=>[...document.querySelectorAll('#jl tr')].map(r=>r.innerText));
 check(rows.some(r=>/Admin/.test(r))&&!rows.some(r=>/admin@/.test(r)),'history shows the role tag (Admin), not the account name');
 check(rows.some(r=>/Ticket deposit/.test(r)&&/RD-0042/.test(r)),'history names the source: Ticket deposit RD-0042');
 await f.evaluate(()=>[...document.querySelectorAll('#jl [data-go]')].find(b=>/RD-0042|Ticket deposit/.test(b.textContent)).click());
 const rc=await frameOf(page,/\/pages\/repairs\/reception\.html/,'dialog[open]');check(await rc.evaluate(()=>/RD-0042|Amine/.test(document.querySelector('dialog[open]').innerText)),'clicking the ticket deposit opens that ticket in Reception, ready to edit');
 // admin edits a manual transfer from the history
 await page.goto(BASE+'app.html?x=1#treasury.html');f=await frameOf(page,TR,'#jl [data-ee]');
 await f.click('#jl [data-ee]');await page.waitForTimeout(300);check(await f.evaluate(()=>document.getElementById('ed').open&&!document.getElementById('edl').hidden),'admin: clicking Edit on a transfer opens it with Delete available');
 await f.fill('#ef [name=amount]','1200');await f.click('#ef button.p');await page.waitForTimeout(500);
 check(await f.evaluate(()=>Object.values(window.__DB.cashEntries).filter(e=>e.source==='TRANSFER').every(e=>e.amount===1200)),'admin: changing the amount updates both sides of the transfer');
 await ctx.close();
 // manager: can record money, cannot change registers or entries
 const S2=await (async()=>{const c=await context(b,'u-admin','admin',SEED);const p=await c.newPage();await p.goto(BASE+'app.html#treasury.html');const x=await frameOf(p,TR,'#dr:not([hidden])');await x.click('#dr');await p.waitForTimeout(600);const db=await x.evaluate(()=>window.__DB);await c.close();return db})();
 S2.cashEntries={m1:{registerId:Object.keys(S2.registers)[0],date:'2026-12-01',time:'10:00:00',kind:'in',amount:300,source:'MANUAL',ref:'CASH-1',mode:'Cash',remark:'',by:'admin@test.local'}};
 ctx=await context(b,'u-manager','manager',S2);page=await ctx.newPage();page.on('pageerror',e=>errs.push(e.message));await page.goto(BASE+'app.html#treasury.html');f=await frameOf(page,TR,'#rl tr');await page.waitForTimeout(500);
 check(await f.evaluate(()=>document.getElementById('nr').hidden&&document.getElementById('dr').hidden&&!document.querySelector('[data-re],[data-rx],[data-ee],[data-de]')&&!document.getElementById('ronly').hidden),'manager: no New register, no Edit/Delete on registers or entries, a note explains only the admin can');
 await f.click('#ci');await page.waitForTimeout(300);await f.fill('#ef [name=amount]','250');await f.click('#ef button.p');await page.waitForTimeout(500);
 check(await f.evaluate(()=>Object.values(window.__DB.cashEntries).some(e=>e.source==='MANUAL'&&e.amount===250&&e.byRole==='manager')),'manager: Cash in still works and is tagged Manager');
 check(await f.evaluate(()=>[...document.querySelectorAll('#jl .rt')].some(x=>x.textContent==='Manager')),'…and the history shows the Manager tag');
 const rules=fs.readFileSync(path.join(ROOT,'firestore.rules'),'utf8');
 check(/match \/registers\/\{id\} \{ allow read: if counter\(\); allow write: if anyOf\(\['admin'\]\); \}/.test(rules)&&/cashEntries[^\n]*allow update, delete: if anyOf\(\['admin'\]\) \|\| \(boss\(\) && !\(resource\.data\.get\('source', ''\) in \['MANUAL', 'TRANSFER'\]\)\)/.test(rules),'database rules: only the admin changes registers, manual entries and transfers');
 // Statistics: one filter bar only (month, sale type, customer type, staff, product)
 await page.goto(BASE+'app.html?x=s#statistics.html');const st=await frameOf(page,/\/pages\/finance\/statistics\.html/,'#flt');await page.waitForTimeout(800);
 const sv=await st.evaluate(()=>({top:[...document.querySelectorAll('main input[type=date], main select#sg')].filter(x=>x.offsetParent).length,flt:['fm','fch','fct','fst','fpr'].every(id=>document.getElementById(id).closest('#flt'))&&document.querySelectorAll('.rp-tools [data-rp]').length===2&&document.getElementById('xl').hidden,sf:document.getElementById('sf').value}));
 check(sv.top===0&&sv.flt&&/-01-01$/.test(sv.sf),'statistics: the top From/To bar is gone; month, sale type, customer type, staff and product are the only filter (Print/Excel stay at the top, once)');
 await st.fill('#fm','2026-11');await st.dispatchEvent('#fm','change');await page.waitForTimeout(300);check(await st.evaluate(()=>document.getElementById('sf').value==='2026-11-01'&&document.getElementById('st').value==='2026-11-30'),'statistics: choosing a month shows that month day by day');
 await st.click('#frs');await page.waitForTimeout(300);check(await st.evaluate(()=>/-01-01$/.test(document.getElementById('sf').value)&&!document.getElementById('fm').value),'statistics: Clear filters goes back to this year');
 await page.screenshot({path:path.join(OUT,'statistics-filter.png')});
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
