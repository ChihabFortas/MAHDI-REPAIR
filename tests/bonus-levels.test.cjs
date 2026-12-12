// Run: node tests/bonus-levels.test.cjs   (needs Playwright with Chromium)
// Browser test of the monthly technician bonus: the admin sets the bonus per level and which fault goes to which level
// (Team → Pay & bonuses), the level is set automatically on a new ticket, and Pay & bonuses adds the month's bonus to the base salary.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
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
const NOW=Date.now();
const tk=(c,who,name,l,extra={})=>({code:c,firstName:'C'+c,phone:'0555'+c.slice(-3),model:'Galaxy '+c,color:'',problem:'X',status:'returned',price:4000,level:l,repairLevel:l,repairedBy:who,repairedByName:name,repairedAt:NOW-3600e3,handover:{at:NOW-1800e3},history:[],...extra});
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Mahdi',email:'admin@test.local'},t1:{role:'technician',active:true,name:'Karim'},t2:{role:'technician',active:true,name:'Yacine'},t3:{role:'technician',active:true,name:'Saker'}},
 technicians:{t1:{name:'Karim',active:true},t2:{name:'Yacine',active:true},t3:{name:'Saker',active:true}},settings:{bonus:{rates:[100,200,300,500],overrides:{t2:[null,null,null,800]}}},
 staffProfiles:{p1:{uid:'t1',fullName:'Karim',payType:'monthly',salary:30000},p2:{uid:'t2',fullName:'Yacine',payType:'daily',salary:1500}},
 customers:{},
 tickets:{K1:tk('RD-001','t1','Karim',0),K2:tk('RD-002','t1','Karim',1),K3:tk('RD-003','t1','Karim',1),K4:tk('RD-004','t2','Yacine',3),K5:tk('RD-005','t2','Yacine',2),
  K6:tk('RD-006','t1','Karim',3,{isReturn:true,returnKind:'same'}),
  /* repaired but not handed over yet: no bonus this month */
  K7:tk('RD-007','t1','Karim',3,{status:'ready',handover:undefined}),
  /* handed over without the technician's "Repaired" button: no repairedBy / repairedAt, only the assigned technician */
  S1:tk('RD-011',undefined,undefined,1,{repairedAt:undefined,techId:'t3',techName:'Saker',history:[{s:'ready',t:NOW-7200e3},{s:'returned',t:NOW-3600e3}],handover:undefined}),
  S2:tk('RD-012',undefined,undefined,1,{repairedAt:undefined,techId:'t3',techName:'Saker',status:'returned',handover:{at:NOW-1800e3}}),
  S3:tk('RD-013',undefined,undefined,1,{repairedAt:undefined,techId:'t3',techName:'Saker',status:'ready',handover:undefined,history:[{s:'ready',t:NOW}]}),
  S4:tk('RD-014',undefined,undefined,1,{repairedAt:undefined,techId:'t3',techName:'Saker',status:'returned',noRepair:{at:NOW,reason:'high_price'},handover:{at:NOW}})}};
