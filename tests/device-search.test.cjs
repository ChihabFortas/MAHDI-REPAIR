// Run: node tests/device-search.test.cjs   (needs Playwright with Chromium)
// Browser test: Settings back in the menu; device-first search in Stock → Products and the counter sale
// (type a device, pick it, see all its parts in and out of stock). Made-up parts only.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};
export const signInWithEmailAndPassword=async()=>({user:U}),createUserWithEmailAndPassword=async()=>({user:U}),sendPasswordResetEmail=async()=>{},updateProfile=async()=>{},signInWithPopup=async()=>({user:U}),signInWithRedirect=async()=>{},getRedirectResult=async()=>null;export class GoogleAuthProvider{};export class FacebookAuthProvider{};`;
const pt=(id,name,model,type,qty)=>[id,{name,model,type,quality:'Original',qty,buy:100,wholesale:200,repair:300,normal:400,location:''}];
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Admin',email:'admin@test.local'}},technicians:{},registers:{r1:{name:'Day register',type:'cash',isDefault:true}},
 parts:Object.fromEntries([pt('P1','LCD IPHONE 11 (ORG)','IPHONE 11','LCD',2),pt('P2','BATTERY IPHONE 11','IPHONE 11','Battery',0),pt('P3','LCD IPHONE 11 PRO MAX','IPHONE 11 PRO MAX','LCD',1),
  pt('P4','LCD SAMSUNG A12/M12/F12 (MECANICO)','SAMSUNG A12/M12/F12','LCD',3),pt('P5','BUZZER HUAWEI Y7 PRIME 2019','HUAWEI Y7 PRIME 2019','Other',4),pt('P6','NAPE-CHARGE REDMI NOTE 12','REDMI NOTE 12','Charging port',5)]),
 shopItems:{S1:{title:'Coque iPhone 11',model:'iPhone 11',brand:'Apple',category:'Cases',price:800,qty:5},S2:{title:'Vitre iPhone 11',model:'iPhone 11',brand:'Apple',category:'Glass',price:500,qty:0},S3:{title:'Coque iPhone 11 Pro Max',model:'iPhone 11 Pro Max',brand:'Apple',category:'Cases',price:900,qty:3}},shopPublic:{config:{name:'Test shop'}},
 products:{A1:{name:'CHARGEUR HOCO 18W',model:'Accessory',type:'Accessory',qty:9,normal:1300}}};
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
const INV=/\/pages\/stock\/inventory\.html/,POS=/\/pages\/sales\/pos\.html/;
(async()=>{const b=await chromium.launch();const ctx=await context(b,'u-admin','admin',SEED);const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 // ---- Settings is back in the menu
 await page.goto(BASE+'app.html#dashboard.html');await frameOf(page,/\/pages\/repairs\/dashboard\.html/,'body');await page.waitForTimeout(600);
 const hasSet=await page.evaluate(()=>[...document.querySelectorAll('a[data-h]')].some(a=>a.dataset.h==='settings.html'));check(hasSet,'the menu has Settings again');
 await page.evaluate(()=>window.postMessage({rdGo:'settings.html'},location.origin));const st=await frameOf(page,/\/pages\/admin\/settings\.html/,'#prs');await page.waitForTimeout(500);
 const stx=await st.evaluate(()=>document.body.innerText);check(/Printers/.test(stx)&&/Language/.test(stx)&&/Quick themes/.test(stx),'Settings opens with look & feel, language and printers');
 // ---- Stock → Products: device search
 await page.evaluate(()=>window.postMessage({rdGo:'inventory.html#cat'},location.origin));let f=await frameOf(page,INV,'#mq');await page.waitForTimeout(800);
 await f.fill('#mq','iphone');await page.waitForTimeout(300);
 let dv=await f.evaluate(()=>[...document.querySelectorAll('#cat [data-dv]')].map(b=>b.innerText.replace(/\s+/g,' ')));
 check(dv.some(x=>/iPhone 11 2 parts · 1 in stock/.test(x))&&dv.some(x=>/iPhone 11 Pro Max/.test(x))&&!await f.$('#cat table'),'typing “iphone” lists the devices (iPhone 11: 2 parts, 1 in stock; iPhone 11 Pro Max…)');
 await f.fill('#mq','iphone 11');await page.waitForTimeout(300);
 let tx=await f.evaluate(()=>document.getElementById('cat').innerText);
 check(/LCD IPHONE 11 \(ORG\)/.test(tx)&&/BATTERY IPHONE 11/.test(tx)&&!/LCD IPHONE 11 PRO MAX/.test(tx),'typing exactly “iphone 11” opens its parts at once, also the battery that is out of stock, not the 11 Pro Max parts');
 check(await f.evaluate(()=>[...document.querySelectorAll('#cat .dvs [data-dv]')].some(b=>b.dataset.dv==='iPhone 11 Pro Max')),'similar devices stay one click away (“Also: iPhone 11 Pro Max”)');
 check(!/Back glass/.test(tx),'only the part types this device has are shown');
 await f.fill('#mq','m12');await page.waitForTimeout(300);dv=await f.evaluate(()=>[...document.querySelectorAll('#cat [data-dv]')].map(b=>b.dataset.dv));
 check(dv.includes('Samsung M12'),'“LCD SAMSUNG A12/M12/F12” is found as Samsung M12 too ('+dv.join(', ')+')');
 await f.fill('#mq','P4');await page.waitForTimeout(300);check(/LCD SAMSUNG A12\/M12\/F12/.test(await f.evaluate(()=>document.getElementById('cat').innerText)),'a scanned barcode / code opens that part');
 await f.fill('#mq','y7 prime');await f.press('#mq','Enter');await page.waitForTimeout(300);tx=await f.evaluate(()=>document.getElementById('cat').innerText);
 check(/BUZZER HUAWEI Y7 PRIME 2019/.test(tx),'Enter opens the first device; parts of type “Other” (from PME Pro) are shown');
 // ---- Counter sale: device search
 await page.evaluate(()=>window.postMessage({rdGo:'pos.html#pos'},location.origin));f=await frameOf(page,POS,'#q');await page.waitForTimeout(800);
 await f.fill('#q','iphone 11');await f.dispatchEvent('#q','input');await page.waitForTimeout(300);
 const auto=await f.evaluate(()=>[...document.querySelectorAll('#gr [data-a]')].map(b=>b.innerText.replace(/\s+/g,' ')));
 check(auto.length===2&&auto.every(x=>/IPHONE 11/.test(x)&&!/PRO MAX/.test(x)),'counter sale: typing exactly “iphone 11” shows its 2 parts straight away');
 const chips=await f.evaluate(()=>[...document.querySelectorAll('#dvs [data-dv]')].map(b=>b.dataset.dv));check(chips.includes('iPhone 11')&&chips.includes('iPhone 11 Pro Max'),'counter sale: typing “iphone 11” shows the matching devices ('+chips.join(', ')+')');
 await f.evaluate(()=>document.querySelector('#dvs [data-dv="iPhone 11 Pro Max"]').click());await page.waitForTimeout(300);check(await f.evaluate(()=>[...document.querySelectorAll('#gr [data-a]')].length===1),'tapping iPhone 11 Pro Max switches to its part');
 await f.fill('#q','iphone');await f.dispatchEvent('#q','input');await page.waitForTimeout(200);
 await f.evaluate(()=>document.querySelector('#dvs [data-dv="iPhone 11"]').click());await page.waitForTimeout(300);
 const gr=await f.evaluate(()=>[...document.querySelectorAll('#gr [data-a]')].map(b=>b.innerText.replace(/\s+/g,' ')));
 check(gr.length===2&&gr.some(x=>/LCD IPHONE 11/.test(x)&&/2 in stock/.test(x))&&gr.some(x=>/BATTERY IPHONE 11/.test(x)&&/Out of stock/.test(x)),'tapping iPhone 11 lists its 2 parts, in stock and out of stock');
 await f.evaluate(()=>document.querySelector('#dvs [data-dv=""]').click());await page.waitForTimeout(200);check(await f.evaluate(()=>document.querySelectorAll('#gr [data-a]').length>2),'✕ goes back to all items');
 // ---- online shop
 await page.goto(BASE+'shop.html');await page.waitForSelector('#q');await page.waitForTimeout(1200);
 await page.fill('#q','iphone 11');await page.dispatchEvent('#q','input');await page.waitForTimeout(300);
 const sg=await page.evaluate(()=>document.getElementById('sg').innerText);check(/iPhone 11/.test(sg)&&sg.indexOf('iPhone 11')<sg.indexOf('Coque'),'online shop: the suggestions show the device first ('+sg.replace(/\s+/g,' ').slice(0,80)+')');
 await page.press('#q','Enter');await page.waitForTimeout(500);
 const sv=await page.evaluate(()=>[location.hash,document.getElementById('view').innerText]);
 check(/dev=iPhone%2011/.test(sv[0])&&/Coque iPhone 11/.test(sv[1])&&/Vitre iPhone 11/.test(sv[1])&&!/11 Pro Max/.test(sv[1].replace(/📱 iPhone 11 Pro Max/,'')),'online shop: Enter on “iphone 11” shows that phone’s products only');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
