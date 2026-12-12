// Pure report logic for the scheduled shop reports (daily / weekly / monthly). No imports.
// Used by alerts/report.mjs (Node, GitHub Actions). Dates are local shop dates as 'YYYY-MM-DD'.
export const REPORT_DEFAULTS={daily:true,weekly:true,monthly:true,weekDay:4,push:true};
const ms=x=>!x?0:x.toMillis?x.toMillis():x.seconds!==undefined?x.seconds*1000:x._seconds!==undefined?x._seconds*1000:typeof x==='string'?Date.parse(x)||0:+x||0;
const num=v=>Number(v)||0,pad=n=>String(n).padStart(2,'0');
/* Who repaired a ticket and when. The technician board's "Repaired" button stamps repairedBy/repairedAt; a ticket moved
   to Ready another way (reception, repairs dashboard, status list) or handed over directly has no stamp, so it falls back to
   the assigned technician and the time it became Ready (else its handover). null = not repaired (or no technician). */
/* Bonus rule (SAM, 2026-12-12): a repair is paid to its technician only once the device is handed over to the customer,
   in the month of the handover. Technician = whoever repaired it (else the assigned one). null = not handed over yet,
   or returned without repair. */
export function handedRepair(t){if(!t||t.noRepair||t.status!=='returned')return null;const rt=(t.history||[]).filter(h=>h&&h.s==='returned').pop(),p=repairOf(t),
 at=ms(t.handover&&t.handover.at)||(rt&&ms(rt.t)),who=t.repairedBy||t.techId||'';
 return at&&who?{who,name:t.repairedByName||t.techName||who,at,repairedAt:p?p.at:0,level:Math.min(3,Math.max(0,Math.round(num(t.repairLevel??t.level))))}:null}
export function repairOf(t){if(!t||t.noRepair)return null;const H=t.history||[],rd=H.filter(h=>h&&h.s==='ready').pop(),rt=H.filter(h=>h&&h.s==='returned').pop();
 const at=ms(t.repairedAt)||(['ready','returned'].includes(t.status)?(rd&&ms(rd.t))||ms(t.handover&&t.handover.at)||(rt&&ms(rt.t)):0),who=t.repairedBy||t.techId||'';
 return at&&who?{who,name:t.repairedByName||t.techName||who,at,level:Math.min(3,Math.max(0,Math.round(num(t.repairLevel??t.level))))}:null}
const ymd=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());
export const addDays=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return ymd(d)};
const wdOf=s=>new Date(s+'T12:00:00Z').getUTCDay();
const money=n=>Math.round(num(n)).toLocaleString('en-US')+' DA';

// Which shop date does a run at `now` report on? A run at 18:00 or later reports on today;
// an earlier run (GitHub started it late, after midnight) reports on yesterday.
export function reportDate(now,tz='Africa/Algiers'){const d=new Date(now),loc=new Date(d.toLocaleString('en-US',{timeZone:tz})),today=new Intl.DateTimeFormat('en-CA',{timeZone:tz}).format(d);return loc.getHours()>=18?today:addDays(today,-1)}

// Which reports are due for date D (and not yet sent according to `last`).
export function duePeriods(D,cfgIn,last={},force=null){const c={...REPORT_DEFAULTS,...(cfgIn||{})},out=[];
 const want={daily:c.daily!==false,weekly:c.weekly!==false&&wdOf(D)===+c.weekDay,monthly:c.monthly!==false&&addDays(D,1).endsWith('-01')};
 for(const k of ['daily','weekly','monthly'])if(force?force.includes(k):(want[k]&&last[k]!==D))out.push(k);return out}

export function periodRange(kind,D){if(kind==='daily')return {from:D,to:D,prevFrom:addDays(D,-7),prevTo:addDays(D,-7)};
 if(kind==='weekly')return {from:addDays(D,-6),to:D,prevFrom:addDays(D,-13),prevTo:addDays(D,-7)};
 const from=D.slice(0,8)+'01',pm=addDays(from,-1),days=+D.slice(8);return {from,to:D,prevFrom:pm.slice(0,8)+'01',prevTo:pm.slice(0,8)+pad(Math.min(days,+pm.slice(8)))}}

