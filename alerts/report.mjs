// Scheduled shop reports: daily (every day), weekly (on the chosen weekday, default Thursday) and monthly (last day of the month).
// Reads Firestore, builds each due report and sends it by email / WhatsApp / Telegram (channels from System → Alerts) and as a phone push to admins.
// Usage:  node alerts/report.mjs                         (real run, needs secrets; sends only what is due and not yet sent)
//         node alerts/report.mjs --force daily,weekly    (send these now, even if already sent)
//         node alerts/report.mjs --sample alerts/report-sample.json --dry   (test without Firebase / sending)
import fs from 'node:fs';
const args=process.argv.slice(2),dry=args.includes('--dry'),opt=k=>{const i=args.indexOf(k);return i>-1?args[i+1]:null};
const sampleFile=opt('--sample'),forceArg=opt('--force')||process.env.REPORT_FORCE||'',force=forceArg.trim()?forceArg.split(',').map(s=>s.trim()).filter(Boolean):null;
const src=fs.readFileSync(new URL('../js/reportlogic.js',import.meta.url),'utf8');
const {reportDate,duePeriods,buildReport,addDays,REPORT_DEFAULTS}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const env=process.env;let data,cfg,last={},db=null,admin=null,now=new Date();

if(sampleFile){const s=JSON.parse(fs.readFileSync(sampleFile,'utf8'));data=s.data;cfg=s.cfg||{};last=s.last||{};if(s.now)now=new Date(s.now)}
else{
 admin=(await import('firebase-admin')).default;admin.initializeApp({credential:admin.credential.cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT))});db=admin.firestore();
 const [a,l]=await Promise.all([db.doc('settings/alerts').get(),db.doc('settings/reportsLast').get()]);cfg=a.data()||{};last=l.data()||{};
}
const tz=cfg.timezone||'Africa/Algiers',rc={...REPORT_DEFAULTS,...(cfg.reports||{})},lang=cfg.lang||'en';
const D=env.REPORT_DATE||opt('--date')||reportDate(now,tz),due=duePeriods(D,rc,last,force);
console.log('Report date',D,'· due:',due.join(', ')||'nothing');
if(!due.length)process.exit(0);

if(!sampleFile){
 const tzOff=Math.round((new Date(now.toLocaleString('en-US',{timeZone:tz}))-new Date(now.toLocaleString('en-US',{timeZone:'UTC'})))/60000);
 const since=addDays(D.slice(0,8)+'01',-40),sinceTs=admin.firestore.Timestamp.fromMillis(Date.parse(since+'T00:00:00Z'));
 const get=async q=>(await q.get()).docs.map(d=>({...d.data(),id:d.id})),C=n=>db.collection(n),safe=p=>p.catch(e=>{console.warn('read failed:',e.message);return []});
 const [tickets,deliveries,returns,orders,cashEntries,registers,expenses,losses,payments,products,parts,users,logs,bonus]=await Promise.all([
  get(C('tickets')),get(C('deliveries').where('date','>=',since)),safe(get(C('returns'))),safe(get(C('orders').where('createdAt','>=',sinceTs))),get(C('cashEntries')),get(C('registers')),
  safe(get(C('expenses').where('date','>=',since))),safe(get(C('losses').where('date','>=',since))),safe(get(C('payments'))),get(C('products')),get(C('parts')),get(C('users')),
  safe(get(C('attendanceLogs').where('date','>=',since))),db.doc('settings/bonus').get().then(s=>s.data()||{})]);
 data={tzOff,tickets,deliveries,returns,orders,cashEntries,registers,expenses,losses,payments,products,parts,users,logs,bonus};
}

// ---- sending ----
async function send(rep){const out=[],jobs=[];
 if(cfg.email&&cfg.email.enabled&&cfg.email.to&&env.SMTP_HOST){const nm=(await import('nodemailer')).default,port=+env.SMTP_PORT||587,esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  jobs.push(['email',nm.createTransport({host:env.SMTP_HOST,port,secure:port===465,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS}}).sendMail({from:env.EMAIL_FROM||env.SMTP_USER,to:cfg.email.to,subject:rep.title.replace(/^📊 /,'Mahdi Repair · '),text:rep.text,
   html:`<pre dir="auto" style="font:14px/1.5 system-ui,Segoe UI,Arial,sans-serif;white-space:pre-wrap">${esc(rep.text)}</pre>`})])}
 if(cfg.whatsapp&&cfg.whatsapp.enabled&&cfg.whatsapp.phone&&env.CALLMEBOT_APIKEY){const txt=rep.text.length>1500?rep.text.slice(0,1450)+'\n…':rep.text;
  jobs.push(['whatsapp',fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(cfg.whatsapp.phone)}&text=${encodeURIComponent(txt)}&apikey=${encodeURIComponent(env.CALLMEBOT_APIKEY)}`).then(async x=>{if(!x.ok)throw new Error(await x.text())})])}
 if(cfg.telegram&&cfg.telegram.enabled&&cfg.telegram.chatId&&env.TELEGRAM_BOT_TOKEN)jobs.push(['telegram',fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:cfg.telegram.chatId,text:rep.text.slice(0,4000)})}).then(async x=>{if(!x.ok)throw new Error(await x.text())})]);
 if(rc.push!==false&&db){jobs.push(['push',(async()=>{const toks=(await db.collection('fcmTokens').get()).docs.map(d=>({id:d.id,...d.data()})).filter(t=>t.role==='admin');if(!toks.length)throw new Error('no admin phone registered');
  const r=await admin.messaging().sendEachForMulticast({tokens:toks.map(t=>t.id),notification:{title:rep.title,body:rep.short},data:{href:'manager.html'},android:{priority:'high',notification:{channelId:'default'}}});if(!r.successCount)throw new Error('0 delivered')})()])}
 for(const [n,p] of jobs){try{await p;out.push(n+': sent');console.log('✔',n,'sent')}catch(e){out.push(n+': FAILED '+String(e.message).slice(0,120));console.error('✘',n,e.message)}}
 if(!jobs.length)console.warn('No channel is enabled/configured (System → Alerts in the app, and the GitHub secrets).');
 return out}

let anyOk=false,anyJob=false;const done={...last};
for(const kind of due){const rep=buildReport(kind,D,data,lang);console.log('\n'+rep.text+'\n');
 if(dry){console.log(`[dry run — ${kind} not sent]`);continue}
 const out=await send(rep);if(out.length)anyJob=true;if(out.some(x=>x.endsWith('sent'))){anyOk=true;done[kind]=D}
 if(db)await db.collection('reportsLog').doc(`${kind}_${D}`).set({kind,date:D,at:new Date(),text:rep.text,channels:out}).catch(()=>{});
}
if(db&&!dry)await db.doc('settings/reportsLast').set(done).catch(e=>console.warn(e.message));
if(anyJob&&!anyOk)process.exit(1);
