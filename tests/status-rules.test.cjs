// Run: node tests/status-rules.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test: repair statuses only move forward at reception; Returned only through Hand over.
// The app files are served from the project folder through Playwright routing; Firebase is replaced by an in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const AUTH=`const U={uid:'u-rec',email:'admin@test.local',emailVerified:true,displayName:'Test admin'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const d=s=>({seconds:Math.floor(new Date(s).getTime()/1000),nanoseconds:0});
const T=(code,status,extra={})=>[code,{code,firstName:'C '+code,lastName:'',phone:'0555'+code.slice(-6),model:'Phone',color:'',problem:'Screen',status,price:3000,level:1,urgency:2,receivedDate:'2026-11-28',createdAt:d('2026-11-28T10:00:00'),history:[{s:status,t:0}],...extra}];
const SEED={users:{'u-rec':{role:'reception',active:true,name:'Receptionist'},'u-boss':{role:'manager',active:true,name:'Boss'}},technicians:{},
 tickets:Object.fromEntries([T('RD-000001','received'),T('RD-000002','repair'),T('RD-000003','ready'),T('RD-000004','returned'),T('RD-000005','no_repair',{noRepair:{reason:'high_price'}}),T('RD-000006','repair',{techId:'t9',techName:'Saker',level:2})])};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
(async()=>{const b=await chromium.launch();
 async function open(uid){const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});const A=AUTH.replace(/u-rec/g,uid);
  await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}if(!window.__DB)window.__DB=JSON.parse(s)},JSON.stringify(SEED));
  await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
   if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?A:fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
   if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
   return r.abort()});
  const page=await ctx.newPage();page.errs=[];page.on('pageerror',e=>page.errs.push(e.message));page.on('dialog',dl=>dl.dismiss());
  await page.goto(BASE+'app.html#reception.html');let f;for(let i=0;i<60&&!f;i++){f=page.frames().find(x=>/\/pages\/repairs\/reception\.html/.test(x.url()));if(f&&!(await f.$('[data-bk]').catch(()=>null)))f=null;if(!f)await page.waitForTimeout(250)}
  if(!f)throw new Error('reception did not load: '+page.errs.join(' | '));await f.selectOption('#per','all');await page.waitForTimeout(400);/* old returned tickets show only with “All tickets” */return {page,f}}
 const opts=(f,c)=>f.$eval(`[data-s="${c}"]`,s=>[...s.options].map(o=>o.value).join(','));
 // ---- receptionist ----
 let {page,f}=await open('u-rec');
 check(await f.$$eval('select[data-s] option',o=>!o.some(x=>x.value==='returned'&&!x.parentElement.disabled)),'no status menu offers "Returned"');
 check(await opts(f,'RD-000001')==='received,diagnose,awaiting_approval,waiting_parts,repair,ready','Reception ticket: only forward statuses');
 check(await opts(f,'RD-000002')==='repair,ready','Repair ticket: only Repair → Ready for pickup');
 check(await f.$eval('[data-s="RD-000003"]',s=>s.disabled&&s.options.length===1)&&!!(await f.$('[data-ho="RD-000003"]')),'Ready ticket: menu locked, the Hand over button is the way on');
 check(await f.$eval('[data-s="RD-000004"]',s=>s.disabled),'Returned ticket: menu locked');
 check(await f.$eval('[data-s="RD-000005"]',s=>s.disabled),'Return without repair: menu locked (handed back through Hand over)');
 await f.selectOption('[data-s="RD-000001"]','diagnose');await page.waitForTimeout(400);
 check(await f.evaluate(()=>window.__DB.tickets['RD-000001'].status)==='diagnose','moving forward still works (Reception → Diagnose)');
 await f.selectOption('[data-s="RD-000006"]','ready');await page.waitForTimeout(400);
 {const k=await f.evaluate(()=>window.__DB.tickets['RD-000006']);check(k.status==='ready'&&k.repairedBy==='t9'&&k.repairedByName==='Saker'&&k.repairedAt>0&&k.repairLevel===2,'Ready set at reception: the assigned technician is credited with the repair (for Pay & bonuses)')}
 await page.screenshot({path:path.join(OUT,'12-status-forward-only.png')});
 // bulk: Ready → Diagnose is refused, Diagnose → Repair is done
 await f.click('#bks');for(const c of ['RD-000001','RD-000003'])await f.click(`[data-bk="${c}"]`);
 check(await f.$$eval('#bka option',o=>!o.some(x=>/returned/i.test(x.value))),'bulk actions: no way to set Returned');
 await f.selectOption('#bka','status');check(await f.$$eval('#bkv option',o=>!o.some(x=>['returned','no_repair'].includes(x.value))),'bulk "Change status" never lists Returned');
 await f.selectOption('#bkv','repair');await f.click('#bkgo');
 for(let i=0;i<20;i++){const y=await f.$('dialog[open] button:has-text("Set")')||await page.$('dialog[open] button:has-text("Set")');if(y){await y.click();break}await page.waitForTimeout(150)}
 await page.waitForTimeout(800);let db=await f.evaluate(()=>window.__DB.tickets);
 check(db['RD-000001'].status==='repair'&&db['RD-000003'].status==='ready','bulk: Diagnose → Repair done, Ready ticket not sent back');
 // after diagnosis the device goes back without repair: button → reason → then Hand over
 for(const fx of [f,page.mainFrame()]){const ok=await fx.$('dialog.appdlg[open] button');if(ok)await ok.click()}/* close the "some tickets were not changed" message */
 await f.click('#bks');await page.waitForTimeout(200);
 check(!(await f.$('[data-nrb="RD-000003"]')),'Ready ticket has no "Return without repair" button');
 await f.click('[data-nrb="RD-000002"]');check(await f.isVisible('#nrd'),'↩ Return without repair opens the reason window');
 await f.selectOption('#nrf [name=reason]','unrepairable');await f.fill('#nrf [name=note]','Motherboard dead');await page.screenshot({path:path.join(OUT,'13-return-without-repair.png')});
 await f.click('#nrf button.p');await page.waitForTimeout(500);db=await f.evaluate(()=>window.__DB.tickets['RD-000002']);
 check(db.status==='no_repair'&&db.noRepair.reason==='unrepairable'&&db.noRepair.note==='Motherboard dead','saved as Return without repair, reason "Cannot be repaired" + note');
 check(!!(await f.$('[data-ho="RD-000002"]'))&&!!(await f.$eval('[data-s="RD-000002"]',s=>s.disabled)),'then only Hand over can give the device back (menu locked)');
 check(page.errs.length===0,'no JavaScript errors'+(page.errs.length?': '+page.errs.join(' | '):''));
 await page.context().close();
 // ---- manager: may step back to fix a mistake, still never to Returned ----
 ({page,f}=await open('u-boss'));
 check((await opts(f,'RD-000003')).split(',').includes('repair')&&!(await opts(f,'RD-000003')).includes('returned'),'manager: can move Ready back to Repair to fix a mistake, never to Returned');
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