const TR=/\/pages\/finance\/techreport\.html/,RC=/\/pages\/repairs\/reception\.html/;
const num=s=>s.replace(/[^\d]/g,'').replace(/00$/,'');
(async()=>{const b=await chromium.launch();const ctx=await context(b,'u-admin','admin',SEED);const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 // ---- 1. Pay & bonuses: the month per technician ----
 await page.goto(BASE+'app.html#techreport.html');let f=await frameOf(page,TR,'#rows tr[data-k]');await page.waitForTimeout(700);
 const row=k=>f.evaluate(k=>[...document.querySelector(`#rows tr[data-k="${k}"]`).cells].map(c=>c.firstChild?c.firstChild.textContent.trim():''),k);
 let ka=await row('t1'),ya=await row('t2');
 check(ka.slice(1,6).join(',')==='1,2,0,0,3','Karim: repairs handed over this month per level L0–L3 (1/2/0/0 = 3); the warranty return and the device still waiting for pickup are not counted');
 check(num(ka[6])==='500'&&num(ka[7])==='30000'&&num(ka[8])==='30500','Karim: bonus 1×100 + 2×200 = 500, base salary 30 000, total pay 30 500');
 const sa=await row('t3');check(sa.slice(1,6).join(',')==='0,2,0,0,2'&&num(sa[6])==='400','Saker: handed-over repairs without the "Repaired" button count for the assigned technician (2 × 200 = 400); Ready but not handed over, and returned without repair, do not');
 check(num(ya[6])==='1100'&&ya[7]==='–','Yacine: 300 + his own L3 amount 800 = 1 100; daily pay is not added as a base salary');
 await f.evaluate(()=>document.querySelector('#rows tr[data-k="t1"]').click());await page.waitForTimeout(200);
 const det=await f.evaluate(()=>document.getElementById('dlv').innerText);
 check(/L1[^\n]*\t2\t[^\n]*200[^\n]*400/.test(det),'clicking a technician shows each level: repairs × bonus per repair = bonus');
 check(await f.evaluate(()=>/RD-006[^\n]*warranty/.test(document.getElementById('dl').innerText)),'the warranty return is listed with no bonus');
 await page.screenshot({path:path.join(OUT,'bonus-month.png')});
 // ---- 2. settings: bonus per level and levels by fault ----
 await f.click('#bnc summary');await page.waitForTimeout(200);
 const faults=await f.$$eval('#flt [data-fn]',l=>l.map(x=>x.value));
 check(faults.includes('Cracked screen')&&faults.includes('Water damage')&&faults.includes('CPU fault'),'the fault list starts with the shop’s faults ('+faults.length+')');
 await f.fill('#bnr [data-r="1"]','250');
 await f.click('#fla');await f.fill('#flt tbody tr:last-child [data-fn]','Battery drains fast');await f.selectOption('#flt tbody tr:last-child [data-fl]','0');
 await f.click('#bns');await page.waitForTimeout(500);let db=await f.evaluate(()=>window.__DB);
 check(db.settings.bonus.rates[1]===250,'the bonus per level is saved (L1 = 250)');
 const lv=db.settings.repairLevels;check(lv&&lv.faults.some(x=>x.name==='Battery drains fast'&&x.level===0)&&lv.faults.some(x=>x.name==='Water damage'&&x.level===3),'the levels by fault are saved (new: Battery drains fast → L0)');
 ka=await row('t1');check(num(ka[6])==='600','…and the bonus is recalculated at once (Karim 100 + 2×250 = 600)');
 await f.evaluate(()=>document.getElementById('bnc').scrollIntoView());await page.screenshot({path:path.join(OUT,'bonus-settings.png')});
 // ---- 3. reception: the level follows the problems ----
 await page.goto(BASE+'app.html?b=1#reception.html');f=await frameOf(page,RC,'#nw');await page.waitForTimeout(500);
 await f.evaluate(()=>document.getElementById('nw').click());await page.waitForTimeout(300);
 check(!(await f.$('#f select[name=level]')),'New ticket: the repair level is no longer chosen by hand');
 await f.fill('#ffn','Nadia');await f.fill('#fph','0790123456');await f.fill('#fmodel','Galaxy A12');
 await f.fill('#fprob','Cracked screen');await f.press('#fprob','Enter');await page.waitForTimeout(150);
 check(/L1/.test(await f.textContent('#flv'))&&/Cracked screen/.test(await f.textContent('#flv')),'Cracked screen → level L1, shown with the fault that set it');
 await f.fill('#fprob','Water damage');await f.press('#fprob','Enter');await page.waitForTimeout(150);
 check(/L3/.test(await f.textContent('#flv')),'adding Water damage → the highest level wins (L3)');
 await f.$eval('#flv',e=>e.scrollIntoView({block:'center'}));await page.screenshot({path:path.join(OUT,'bonus-reception-level.png')});
 const before=Object.keys((await f.evaluate(()=>window.__DB)).tickets);await f.click('#sv');await page.waitForTimeout(900);db=await f.evaluate(()=>window.__DB);
 const nk=Object.keys(db.tickets).find(k=>!before.includes(k)),nt=nk&&db.tickets[nk];
 check(nt&&nt.level===3&&(nt.levelBy||[]).includes('Water damage'),`the ticket is saved with level 3 (${nk})`);
 await f.evaluate(()=>document.getElementById('nw').click());await page.waitForTimeout(300);await f.fill('#fprob','Camera not working');await f.press('#fprob','Enter');await page.waitForTimeout(150);
 check(/L1/.test(await f.textContent('#flv'))&&/default level/i.test(await f.textContent('#flv')),'a problem not in the list takes the default level (L1)');
 check(!errs.length,'no page errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) failed`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(1)});
