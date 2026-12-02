// Run: node tests/team-hub.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test of the Team hub: people (logins + staff files), ticket-list visibility, delete login, Pay & bonuses, old Admin links.
// The app files are served from the project folder through Playwright routing; Firebase is replaced by an in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const AUTH=`const U={uid:'u-admin',email:'admin@test.local',emailVerified:true,displayName:'Test admin'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
/* extra sign-in functions the Admin panel imports (not used by this test) */
const AUTH2=AUTH+'export const createUserWithEmailAndPassword=async()=>({user:{uid:"new"}});export const sendPasswordResetEmail=async()=>{};export const updatePassword=async()=>{};';
const SEED={users:{'u-admin':{role:'admin',active:true,name:'CHIHABEDDINE FORTAS',email:'owner@x',username:'chihab'},t1:{role:'technician',active:true,name:'NAAMI',username:'naami',email:'naami@staff'},t2:{role:'technician',active:true,name:'SAKER NAAMI',username:'saker.naami',email:'sn@staff'},t3:{role:'technician',active:true,name:'SAKER',username:'saker',email:'saker@staff'}},
 technicians:{t1:{name:'NAAMI',active:true},t2:{name:'SAKER NAAMI',active:true},t3:{name:'SAKER',active:true},gone:{name:'OLD TECH',active:true}},
 staffProfiles:{sp1:{firstName:'Mourad',lastName:'Belaid',fullName:'Mourad Belaid',jobTitle:'Cleaner',department:'other',status:'active',phone:'0770000001'},sp2:{uid:'t2',firstName:'Saker',lastName:'Naami',fullName:'Saker Naami',jobTitle:'Technician',status:'active'}},settings:{bonus:{rates:[100,200,300,400],overrides:{}}},
 tickets:{'RD-1':{code:'RD-1',techId:'t2',status:'repair',firstName:'A',phone:'0555',model:'X',problem:'p',receivedDate:'2026-11-30',createdAt:{seconds:2e9,nanoseconds:0}}}};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
