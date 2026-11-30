// Run: node tests/technician-list.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test of Admin → Technician list: hide an old technician name from the ticket lists.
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
 await page.goto(BASE+'pages/admin/admin.html');await page.waitForTimeout(300);
 await page.goto(BASE+'app.html#admin.html');const f=await frame(page,/\/pages\/admin\/admin\.html/,'#tll tr');
 /* in the app the tabs are in the top menu; open the Technician list tab */
 await f.evaluate(()=>{const b=document.querySelector('[data-t="tl"]');if(b)b.click();else{document.querySelectorAll('main>section').forEach(x=>x.hidden=x.id!=='t-tl')}});await page.waitForTimeout(700);
 const rows=await f.$$eval('#tll tr',r=>r.map(x=>x.textContent));
 check(rows.length===3&&['NAAMI','SAKER NAAMI','SAKER'].every(n=>rows.some(r=>r.includes(n))),'Technician list shows the 3 technician logins with their login names');
 let db=await f.evaluate(()=>window.__DB);check(!db.technicians.gone,'a name whose login was deleted ("OLD TECH") is removed automatically');
 const cnt=await f.$$eval('#tll tr',r=>Object.fromEntries(r.map(x=>[x.cells[0].textContent,x.cells[4].textContent])));check(cnt['SAKER NAAMI']==='1'&&cnt['NAAMI']==='0','open tickets per technician are shown (SAKER NAAMI: 1, NAAMI: 0)');
 await f.click('[data-th="t1"]');await page.waitForTimeout(400);db=await f.evaluate(()=>window.__DB);
 check(db.technicians.t1.hidden===true&&db.users.t1.active===true,'switching off "Show in ticket lists" hides NAAMI without touching the login');
 await page.screenshot({path:path.join(OUT,'9-technician-list.png')});
 await f.click('[data-ta="t3"]');await page.waitForTimeout(500);db=await f.evaluate(()=>window.__DB);
 check(db.users.t3.active===false&&db.technicians.t3.active===false,'turning a login off also takes it out of the lists (SAKER)');
 check(db.technicians.t1.hidden===true,'the automatic sync keeps the hidden choice');
 await f.evaluate(db=>{sessionStorage.setItem('__seed',JSON.stringify(db))},db);
 await page.goto(BASE+'app.html?r=1#reception.html');const r=await frame(page,/\/pages\/repairs\/reception\.html/,'#ttech option');await page.waitForTimeout(500);
 const opts=await r.$$eval('#ttech option',o=>o.map(x=>x.textContent));
 check(opts.join('|')==='Unassigned|SAKER NAAMI','new ticket: technician list now only shows SAKER NAAMI ('+opts.join(', ')+')');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
