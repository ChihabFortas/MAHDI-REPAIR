// Run: node tests/reception.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test: on a weak connection a new ticket is saved and printed at once; the server writes go on in the background.
// The app files are served from the project folder through Playwright routing; Firebase is replaced by an in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const AUTH=`const U={uid:'u-admin',email:'admin@test.local',emailVerified:true,displayName:'Test admin'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const d=(s)=>({seconds:Math.floor(new Date(s).getTime()/1000),nanoseconds:0});
const T=(code,first,last,phone,model,problem,status,date,extra={})=>[code,{code,firstName:first,lastName:last,phone,model,color:'',problem,status,price:4500,level:1,urgency:2,receivedDate:date,estDelivery:'',techId:'',techName:'',history:[{s:status,t:0}],createdAt:d(date+'T10:00:00'),...extra}];
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Test admin'}},
 technicians:{'t1':{name:'Yacine',active:true},'t2':{name:'Sofiane',active:true}},
 customers:{'C-KARIM':{name:'Karim Haddad',firstName:'Karim',lastName:'Haddad',phone:'0555123456',segment:'repair',type:'r',status:'active'}},
 tickets:Object.fromEntries([
  T('RD-AAAA01','Karim','Haddad','0555123456','Samsung A52','Screen','returned','2026-06-01',{customerId:'C-KARIM'}),
  T('RD-AAAA02','Karim','Haddad','0555123456','iPhone 11','Battery','returned','2026-09-01',{customerId:'C-KARIM'}),
  T('RD-BBBB01','Amina','Belkacem','0661234567','Redmi Note 10','Charging port','received','2026-11-20'),
  T('RD-BBBB02','Yanis','Cherif','0770112233','Galaxy S21','Screen','diagnose','2026-11-21'),
  T('RD-BBBB03','Sara','Mansouri','0550998877','Oppo A74','Camera','repair','2026-11-22',{lock:{type:'pattern',value:'2-4-6-7-8'}}),
  T('RD-BBBB04','Walid','Ziani','0699887766','iPhone 12','Face ID','received','2026-11-23'),
  T('RD-BBBB05','Lina','Saadi','0541122334','Huawei P30','Speaker','waiting_parts','2026-11-24')])};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});
 // the fake database survives page loads in this tab (like the real one)
 await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}/* pages inside the app share the app's database */let d=null;try{d=JSON.parse(sessionStorage.getItem('__db')||'null')}catch(_){}if(!window.__DB)window.__DB=d||JSON.parse(s);setInterval(()=>{try{sessionStorage.setItem('__db',JSON.stringify(window.__DB))}catch(_){}},150)},JSON.stringify(SEED));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?AUTH:fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){let p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
  return r.abort()});
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(BASE+'app.html#reception.html');
 const fr=async()=>{for(let i=0;i<60;i++){const f=page.frames().find(f=>/\/pages\/repairs\/reception\.html/.test(f.url()));if(f&&await f.$('#rows tr td').catch(()=>null))return f;await page.waitForTimeout(250)}throw new Error('reception did not load; errors: '+errs.join(' | '))};
 const f=await fr();await f.click('[data-p="all"]');await f.waitForSelector('[data-bk]',{state:'attached'});
 // in the shell, frames share window.__DB with the frame, not the top page
 const DB=()=>f.evaluate(()=>window.__DB);
 // ---- weak Wi-Fi: every server answer takes 6 s ----
 await f.evaluate(()=>{window.__SLOW=6000});
 await f.evaluate(()=>document.getElementById('nw').click());
 await f.fill('#ffn','Rania');await f.fill('#fph','0552003004');await f.fill('#fmodel','Redmi 9');await f.fill('#fprob','Screen');await f.press('#fprob','Enter');
 const before=Object.keys((await DB()).tickets);const s0=Date.now();await f.click('#sv');
 await f.waitForFunction(()=>!document.getElementById('dlg').open,null,{timeout:3000}).catch(()=>{});const took=Date.now()-s0;
 check(!(await f.evaluate(()=>document.getElementById('dlg').open)),`Save closes the form at once on a slow line (${took} ms, server needs 6000 ms per write)`);
 check(took<2000,'saving does not wait for the server');
 let db=await DB();const nc=Object.keys(db.tickets).find(k=>!before.includes(k));
 check(!!nc&&db.tickets[nc].firstName==='Rania','the new ticket is in the database right away (kept on the device, sent in the background)');
 check(!!(db.tracking&&db.tracking[nc]),'customer tracking written with it');
 check(!!(db.trackingPhone&&db.trackingPhone['0552003004']&&db.trackingPhone['0552003004'].codes.includes(nc)),'tracking by phone written with it');
 await f.fill('#s','Rania');await page.waitForTimeout(400);check((await f.textContent('#rows')).includes(nc),'the ticket shows in the list at once');
 check(await f.isVisible('#bgsync'),'a small badge says what is still being sent to the server');
 await page.screenshot({path:path.join(OUT,'weak-wifi-badge.png')});
 await page.waitForTimeout(6800);check(!(await f.isVisible('#bgsync')),'the badge goes away when the server has everything');
 check(errs.length===0,'no page errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) failed`:'\nAll weak-Wi-Fi checks passed');process.exit(failures?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