const L={
 en:{daily:'Daily report',weekly:'Weekly report',monthly:'Monthly report',vs:'vs',prevD:'same day last week',prevW:'previous week',prevM:'same days last month',
  rep:'REPAIRS',received:'Received',repaired:'Repaired',handed:'Handed over',norep:'Returned without repair',warranty:'Warranty returns',open:'Open now',ready:'Ready, not collected',repRev:'Repair revenue (handed over)',
  tech:'TECHNICIANS',techLine:'handed over',levels:'levels',value:'value',bonus:'bonus',nobody:'No repairs finished.',
  sal:'SALES',salesTotal:'Total sales',src:{pos:'Counter',repair:'Repairs',shop:'Online shop',walkin:'Walk-in',staff:'Staff orders',other:'Other'},credit:'On credit (not paid)',margin:'Gross margin (counter, known cost)',refunds:'Refunds / returns',online:'Online orders',confirmed:'confirmed/shipped/delivered',
  cash:'MONEY',cashIn:'Cash in',cashOut:'Cash out',net:'Net',srcC:{SALE:'Sales',DEPOSIT:'Repair deposits',PAYMENT:'Customer payments',MANUAL:'Manual',REFUND:'Refunds',SUPPLIER:'Supplier payments',RECEIVING:'Purchases',EXPENSE:'Expenses',other:'Other'},balances:'Register balances now',expenses:'Expenses',losses:'Losses',custPay:'Customer payments received',
  team:'TEAM ATTENDANCE',days:'day(s)',
  stock:'STOCK',low:'Items at or below minimum'},
 fr:{daily:'Rapport du jour',weekly:'Rapport de la semaine',monthly:'Rapport du mois',vs:'vs',prevD:'même jour sem. dernière',prevW:'semaine précédente',prevM:'mêmes jours mois dernier',
  rep:'RÉPARATIONS',received:'Reçues',repaired:'Réparées',handed:'Remises au client',norep:'Rendues sans réparation',warranty:'Retours garantie',open:'En cours',ready:'Prêtes non récupérées',repRev:'CA réparations (remises)',
  tech:'TECHNICIENS',techLine:'remises au client',levels:'niveaux',value:'valeur',bonus:'prime',nobody:'Aucune réparation terminée.',
  sal:'VENTES',salesTotal:'Total ventes',src:{pos:'Comptoir',repair:'Réparations',shop:'Boutique en ligne',walkin:'Passage',staff:'Commandes staff',other:'Autre'},credit:'À crédit (non payé)',margin:'Marge brute (comptoir, coût connu)',refunds:'Remboursements / retours',online:'Commandes en ligne',confirmed:'confirmées/expédiées/livrées',
  cash:'ARGENT',cashIn:'Entrées caisse',cashOut:'Sorties caisse',net:'Net',srcC:{SALE:'Ventes',DEPOSIT:'Acomptes réparation',PAYMENT:'Paiements clients',MANUAL:'Manuel',REFUND:'Remboursements',SUPPLIER:'Paiements fournisseurs',RECEIVING:'Achats',EXPENSE:'Dépenses',other:'Autre'},balances:'Soldes des caisses',expenses:'Dépenses',losses:'Pertes',custPay:'Paiements clients reçus',
  team:'PRÉSENCE ÉQUIPE',days:'jour(s)',
  stock:'STOCK',low:'Articles au minimum ou moins'},
 ar:{daily:'التقرير اليومي',weekly:'التقرير الأسبوعي',monthly:'التقرير الشهري',vs:'مقابل',prevD:'نفس اليوم الأسبوع الماضي',prevW:'الأسبوع الماضي',prevM:'نفس الأيام الشهر الماضي',
  rep:'الإصلاحات',received:'المستلمة',repaired:'المصلحة',handed:'المسلمة للزبون',norep:'رجعت بدون إصلاح',warranty:'رجوع ضمان',open:'قيد العمل الآن',ready:'جاهزة لم تستلم',repRev:'مداخيل الإصلاح (المسلمة)',
  tech:'التقنيون',techLine:'مسلّمة',levels:'المستويات',value:'القيمة',bonus:'المكافأة',nobody:'لا توجد إصلاحات منتهية.',
  sal:'المبيعات',salesTotal:'مجموع المبيعات',src:{pos:'البيع في المحل',repair:'الإصلاحات',shop:'المتجر الإلكتروني',walkin:'زبون عابر',staff:'طلبات الموظفين',other:'أخرى'},credit:'بالكريدي (غير مدفوع)',margin:'الربح الخام (المحل، تكلفة معروفة)',refunds:'الإرجاع / التعويض',online:'طلبات أونلاين',confirmed:'مؤكدة/مرسلة/مسلمة',
  cash:'المال',cashIn:'مداخيل الصندوق',cashOut:'مصاريف الصندوق',net:'الصافي',srcC:{SALE:'مبيعات',DEPOSIT:'تسبيقات الإصلاح',PAYMENT:'دفعات الزبائن',MANUAL:'يدوي',REFUND:'تعويضات',SUPPLIER:'دفعات الموردين',RECEIVING:'مشتريات',EXPENSE:'مصاريف',other:'أخرى'},balances:'أرصدة الصناديق الآن',expenses:'المصاريف',losses:'الخسائر',custPay:'دفعات الزبائن',
  team:'حضور الفريق',days:'يوم',
  stock:'المخزون',low:'سلع في الحد الأدنى أو أقل'}};

