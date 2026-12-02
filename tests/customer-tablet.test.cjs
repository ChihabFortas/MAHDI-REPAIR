// Run: node tests/customer-tablet.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test of the customer tablet: the desk asks, the customer enters the lock code / rates the repair on the tablet.
// The app files are served from the project folder through Playwright routing; Firebase is replaced by an in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const authFor=uid=>`const U={uid:'${uid}',email:'${uid}@test.local',emailVerified:true};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const d=s=>({seconds:Math.floor(new Date(s).getTime()/1000),nanoseconds:0});
const SEED={users:{'u-rec':{role:'reception',active:true,name:'Reception'},'u-tab':{role:'tablet',active:true,name:'Counter tablet'}},technicians:{},settings:{repairs:{signature:true}},
 tickets:{'RD-HAND01':{code:'RD-HAND01',firstName:'Karim',lastName:'',phone:'0555111222',model:'iPhone 11',problem:'Screen',status:'ready',price:4500,receivedDate:'2026-11-28',createdAt:d('2026-11-28T10:00:00'),history:[]}},tracking:{'RD-HAND01':{code:'RD-HAND01',status:'ready'}}};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1180,height:820},deviceScaleFactor:2});
 await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}if(!window.__DB)window.__DB=JSON.parse(s)},JSON.stringify(SEED));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());let fu='';try{fu=r.request().frame().url()}catch(_){}
  if(u.host==='cdnjs.cloudflare.com'&&/qrcode/.test(u.pathname))return r.fulfill({contentType:'text/javascript',body:'window.qrcode=function(){let d="";return {addData:x=>{d=x},make:()=>{},createSvgTag:()=>`<svg data-qr="${d.replace(/"/g,"")}" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>`}}'});
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',headers:{'cache-control':'no-store'},body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?authFor(/tablet\.html/.test(fu)||/as=tablet/.test(fu)?'u-tab':'u-rec'):fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
  return r.abort()});
 const errs=[];
 // ---- the tablet ----
 const T=await ctx.newPage();T.on('pageerror',e=>errs.push('tablet: '+e.message));T.on('dialog',x=>x.dismiss());
 await T.goto(BASE+'pages/repairs/tablet.html');await T.waitForSelector('#v-idle.on',{timeout:15000});await T.waitForTimeout(600);
 check(await T.$eval('#q svg',e=>/attend\.html\?k=/.test(e.dataset.qr)),'idle: the tablet shows the staff clock-in QR');
 check(await T.evaluate(()=>!!(window.__DB.attendanceKiosk&&window.__DB.attendanceKiosk.current&&window.__DB.attendanceKiosk.current.token)),'idle: the clock-in code is published (tablet login can do it)');
 await T.screenshot({path:path.join(OUT,'14-tablet-idle.png')});
 // ---- the reception desk ----
 const R=await ctx.newPage();R.on('pageerror',e=>errs.push('desk: '+e.message));R.on('dialog',x=>x.dismiss());
 await R.goto(BASE+'app.html#reception.html');let f;for(let i=0;i<60&&!f;i++){f=R.frames().find(x=>/\/pages\/repairs\/reception\.html/.test(x.url()));if(f&&!(await f.$('#nw').catch(()=>null)))f=null;if(!f)await R.waitForTimeout(250)}
 if(!f)throw new Error('reception did not load '+errs.join(' | '));
 // the tablet says "I'm here" every 30 s; send one now that the desk is open (the real database keeps the last one)
 await T.evaluate(async()=>{const m=await import('../../js/screen.js?v=72');await m.heartbeat()});
 await f.evaluate(()=>document.getElementById('nw').click());await f.fill('#ffn','Sara');await f.fill('#fph','0550123456');await f.fill('#fmodel','Galaxy A52');
 check(!!(await f.waitForSelector('#tabAsk:not([hidden])',{timeout:5000}).catch(()=>null)),'new ticket: "Let the customer enter it on the tablet" shows (tablet connected)');
 await f.click('#tabBtn');check((await f.textContent('#tabSt')).includes('Waiting'),'desk waits for the customer');
 // ---- the customer draws the pattern on the tablet ----
 await T.waitForSelector('#v-lock.on',{timeout:5000});check((await T.textContent('#lkH')).includes('Sara')&&(await T.textContent('#lkH')).includes('Galaxy A52'),'tablet asks Sara for the unlock code of her Galaxy A52');
 await T.waitForTimeout(500);const C=await T.$$eval('#lk .lk-pad circle.d',cs=>cs.map(c=>{const r=c.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})),P=i=>C[i];
 await T.mouse.move(...P(2));await T.mouse.down();for(const [a,c] of [[2,6],[6,8]])for(let k=1;k<=12;k++){const [x1,y1]=P(a),[x2,y2]=P(c);await T.mouse.move(x1+(x2-x1)*k/12,y1+(y2-y1)*k/12)}await T.mouse.up();
 await T.screenshot({path:path.join(OUT,'15-tablet-pattern.png')});
 await T.click('#lkOk');await T.waitForSelector('#v-done.on',{timeout:3000});check(true,'customer confirms → thank-you screen');
 await f.waitForFunction(()=>document.getElementById('tabSt').textContent.includes('Received'),null,{timeout:5000}).catch(()=>{});
 check((await f.textContent('#tabSt')).includes('Received')&&(await f.textContent('#flock .lk-h')).includes('3 → 5 → 7 → 8 → 9'),'desk receives the pattern into the ticket form (3 → 5 → 7 → 8 → 9)');
 await f.fill('#fprob','Screen');await f.press('#fprob','Enter');const before=await f.evaluate(()=>Object.keys(window.__DB.tickets));await f.click('#sv');await R.waitForTimeout(900);
 const tk=await f.evaluate(b=>{const k=Object.keys(window.__DB.tickets).find(x=>!b.includes(x));return window.__DB.tickets[k]},before);
 check(tk&&tk.lock&&tk.lock.type==='pattern'&&tk.lock.value==='2-4-6-7-8','saved ticket keeps the pattern from the tablet');
 check(!/collection\(db,'tickets'|doc\(db,'tickets'/.test(fs.readFileSync(path.join(ROOT,'pages/repairs/tablet.html'),'utf8')+fs.readFileSync(path.join(ROOT,'js/screen.js'),'utf8')),'the tablet never reads tickets (only name and model are sent)');
 // ---- PIN on the tablet ----
 await f.evaluate(()=>document.getElementById('nw').click());await f.fill('#ffn','Omar');await f.click('#tabBtn');await T.waitForSelector('#v-lock.on',{timeout:5000});
 await T.click('#lt [data-k="pin"]');await T.fill('#lk .lk-i','4321');await T.click('#lkOk');
 await f.waitForFunction(()=>document.getElementById('tabSt').textContent.includes('Received'),null,{timeout:5000}).catch(()=>{});
 check(await f.$eval('#flock .lk-t',e=>e.value)==='pin'&&(await f.inputValue('#flock .lk-i'))==='4321','PIN typed on the tablet arrives in the form');
 await f.evaluate(()=>document.getElementById('dlg').close());
 // ---- the customer signs the drop-off conditions on the tablet ----
 await f.evaluate(()=>document.getElementById('nw').click());await f.fill('#ffn','Rania');await f.fill('#fph','0550777888');await f.fill('#fmodel','iPhone 12');
 check(!!(await f.waitForSelector('#sigAsk:not([hidden])',{timeout:5000}).catch(()=>null)),'new ticket: "Customer signs the conditions on the tablet" shows');
 await f.click('#sigBtn');await T.waitForSelector('#v-sign.on',{timeout:5000});
 check((await T.textContent('#sgH')).includes('Rania')&&(await T.$$eval('#sgT li',l=>l.length))===4,'tablet shows the 4 drop-off conditions to Rania');
 await T.click('#sgOk');await T.waitForTimeout(200);check(await T.isVisible('#v-sign.on'),'signing with an empty box is refused');
 {const ok=await T.$('dialog.appdlg[open] button');if(ok)await ok.click()}/* close the "please sign" message */
 const cv=await (await T.$('#sg')).boundingBox();await T.mouse.move(cv.x+40,cv.y+cv.height*.6);await T.mouse.down();for(let k=1;k<=20;k++)await T.mouse.move(cv.x+40+k*12,cv.y+cv.height*(.6-.3*Math.sin(k/3)));await T.mouse.up();
 await T.screenshot({path:path.join(OUT,'22-tablet-signature.png')});
 await T.click('#sgOk');await T.waitForSelector('#v-done.on',{timeout:3000});
 await f.waitForFunction(()=>document.getElementById('sigSt').textContent.includes('Signed'),null,{timeout:5000}).catch(()=>{});
 check((await f.textContent('#sigSt')).includes('Signed')&&!!(await f.$('#sigSt img')),'desk shows "✓ Signed" with the signature');
 await f.fill('#fprob','Battery');await f.press('#fprob','Enter');const b2=await f.evaluate(()=>Object.keys(window.__DB.tickets));await f.click('#sv');await R.waitForTimeout(900);
 const sk=await f.evaluate(b=>{const k=Object.keys(window.__DB.tickets).find(x=>!b.includes(x));return window.__DB.tickets[k]},b2);
 check(sk&&sk.signature&&/^data:image\/png;base64,/.test(sk.signature.img)&&sk.signature.img.length<60000,'the signature is saved on the ticket (small PNG, '+(sk&&sk.signature?Math.round(sk.signature.img.length/1024):0)+' KB)');
 // ---- rating after hand over (same request the Hand over page sends) ----
 await f.evaluate(async()=>{const m=await import('../../js/screen.js?v=72');await m.ask('rating',{code:'RD-HAND01',name:'Karim',model:'iPhone 11'})});
 await T.waitForSelector('#v-rating.on',{timeout:5000});await T.click('#lg [data-l="ar"]');check((await T.textContent('#rtH')).includes('Karim')&&(await T.evaluate(()=>document.documentElement.dir))==='rtl','rating screen for Karim, switchable to Arabic');
 await T.click('#st [data-s="4"]');await T.fill('#cm','خدمة سريعة');await T.screenshot({path:path.join(OUT,'16-tablet-rating.png')});await T.click('#rtOk');await T.waitForTimeout(500);
 const fb=await f.evaluate(()=>window.__DB.feedback&&window.__DB.feedback['RD-HAND01']);
 check(fb&&fb.rating===4&&fb.comment==='خدمة سريعة','rating 4★ + comment saved as the repair review (CRM)');
 // ---- a tablet login cannot open other pages (own browser session, signed in as the tablet) ----
 const ctx2=await b.newContext({viewport:{width:1180,height:820}});await ctx2.addInitScript(x=>{if(!window.__DB)window.__DB=JSON.parse(x)},JSON.stringify(SEED));
 await ctx2.route('**/*',async r=>{const u=new URL(r.request().url());if(u.host==='www.gstatic.com'){const f2=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f2==='firebase-app.js'?'export const initializeApp=()=>({});':f2==='firebase-auth.js'?authFor('u-tab'):fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}return r.abort()});
 const T2=await ctx2.newPage();await T2.goto(BASE+'app.html#reception.html');await T2.waitForURL(/tablet\.html/,{timeout:8000}).catch(()=>{});
 check(/pages\/repairs\/tablet\.html/.test(T2.url()),'a tablet login opening the app is sent back to the customer screen');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
