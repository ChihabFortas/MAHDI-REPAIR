// Run: node tests/warranty-links.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test: Settings → Warranty & receipt (conditions, footer, signature switch, deposit register),
// Quick estimate → the Reception "New ticket" form, repair profit for managers/admins only,
// purchase invoices ↔ receiving notes. Firebase is replaced by the in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Admin'},'u-sales':{role:'sales',active:true,name:'Sales'}},technicians:{},
 registers:{r1:{name:'Caisse',type:'cash',isDefault:true}},suppliers:{s1:{name:'TechParts',phone:'0550000000'}},
 settings:{access:{pages:{'statistics.html':['sales','manager','admin']}},features:{purchaseInvoices:true}},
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
 // ---- Settings → Warranty & receipt ----
 await page.goto(BASE+'app.html#settings.html%23repairs');let st=await frameOf(page,/\/pages\/admin\/settings\.html/,'#w_d');await page.waitForTimeout(600);
 check((await st.inputValue('#w_d'))==='30'&&(await st.$$('#w_l [data-rm]')).length===4,'Warranty card: 30 days and 4 default conditions (opened elsewhere, liquid, cracked screen, drop)');
 check(!(await st.isChecked('#w_s')),'customer signature is off by default');
 await st.fill('#w_d','45');await st.click('#w_l [data-rm="3"]');await st.fill('#w_n','Liquid damage / dégât des eaux');await st.press('#w_n','Enter');
 await st.fill('#w_f','Appareil non récupéré après 90 jours = abandonné.');await st.check('#w_s');
 await st.click('#w_rc');await page.waitForTimeout(500);
 const sel=await st.$eval('#w_r',e=>e.options[e.selectedIndex].text);check(/Deposits|Acomptes|العربون/.test(sel),'“Create a Deposits register” creates it and selects it');
 await st.locator('#wrc').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(OUT,'23-warranty-settings.png')});
 await st.click('#w_sv');await page.waitForTimeout(400);
 let db=await st.evaluate(()=>window.__DB);const rc=(db.settings||{}).repairs||{},depR=Object.entries(db.registers).find(([k,v])=>v.name!=='Caisse');
 check(rc.warrantyDays===45&&rc.conditions.length===4&&rc.conditions[3].startsWith('Liquid')&&rc.footer.includes('90')&&rc.signature===true,'saved: 45 days, 4 conditions (one removed, one added), footer text, signature on');
 check(depR&&rc.depositRegister===depR[0]&&depR[1].type==='cash'&&!depR[1].bossOnly,'saved: deposits go to the new “Deposits” cash register');
 // ---- Quick estimate → Reception "New ticket" ----
 await page.goto(BASE+'app.html?q=1#quotes.html');const q=await frameOf(page,/\/pages\/repairs\/quotes\.html/,'#mq');await page.waitForTimeout(400);
 check(!(await q.$('#cd')),'Quick estimate has no ticket form of its own anymore');
 await q.fill('#mq','Galaxy A52');await q.click('#ok');await q.selectOption('#sv',{index:0});await q.fill('#sp','2500');await q.click('#as');
 const svc=await q.$eval('#sv',e=>e.options[0].value);
 await q.click('#sb');const rcp=await frameOf(page,/\/pages\/repairs\/reception\.html/,'#dlg[open]');await page.waitForTimeout(400);
 check(await rcp.$eval('#fq',e=>!e.hidden&&/2[\s,. ]?500/.test(e.textContent)),'“Customer agrees” opens the Reception desk New ticket form with the estimate shown');
 check((await rcp.inputValue('[name=model]'))==='Galaxy A52'&&(await rcp.inputValue('[name=price]'))==='2500','model and price are filled from the estimate');
 check((await rcp.inputValue('#fwar'))==='45','warranty comes from Settings (45 days)');
 await page.screenshot({path:path.join(OUT,'24-estimate-to-ticket.png')});
 await rcp.fill('#ffn','Sofiane');await rcp.fill('#fph','0551231234');await rcp.fill('#fdep','500');
 const before=Object.keys(db.tickets||{});await rcp.click('#sp');await page.waitForTimeout(1200);
 db=await rcp.evaluate(()=>window.__DB);const code=Object.keys(db.tickets).find(k=>!before.includes(k)),t=db.tickets[code]||{};
 check(t.fromQuote&&t.services&&t.services[0].name===svc&&t.services[0].price===2500&&t.price===2500&&t.status==='received','saved ticket keeps the estimate (service, price) and starts at Received');
 check(db.cashEntries&&db.cashEntries['DEPOSIT_'+code]&&db.cashEntries['DEPOSIT_'+code].registerId===depR[0],'deposit written to the Deposits register chosen in Settings');
 const pr=await page.evaluate(()=>(window.__PRINTS||[]).join(''));
 check(pr.includes('الضمان لا يشمل')&&pr.includes('Liquid damage')&&pr.includes('45 يوم')&&pr.includes('90 jours'),'receipt prints the warranty, the conditions it does not cover and the footer text');
 check(/2026|Deposits today|Acomptes du jour|عربون اليوم/.test(await rcp.textContent('#dpt'))&&(await rcp.textContent('#dpt')).includes(code),'Reception shows today’s deposits');
 // ---- receiving notes ↔ purchase invoices ----
 await page.goto(BASE+'app.html?r=1#receiving.html');const rv=await frameOf(page,/\/pages\/purchases\/receiving\.html/,'#mt');await page.waitForTimeout(500);
 await rv.evaluate(()=>{const p=document.getElementById('pe');p.value='all';p.dispatchEvent(new Event('change'))}).catch(()=>{});await rv.evaluate(()=>{const a=document.getElementById('df'),b=document.getElementById('dt2');a.value='';b.value='';a.dispatchEvent(new Event('change'))});await page.waitForTimeout(300);
 check(/FAC-2026-0001/.test(await rv.textContent('#mt'))&&!!(await rv.$('[data-ivn="BR-0001"]')),'Receiving notes: BR-0002 shows its purchase invoice, BR-0001 has “＋ Invoice”');
 await page.screenshot({path:path.join(OUT,'25-receiving-invoices.png')});
 await rv.click('[data-ivn="BR-0001"]');const iv=await frameOf(page,/\/pages\/sales\/invoices\.html/,'#ivd[open]');await page.waitForTimeout(400);
 check((await iv.inputValue('#src'))==='BR-0001'&&/3[\s,. ]?000/.test(await iv.textContent('#ivs')),'“＋ Invoice” opens a new purchase invoice filled from BR-0001 (lines, 3 000)');
 await iv.click('#isv');await page.waitForTimeout(600);
 db=await iv.evaluate(()=>window.__DB);const ni=Object.values(db.invoices).find(i=>i.refNo==='BR-0001');
 check(ni&&ni.kind==='purchase'&&ni.partyName==='TechParts'&&ni.total===3000,'saved purchase invoice is linked to the note');
 check(/Every receiving note|Chaque bon|كل وصل/.test(await iv.textContent('#rvw')),'Purchase invoices: no receiving note left without invoice');
 await iv.selectOption('#pf','all');await page.waitForTimeout(200);await page.screenshot({path:path.join(OUT,'26-purchase-invoices.png')});
 await iv.click('[data-rv="BR-0001"]');const rv2=await frameOf(page,/\/pages\/purchases\/receiving\.html/,'#mt');await page.waitForTimeout(500);
 check(/FAC-/.test(await rv2.$eval('#mt',e=>[...e.querySelectorAll('tr')].find(r=>r.textContent.includes('BR-0001'))?.textContent||'')),'back in Receiving notes, BR-0001 now shows its invoice number');
 // ---- repair profit: managers and admins only ----
 await page.goto(BASE+'app.html?s=2#statistics.html%23rep');const s1=await frameOf(page,/\/pages\/finance\/statistics\.html/,'#rpk');await page.waitForTimeout(500);
 check(await s1.$eval('#rpc',e=>!e.hidden),'admin sees Repair profit');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 const c2=await context(b,'u-sales','sales',SEED);const p2=await c2.newPage();await p2.goto(BASE+'app.html#statistics.html');const s2=await frameOf(p2,/\/pages\/finance\/statistics\.html/,'main');await p2.waitForTimeout(900);
 check(!(await s2.$('#rpc')),'a sales login given Statistics in Access rights does not see Repair profit');
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