// Compute the figures of one period. data: {tickets,deliveries,returns,orders,cashEntries,registers,expenses,losses,payments,products,parts,bonus,tzOff}
export function computePeriod(data,from,to){const off=num(data.tzOff),dOf=v=>{const m=ms(v);return m?new Date(m+off*60000).toISOString().slice(0,10):''},inR=s=>!!s&&s>=from&&s<=to;
 const T=data.tickets||[],retAt=t=>{const h=(t.history||[]).filter(h=>h.s==='returned').pop();return dOf((t.handover&&t.handover.at)||(h&&h.t))};
 const handed=T.filter(t=>t.status==='returned'&&inR(retAt(t)));
 const r={received:T.filter(t=>inR(t.receivedDate)&&!t.isReturn).length,warranty:T.filter(t=>t.isReturn&&inR(t.receivedDate||dOf(t.returnAt))).length,
  repaired:T.filter(t=>{const p=repairOf(t);return p&&inR(dOf(p.at))}).length,handed:handed.length,norep:T.filter(t=>t.noRepair&&inR(dOf(t.noRepair.at))).length,
  repRev:handed.reduce((a,t)=>a+(t.noRepair?num(t.noRepairFee):num(t.price)),0),open:T.filter(t=>!['ready','returned','no_repair'].includes(t.status)).length,ready:T.filter(t=>t.status==='ready').length};
 const B=data.bonus||{},rate=(u,l)=>{const o=(B.overrides||{})[u];return o&&o[l]!=null?num(o[l]):num((B.rates||[])[l])},tech={};
 T.forEach(t=>{const p=handedRepair(t);if(!p||!inR(dOf(p.at)))return;const k=p.who,x=tech[k]||(tech[k]={name:p.name,n:0,lv:[0,0,0,0],value:0,bonus:0,norep:0,warranty:0}),l=p.level;x.n++;x.lv[l]++;x.value+=num(t.price);if(!t.isReturn)x.bonus+=rate(k,l)});
 T.filter(t=>t.noRepair&&inR(dOf(t.noRepair.at))&&t.techId).forEach(t=>{const x=tech[t.techId]||(tech[t.techId]={name:t.techName||t.techId,n:0,lv:[0,0,0,0],value:0,bonus:0,norep:0,warranty:0});x.norep++});
 T.filter(t=>t.isReturn&&inR(t.receivedDate||dOf(t.returnAt))&&t.origTechId).forEach(t=>{const x=tech[t.origTechId]||(tech[t.origTechId]={name:t.origTechName||t.origTechId,n:0,lv:[0,0,0,0],value:0,bonus:0,norep:0,warranty:0});x.warranty++});
 const D=(data.deliveries||[]).filter(d=>inR(d.date)&&d.status!=='cancelled'),bySrc={};D.forEach(d=>{const k=d.source||'other';bySrc[k]=(bySrc[k]||0)+num(d.total)});
 const margin=D.filter(d=>d.source!=='repair').reduce((a,d)=>a+(d.lines||[]).reduce((s,l)=>s+(l.cost!=null&&l.cost!==''?num(l.qty)*(num(l.price)-num(l.cost)):0),0),0);
 const s={total:D.reduce((a,d)=>a+num(d.total),0),count:D.length,bySrc,credit:D.reduce((a,d)=>a+Math.max(0,num(d.total)-num(d.paid)),0),margin,
  refunds:(data.returns||[]).filter(x=>inR(x.date||dOf(x.createdAt))).reduce((a,x)=>a+num(x.refund&&x.refund.amount!=null?x.refund.amount:x.total),0)};
 const O=(data.orders||[]).filter(o=>inR(dOf(o.createdAt))),okO=O.filter(o=>['confirmed','processing','waiting','shipped','delivered'].includes(o.status));
 s.online={count:O.length,ok:okO.length,value:okO.reduce((a,o)=>a+num(o.total),0)};
 const CE=(data.cashEntries||[]).filter(e=>inR(e.date)&&e.source!=='TRANSFER'),cin={},cout={};CE.forEach(e=>{const k=e.source||'other',m=e.kind==='in'?cin:cout;m[k]=(m[k]||0)+num(e.amount)});
 const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
 const regs=(data.registers||[]).map(g=>({name:g.name||g.id,bal:num(g.initial)+(data.cashEntries||[]).filter(e=>e.registerId===g.id).reduce((a,e)=>a+(e.kind==='in'?num(e.amount):-num(e.amount)),0)}));
 const m={in:sum(cin),out:sum(cout),cin,cout,regs,expenses:(data.expenses||[]).filter(x=>inR(x.date)).reduce((a,x)=>a+num(x.ttc!=null?x.ttc:x.amount),0),
  losses:(data.losses||[]).filter(x=>inR(x.date)).reduce((a,x)=>a+num(x.total),0),custPay:(data.payments||[]).filter(p=>inR(p.date||dOf(p.createdAt))).reduce((a,p)=>a+num(p.amount),0)};
 const U={};(data.users||[]).forEach(u=>U[u.id]=u.name||u.email||u.id);const team={};
 (data.logs||[]).filter(l=>inR(l.date||dOf(l.at))).sort((a,b)=>ms(a.at)-ms(b.at)).forEach(l=>{const x=team[l.uid]||(team[l.uid]={name:U[l.uid]||l.name||l.uid,days:new Set(),min:0,_in:0});const d=l.date||dOf(l.at);
  if(l.type==='in'){x.days.add(d);x._in=ms(l.at)}else if(l.type==='out'&&x._in){x.min+=Math.max(0,(ms(l.at)-x._in)/60000);x._in=0}});
 const teamArr=Object.values(team).map(x=>({name:x.name,days:x.days.size,hours:Math.round(x.min/6)/10})).sort((a,b)=>b.hours-a.hours);
 const low=[...(data.products||[]),...(data.parts||[])].filter(p=>num(p.minQty)>0&&num(p.qty)<=num(p.minQty)).length;
 return {from,to,team:teamArr,repairs:r,tech:Object.values(tech).sort((a,b)=>b.n-a.n),sales:s,money:m,low}}

