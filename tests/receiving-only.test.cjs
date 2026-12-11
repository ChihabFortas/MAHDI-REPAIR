// Run: node tests/receiving-only.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test: supplier purchases are receiving notes only. Purchase invoices are off by default (Admin → Features):
// no menu entry, no "Purchase invoice" column or "＋ Invoice" on Receiving notes, no purchase tab, old invoices kept.
// Turning the feature on brings them back. Firebase is replaced by the in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};export const createUserWithEmailAndPassword=async()=>({user:U});export const sendPasswordResetEmail=async()=>{};`;
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Admin'},'u-sales':{role:'sales',active:true,name:'Sales'}},technicians:{},
 registers:{r1:{name:'Caisse',type:'cash',isDefault:true}},suppliers:{s1:{name:'TechParts',phone:'0550000000'}},
 settings:{},
 receivings:{rv1:{no:'BR-0001',who:'TechParts',supplierId:'s1',date:'2026-11-20',invoiceNo:'F-778',lines:[{sku:'P1',name:'LCD A52',qty:2,price:1500}],subtotal:3000,total:3000,paid:3000,method:'Cash'},
  rv2:{no:'BR-0002',who:'TechParts',supplierId:'s1',date:'2026-11-21',lines:[{sku:'P2',name:'Battery A52',qty:1,price:2000}],subtotal:2000,total:2000,paid:2000,method:'Cash'}},
 invoices:{i1:{kind:'purchase',no:'FAC-2026-0001',refNo:'BR-0002',partyType:'supplier',partyId:'s1',partyName:'TechParts',date:'2026-11-21',lines:[{name:'Battery A52',qty:1,price:2000}],total:2000,ht:2000,status:'issued'}},
 tickets:{}};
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
 await page.goto(BASE+'app.html#receiving.html');const rv=await frameOf(page,/\/pages\/purchases\/receiving\.html/,'#mt');await page.waitForTimeout(600);
 await rv.evaluate(()=>{const a=document.getElementById('df'),b=document.getElementById('dt2');if(a&&b){a.value='';b.value='';a.dispatchEvent(new Event('change'))}});await page.waitForTimeout(300);
 const links=await page.$$eval('a[data-h]',a=>a.map(x=>x.dataset.h));
 check(links.includes('receiving.html')&&!links.some(h=>/invoices\.html#purchase/.test(h)),'menu: Receiving notes is there, Purchase invoices is gone');
 const mt=await rv.textContent('#mt');
 check(/BR-0001/.test(mt)&&/BR-0002/.test(mt),'Receiving notes lists the supplier notes');
 check(!/Purchase invoice|FAC-2026-0001/.test(mt)&&!(await rv.$('[data-ivn]')),'no “Purchase invoice” column and no “＋ Invoice” button');
 check(/F-778/.test(mt),'the supplier’s own invoice N° is still shown on the note');
 await page.screenshot({path:path.join(OUT,'receiving-only.png')});
 await page.goto(BASE+'app.html?x=1#invoices.html#purchase:new:BR-0001');const iv=await frameOf(page,/\/pages\/sales\/invoices\.html/,'#rows');await page.waitForTimeout(800);
 check(!(await iv.$('#ivd[open]'))&&!(await iv.$('#tabs [data-k="purchase"]')),'an old “＋ Invoice” link does not open a purchase invoice; no purchase tab');
 let db=await iv.evaluate(()=>window.__DB);
 check(db.invoices&&db.invoices.i1&&db.invoices.i1.kind==='purchase','old purchase invoices stay in the database');
 // ---- the admin can turn them back on ----
 await page.goto(BASE+'app.html?y=1#admin.html#fe');const ad=await frameOf(page,/\/pages\/admin\/admin\.html/,'#fpi');await page.waitForTimeout(400);
 check(!(await ad.isChecked('#fpi')),'Admin → Features: Purchase invoices is off by default');
 await ad.evaluate(()=>{document.getElementById('fpi').checked=true;document.getElementById('fsv').click()});await page.waitForTimeout(600);
 db=await ad.evaluate(()=>window.__DB);check(db.settings.features&&db.settings.features.purchaseInvoices===true,'turning it on saves the feature');
 await page.goto(BASE+'app.html?z=1#receiving.html');const rv2=await frameOf(page,/\/pages\/purchases\/receiving\.html/,'#mt');await page.waitForTimeout(700);
 await rv2.evaluate(()=>{const a=document.getElementById('df'),b=document.getElementById('dt2');if(a&&b){a.value='';b.value='';a.dispatchEvent(new Event('change'))}});await page.waitForTimeout(300);
 const links2=await page.$$eval('a[data-h]',a=>a.map(x=>x.dataset.h));
 check(links2.some(h=>/invoices\.html#purchase/.test(h))&&/FAC-2026-0001/.test(await rv2.textContent('#mt')),'with the feature on, the menu entry and the invoice column come back');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) failed`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error(e);process.exit(1)});
