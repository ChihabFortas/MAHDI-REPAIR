// Run: node tests/diagnosis.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test of the step-by-step diagnosis page opened from the technician board: header from the ticket, auto-save,
// Received -> Diagnose, fault type from the problem text, reference values (expected ranges), sessions and resuming.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const tk=(code,problem,status)=>[code,{code,firstName:'Amine',lastName:'Benali',phone:'0555000001',model:'Redmi Note 12',color:'Black',problem,status,price:0,level:1,urgency:2,receivedDate:'2026-12-05',createdAt:{seconds:1764900000,nanoseconds:0},history:[{s:status,t:1764900000000}],techId:'u-admin',techName:'Karim',device:{type:'phone',sim:'1',charger:true}}];
const SEED={users:{'u-admin':{role:'technician',active:true,name:'Karim',email:'tech@test.local'}},technicians:{'u-admin':{name:'Karim'}},
 tickets:Object.fromEntries([tk('RD-D1','Ne s’allume pas après une chute','received'),tk('RD-D2','Écran cassé','repair')]),tracking:{'RD-D1':{status:'received'},'RD-D2':{status:'repair'}}};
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
const DG=/\/pages\/repairs\/diagnosis\.html/,TB=/\/pages\/repairs\/technician\.html/;
(async()=>{const b=await chromium.launch();const ctx=await context(b,'u-admin','technician',SEED);const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 const db=()=>page.evaluate(()=>JSON.parse(JSON.stringify(window.__DB)));
 await page.goto(BASE+'app.html#technician.html%23my');let t=await frameOf(page,TB,'[data-dg="RD-D1"]');await page.waitForTimeout(500);
 check(await t.evaluate(()=>{const b=document.querySelector('[data-dg="RD-D1"]'),m=document.querySelector('[data-d="RD-D1"]');return !!b&&b.nextElementSibling===m&&getComputedStyle(b).gridColumnStart==='1'}),'technician board: a full-width “🩺 Diagnosis” button sits just above “Mark repaired”');
 await t.click('[data-dg="RD-D1"]');let f=await frameOf(page,DG,'#dtabs button');await page.waitForTimeout(600);
 const hd=await f.textContent('#hd');check(/Redmi Note 12/.test(hd)&&/Black/.test(hd)&&/RD-D1/.test(hd)&&/Amine Benali/.test(hd)&&/2026-12-05/.test(hd)&&/Karim/.test(hd)&&/Ne s.allume pas/.test(hd)&&/Charger/.test(hd),'header comes from the reception ticket (model, colour, code, customer, date, technician, problem, accessories)');
 check(await f.evaluate(()=>document.querySelectorAll('#dtabs button').length)===7,'7 steps in the tab bar');
 // step 1: answers are saved and the status moves to Diagnose
 await f.fill('[data-i="hist.imei"]','356938035643809');await f.click('[data-k="hist.dropped"][data-v="yes"]');await page.waitForTimeout(1600);
 let d=await db();check(d.tickets['RD-D1'].diag&&d.tickets['RD-D1'].diag.hist.imei==='356938035643809'&&d.tickets['RD-D1'].diag.hist.dropped==='yes','answers are saved on the ticket (IMEI, dropped)');
 check(d.tickets['RD-D1'].status==='diagnose'&&d.tickets['RD-D1'].history.some(h=>h.s==='diagnose')&&d.tracking['RD-D1'].status==='diagnose','first save moves the ticket from Received to Diagnose (history and customer tracking too)');
 check(/✓ Saved/.test(await f.textContent('#sv')),'“✓ Saved” is shown');
 check(await f.evaluate(()=>document.querySelector('[data-k="hist.dropped"][data-v="yes"]').classList.contains('bad')),'a risky answer turns red');
 // step 2: function test before the repair
 await f.click('#nt');await page.waitForTimeout(300);await f.click('[data-k="fnBefore.display"][data-v="ok"]');await f.fill('[data-i="out.health"]','74');await page.waitForTimeout(200);
 check(await f.evaluate(()=>document.querySelector('[data-i="out.health"]').classList.contains('kov')&&/Out of range/.test(document.querySelector('[data-refout="out.health"]').innerText)&&/80/.test(document.querySelector('[data-refout="out.health"]').innerText)),'battery health 74 % is flagged red against the expected 80–100 %');
 // step 4: tests, fault type pre-selected, reference values
 await f.click('#dtabs [data-t="3"]');await page.waitForTimeout(300);
 check(await f.evaluate(()=>document.querySelector('[data-m="types"][data-v="power"]').classList.contains('on')),'“No power” is pre-selected from the problem text (“ne s’allume pas”)');
 await f.fill('[data-i="pw.vbat"]','2.1');await page.waitForTimeout(100);const lo=await f.evaluate(()=>document.querySelector('[data-i="pw.vbat"]').className);
 await f.fill('[data-i="pw.vbat"]','3.95');await page.waitForTimeout(100);const hi=await f.evaluate(()=>document.querySelector('[data-i="pw.vbat"]').className);
 check(/kov/.test(lo)&&/okv/.test(hi),'battery voltage is compared with 3.4–4.45 V: 2.1 V red, 3.95 V green');
 await f.click('[data-k="pw.curve"][data-v="short"]');await page.waitForTimeout(200);check(/short circuit on the main line/i.test(await f.evaluate(()=>document.getElementById('body').innerText)),'choosing “Short circuit” shows what it usually means and how to find it');
 const rows=await f.evaluate(()=>[...document.querySelectorAll('.mt tbody tr')].map(r=>r.querySelector('input').value));check(rows.slice(0,3).join('|')==='VBAT|VCC_MAIN / VSYS|VBUS'&&rows.includes('PWRKEY'),'measurement table pre-filled with VBAT, VCC_MAIN/VSYS, VBUS, PWRKEY… with expected values');
 await f.fill('[data-r="pw.meas|0|v"]','4.01');await f.fill('[data-r="pw.meas|5|v"]','0.002');await page.waitForTimeout(1600);
 check(await f.evaluate(()=>document.querySelector('[data-st="pw.meas|0"]').textContent==='✅'&&document.querySelector('[data-st="pw.meas|5"]').textContent==='❌'),'measured values get ✅ / ❌ (VBAT 4.01 ✅, diode VBAT→GND 0.002 = short ❌)');
 d=await db();check(d.tickets['RD-D1'].diag.pw.meas[0].v===4.01&&d.tickets['RD-D1'].diag.pw.meas[5].v===0.002,'the measurement table is saved');
 // step 5: session
 await f.click('#dtabs [data-t="4"]');await page.waitForTimeout(200);await f.fill('[data-i="ses.done"]','Found short on VBAT, thermal camera');await f.fill('[data-i="ses.next"]','Replace capacitor C1203 near PMIC');await f.click('#ssv');await page.waitForTimeout(800);
 d=await db();const lg=d.tickets['RD-D1'].diag.log;check(lg&&lg.length===1&&lg[0].next==='Replace capacitor C1203 near PMIC'&&lg[0].byName==='Karim','“Save this session” adds what I did / next step to the log');
 check(/Next step: Replace capacitor C1203/.test(await f.textContent('#nx'))&&!(await f.$eval('#nx',e=>e.hidden)),'the yellow “🩺 Next step” box appears');
 // step 7: final check compares with before
 await f.click('#dtabs [data-t="6"]');await page.waitForTimeout(200);await f.click('[data-k="fnAfter.display"][data-v="fault"]');await page.waitForTimeout(200);
 const fc=await f.evaluate(()=>document.getElementById('body').innerText);check(/Before: ✓ OK/.test(fc)&&/Check again: Display/.test(fc),'final check shows the “before” result and warns when a function that worked now fails');
 await f.click('#dtabs [data-t="4"]');await page.waitForTimeout(1600);
 // reopen: resumes on the same step, shows the next step
 await page.goto(BASE+'app.html?x=2#technician.html%23my');t=await frameOf(page,TB,'[data-dg="RD-D1"]');await page.waitForTimeout(500);
 check(/Next step: Replace capacitor C1203/.test(await t.evaluate(()=>document.body.innerText)),'the technician board card shows the next step');
 await t.click('[data-dg="RD-D1"]');f=await frameOf(page,DG,'#dtabs button.on');await page.waitForTimeout(500);
 check(await f.evaluate(()=>document.querySelector('#dtabs button.on').dataset.t)==='4'&&/Next step: Replace capacitor/.test(await f.textContent('#nx')),'reopening resumes on the same step (Session) with the next step on top');
 await page.screenshot({path:path.join(OUT,'diag-session.png')});
 await f.click('#dtabs [data-t="3"]');await page.waitForTimeout(300);await page.screenshot({path:path.join(OUT,'diag-tests.png'),fullPage:false});
 // Done goes back to the board
 await f.click('#dtabs [data-t="6"]');await page.waitForTimeout(200);await f.click('#nt');t=await frameOf(page,TB,'[data-dg]');check(true,'“✓ Done” on the last step goes back to the technician board');
 const rules=fs.readFileSync(path.join(ROOT,'firestore.rules'),'utf8');check(/anyOf\(\['technician'\]\) && resource\.data\.techId == request\.auth\.uid && onlyKeys\(\[[^\]]*'diag'\]\)/.test(rules),'database rules: a technician may save the diagnosis on their own tickets');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
