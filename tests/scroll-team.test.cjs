// Run: node tests/scroll-team.test.cjs   (needs Playwright with Chromium)
// Browser test: closing a popup keeps the list where it was (even when the list re-renders with fresh data),
// and every Team menu entry opens its own Staff tab (Staff performance = analytics + printable report in one).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const auth=(uid,role)=>`const U={uid:'${uid}',email:'${role}@test.local',emailVerified:true,displayName:'${role}'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const T=[];for(let i=0;i<60;i++){const c='RD-T'+String(i).padStart(4,'0');T.push([c,{code:c,firstName:'Client'+i,lastName:'',phone:'05550000'+String(i).padStart(2,'0'),model:'Phone '+i,problem:'Screen',status:['received','diagnose','repair','ready'][i%4],price:1000,level:1,urgency:2,receivedDate:'2026-11-01',createdAt:{seconds:1764000000+i,nanoseconds:0},history:[],techId:'u-admin'}])}
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Admin'},'u-t':{role:'technician',active:true,name:'Tech'}},technicians:{'u-admin':{name:'Admin'}},tickets:Object.fromEntries(T)};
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
const y=f=>f.evaluate(()=>Math.round(scrollY));
async function midClick(page,f,sel){await f.evaluate(()=>scrollTo(0,document.scrollingElement.scrollHeight/2));await page.waitForTimeout(300);
 for(const e of await f.$$(sel)){const bb=await e.boundingBox();if(bb&&bb.y>200&&bb.y<800){const y0=await y(f);await e.click();await page.waitForTimeout(500);return y0}}throw new Error('nothing to click: '+sel)}
(async()=>{const b=await chromium.launch();const ctx=await context(b,'u-admin','admin',SEED);const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 // Technician board: open a ticket, change data while it is open, close with the ✕ button
 await page.goto(BASE+'app.html#technician.html%23my');let f=await frameOf(page,/\/pages\/repairs\/technician\.html/,'[data-r]');await page.waitForTimeout(800);
 let y0=await midClick(page,f,'[data-r]');check(await f.evaluate(()=>!!document.querySelector('dialog[open]')),'technician board: clicking a ticket in the middle of the list opens its popup (scrolled to '+y0+')');
 await f.evaluate(async()=>{const m=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');const {db}=await import('/js/common.js?v=72');await m.updateDoc(m.doc(db,'tickets','RD-T0001'),{problem:'Screen + battery'})});await page.waitForTimeout(400);
 await f.evaluate(()=>document.querySelector('dialog[open] .cx').click());await page.waitForTimeout(900);let y1=await y(f);
 check(y0>500&&Math.abs(y1-y0)<5,'technician board: after closing, the list stays where it was ('+y0+' → '+y1+'), even though the data refreshed');
 // Reception: a close handler that focuses the search box at the top
 await page.goto(BASE+'app.html?x=2#reception.html');f=await frameOf(page,/\/pages\/repairs\/reception\.html/,'#rows tr td');await f.click('[data-p="all"]');await f.waitForSelector('[data-e]');await page.waitForTimeout(800);
 y0=await midClick(page,f,'[data-e]');await f.evaluate(()=>{const d=document.querySelector('dialog[open]');d.close();document.getElementById('s').focus()});await page.waitForTimeout(900);y1=await y(f);
 check(y0>500&&Math.abs(y1-y0)<5,'reception: a close handler that focuses the search box no longer scrolls to the top ('+y0+' → '+y1+')');
 // After the user scrolls on purpose, nothing pulls the page back
 await page.mouse.move(700,500);await page.mouse.wheel(0,-400);await page.waitForTimeout(700);const y2=await y(f);check(y2<y1-100,'scrolling by hand after closing is not undone ('+y1+' → '+y2+')');
 // Menu: one entry per job
 const MENU=await page.evaluate(()=>import('./js/common.js?v=72').then(m=>m.MENU));const ent=MENU.flatMap(g=>g[1]);const names=ent.map(x=>x[1]),targets=ent.map(x=>x[2]);
 check(!names.includes('My stats')&&!names.includes('Live board')&&!names.includes('Staff reports')&&!targets.includes('board.html'),'menu: My stats, Live board and Staff reports are gone');
 const team=MENU.find(g=>g[0]==='Team')[1].filter(x=>x[2].startsWith('staffhr.html#'));check(names.includes('Staff performance'),'menu: Staff insights + Staff reports are one entry, Staff performance');
 const seen=[];for(const [,name,h] of team){await page.goto(BASE+'app.html?x='+Math.random()+'#'+encodeURIComponent(h));const s=await frameOf(page,/\/pages\/staff\/staffhr\.html/,'#tb button.on');await page.waitForTimeout(600);
  const vis=await s.evaluate(()=>[...document.querySelectorAll('section.pn')].filter(x=>!x.hidden).map(x=>x.id).join('+'));seen.push(vis);check(vis==='p-'+h.split('#')[1]||(h.endsWith('#stat')&&vis==='p-stat+p-rep'),'Team → '+name+' opens its own tab ('+vis+')')}
 check(new Set(seen).size===seen.length,'no two Team entries show the same screen');
 await page.goto(BASE+'app.html?x=9#staffhr.html%23rep');const s2=await frameOf(page,/\/pages\/staff\/staffhr\.html/,'#tb button.on');await page.waitForTimeout(600);
 check(await s2.evaluate(()=>!document.getElementById('p-stat').hidden&&!document.getElementById('p-rep').hidden&&!document.querySelector('#tb button[data-t="rep"]')),'old Staff reports links land on Staff performance (analytics with the printable report under it)');
 // Speed: only the last few pages stay open (each open page keeps its own database connection and live lists)
 await page.goto(BASE+'app.html?x=lru#pos.html%23pos');await frameOf(page,/\/pages\/sales\/pos\.html/,'body');
 for(const h of ['dashboard.html','reception.html','quotes.html','tasks.html','customers.html','inventory.html#cat','treasury.html#rg','statistics.html','crm.html','staffhr.html#time']){await page.evaluate(h=>window.postMessage({rdGo:h},location.origin),h);await page.waitForTimeout(350)}
 const fr=await page.evaluate(()=>[...document.querySelectorAll('#fm iframe')].map(f=>f.name.slice(3)));
 check(fr.length<=6&&fr.includes('pos.html')&&fr.includes('staffhr.html'),'after opening 11 pages only '+fr.length+' stay open ('+fr.join(', ')+'); the counter sale (POS) is kept');
 await page.evaluate(()=>window.postMessage({rdGo:'dashboard.html'},location.origin));const dsh=await frameOf(page,/\/pages\/repairs\/dashboard\.html/,'body');await page.waitForTimeout(400);check(await dsh.evaluate(()=>document.body.innerText.length>50),'a page that was closed opens again normally');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
