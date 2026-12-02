// Run: node tests/stats-tabs.test.cjs   (needs Playwright with Chromium)
// Browser test of Reports → Statistics sub-pages: Sales by type (in-shop retail / wholesale / online) and
// Repairs & technicians (repairs per level L0–L3, bonus per level, per-technician list, bonus amounts).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const D=new Date().toISOString().slice(0,10),NOW=Date.now();
const tk=(c,who,name,l,price)=>({code:c,firstName:'C'+c,phone:'0555'+c.slice(-3),model:'Galaxy '+c,status:'returned',price,repairLevel:l,repairedBy:who,repairedByName:name,repairedAt:NOW-3600e3,handover:{at:NOW-1800e3,by:'admin@test.local'},items:[{sku:'P1',name:'LCD',qty:1,cost:1000,status:'used'}],history:[]});
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Mahdi',email:'admin@test.local'},'u-sales':{role:'sales',active:true,name:'Sara',email:'sales@test.local'}},
 technicians:{t1:{name:'Karim'},t2:{name:'Yacine'}},settings:{bonus:{rates:[100,200,300,500],overrides:{t2:[null,null,null,800]}}},
 customers:{c1:{name:'Walk-in',type:'r'},c2:{name:'Phone Store',type:'w'}},
 products:{A1:{name:'Charger',buy:500},A2:{name:'Case',buy:100}},
 deliveries:{d1:{no:'BL-1',date:D,customerId:'c1',total:2000,status:'done',by:'sales@test.local',lines:[{sku:'A1',name:'Charger',qty:2,price:1000}]},
  d2:{no:'BL-2',date:D,customerId:'c2',total:5000,status:'done',by:'admin@test.local',lines:[{sku:'A2',name:'Case',qty:50,price:100}]}},
 orders:{o1:{status:'delivered',createdAt:{seconds:Math.floor(NOW/1000)-600,nanoseconds:0},total:1500,fee:0,items:[{id:'A1',title:'Charger',qty:1,price:1500}]}},
 tickets:{K1:tk('RD-001','t1','Karim',0,3000),K2:tk('RD-002','t1','Karim',1,4000),K3:tk('RD-003','t1','Karim',1,4000),K4:tk('RD-004','t2','Yacine',3,9000),K5:tk('RD-005','t2','Yacine',2,6000)}};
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
const ST=/\/pages\/finance\/statistics\.html/;
(async()=>{const b=await chromium.launch();const ctx=await context(b,'u-admin','admin',SEED);const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(BASE+'app.html#statistics.html');let f=await frameOf(page,ST,'#stb button');await page.waitForTimeout(900);
 check(await f.evaluate(()=>[...document.querySelectorAll('#stb button')].map(b=>b.textContent).join('|'))==='📊 Overview|🛒 Sales by type|🔧 Repairs & technicians','statistics has three sub-pages: Overview, Sales by type, Repairs & technicians');
 // Sales by type
 await f.click('#stb [data-t=sales]');await page.waitForTimeout(400);
 const sc=await f.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#scc [data-ty]')].map(x=>[x.dataset.ty,x.innerText])));
 const has=(t,re)=>re.test((sc[t]||'').replace(/[\s,.  ]/g,''));
 check(has('retail',/2000/)&&has('whole',/5000/)&&has('online',/1500/),'Sales by type: retail 2 000, wholesale 5 000, online 1 500 shown separately');
 check(/Charger/.test(sc.retail)&&/Case/.test(sc.whole)&&/Sara/.test(sc.retail),'each type shows its top products and best seller');
 check(await f.evaluate(()=>document.querySelector('#s-ov').offsetParent===null&&document.querySelector('#rpc').offsetParent===null),'only the chosen sub-page is visible');
 // Repairs & technicians
 await f.click('#stb [data-t=rep]');await page.waitForTimeout(400);
 const rows=await f.evaluate(()=>[...document.querySelectorAll('#rpt tbody tr')].map(r=>[...r.cells].map(c=>c.textContent.trim())));
 const ka=rows.find(r=>r[0]==='Karim'),ya=rows.find(r=>r[0]==='Yacine');
 check(ka&&ka.slice(1,6).join(',')==='1,2,0,0,3'&&ya&&ya.slice(1,6).join(',')==='0,0,1,1,2','each technician: repairs per level L0–L3 and total (Karim 1/2/0/0 = 3, Yacine 0/0/1/1 = 2)');
 const bo=s=>s.replace(/[^\d]/g,'').replace(/00$/,'');
 check(ka&&bo(ka[8])==='500'&&ya&&bo(ya[8])==='1100','bonus uses the level amounts and the technician’s own amount (Karim 500, Yacine 300 + 800 = 1 100)');
 await f.evaluate(()=>document.querySelector('#rpt tbody tr[data-w="t2"]').click());await page.waitForTimeout(200);
 check(await f.evaluate(()=>!document.getElementById('rpd').hidden&&/RD-004/.test(document.getElementById('rpdl').innerText)&&/RD-005/.test(document.getElementById('rpdl').innerText)&&!/RD-001/.test(document.getElementById('rpdl').innerText)),'clicking a technician lists his repairs');
 await f.click('#bnc summary');await f.fill('#bnr [data-r="0"]','150');await f.click('#bns');await page.waitForTimeout(500);
 check(await f.evaluate(()=>window.__DB.settings.bonus.rates[0]===150),'the admin sets the bonus per level here (L0 = 150)');
 const ka2=await f.evaluate(()=>[...document.querySelector('#rpt tbody tr[data-w="t1"]').cells].map(c=>c.textContent));check(bo(ka2[8])==='550','…and the bonus is recalculated at once (Karim 550)');
 // month filter applies to the repairs sub-page
 await f.fill('#fm','2020-01');await f.dispatchEvent('#fm','change');await page.waitForTimeout(400);
 check(await f.evaluate(()=>/No delivered repairs/.test(document.querySelector('#rpt tbody').innerText)),'choosing another month updates the repairs sub-page');
 await page.screenshot({path:path.join(OUT,'stats-repairs.png')});
 // a sales login (given Statistics) does not get the repairs sub-page
 const S2=JSON.parse(JSON.stringify(SEED));S2.settings.access={pages:{'statistics.html':['sales','manager','admin']}};
 const c2=await context(b,'u-sales','sales',S2);const p2=await c2.newPage();p2.on('pageerror',e=>errs.push(e.message));await p2.goto(BASE+'app.html#statistics.html%23rep');const f2=await frameOf(p2,ST,'#stb button');await p2.waitForTimeout(900);
 check(await f2.evaluate(()=>!document.querySelector('#stb [data-t=rep]')&&!document.getElementById('rpc')&&document.body.dataset.st==='ov'),'a sales login sees Overview and Sales by type only (no repair profit)');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
