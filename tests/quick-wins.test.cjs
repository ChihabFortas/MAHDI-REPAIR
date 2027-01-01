// Run: node tests/quick-wins.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test of the quick wins: pickup reminders, repair warranty, deposit at reception, repair profit.
// The app files are served from the project folder through Playwright routing; Firebase is replaced by an in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const AUTH=`const U={uid:'u-admin',email:'admin@test.local',emailVerified:true,displayName:'Test admin'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const DAY=864e5,NOW=Date.now(),d=s=>({seconds:Math.floor(new Date(s).getTime()/1000),nanoseconds:0});
const TK=(code,o)=>[code,{code,firstName:'Client',lastName:'',phone:'0555'+code.slice(-6),model:'Phone',color:'',problem:'Screen',status:'received',price:3000,level:1,urgency:2,receivedDate:'2026-10-01',createdAt:d('2026-10-01T10:00:00'),history:[],...o}];
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Admin'}},technicians:{t1:{name:'Yacine',active:true}},registers:{r1:{name:'Caisse',type:'cash',isDefault:true}},settings:{bonus:{rates:[100,200,300,400],overrides:{}}},
 tickets:Object.fromEntries([
  TK('RD-WAR001',{firstName:'Karim',status:'returned',warrantyDays:30,handover:{at:NOW-5*DAY},repairedBy:'t1',repairedByName:'Yacine',repairLevel:1}),
  TK('RD-WAR002',{firstName:'Karim',status:'returned',warrantyDays:30,handover:{at:NOW-60*DAY},repairedBy:'t1',repairedByName:'Yacine',repairLevel:1}),
  TK('RD-PRF001',{firstName:'Nadia',status:'returned',price:5000,repairLevel:2,repairedBy:'t1',repairedByName:'Yacine',items:[{status:'used',cost:1800,qty:1,name:'LCD'}],handover:{at:NOW-2*DAY}}),
  TK('RD-RDY001',{firstName:'Lina',status:'ready',history:[{s:'received',t:NOW-20*DAY},{s:'ready',t:NOW-10*DAY}]}),
  TK('RD-RDY002',{firstName:'Omar',status:'ready',history:[{s:'ready',t:NOW-2*DAY}]})])};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
