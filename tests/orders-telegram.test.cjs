// Run: node tests/orders-telegram.test.cjs   (Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test of Online orders: separate Online shop / Telegram tabs, Telegram badge, ✈️ Telegram settings, processing a Telegram order.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const AUTH=`const U={uid:'u-admin',email:'admin@test.local',emailVerified:true,displayName:'Test admin'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
/* Cloud Functions called by the page: answered by the test */
const FUNCS=`export const getFunctions=()=>({});export const httpsCallable=(_f,name)=>async d=>{(window.__CALLS=window.__CALLS||[]).push([name,d]);
 if(name==='telegramPostNow')return {data:d.dry?{posted:0,left:41,items:[{id:'parts_A12',caption:'☀️ NOVA TELECOM ☀️\\n\\n🔻 ÉCRAN SAMSUNG A12 🔻\\n📱 A12 M12 F12 A13 5G A04S يمشي\\n💰 PRIX 1 650 DA\\n🟢 En stock'}]}:{posted:2,left:39,items:[{id:'a'},{id:'b'}]}};
 if(name==='telegramSetup')return {data:{bot:'MahdiGrosBot',channel:{title:'Mahdi Gros',admin:true}}};return {data:{}}};`;
const ts=s=>({seconds:Math.floor(new Date(s).getTime()/1000),nanoseconds:0});
const order=(code,channel,name,status,extra={})=>[code,{code,...(channel?{channel}:{}),customer:{name,phone:'0555123456',email:''},address:{wilaya:'Alger',city:'Bab Ezzouar',street:'Cité 5 Juillet'},delivery:'home',notes:'',items:[{id:'parts_A12',src:'parts',sid:'A12',title:'Écran Samsung A12',price:1650,qty:2}],subtotal:3300,fee:600,total:3900,status,payment:'cod',createdAt:ts('2026-11-29T10:00:00'),history:[{s:status,t:0}],...extra}];
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Test admin'}},
 orders:Object.fromEntries([order('MR-SHOP0001','','Walk-in buyer','new'),order('MR-SHOP0002','','Karim Haddad','confirmed'),order('TG-ABC123','telegram','Bitam Télécom','new',{tgUsername:'bitam_tel',tgChatId:777,b2bId:'u1',tier:'w'}),order('TG-DEF456','telegram','Nova Télécom','new',{tgChatId:888,b2bId:'u2',tier:'w'})]),
 shopItems:{parts_A12:{title:'Écran Samsung A12',price:2200,qty:10}},tierPrices:{'w__parts_A12':{tier:'w',sid:'parts_A12',price:1650}},b2b:{u1:{name:'Bitam Télécom',status:'approved',tier:'w',discount:0},u2:{name:'Nova',status:'approved',tier:'w',discount:0}},settings:{telegram:{botUsername:'MahdiGrosBot',detected:{id:'-1001234567890',title:'Mahdi Gros'}}},shopPublic:{config:{fee:600,pickup:true,currency:'DA',whatsapp:'0778080141'}}};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});
 await ctx.addInitScript(s=>{if(!window.__DB)window.__DB=JSON.parse(s)},JSON.stringify(SEED));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?AUTH:f==='firebase-functions.js'?FUNCS:fs.readFileSync(path.join(__dirname,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
  return r.abort()});
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(BASE+'app.html#orders.html');
 let f;for(let i=0;i<60&&!f;i++){f=page.frames().find(x=>/\/pages\/sales\/orders\.html/.test(x.url()));if(f&&!(await f.$('#chn button').catch(()=>null)))f=null;if(!f)await page.waitForTimeout(250)}
 if(!f)throw new Error('orders page did not load: '+errs.join(' | '));
 const DB=()=>f.evaluate(()=>window.__DB),codes=()=>f.$$eval('#ls .oc b:first-child',e=>e.map(x=>x.textContent).filter(t=>/^(MR|TG)-/.test(t)));
 const tabs=await f.$$eval('#chn button',e=>e.map(x=>x.textContent));
 check(tabs[0].includes('Online shop')&&tabs[0].includes('1')&&tabs[1].includes('Telegram')&&tabs[1].includes('2'),'tabs: 🌐 Online shop (1 new) · ✈️ Telegram (2 new) · All — '+tabs.join(' | '));
 check((await codes()).every(c=>c.startsWith('MR-')),'Online shop tab shows only shop orders');
 await f.click('#chn [data-ch="telegram"]');await page.waitForTimeout(200);
 const tg=await codes();check(tg.length===2&&tg.every(c=>c.startsWith('TG-')),'✈️ Telegram tab shows only Telegram orders ('+tg.join(', ')+')');
 check(await f.$eval('#ls',e=>e.textContent.includes('✈️ Telegram')&&e.textContent.includes('@bitam_tel')),'Telegram orders carry the ✈️ badge and the client\'s Telegram name');
 await page.waitForTimeout(400);check(!(await f.$eval('#ls',e=>e.textContent.includes('price now'))),'no false "price changed" warning: Telegram orders are checked against the wholesale price');
 await page.screenshot({path:path.join(OUT,'4-orders-telegram-tab.png')});
 await f.click('#ls [data-c="TG-ABC123"][data-a="confirm"]');await page.waitForTimeout(500);
 let db=await DB();check(db.orders['TG-ABC123'].status==='confirmed'&&db.orderTrack['TG-ABC123'].status==='confirmed','Confirm works like a shop order (the bot then messages the client)');
 await f.click('#tgb');await page.waitForTimeout(200);
 check(await f.isVisible('#tgdu'),'✈️ Telegram window offers the channel the bot found ("Mahdi Gros")');
 await f.click('#tgdu');check((await f.inputValue('[name=channelId]'))==='-1001234567890','Use this channel fills the private channel id');
 check((await f.inputValue('[name=template]')).includes('🔻 {TITLE} 🔻'),'default template follows your post style');
 await f.click('#tgpv');await page.waitForTimeout(400);
 check((await f.textContent('#tgo')).includes('ÉCRAN SAMSUNG A12'),'👁 Preview shows the next post');
 await page.screenshot({path:path.join(OUT,'5-telegram-settings.png')});
 await f.click('#tgsv');await page.waitForTimeout(300);db=await DB();
 check(db.settings.telegram.channelId==='-1001234567890'&&db.settings.telegram.perPost===2&&db.settings.telegram.hours.join()==='9,11,13,15,17','Save stores channel, 2 products per post, 9-11-13-15-17 h');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
