// Run: node tests/pme-import.test.cjs   (needs Playwright with Chromium)
// Browser test of System → Import from PME Pro with a small made-up file: counts, review list, deleting the test data,
// prices and balances as in PME Pro, re-import without duplicates, admin only. No real shop data in the repository.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
// a tiny made-up file in the converter's format (no real shop data in the repository)
const FILE={format:'mahdi-repair/pme-import',version:1,createdAt:'2026-12-02T23:00:00',rules:{wholesale:'PV1',repair:'PV2',special:'(PV1+PV2)/2',retail:'PV1+600'},
 parts:[{id:'1000000000001',name:'LCD REDMI NOTE 9 (ORG)',model:'REDMI NOTE 9',type:'LCD',quality:'Original',qty:3,buy:2000,wholesale:3000,repair:4500,normal:3600,special:3750,minQty:1,brand:'',location:'A-1',aliases:['6900000000001'],pme:{pv3:3750}},
  {id:'1000000000002',name:'NAPE-CHARGE SAMSUNG A05S',model:'SAMSUNG A05S',type:'Charging port',quality:'Third party',qty:-1,buy:1300,wholesale:1000,repair:1800,normal:1600,special:1400,minQty:0,brand:'',location:'',aliases:[],pme:{pv3:1400}}],
 products:[{id:'1000000000003',name:'CHARGEUR HOCO 18W TYPE-C',model:'Accessory',type:'Accessory',qty:10,buy:400,wholesale:700,repair:900,normal:1300,special:800,minQty:0,brand:'HOCO',location:'',aliases:[]}],
 customers:[{id:'PME-C-000002',name:'BOUTIQUE TEST',phone:'0550000002',type:'w',segment:'wholesale',kind:'shop',status:'active',initial:500,pmeCode:'000002',pmeBalance:2500}],
 suppliers:[{id:'PME-F-000001',name:'FOURNISSEUR TEST',phone:'0660000001',initial:0,status:'active',currency:'DA',country:'Algeria',pmeCode:'000001',pmeBalance:4000}],
 registers:[{id:'PME-R-000001',name:'COFFRE TEST',type:'cash',initial:0,isDefault:false,bossOnly:true,defaultFor:[],pmeCode:'000001',pmeBalance:5000},
  {id:'PME-R-000002',name:'CCP TEST',type:'ccp',initial:0,isDefault:false,bossOnly:false,defaultFor:[],pmeCode:'000002',pmeBalance:0},
  {id:'PME-R-000003',name:'JOURNEE TEST',type:'cash',initial:0,isDefault:true,bossOnly:false,defaultFor:[],pmeCode:'000003',pmeBalance:4000}],
 deliveries:[{no:'PME-BL-000010',date:'2026-11-20',time:'10:00:00',customerId:'PME-C-000002',who:'BOUTIQUE TEST',subtotal:3000,discount:0,total:3000,paid:0,method:'Credit',seller:'ADMIN',status:'validated',source:'pme',pmeNo:'000010',lines:[{sku:'1000000000001',name:'LCD REDMI NOTE 9 (ORG)',qty:1,price:3000,cost:2000,col:'parts'}]},
  {no:'PME-BL-000011',date:'2026-11-21',time:'11:00:00',customerId:null,who:'Comptoir',subtotal:3600,discount:0,total:3600,paid:3600,method:'Cash',seller:'CASH',status:'validated',source:'pme',pmeNo:'000011',lines:[{sku:'1000000000001',name:'LCD REDMI NOTE 9 (ORG)',qty:1,price:3600,cost:2000,col:'parts'}]}],
 payments:[{id:'PME-P-1',customerId:'PME-C-000002',amount:1000,date:'2026-11-25',ref:'VRC1',note:'Payment (PME Pro)',mode:'Cash',by:'PME Pro'}],
 receivings:[{no:'PME-BR-000005',date:'2026-11-15',supplierId:'PME-F-000001',who:'FOURNISSEUR TEST',invoiceNo:'',subtotal:6000,total:6000,paid:2000,method:'Cash',source:'pme',pmeNo:'000005',lines:[{sku:'1000000000001',name:'LCD REDMI NOTE 9 (ORG)',qty:3,price:2000,col:'parts'}]}],
 supplierPayments:[{id:'rc_PME-BR-000005',supplierId:'PME-F-000001',supplierName:'FOURNISSEUR TEST',date:'2026-11-15',amount:2000,mode:'Cash',registerId:'PME-R-000001',ref:'PME-BR-000005',remark:'Receiving note',source:'RECEIVING'}],
 expenses:[{id:'PME-X-000001',no:'PME-EX-000001',date:'2026-11-22',time:'09:00:00',mode:'Cash',type:'TRANSPORT',subtype:'',category:'',supplier:'',designation:'YALIDINE',ht:900,tva:0,stamp:0,ttc:900,registerId:'PME-R-000003',adminOnly:false,obs:'',by:'PME Pro'}],
 losses:[{id:'PME-L-1',no:'PME-LS-000001',date:'2026-11-23',type:'CASSE',sku:'1000000000002',col:'parts',name:'NAPE-CHARGE SAMSUNG A05S',qty:1,unitCost:1300,total:1300,note:'',by:'PME Pro'}],
 cashEntries:[{id:'pme_1',registerId:'PME-R-000001',date:'2024-06-09',time:'08:00:00',kind:'in',amount:7000,source:'MANUAL',ref:'SOLDE-INITIAL',mode:'Cash',remark:'Opening balance',by:'PME Pro',byName:'ADMIN'},
  {id:'pme_2',registerId:'PME-R-000001',date:'2026-11-15',time:'10:00:00',kind:'out',amount:2000,source:'SUPPLIER',ref:'PME-BR-000005',mode:'Cash',remark:'',by:'PME Pro',byName:'ADMIN'},
  {id:'pme_3',registerId:'PME-R-000003',date:'2026-11-21',time:'11:00:00',kind:'in',amount:3600,source:'SALE',ref:'PME-BL-000011',mode:'Cash',remark:'',by:'PME Pro',byName:'CASH'},
  {id:'pme_4',registerId:'PME-R-000003',date:'2026-11-22',time:'09:00:00',kind:'out',amount:900,source:'EXPENSE',ref:'PME-EX-000001',mode:'Cash',remark:'',by:'PME Pro',byName:'ADMIN'},
  {id:'pme_5',registerId:'PME-R-000003',date:'2026-11-25',time:'12:00:00',kind:'in',amount:1300,source:'PAYMENT',ref:'VRC1',mode:'Cash',remark:'',by:'PME Pro',byName:'ADMIN'}],
 review:[{k:'pv3',sku:'1000000000001',name:'LCD REDMI NOTE 9 (ORG)',text:'PV3 in PME was 2500, now 3750 = (PV1 + PV2) / 2'},{k:'cost',sku:'1000000000002',name:'NAPE-CHARGE SAMSUNG A05S',text:'Wholesale 1000 is below the buy price 1300'},{k:'neg',sku:'1000000000002',name:'NAPE-CHARGE SAMSUNG A05S',text:'Negative stock in PME: -1'},{k:'nocost',sku:'X',name:'X',text:'No buy price'}]};