const frameOf=async(page,re,sel='body')=>{for(let i=0;i<60;i++){const f=page.frames().find(x=>re.test(x.url()));if(f&&await f.$(sel).catch(()=>null))return f;await page.waitForTimeout(250)}throw new Error('page did not load: '+re)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});
 await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}let x=null;try{x=JSON.parse(sessionStorage.getItem('__db')||'null')}catch(_){}if(!window.__DB)window.__DB=x||JSON.parse(s);setInterval(()=>{try{sessionStorage.setItem('__db',JSON.stringify(window.__DB))}catch(_){}},150)},JSON.stringify(SEED));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?AUTH:fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
  return r.abort()});
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('dialog',x=>x.dismiss());
 await page.goto(BASE+'app.html#reception.html');let f=await frameOf(page,/\/pages\/repairs\/reception\.html/,'[data-bk]');await page.waitForTimeout(500);
 const DB=()=>f.evaluate(()=>window.__DB);
 // ---- reminders for devices not picked up ----
 check((await f.textContent('#pk')).includes('1')&&(await f.textContent('#pk')).includes('7+'),'⏰ panel: 1 device waiting for pickup for 7+ days (Lina, 10 days; Omar at 2 days is not counted)');
 await f.click('#pkT');check((await f.textContent('#pk')).includes('RD-RDY001')&&(await f.textContent('#pk')).includes('10'),'the list shows the ticket and its 10 days');
 await f.evaluate(()=>{window.__opened=[];window.open=u=>{window.__opened.push(u);return null}});await f.click('[data-rm="RD-RDY001"]');await page.waitForTimeout(400);
 const op=await f.evaluate(()=>window.__opened[0]||'');check(/^https:\/\/wa\.me\//.test(op)&&decodeURIComponent(op).includes('RD-RDY001')&&decodeURIComponent(op).includes('10 jours')&&decodeURIComponent(op).includes('مرحباً'),'Remind opens WhatsApp with the reminder in French and Arabic (ticket, 10 days)');
 let db=await DB();check((db.tickets['RD-RDY001'].reminders||[]).length===1&&db.tickets['RD-RDY001'].reminders[0].days===10,'the reminder is logged on the ticket (date, days)');
 await page.screenshot({path:path.join(OUT,'19-pickup-reminders.png')});
 // ---- warranty when the device comes back ----
 await f.evaluate(()=>document.getElementById('rr').click());await f.fill('#rrq','Karim');await page.waitForTimeout(400);
 const rr=await f.textContent('#rrl');check(/Under warranty until/.test(rr)&&/Warranty ended on/.test(rr),'Return after repair shows "Under warranty until…" (5 days ago) and "Warranty ended on…" (60 days ago)');
 await page.screenshot({path:path.join(OUT,'20-warranty-check.png')});await f.evaluate(()=>document.getElementById('rrd').close());
 // ---- new ticket: warranty default + deposit ----
 await f.evaluate(()=>document.getElementById('nw').click());await page.waitForTimeout(200);
 check((await f.inputValue('#fwar'))==='30','new ticket: warranty prefilled from the defaults (30 days)');
 await f.fill('#ffn','Sofiane');await f.fill('#fph','0551231234');await f.fill('#fmodel','Galaxy A52');await f.fill('#fprob','Screen');await f.press('#fprob','Enter');
 await f.fill('[name=price]','4500');await f.fill('#fdep','1000');const before=await f.evaluate(()=>Object.keys(window.__DB.tickets));await f.click('#sv');await page.waitForTimeout(900);
 db=await DB();const code=Object.keys(db.tickets).find(k=>!before.includes(k)),nt=db.tickets[code];
 check(nt&&nt.warrantyDays===30&&nt.deposit&&nt.deposit.amount===1000&&nt.paidTotal===1000,'saved: warranty 30 days, deposit 1 000, counted as already paid');
 check(db.cashEntries&&db.cashEntries['DEPOSIT_'+code]&&db.cashEntries['DEPOSIT_'+code].amount===1000&&db.cashEntries['DEPOSIT_'+code].registerId==='r1','the deposit is in the cash register');
 await f.click(`[data-e="${code}"]`);await page.waitForTimeout(200);check(await f.$eval('#fdep',e=>e.disabled&&e.value==='1000'),'opening the ticket again: deposit shown and locked (taken once)');await f.evaluate(()=>document.getElementById('dlg').close());
 // hand over asks only for the rest
 db=await DB();await f.evaluate(()=>0);
 await page.goto(BASE+'app.html?h=1#'+encodeURIComponent('handover.html?code='+code));const h=await frameOf(page,/\/pages\/repairs\/handover\.html/,'#vw');await page.waitForTimeout(800);
 check(/3[\s,. ]?500/.test(await h.textContent('#vw')),'Hand over: amount due is 3 500 (4 500 − 1 000 deposit)');
 // ---- repair profit ----
 await page.goto(BASE+'app.html?s=1#statistics.html%23rep');const st=await frameOf(page,/\/pages\/finance\/statistics\.html/,'#rpt tbody tr');await page.waitForTimeout(600);
 /* a period that does not depend on today's date: the sample repairs can fall in last year */
 await st.evaluate(()=>{const e=document.getElementById('sf');e.value='2000-01-01';e.dispatchEvent(new Event('change'))});await page.waitForTimeout(400);
 const tot=await st.$eval('#rpt tbody tr:last-child',r=>r.textContent);
 check(/Total/.test(tot)&&/8[\s,. ]?500/.test(tot),'Repair profit: 3 repairs, profit 8 500 (5 000−1 800−300 + 2×(3 000−200))');
 check(/2[\s,. ]?800/.test(await st.$eval('#rpw tbody tr:first-child',r=>r.textContent)),'least profitable repairs listed first');
 await st.$eval('#rpc',e=>e.scrollIntoView());await page.screenshot({path:path.join(OUT,'21-repair-profit.png')});
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
