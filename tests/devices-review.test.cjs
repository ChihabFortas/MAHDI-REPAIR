// Run: node tests/warranty-links.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test of the device list: type → brand → model at reception (only the brands of that type),
// new devices typed at reception wait for review in Devices & brands (approve, edit then approve, reject).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Admin'}},technicians:{},tickets:{},
 deviceList:{phone:{list:['HP|','Samsung|A52','Condor|Plume X'],info:{'HP|':{by:'rec@test.local',at:Date.now()-3600e3,code:'RD-OLD001'}}},laptop:{approved:['Dell|Inspiron 14 Plus']}}};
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
 const {DEVDB}=await import(require('url').pathToFileURL(path.join(ROOT,'js/devicedb.js')).href);
 check(!DEVDB.phone.Apple.some(m=>/iPad/.test(m))&&DEVDB.tablet.Apple.some(m=>/iPad/.test(m)),'built-in: iPads are tablets, not phones');
 check(['Condor','Redmi','Poco','Samsung','Infinix','Tecno'].every(x=>DEVDB.phone[x]&&DEVDB.phone[x].length)&&!DEVDB.phone.HP&&!DEVDB.laptop.Realme,'built-in: Algerian brands (Condor, Redmi, Poco…), no laptop brands in phones');
 await page.goto(BASE+'app.html#reception.html');let r=await frameOf(page,/\/pages\/repairs\/reception\.html/,'#nw');await page.waitForTimeout(500);
 await r.evaluate(()=>document.getElementById('nw').click());await page.waitForTimeout(200);
 const opts=id=>r.$$eval('#'+id+' option',o=>o.map(x=>x.value));
 const setType=t=>r.evaluate(t=>{const s=document.getElementById('ftype');s.value=t;s.dispatchEvent(new Event('change'))},t);
 const setBrand=v=>r.evaluate(v=>{const s=document.getElementById('fbrand');s.value=v;s.dispatchEvent(new Event('input'))},v);
 await setType('phone');let B=await opts('dlb');
 check(B.includes('Samsung')&&B.includes('Condor')&&!B.includes('HP')&&!B.includes('Acer')&&!B.includes('Dell'),'Phone → only phone brands (Samsung, Condor…; no HP, Acer, Dell, and the typed “HP” waits for review)');
 await setBrand('Samsung');let M=await opts('dlm');check(M.includes('Samsung A52')&&M.includes('Samsung A17')&&!M.some(m=>/Redmi|iPhone/.test(m)),'Brand Samsung → only Samsung models');
 await setType('laptop');B=await opts('dlb');check(B.includes('HP')&&B.includes('Dell')&&!B.includes('Realme')&&!B.includes('Oppo'),'Laptop → only laptop brands (no Realme, Oppo)');
 await setBrand('Dell');M=await opts('dlm');check(M.includes('Inspiron 14 Plus'),'an approved model shows with its brand');
 // a new model typed at reception goes to review, not to the suggestions
 await setType('phone');await r.fill('#ffn','Amine');await r.fill('#fph','0551112233');await r.fill('#fbrand','Samsung');await r.fill('#fmodel','Galaxy X99');await r.fill('#fprob','Screen');await r.press('#fprob','Enter');
 await r.click('#sv');await page.waitForTimeout(900);
 let db=await r.evaluate(()=>window.__DB);const dl=db.deviceList.phone;
 check(dl.list.includes('Samsung|Galaxy X99')&&dl.info['Samsung|Galaxy X99']&&dl.info['Samsung|Galaxy X99'].by==='admin@test.local'&&/^RD-/.test(dl.info['Samsung|Galaxy X99'].code),'new model saved for review with who typed it and the ticket');
 await r.evaluate(()=>document.getElementById('nw').click());await setType('phone');await setBrand('Samsung');M=await opts('dlm');check(!M.includes('Galaxy X99'),'…and it is not suggested before approval');await r.evaluate(()=>document.getElementById('dlg').close());
 // Devices & brands: review
 await page.goto(BASE+'app.html?d=1#devices.html');const d=await frameOf(page,/\/pages\/stock\/devices\.html/,'#rvl tr');await page.waitForTimeout(400);
 check(await d.$eval('#rvn',e=>e.textContent)==='4','review table: 4 new devices (HP, Samsung A52, Condor Plume X, Samsung Galaxy X99)');
 const rowOf=t=>d.locator('#rvl tr',{hasText:t});
 check(/Laptop|PC|حاسوب/.test(await rowOf('HP').textContent()),'HP typed as a phone: hint “HP is a brand of Laptop”');
 check(/Same as built-in|Identique|مطابق/.test(await rowOf('A52').textContent()),'“Samsung A52”: hint “Same as built-in Samsung A52”');
 await page.screenshot({path:path.join(OUT,'27-devices-review.png')});
 await rowOf('HP').locator('[data-fx]').first().click();await page.waitForTimeout(200);
 check((await d.$eval('#rvl [data-f=ty]',e=>e.value))==='laptop','“Use” fills the edit row with type Laptop');
 await d.click('#rvl [data-sa]');await page.waitForTimeout(400);
 await rowOf('A52').locator('[data-ap]').click();await page.waitForTimeout(400);
 await rowOf('Plume X').locator('[data-ed]').click();await d.fill('#rvl [data-f=m]','Condor Plume X1');await d.click('#rvl [data-sa]');await page.waitForTimeout(400);
 await rowOf('Galaxy X99').locator('[data-rj]').click();await page.waitForTimeout(300);await d.locator('dialog.appdlg[open] button.p, dialog.appdlg[open] button.d').last().click();await page.waitForTimeout(500);
 db=await d.evaluate(()=>window.__DB);const ph=db.deviceList.phone,lp=db.deviceList.laptop;
 check(!ph.list.length,'review table emptied');
 check(ph.approved.includes('Condor|Condor Plume X1')&&!ph.approved.some(e=>/A52|X99|HP/.test(e))&&!(lp.approved||[]).some(e=>e.startsWith('HP|')),'approved: Condor Plume X1 (edited); A52 and HP were already built-in so nothing duplicated; Galaxy X99 rejected');
 check(await d.$eval('#rvc',e=>e.hidden),'review card hidden when nothing is left');
 await page.goto(BASE+'app.html?d=2#reception.html');r=await frameOf(page,/\/pages\/repairs\/reception\.html/,'#nw');await page.waitForTimeout(500);
 await r.evaluate(()=>document.getElementById('nw').click());await setType('phone');await setBrand('Condor');M=await opts('dlm');check(M.includes('Condor Plume X1'),'reception: the approved model is now suggested under Condor');
 await r.evaluate(()=>document.getElementById('dlg').close());
 await page.goto(BASE+'app.html?d=3#devices.html');const d2=await frameOf(page,/\/pages\/stock\/devices\.html/,'#out');await page.waitForTimeout(400);await page.screenshot({path:path.join(OUT,'28-devices-list.png')});
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