// test data that the first import replaces, and things it must keep
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Mahdi',email:'admin@test.local'}},technicians:{},settings:{features:{}},
 parts:{OLD1:{name:'Old test part',qty:5,buy:1,normal:2}},customers:{c1:{name:'Test client',type:'r'}},registers:{r1:{name:'Test register',type:'cash',isDefault:true}},
 cashEntries:{e1:{registerId:'r1',date:'2026-11-01',kind:'in',amount:99,source:'MANUAL',ref:'X'}},deliveries:{'BL-1':{no:'BL-1',date:'2026-11-01',total:10,paid:10,lines:[{sku:'OLD1',name:'Old',qty:1,price:10}]}},
 tickets:{T1:{code:'RD-0001',firstName:'Keep',model:'Keep me',status:'received',createdAt:{seconds:1764000000,nanoseconds:0},history:[]}}};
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
const PI=/\/pages\/admin\/pmeimport\.html/;
(async()=>{const b=await chromium.launch();const ctx=await context(b,'u-admin','admin',SEED);const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 const MENU=await (async()=>{await page.goto(BASE+'app.html#pmeimport.html');const f=await frameOf(page,PI,'#fi');return [f,await page.evaluate(()=>import('./js/common.js?v=72').then(m=>m.MENU.find(g=>g[0]==='System')[1].map(x=>x[1])))]})();
 let f=MENU[0];check(MENU[1].includes('Import from PME Pro'),'System menu has “Import from PME Pro” (admin only)');
 await f.setInputFiles('#fi',{name:'pme-import.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(FILE))});await page.waitForTimeout(300);
 const cn=await f.evaluate(()=>[...document.querySelectorAll('#cn label')].map(l=>l.innerText.replace(/\s+/g,' ').trim()));
 check(cn.some(x=>/Repair parts 2/.test(x))&&cn.some(x=>/Sales \(delivery notes\) 2/.test(x))&&cn.some(x=>/Register history 5/.test(x)),'the file is read: counts per kind of record ('+cn.slice(0,3).join(' · ')+'…)');
 const kp=await f.textContent('#kp');check(/2[,.\s ]?500/.test(kp)&&/4[,.\s ]?000/.test(kp)&&/COFFRE TEST/.test(kp),'summary shows customer debt, supplier debt and each register balance');
 const rv=await f.evaluate(()=>document.getElementById('rv').innerText);check(/PV3 corrected/.test(rv)&&/below cost/i.test(rv)&&/Negative stock/.test(rv),'“Check these products” lists the PV3 fixes, prices below cost and negative stock');
 // backup of the current data before importing
 const [dl]=await Promise.all([page.waitForEvent('download'),f.click('#bkd')]);const BKP=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
 check(BKP.format==='mahdi-repair/backup'&&BKP.collections.parts.OLD1&&BKP.collections.customers.c1&&BKP.collections.deliveries['BL-1']&&/mahdi-repair-backup-\d{8}-\d{4}\.json/.test(dl.suggestedFilename()),'“Download a backup now” saves the current data to a file ('+dl.suggestedFilename()+')');
 check(/Backup downloaded/.test(await f.textContent('#bkm')),'the page confirms the backup');
 // first import: delete the test data, keep tickets
 await f.check('#clr');await f.fill('#clrc','delete');await f.click('#go');await page.waitForTimeout(300);const dlg=await f.$('dialog.appdlg[open] button.p');if(dlg)await dlg.click();
 await f.waitForFunction(()=>/finished|Stopped/.test(document.getElementById('st').textContent),null,{timeout:20000});
 const st=await f.textContent('#st');let db=await f.evaluate(()=>window.__DB);await page.waitForTimeout(500);
 check(/✅ Import finished/.test(st),'import finished ('+st+')');
 check(!db.parts.OLD1&&!db.customers.c1&&!db.registers.r1&&!db.cashEntries.e1&&!(db.deliveries||{})['BL-1'],'the test data was deleted first');
 check(db.tickets&&db.tickets.T1,'repair tickets were kept');
 const p1=db.parts['1000000000001'];check(p1&&p1.wholesale===3000&&p1.repair===4500&&p1.normal===3600&&p1.special===3750&&p1.qty===3&&p1.type==='LCD'&&p1.mk&&p1.fixed>0&&(p1.aliases||[]).includes('6900000000001'),'repair part saved with wholesale (PV1), repair (PV2), retail (PV1 + 600), special, stock and extra barcode');
 check(db.products['1000000000003']&&db.products['1000000000003'].type==='Accessory','accessory saved in Accessories & products');
 check(db.deliveries['PME-BL-000010'].createdAt&&db.deliveries['PME-BL-000010'].lines.length===1&&db.receivings['PME-BR-000005'].total===6000,'sales and purchases saved with their lines and date');
 check(db.registers['PME-R-000001'].bossOnly===true&&db.registers['PME-R-000002'].type==='ccp'&&db.registers['PME-R-000003'].isDefault===true,'registers: COFFER is the locked safe, CCP is a postal account, JOURNÉE is the default');
 check(await f.evaluate(()=>localStorage.getItem('rd_pme_progress')===null),'nothing left to continue');
 // restore the backup: back to the data before the import
 await f.setInputFiles('#bkf',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(BKP))});await page.waitForTimeout(200);
 check(!(await f.$eval('#bkr',e=>e.hidden)),'choosing a backup file asks to confirm the restore');
 await f.fill('#bkc','restore');await f.click('#bkg');await f.waitForFunction(()=>/restored|Stopped/.test(document.getElementById('st').textContent),null,{timeout:20000});await page.waitForTimeout(500);
 let rb=await f.evaluate(()=>window.__DB);
 check(/✅ Backup restored/.test(await f.textContent('#st'))&&rb.parts.OLD1&&!rb.parts['1000000000001']&&rb.customers.c1&&!rb.customers['PME-C-000002']&&rb.registers.r1&&rb.cashEntries.e1&&rb.deliveries['BL-1']&&rb.deliveries['BL-1'].lines.length===1&&rb.tickets.T1,'restoring the backup puts the app back exactly as before the import (PME data gone, test data and tickets back)');
 // import again for the next checks
 await f.setInputFiles('#fi',{name:'pme-import.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(FILE))});await page.waitForTimeout(300);
 await f.check('#clr');await f.fill('#clrc','delete');await f.click('#go');await page.waitForTimeout(300);const dlg3=await f.$('dialog.appdlg[open] button.p');if(dlg3)await dlg3.click();
 await f.waitForFunction(()=>/Import finished|Stopped/.test(document.getElementById('st').textContent),null,{timeout:20000});await page.waitForTimeout(500);
 // the app shows PME's balances
 await page.goto(BASE+'app.html?x=1#treasury.html%23rg');let t=await frameOf(page,/\/pages\/finance\/treasury\.html/,'#rl tr');await page.waitForTimeout(700);
 const rl=await t.evaluate(()=>[...document.querySelectorAll('#rl tr')].map(r=>r.innerText.replace(/\s+/g,' ')));
 check(rl.some(r=>/COFFRE TEST/.test(r)&&/5[,.\s ]?000/.test(r))&&rl.some(r=>/JOURNEE TEST/.test(r)&&/4[,.\s ]?000/.test(r)),'Registers show the PME balances (COFFER 5 000, JOURNÉE 4 000)');
 await page.goto(BASE+'app.html?x=2#customers.html%23c:PME-C-000002');const cu=await frameOf(page,/\/pages\/sales\/customers\.html/,'body');await page.waitForTimeout(1200);
 const ctext=await cu.evaluate(()=>document.body.innerText);check(/BOUTIQUE TEST/.test(ctext)&&/2[,.\s ]?500/.test(ctext),'the customer owes 2 500, as in PME (opening 500 + sale 3 000 − payment 1 000)');
 await page.goto(BASE+'app.html?x=3#inventory.html%23cat');const iv=await frameOf(page,/\/pages\/stock\/inventory\.html/,'body');await page.waitForTimeout(1200);
 await iv.fill('#sq','REDMI');await iv.dispatchEvent('#sq','input');await page.waitForTimeout(600);const ivt=await iv.evaluate(()=>document.body.innerText);check(/LCD REDMI NOTE 9/.test(ivt),'the imported parts appear in Stock → Products');
 // second import (newer backup): updates, no duplicates, nothing deleted
 FILE.parts[0].qty=7;FILE.createdAt='2026-12-10T20:00:00';
 await page.goto(BASE+'app.html?x=4#pmeimport.html');f=await frameOf(page,PI,'#fi');await f.setInputFiles('#fi',{name:'pme-import.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(FILE))});await page.waitForTimeout(300);
 await f.click('#go');await page.waitForTimeout(300);const d2=await f.$('dialog.appdlg[open] button.p');if(d2)await d2.click();await f.waitForFunction(()=>/finished|Stopped/.test(document.getElementById('st').textContent),null,{timeout:20000});
 await page.waitForTimeout(500);db=await f.evaluate(()=>window.__DB);check(db.parts['1000000000001'].qty===7&&Object.keys(db.deliveries).length===2&&Object.keys(db.cashEntries).length===5&&db.tickets.T1,'importing a newer backup updates stock (3 → 7) without duplicating sales or cash entries');
 // a manager cannot use it
 const c2=await context(b,'u-admin','manager',{...SEED,users:{'u-admin':{role:'manager',active:true,name:'M'}}});const p2=await c2.newPage();await p2.goto(BASE+'app.html#pmeimport.html');await p2.waitForTimeout(2500);
 const mf=p2.frames().find(x=>PI.test(x.url()));check(!mf||!(await mf.$('#fi').then(e=>e&&e.isVisible()).catch(()=>false)),'a manager cannot open the import page');
 // the app uses the shop's special price rule everywhere: (wholesale + repair) / 2
 check(await page.evaluate(()=>import('./js/common.js?v=72').then(m=>m.specialOf(3000,4500)===3750)),'special price = (wholesale + repair) / 2 (3000 and 4500 → 3750)');
 const ap=await context(b,'u-admin','admin',SEED);const pp=await ap.newPage();await pp.goto(BASE+'app.html#inventory.html%23cat');const ivf=await frameOf(pp,/\/pages\/stock\/inventory\.html/,'#pf');await pp.waitForTimeout(800);
 const spv=await ivf.evaluate(()=>{const f=document.getElementById('pf');f.wholesale.value='1000';f.repair.value='2000';f.normal.value='1600';f.repair.dispatchEvent(new Event('input'));return document.getElementById('spv').value});
 check(spv==='1500.00','product form: wholesale 1000, repair 2000 → special '+spv+' (retail does not change it)');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
