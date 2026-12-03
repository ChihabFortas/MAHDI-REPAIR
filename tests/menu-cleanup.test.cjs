// Run: node tests/menu-cleanup.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test of the menu clean-up: one door per job, role home, avatar preferences, switches, old links.
// The app files are served from the project folder through Playwright routing; Firebase is replaced by an in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const AUTH=`const U={uid:'u-admin',email:'admin@test.local',emailVerified:true,displayName:'Test admin'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Admin'}},products:{a1:{name:'Coque A12',qty:3}},parts:{p1:{name:'Écran A12',model:'A12',qty:4}},shopItems:{x:{title:'x'}}};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
const frameOf=async(page,re,sel='body')=>{for(let i=0;i<60;i++){const f=page.frames().find(x=>re.test(x.url()));if(f&&await f.$(sel).catch(()=>null))return f;await page.waitForTimeout(250)}return null};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}if(!window.__DB)window.__DB=JSON.parse(s)},JSON.stringify(SEED));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?AUTH+'export const createUserWithEmailAndPassword=async()=>({});export const sendPasswordResetEmail=async()=>{};':f==='firebase-functions.js'?'export const getFunctions=()=>({});export const httpsCallable=()=>async()=>({data:{}});':fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
  return r.abort()});
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(BASE+'app.html');
 check(!!(await frameOf(page,/\/pages\/finance\/manager\.html/,'main')),'an admin opens on Manager overview');
 const links=await page.$$eval('a[data-h]',a=>a.map(x=>x.dataset.h));const uniq=[...new Set(links)];
 const MENU=await page.evaluate(()=>import('./js/common.js?v=72').then(m=>m.MENU));
 const groups=MENU.map(g=>g[0]),targets=MENU.flatMap(g=>g[1].map(x=>x[2]));
 check(targets.length===new Set(targets).size,'every menu entry opens a different page ('+targets.length+' entries in '+groups.length+' groups: '+groups.join(', ')+')');
 const gone=['admin.html#us','admin.html#tl','admin.html#bn','kiosk.html','pos.html#acc','pos.html#cus','partseditor.html','marketing.html','techreport.html#x'];
 check(!targets.some(t=>gone.includes(t)),'removed from the menu: Users, Technician list, Repair bonuses, kiosk, Accessories, Customers & debts, Part editor, Marketing');
 check(targets.includes('settings.html')&&MENU.find(g=>g[0]==='System')[1][0][2]==='settings.html','Settings is back in the menu (System → Settings: look & feel, printers, language…)');
 check(['manager.html','crm.html','b2b.html','catalog.html','techreport.html'].every(t=>targets.includes(t))&&groups.includes('System')&&groups.includes('Team')&&groups.includes('Clients'),'added or regrouped: Manager overview, CRM in Reports, Wholesale access in Clients, Shop content, Pay & bonuses, System');
 const names=MENU.flatMap(g=>g[1].map(x=>x[1]));check(['Quick estimate','Parts to order','Products','Shop content'].every(n=>names.includes(n)),'clear names: Quick estimate, Parts to order, Products, Shop content');
 // avatar → my preferences
 await page.click('#av');check(!!(await frameOf(page,/\/pages\/admin\/settings\.html/,'main')),'clicking the avatar opens My preferences (colours, language)');
 // Products switch
 await page.goto(BASE+'app.html?p=1#'+encodeURIComponent('inventory.html#cat'));let f=await frameOf(page,/\/pages\/stock\/inventory\.html/,'.swb a');
 check(f&&(await f.$$eval('.swb a',a=>a.map(x=>x.textContent).join('|')))==='📱 Repair parts|🎧 Accessories','Products: Repair parts | Accessories switch');
 check(f&&!(await f.$$eval('#tabs button',b=>b.map(x=>x.dataset.t))).some(t=>['rc','dn','im'].includes(t)),'Inventory no longer repeats Receiving notes, Delivery notes, Import');
 await f.click('.swb a:not(.on)');check(!!(await frameOf(page,/\/pages\/sales\/pos\.html/,'#t-acc:not([hidden]) .swb a.on')),'the switch opens Accessories, with the same switch shown there');
 // old links
 for(const [from,re,label] of [['inventory.html#rc',/receiving\.html/,'Inventory → Receiving notes opens Receiving notes'],['inventory.html#dn',/delivery\.html/,'Inventory → Delivery notes opens Delivery notes'],['pos.html#cus',/customers\.html/,'POS → Customers & debts opens the Client database']]){
  await page.goto(BASE+'app.html?o='+Math.random()+'#'+encodeURIComponent(from));check(!!(await frameOf(page,new RegExp('/pages/.*'+re.source),'main')),'old link: '+label)}
 // Shop content switch
 await page.goto(BASE+'app.html?s=1#catalog.html');f=await frameOf(page,/\/pages\/stock\/catalog\.html/,'.swb a');check(f&&(await f.$$eval('.swb a',a=>a.length))===2,'Shop content: Guided builder | Editor switch');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