const pct=(a,b)=>b>0?` (${a>=b?'+':''}${Math.round((a-b)/b*100)}%)`:'';
// Build the report text (and a short version for push / WhatsApp).
export function buildReport(kind,D,data,lang='en'){const t=L[lang]||L.en,R=periodRange(kind,D),c=computePeriod(data,R.from,R.to),p=computePeriod(data,R.prevFrom,R.prevTo);
 const prevL={daily:t.prevD,weekly:t.prevW,monthly:t.prevM}[kind],cmp=(a,b,f=money)=>`${f(a)}  · ${t.vs} ${f(b)}${pct(a,b)}`,n=x=>String(x);
 const head=`📊 ${t[kind]} — ${R.from===R.to?R.to:R.from+' → '+R.to}`,L2=[head,`(${t.vs}: ${prevL})`,''];
 L2.push(`🔧 ${t.rep}`,`• ${t.received}: ${cmp(c.repairs.received,p.repairs.received,n)}`,`• ${t.repaired}: ${cmp(c.repairs.repaired,p.repairs.repaired,n)}`,`• ${t.handed}: ${c.repairs.handed}  · ${t.repRev}: ${money(c.repairs.repRev)}`,`• ${t.norep}: ${c.repairs.norep}  · ${t.warranty}: ${c.repairs.warranty}`,`• ${t.open}: ${c.repairs.open}  · ${t.ready}: ${c.repairs.ready}`,'');
 L2.push(`👨‍🔧 ${t.tech}`);if(c.tech.length)c.tech.forEach(x=>L2.push(`• ${x.name}: ${x.n} ${t.techLine} · ${t.levels} L0-L3 ${x.lv.join('/')} · ${t.value} ${money(x.value)}${x.bonus?` · ${t.bonus} ${money(x.bonus)}`:''}${x.norep?` · ${t.norep} ${x.norep}`:''}${x.warranty?` · ${t.warranty} ${x.warranty}`:''}`));else L2.push(`• ${t.nobody}`);L2.push('');
 if(c.team.length){L2.push(`🕒 ${t.team}`);c.team.forEach(x=>L2.push(`• ${x.name}: ${x.days} ${t.days} · ${x.hours} h`));L2.push('')}
 L2.push(`💰 ${t.sal}`,`• ${t.salesTotal}: ${cmp(c.sales.total,p.sales.total)} (${c.sales.count})`);Object.entries(c.sales.bySrc).sort((a,b)=>b[1]-a[1]).forEach(([k,v])=>L2.push(`   – ${t.src[k]||k}: ${money(v)}`));
 if(c.sales.margin)L2.push(`• ${t.margin}: ${money(c.sales.margin)}`);if(c.sales.credit)L2.push(`• ${t.credit}: ${money(c.sales.credit)}`);if(c.sales.refunds)L2.push(`• ${t.refunds}: ${money(c.sales.refunds)}`);
 L2.push(`• ${t.online}: ${c.sales.online.count} · ${c.sales.online.ok} ${t.confirmed} (${money(c.sales.online.value)})`,'');
 L2.push(`🏦 ${t.cash}`,`• ${t.cashIn}: ${money(c.money.in)}`);Object.entries(c.money.cin).forEach(([k,v])=>L2.push(`   + ${t.srcC[k]||k}: ${money(v)}`));L2.push(`• ${t.cashOut}: ${money(c.money.out)}`);Object.entries(c.money.cout).forEach(([k,v])=>L2.push(`   − ${t.srcC[k]||k}: ${money(v)}`));
 L2.push(`• ${t.net}: ${money(c.money.in-c.money.out)}`,`• ${t.expenses}: ${money(c.money.expenses)} · ${t.losses}: ${money(c.money.losses)}`);if(c.money.custPay)L2.push(`• ${t.custPay}: ${money(c.money.custPay)}`);
 if(c.money.regs.length)L2.push(`• ${t.balances}: `+c.money.regs.map(g=>`${g.name} ${money(g.bal)}`).join(' | '));L2.push('',`📦 ${t.stock}: ${t.low}: ${c.low}`);
 const short=`${t.salesTotal}: ${money(c.sales.total)} · ${t.repaired}: ${c.repairs.repaired} · ${t.handed}: ${c.repairs.handed} · ${t.net}: ${money(c.money.in-c.money.out)}`;
 return {title:head,text:L2.join('\n'),short,figures:c,prev:p}}
