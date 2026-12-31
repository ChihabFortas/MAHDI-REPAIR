// Run: node tests/ticket-period.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test: tickets load by period (open repairs always, handed-over ones by day or month); search, client history and links still find old tickets.
// The app files are served from the project folder through Playwright routing; Firebase is replaced by an in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const AUTH=`const U={uid:'u-admin',email:'admin@test.local',emailVerified:true,displayName:'Test admin'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const d=(s)=>({seconds:Math.floor(new Date(s).getTime()/1000),nanoseconds:0});
const T=(code,first,last,phone,model,problem,status,date,extra={})=>[code,{code,firstName:first,lastName:last,phone,model,color:'',problem,status,price:4500,level:1,urgency:2,receivedDate:date,estDelivery:'',techId:'',techName:'',history:[{s:status,t:0}],createdAt:d(date+'T10:00:00'),...extra}];
const pad=n=>String(n).padStart(2,'0'),ymd=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate()),NOW=new Date(),TD=ymd(NOW),OLD='2025-03-10',AT=s=>new Date(s+'T12:00:00').getTime();
const LM=ymd(new Date(NOW.getFullYear(),NOW.getMonth()-1,15));
const many=Array.from({length:300},(_,i)=>T('RD-OLD'+String(i).padStart(3,'0'),'Client'+i,'Ancien','07'+String(10000000+i),'Old phone','Screen','returned','2025-01-05',{handover:{at:AT('2025-01-09')}}));
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Test admin'}},technicians:{'t1':{name:'Yacine',active:true}},
 customers:{'C-KARIM':{name:'Karim Haddad',firstName:'Karim',lastName:'Haddad',phone:'0555123456',segment:'repair',type:'r',status:'active'}},
 trackingPhone:{'0555123456':{codes:['RD-KARIM3']}},
 tickets:Object.fromEntries([...many,
  T('RD-OPENOLD','Amina','Belkacem','0661234567','Redmi Note 10','Charging port','repair',OLD),
  T('RD-TODAY1','Yanis','Cherif','0770112233','Galaxy S21','Screen','received',TD),
  T('RD-DONETD','Sara','Mansouri','0550998877','Oppo A74','Camera','returned',OLD,{handover:{at:Date.now()}}),
  T('RD-PICK2','Nadia','Kaci','0561000002','Phone B','Screen','returned','2025-03-12',{estDelivery:'2025-05-01',handover:{at:AT('2025-04-02')}}),
  T('RD-PICK1','Omar','Kaci','0561000001','Phone A','Screen','returned','2025-03-01',{estDelivery:'2025-03-02',handover:{at:AT('2025-04-20')}}),
  T('RD-PICK3','Rym','Kaci','0561000003','Phone C','Screen','returned','2025-04-03',{history:[{s:'returned',t:AT('2025-04-10')}]}),
  T('RD-LASTM1','Walid','Ziani','0699887766','iPhone 12','Face ID','returned',LM,{handover:{at:AT(LM)}}),
  T('RD-KARIM1','Karim','Haddad','0555123456','Samsung A52','Screen','returned',OLD,{customerId:'C-KARIM',handover:{at:AT(OLD)}}),
  T('RD-KARIM2','Karim','Haddad','+213555123456','iPhone 11','Battery','returned',OLD,{handover:{at:AT(OLD)}}),
  T('RD-KARIM3','Karim','Haddad','0555-12-34-56','iPhone 8','Battery','returned',OLD,{handover:{at:AT(OLD)}})])};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
 await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}if(!window.__DB)window.__DB=JSON.parse(s)},JSON.stringify(SEED));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?AUTH:fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
  return r.abort()});
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(BASE+'app.html#reception.html');
 const fr=async()=>{for(let i=0;i<60;i++){const f=page.frames().find(f=>/\/pages\/repairs\/reception\.html/.test(f.url()));if(f&&await f.$('[data-bk]').catch(()=>null))return f;await page.waitForTimeout(250)}throw new Error('reception did not load; errors: '+errs.join(' | '))};
 let f=await fr();const wait=ms=>page.waitForTimeout(ms),rows=()=>f.textContent('#rows'),has=async(...c)=>{const x=await rows();return c.every(k=>x.includes(k))};
 await wait(800);
 const Q=[...await f.evaluate(()=>window.__QUERIES||[]),...await page.evaluate(()=>window.__QUERIES||[])];
 check(Q.some(q=>q.startsWith('tickets?'))&&!Q.includes('tickets'),'nothing downloads the whole ticket list when the app opens (reception and notifications)');
 check(!(await has('RD-OPENOLD')),'the list opens on the last 7 days only');
 check(/\(1\)/.test(await f.textContent('#oldo')),'the button above the statuses counts the older open repair');
 check(await f.evaluate(()=>document.getElementById('per').getBoundingClientRect().bottom<=document.getElementById('stats').getBoundingClientRect().top),'the date filter sits above the statuses');
 await page.screenshot({path:path.join(OUT,'ticket-period-top.png')});
 await f.click('#oldo');await wait(200);check(await has('RD-OPENOLD'),'one tap shows it');
 check(await has('RD-TODAY1','RD-DONETD'),'last 7 days: received today, and an old ticket handed over today');
 check(!(await has('RD-OLD0'))&&!(await has('RD-KARIM1'))&&!(await has('RD-LASTM1')),'older handed-over tickets are not loaded');
 await page.screenshot({path:path.join(OUT,'ticket-period.png')});
 await f.click('[data-p="last"]');await wait(300);check(await has('RD-LASTM1','RD-OPENOLD')&&!(await has('RD-DONETD')),'Last month: its tickets plus the open repairs');
 await f.click('[data-p="day"]');await f.fill('#perD',OLD);await f.dispatchEvent('#perD','change');await wait(300);check(await has('RD-KARIM1')&&!(await has('RD-DONETD'))&&!(await has('RD-LASTM1')),'Choose a day: picked up that day, not the one received that day and picked up later');
 await f.click('[data-p="mon"]');await f.fill('#perM','2025-01');await f.dispatchEvent('#perM','change');await wait(400);check((await f.$$('#rows tr')).length===100&&await f.isVisible('#pmore'),'Choose a month: a long list shows 100 rows, then “Show more”');
 await f.click('#pmore');await wait(200);check((await f.$$('#rows tr')).length>250,'Show more adds the next rows');
 await f.click('[data-p="today"]');await wait(300);check(await has('RD-TODAY1','RD-DONETD','RD-OPENOLD')&&!(await has('RD-LASTM1')),'Today');
 await f.click('[data-p="mon"]');await f.fill('#perM','2025-04');await f.dispatchEvent('#perM','change');await wait(300);
 const ord=await f.$$eval('#rows [data-bk]',e=>e.map(x=>x.dataset.bk).filter(c=>c.includes('PICK')).join());check(ord==='RD-PICK1,RD-PICK3,RD-PICK2','picked-up tickets are sorted by the real pickup moment, not the expected or received date ('+ord+')');
 check((await rows()).includes('2025-04-20 12:00'),'the list shows the pickup date and time');await f.click('[data-p="today"]');await wait(300);
 // ---- old tickets stay findable ----
 for(const [q,c] of [['walid','RD-LASTM1'],['0699887766','RD-LASTM1'],['+213 555 12 34 56','RD-KARIM2'],['rd-karim1','RD-KARIM1'],['Haddad','RD-KARIM3']]){await f.fill('#s',q);await wait(700);check(await has(c),'search “'+q+'” finds the old ticket '+c)}
 await f.fill('#s','iPhone 8');await wait(700);check(!(await has('RD-KARIM3')),'a model alone is not looked up on the server');
 await f.click('#pall');await wait(400);check(await has('RD-KARIM3'),'“Search all tickets” finds it');
 await f.fill('#s','');await page.reload();f=await fr();await wait(600);check(await f.$eval('#per .on',e=>e.dataset.p)==='today','next opening is back to the last period, not All');
 // ---- loyalty needs every past repair of the client ----
 await f.evaluate(()=>document.getElementById('nw').click());await f.fill('#fph','0555123456');await wait(500);
 const ck=(await f.textContent('#clk')).trim();check(/3 repair/.test(ck),'New ticket: the 3 old repairs of the client are counted, however the number was typed ('+ck+')');
 check(/20%/.test(await f.textContent('#loyb')),'the loyalty discount uses all of them (20%)');
 await f.evaluate(()=>document.getElementById('dlg').close());
 // ---- saving right after typing the phone still applies the discount ----
 await f.evaluate(()=>document.getElementById('nw').click());
 await f.evaluate(()=>{const F=document.getElementById('f');F.price.value='1000';F.firstName.value='Karim';F.phone.value='0555123456';F.phone.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('sv').click()});await wait(900);
 const nt=(await f.evaluate(()=>Object.values(window.__DB.tickets).filter(t=>t.firstName==='Karim'&&!/KARIM/.test(t.code))))[0];
 check(!!nt&&nt.price===800,'saved with the discount (1000 → '+(nt&&nt.price)+' DA)');
 // ---- return after repair, and a link to an old ticket ----
 await f.evaluate(()=>document.getElementById('rr').click());await f.fill('#rrq','walid');await wait(700);check((await f.textContent('#rrl')).includes('RD-LASTM1'),'Return after repair finds an old repair');
 await f.evaluate(()=>document.getElementById('rrd').close());
 await f.evaluate(()=>{location.hash='edit:RD-OLD007'});await wait(1200);check((await f.textContent('#ft')).includes('RD-OLD007'),'a link to an old ticket opens it');
 // ---- technician board opened by a manager: open repairs + history of one month ----
 await page.goto('about:blank');await page.goto(BASE+'app.html#technician.html');let g;for(let i=0;i<40&&!g;i++){g=page.frames().find(x=>/repairs\/technician\.html/.test(x.url()));if(g&&!(await g.$('#cols .tk').catch(()=>null)))g=null;if(!g)await wait(250)}if(!g)throw new Error('technician board did not load: '+errs.join(' | '));await wait(500);
 check((await g.textContent('#cols')).includes('RD-OPENOLD')&&!(await g.evaluate(()=>window.__QUERIES)).includes('tickets'),'technician board: old open repair shown, whole history not loaded');
 check(!(await g.textContent('#hl')).includes('RD-OLD007'),'its History starts on this month');
 await g.evaluate(()=>{const h=document.getElementById('hm');h.value='2025-01';h.dispatchEvent(new Event('change'))});await wait(400);check((await g.textContent('#hl')).includes('RD-OLD007'),'choosing a month in History loads it');
 check(errs.length===0,'no page errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?'\n'+failures+' check(s) failed':'\nAll ticket-period checks passed');process.exit(failures?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
