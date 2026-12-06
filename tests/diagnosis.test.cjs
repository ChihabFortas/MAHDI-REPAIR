// Run: node tests/diagnosis.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test: the technician opens a device from the technician board and diagnoses it step by step on the tablet.
// The device details come from the reception ticket; every answer is saved on the ticket (diag) and the session's
// "next step" is shown on the board card. The app files are served through Playwright routing; Firebase is an in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5556/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const AUTH=`const U={uid:'u-tech',email:'tech@test.local',emailVerified:true,displayName:'Naami'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const d=s=>({seconds:Math.floor(new Date(s).getTime()/1000),nanoseconds:0});
const SEED={users:{'u-tech':{role:'technician',active:true,name:'Naami'}},technicians:{'u-tech':{name:'Naami'}},settings:{},parts:{},products:{},
 tickets:{'RD-000101':{code:'RD-000101',firstName:'Karim',lastName:'B.',phone:'0555123456',model:'Infinix Hot 40',color:'Black',problem:'Ne s\'allume pas',status:'received',level:2,urgency:2,techId:'u-tech',techName:'Naami',receivedDate:'2026-12-01',createdAt:d('2026-12-01T10:00:00'),history:[{s:'received',t:0}],device:{type:'phone',sim:'1',tray:true,charger:false}}},
 tracking:{'RD-000101':{status:'received'}}};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1180,height:820},deviceScaleFactor:2});
 await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}if(!window.__DB)window.__DB=JSON.parse(s)},JSON.stringify(SEED));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?AUTH:fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
  return r.abort()});
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('dialog',dl=>dl.dismiss());
 const DB=()=>page.evaluate(()=>window.__DB.tickets['RD-000101']);
 // pages run inside the app shell (app.html): find the frame that shows the page and has the element
 const frame=async(re,sel)=>{for(let i=0;i<80;i++){for(const x of page.frames())if(re.test(x.url())&&await x.$(sel).catch(()=>null))return x;await page.waitForTimeout(200)}throw new Error('no '+sel+' in '+re+': '+errs.join(' | '))};
 // ---- technician board: the card has a Diagnosis button ----
 await page.goto(BASE+'app.html#technician.html');let f=await frame(/technician\.html/,'[data-dx="RD-000101"]');
 check(true,'technician board shows a 🩺 Diagnosis button on the device card');
 await f.click('[data-dx="RD-000101"]');f=await frame(/diagnosis\.html/,'.dx-ch');
 // ---- step 1: device details come from the ticket ----
 const top=await f.textContent('#dx-top');
 check(/Infinix Hot 40/.test(top)&&/Karim/.test(top)&&/RD-000101/.test(top)&&/allume/.test(top),'device, customer, code and problem come from the reception ticket');
 await f.fill('[data-k="imei"]','356789012345678');await f.click('[data-k="h.drop"] [data-v="no"]');await f.click('[data-k="h.charging"] [data-v="yes"]');
 await page.screenshot({path:path.join(OUT,'dx-1-device.png')});
 await f.click('#dx-next');await page.waitForTimeout(400);
 let t=await DB();
 check(t.diag&&t.diag.imei==='356789012345678'&&t.diag.h.charging==='yes','step 1 answers are saved on the ticket');
 check(t.status==='diagnose'&&t.history.some(h=>h.s==='diagnose'),'opening the diagnosis moves the ticket from Reception to Diagnose');
 // ---- step 2: outside ----
 await f.click('[data-k="o.screen"] [data-v="ok"]');await f.click('[data-k="o.port"] [data-v="bad"]');await f.fill('[data-k="o.note"]','Port full of lint');
 check(await f.$eval('[data-k="o.port"] [data-v="bad"]',e=>e.classList.contains('on')),'tapping a choice marks it');
 await page.screenshot({path:path.join(OUT,'dx-2-outside.png')});await f.click('#dx-next');
 // ---- step 3: inside ----
 await f.click('[data-k="i.liquid"] [data-v="none"]');await f.click('[data-k="i.battery"] [data-v="swollen"]');await f.click('#dx-next');await page.waitForTimeout(300);
 // ---- step 4: tests (fault type guessed from the problem "Ne s'allume pas") ----
 check(await f.$eval('[data-k="types"] [data-v="dead"]',e=>e.classList.contains('on')),'fault type "No power" is pre-selected from the reception problem');
 await f.fill('[data-k="dead.vbat"]','3.1');await f.click('[data-k="dead.curr"] [data-v="short"]');
 await f.fill('[data-g="dead.meas"][data-i="0"][data-c="got"]','0.2');
 await f.click('[data-k="types"] [data-v="liquid"]');check(!!(await f.$('[data-k="liq.kind"]')),'choosing a second fault type adds its tests');
 await page.screenshot({path:path.join(OUT,'dx-4-tests.png'),fullPage:true});
 await f.click('#dx-next');await page.waitForTimeout(400);t=await DB();
 check(t.diag.dead.vbat==='3.1'&&t.diag.dead.curr==='short'&&t.diag.dead.meas[0].n==='VBAT'&&t.diag.dead.meas[0].got==='0.2','tests and board measurements saved');
 check(t.diag.o.port==='bad'&&t.diag.i.battery==='swollen','outside and inside checks saved');
 // ---- step 5: session log ----
 await f.fill('[data-k="draft.done"]','Battery removed, board on power supply');await f.fill('[data-k="draft.result"]','Short on VBAT line');await f.fill('[data-k="draft.next"]','Find shorted capacitor near PMIC with rosin');
 await f.click('#dx-addlog');await page.waitForTimeout(400);t=await DB();
 check(t.diag.log&&t.diag.log.length===1&&/rosin/.test(t.diag.log[0].next)&&t.diag.log[0].byName==='Naami','session saved with the technician name and next step');
 await page.screenshot({path:path.join(OUT,'dx-5-session.png'),fullPage:true});
 // ---- reopen later: resumes on the same step and shows the next step ----
 await f.evaluate(()=>location.href='technician.html');f=await frame(/technician\.html/,'[data-dx]');await f.evaluate(()=>location.href='diagnosis.html?code=RD-000101');f=await frame(/diagnosis\.html/,'.dx-last');
 check(/rosin/.test(await f.textContent('.dx-last')),'reopening shows "Next step" from the last session');
 check(await f.$eval('[data-st="4"]',e=>e.classList.contains('on')),'reopening resumes on the step where the technician stopped');
 check(await f.$eval('[data-st="1"]',e=>/✓/.test(e.textContent)),'finished steps are ticked');
 // ---- back on the board: the card shows the next step ----
 await f.$eval('#bk',b=>b.click());f=await frame(/technician\.html/,'[data-dx="RD-000101"]');
 check(/rosin/.test(await f.textContent('.tk')),'technician board card shows the next diagnosis step');
 await page.screenshot({path:path.join(OUT,'dx-6-board.png')});
 check(errs.length===0,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