const frame=async(page,re,sel)=>{for(let i=0;i<60;i++){const f=page.frames().find(x=>re.test(x.url()));if(f&&await f.$(sel).catch(()=>null))return f;await page.waitForTimeout(250)}throw new Error('page did not load: '+re)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});
 // the fake database survives page changes in this tab (like the real one does)
 await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}/* pages inside the app share the app's database */let d=null;try{d=JSON.parse(sessionStorage.getItem('__seed')||'null')}catch(_){}if(!window.__DB)window.__DB=d||JSON.parse(s);setInterval(()=>{try{sessionStorage.setItem('__seed',JSON.stringify(window.__DB))}catch(_){}},200)},JSON.stringify(SEED));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?AUTH2:f==='firebase-functions.js'?'export const getFunctions=()=>({});export const httpsCallable=()=>async()=>({data:{}});':fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
  return r.abort()});
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 const yes=async label=>{for(let i=0;i<20;i++){for(const fx of page.frames()){const b=await fx.$(`dialog.appdlg[open] button:has-text("${label}")`).catch(()=>null);if(b){await b.click();return true}}await page.waitForTimeout(150)}return false};
 // ---- Team → People ----
 await page.goto(BASE+'app.html#team.html');let f=await frame(page,/\/pages\/staff\/team\.html/,'#gr .sc');await page.waitForTimeout(600);
 const cards=await f.$$eval('#gr .sc',c=>c.map(x=>x.textContent));
 check(['NAAMI','SAKER NAAMI','SAKER','CHIHABEDDINE FORTAS'].every(n=>cards.some(t=>t.includes(n))),'People shows every login ('+cards.length+' cards)');
 check(cards.some(t=>t.includes('Mourad Belaid')&&t.includes('no app login'))&&!cards.some(t=>t.includes('Saker Naami')&&t.includes('no app login')),'a staff file without a login (cleaner) is listed too; files linked to a login are not shown twice');
 check(!!(await f.$('#addF')),'＋ Staff file only button (moved from Staff attendance → Staff files)');
 let db=await f.evaluate(()=>window.__DB);check(!db.technicians.gone,'the technician list loses names whose login was deleted ("OLD TECH")');
 // hide NAAMI from ticket lists
 await f.click('[data-u="t1"]');await f.click('#pt [data-t="lg"]');await page.waitForTimeout(200);
 check(!!(await f.$('#lgT'))&&!!(await f.$('#lgX')),'Login & access: "Show in ticket lists" and "Delete login" are there');
 await page.screenshot({path:path.join(OUT,'17-team-login-tab.png')});
 await f.click('#lgT');await page.waitForTimeout(400);db=await f.evaluate(()=>window.__DB);
 check(db.technicians.t1.hidden===true&&db.users.t1.active===true,'unticking "Show in ticket lists" hides NAAMI without touching the login');
 await f.click('#pcl');
 // delete SAKER's login
 await f.click('[data-u="t3"]');await f.click('#pt [data-t="lg"]');await page.waitForTimeout(200);await f.click('#lgX');check(await yes('Delete'),'delete asks for confirmation');await page.waitForTimeout(500);
 db=await f.evaluate(()=>window.__DB);check(!db.users.t3&&!db.technicians.t3&&!db.usernames?.saker,'Delete login removes the login and the technician entry (as Admin → Users did)');
 check(db.technicians.t1.hidden===true,'the sync keeps the hidden choice');
 await f.click('[data-f="sp1"]');check(!!(await f.waitForSelector('dialog.pfd[open]',{timeout:3000}).catch(()=>null)),'clicking the no-login card opens the staff file');
 await f.evaluate(db=>sessionStorage.setItem('__seed',JSON.stringify(db)),db);
 // ---- old Admin links go to the new places ----
 await page.goto(BASE+'app.html?a=1#'+encodeURIComponent('admin.html#us'));await frame(page,/\/pages\/staff\/team\.html/,'#gr .sc');check(true,'old link Settings → Users opens Team → People');
 const af=page.frames().find(x=>/admin\.html/.test(x.url()));check(!af||!(await af.$$eval('#tabs button',b=>b.map(x=>x.dataset.t))).some(t=>['us','tl','bn'].includes(t)),'Admin no longer has Users / Technician list / Repair bonuses');
 // ---- Team → Pay & bonuses ----
 await page.goto(BASE+'app.html?b=1#techreport.html');f=await frame(page,/\/pages\/finance\/techreport\.html/,'#bng');check(!(await f.$('#bnr input')),'Pay & bonuses links to the one place where bonus amounts are set');
 await page.goto(BASE+'app.html?b=2#statistics.html%23rep');f=await frame(page,/\/pages\/finance\/statistics\.html/,'#bnr input');await page.waitForTimeout(400);
 await f.click('#bnc summary');const names=await f.$$eval('#bno td:first-child',t=>t.map(x=>x.textContent));check(names.includes('SAKER NAAMI')&&!names.includes('SAKER'),'Statistics → Repairs & technicians: bonus per level and per technician ('+names.join(', ')+')');
 await f.fill('#bnr [data-r="1"]','250');await f.click('#bns');await page.waitForTimeout(400);db=await f.evaluate(()=>window.__DB);
 check(db.settings.bonus.rates[1]===250,'bonus amount saved from Statistics (L1 = 250)');
 await page.screenshot({path:path.join(OUT,'18-pay-bonuses.png')});
 await f.evaluate(db=>sessionStorage.setItem('__seed',JSON.stringify(db)),db);
 // ---- Staff attendance no longer has its own staff files ----
 await page.goto(BASE+'app.html?c=1#staffhr.html');f=await frame(page,/\/pages\/staff\/staffhr\.html/,'#tb button');
 check(!(await f.$('#tb button[data-t="files"]')),'Staff attendance: the duplicate "Staff files" tab is gone');
 // ---- ticket form ----
 await page.goto(BASE+'app.html?r=1#reception.html');const r=await frame(page,/\/pages\/repairs\/reception\.html/,'#ttech option');await page.waitForTimeout(500);
 const opts=await r.$$eval('#ttech option',o=>o.map(x=>x.textContent));check(opts.join('|')==='Unassigned|SAKER NAAMI','new ticket: technician list shows only SAKER NAAMI ('+opts.join(', ')+')');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
