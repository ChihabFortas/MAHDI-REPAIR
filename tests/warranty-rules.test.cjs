// Run: node tests/warranty-rules.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test: Settings → Repairs & tickets → Warranty by problem (days per problem), a new ticket gets the warranty of its
// problems (the longest), the receipt prints each, days typed by hand win, and the warranty return search shows each problem's end.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
// purchase invoices ↔ receiving notes. Firebase is replaced by the in-memory fake.
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const NOW=Date.now(),DAY=864e5;
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Admin'}},technicians:{},registers:{r1:{name:'Caisse',type:'cash',isDefault:true}},
 tickets:{
  O1:{code:'RD-900',firstName:'Amine',phone:'0555111222',model:'Galaxy A12',problem:'Cracked screen + Battery replacement',status:'returned',price:6000,warrantyDays:30,
   warrantyBy:[{problem:'Cracked screen',days:30},{problem:'Battery replacement',days:7}],handover:{at:NOW-10*DAY},receivedDate:'2026-12-01',createdAt:{seconds:Math.floor((NOW-12*DAY)/1000),nanoseconds:0},history:[]}}};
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

(async()=>{const b=await chromium.launch();const ctx=await context(b,'u-admin','admin',SEED);
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('dialog',x=>x.accept());
 // ---- Settings → Repairs & tickets → Warranty by problem ----
 await page.goto(BASE+'app.html#settings.html%23repairs');let st=await frameOf(page,/\/pages\/admin\/settings\.html/,'#w_wr');await page.waitForTimeout(600);
 const rows=()=>st.$$eval('#w_wr > div',L=>L.map(d=>d.querySelector('span').textContent.trim()+'='+d.querySelector('input').value));
 let r=await rows();
 check(r.includes('Charging connector=7')&&r.includes('LCD=30')&&r.includes('Mainboard=7')&&r.includes('Battery=7'),'starting list: charging connector 7, LCD 30, mainboard 7, battery 7 days ('+r.join(', ')+')');
 check((await st.inputValue('#w_d'))==='30','default warranty for other problems: 30 days');
 await st.fill('#w_wn','Speaker');await st.fill('#w_wd','14');await st.press('#w_wd','Enter');
 await st.fill('#w_wn','battery');await st.fill('#w_wd','10');await st.click('#w_wa');
 const li=await st.$$eval('#w_wr > div',L=>L.findIndex(d=>d.querySelector('span').textContent.trim()==='LCD'));await st.fill(`#w_wr [data-wd="${li}"]`,'60');
 r=await rows();check(r.includes('Speaker=14')&&r.includes('Battery=10')&&r.includes('LCD=60'),'add a problem (Speaker 14), same name updates (Battery 10), edit days in the list (LCD 60)');
 await st.locator('#wrc').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(OUT,'warranty-by-problem-settings.png')});
 await st.click('#w_sv');await page.waitForTimeout(400);
 let db=await st.evaluate(()=>window.__DB);const W=(db.settings.repairs||{}).warrantyRules||[];
 check(W.find(x=>x.name==='Speaker').days===14&&W.find(x=>x.name==='Battery').days===10&&W.find(x=>x.name==='LCD').days===60&&W.find(x=>x.name==='Charging connector').days===7,'saved in settings/repairs.warrantyRules');
 // ---- Reception: new ticket gets the warranty of its problems ----
 await page.goto(BASE+'app.html?x=1#reception.html');let f=await frameOf(page,/\/pages\/repairs\/reception\.html/,'#nw');await page.waitForTimeout(600);
 await f.evaluate(()=>document.getElementById('nw').click());await page.waitForTimeout(300);
 const addP=async p=>{await f.fill('#fprob',p);await f.press('#fprob','Enter');await page.waitForTimeout(100)};
 await addP('Charging connector');check((await f.inputValue('#fwar'))==='7','Charging connector → 7 days');
 await addP('LCD broken');check((await f.inputValue('#fwar'))==='60','+ LCD broken → the longest, 60 days');
 check(/Charging connector 7.*LCD broken 60/.test(await f.textContent('#fwarh')),'the form shows each problem with its days');
 await page.screenshot({path:path.join(OUT,'warranty-by-problem-ticket.png')});
 await f.fill('#ffn','Walid');await f.fill('#fph','0551234567');
 let before=Object.keys(db.tickets);await f.click('#sp');await page.waitForTimeout(1200);
 db=await f.evaluate(()=>window.__DB);let code=Object.keys(db.tickets).find(k=>!before.includes(k)),t=db.tickets[code]||{};
 check(t.warrantyDays===60&&JSON.stringify(t.warrantyBy)===JSON.stringify([{problem:'Charging connector',days:7},{problem:'LCD broken',days:60}]),'saved ticket: 60 days, and 7 / 60 per problem');
 const pr=await page.evaluate(()=>(window.__PRINTS||[]).join(''));
 check(pr.includes('Charging connector: 7 يوم')&&pr.includes('LCD broken: 60 يوم'),'receipt prints the warranty of each problem');
 // a problem not in the list gets the default; typing days by hand wins
 await f.evaluate(()=>document.getElementById('nw').click());await page.waitForTimeout(300);
 await addP('Back door replacement');check((await f.inputValue('#fwar'))==='30','problem not in the list → default 30 days');
 await f.fill('#fwar','90');await addP('Battery');check((await f.inputValue('#fwar'))==='90','days typed by hand are kept when problems change');
 check(!!(await f.$('#fwarh button')),'“Use warranty by problem” button offered');
 await f.fill('#ffn','Rania');await f.fill('#fph','0559876543');
 before=Object.keys(db.tickets);await f.click('#sp');await page.waitForTimeout(1200);
 db=await f.evaluate(()=>window.__DB);code=Object.keys(db.tickets).find(k=>!before.includes(k));t=db.tickets[code]||{};
 check(t.warrantyDays===90&&t.warrantyBy===null,'saved hand-set warranty: 90 days, no per-problem split');
 // ---- warranty return search: each problem's own end date ----
 await f.evaluate(()=>{const d=document.getElementById('dlg');if(d.open)d.close();document.getElementById('rr').click()});await page.waitForTimeout(400);
 const has=await f.$('#rrq');if(has){await f.fill('#rrq','Amine');await page.waitForTimeout(400);const txt=await f.textContent('#rrl');
  check(/Cracked screen: Under warranty until/.test(txt)&&/Battery replacement: Warranty ended on/.test(txt),'warranty return: screen still covered (30 d), battery ended (7 d) after 10 days');
  await page.screenshot({path:path.join(OUT,'warranty-by-problem-return.png')})}
 else check(false,'warranty return search not found');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
