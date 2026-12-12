// Run: node tests/shop-reports.test.cjs   (needs Playwright with Chromium)
// Scheduled shop reports: the pure report logic (dates due, periods, figures) and System → Alerts → Scheduled reports
// (switches saved in settings/alerts.reports, live preview of the daily report).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const D=new Intl.DateTimeFormat('en-CA').format(new Date()),NOW=Date.now();
const tk=(c,who,name,l,price)=>({code:c,firstName:'C'+c,phone:'0555'+c.slice(-3),model:'Galaxy '+c,status:'returned',price,repairLevel:l,repairedBy:who,repairedByName:name,repairedAt:NOW-3600e3,handover:{at:NOW-1800e3,by:'admin@test.local'},items:[{sku:'P1',name:'LCD',qty:1,cost:1000,status:'used'}],history:[]});
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Mahdi',email:'admin@test.local'}},settings:{alerts:{lang:'en',email:{enabled:true,to:'owner@example.com'}},bonus:{rates:[0,100,200,400],overrides:{}}},
 registers:{r1:{name:'CAISSE JOURNALIÈRE',initial:1000}},cashEntries:{e1:{registerId:'r1',date:D,kind:'in',amount:2000,source:'SALE'},e2:{registerId:'r1',date:D,kind:'out',amount:500,source:'EXPENSE'}},
 deliveries:{d1:{no:'BL-1',date:D,total:2000,paid:2000,source:'pos',status:'validated',lines:[{qty:2,price:1000,cost:600}]}},
 tickets:{K1:tk('RD-001','t1','Karim',2,3000)}};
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
(async()=>{
 // 1) pure logic
 const L=await import('file://'+path.join(ROOT,'js/reportlogic.js'));
 check(L.reportDate(new Date('2026-12-10T20:00:00Z'))==='2026-12-10','21:00 run reports on the same day');
 check(L.reportDate(new Date('2026-12-11T09:35:00Z'))==='2026-12-10','a late run next morning still reports on the previous day');
 check(JSON.stringify(L.duePeriods('2026-12-10',{}))==='["daily","weekly"]','Thursday: daily + weekly due');
 check(JSON.stringify(L.duePeriods('2026-11-30',{}))==='["daily","monthly"]','last day of the month: daily + monthly due');
 check(JSON.stringify(L.duePeriods('2026-12-10',{},{daily:'2026-12-10',weekly:'2026-12-10'}))==='[]','a report already sent is not sent again');
 check(JSON.stringify(L.duePeriods('2026-12-10',{weekly:false}))==='["daily"]','weekly report can be switched off');
 const pr=L.periodRange('monthly','2026-03-31');check(pr.from==='2026-03-01'&&pr.prevTo==='2026-02-28','monthly period compares with the same days of last month');
 const sample=JSON.parse(fs.readFileSync(path.join(ROOT,'alerts/report-sample.json'),'utf8'));
 const r=L.buildReport('daily','2026-12-10',sample.data,'en');
 check(/Yacine: 1 handed over/.test(r.text)&&/bonus 200 DA/.test(r.text),'technician line with repairs, level and bonus');
 check(/Total sales: 16,500 DA/.test(r.text)&&/Net: 16,000 DA/.test(r.text),'sales total and net cash (transfers ignored)');
 check(/TEAM ATTENDANCE/.test(r.text)&&/Yacine: 1 day\(s\) · 9 h/.test(r.text),'team attendance hours');
 check(/التقرير الأسبوعي/.test(L.buildReport('weekly','2026-12-10',sample.data,'ar').text),'Arabic report');
 // 2) Alerts page
 const b=await chromium.launch();const ctx=await context(b,'u-admin','admin',SEED);const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(BASE+'app.html#alerts.html');const f=await frameOf(page,/\/pages\/admin\/alerts\.html/,'#rpD');await page.waitForTimeout(700);
 check(await f.$eval('#rpD',e=>e.checked)&&await f.$eval('#rpW',e=>e.checked)&&await f.$eval('#rpM',e=>e.checked),'daily, weekly, monthly on by default');
 check(await f.$eval('#rpWd',e=>e.value)==='4','weekly day defaults to Thursday');
 await f.click('#rpv');await f.waitForFunction(()=>/Daily report/.test(document.getElementById('rpvx').textContent),null,{timeout:8000}).catch(()=>{});
 const pv=await f.$eval('#rpvx',e=>e.textContent);
 check(/Karim: 1 handed over/.test(pv)&&/Total sales: 2,000 DA/.test(pv)&&/CAISSE JOURNALIÈRE 2,500 DA/.test(pv),'live preview of the daily report');
 await f.uncheck('#rpM');await f.click('#sv2');await page.waitForTimeout(500);
 const saved=await page.evaluate(()=>{const d=window.__DB;return d.settings&&d.settings.alerts});
 check(saved&&saved.reports&&saved.reports.monthly===false&&saved.reports.daily===true&&saved.email&&saved.email.to==='owner@example.com','switches saved without losing the channels');
 await page.screenshot({path:path.join(OUT,'shop-reports.png')});
 check(!errs.length,'no page errors '+errs.join(' | '));
 await b.close();console.log(failures?failures+' failure(s)':'All checks passed');process.exit(failures?1:0)})().catch(e=>{console.error(e);process.exit(1)});
