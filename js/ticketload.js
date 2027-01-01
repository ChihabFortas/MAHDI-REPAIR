// Loads repair tickets by period instead of downloading the whole history.
// Every ticket still in the shop (not handed over) is always loaded, whatever its age. Closed tickets are loaded only for the
// chosen period, by the moment the customer picked the device up. Older tickets are looked up on the server when someone searches.
import {db} from "./common.js?v=72";
import {collection,query,where,onSnapshot,getDocs,getDoc,doc} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {digits} from "./clients.js?v=72";
import {ymd} from "./eta.js?v=72";
const col=()=>collection(db,'tickets');
/* same query as the dashboard, hand over and notifications, so Firestore downloads it once for all of them */
export const openQuery=()=>query(col(),where('status','!=','returned'));

/* period = 'today' | 'week' (last 7 days) | 'month' | 'last' (last month) | 'YYYY-MM-DD' | 'YYYY-MM' | 'all' → {from,to} (days, both included) or null for all */
export function rangeOf(p,now=new Date()){if(p==='all')return null;const y=now.getFullYear(),m=now.getMonth(),d=now.getDate(),mon=(yy,mm)=>({from:ymd(new Date(yy,mm,1)),to:ymd(new Date(yy,mm+1,0))});
 if(p==='today')return {from:ymd(now),to:ymd(now)};if(p==='week')return {from:ymd(new Date(y,m,d-6)),to:ymd(now)};if(p==='last')return mon(y,m-1);
 let k=/^(\d{4})-(\d{2})-(\d{2})$/.exec(p||'');if(k)return {from:p,to:p};k=/^(\d{4})-(\d{2})$/.exec(p||'');if(k)return mon(+k[1],+k[2]-1);return mon(y,m)}
const msOf=(s,add=0)=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d+add).getTime()};
/* the moment the customer picked the device up (0 = still in the shop, or not recorded); older tickets have it only in the status history */
export const pickedAt=t=>t.status!=='returned'?0:(t.handover&&t.handover.at)||Math.max(0,...(t.history||[]).filter(h=>h&&h.s==='returned').map(h=>h.t||0));
/* picked-up tickets belong to the day they were picked up; tickets still in the shop to the day they were received */
export const inRange=(t,r)=>{if(!r)return true;const h=pickedAt(t);return h?h>=msOf(r.from)&&h<msOf(r.to,1):t.receivedDate>=r.from&&t.receivedDate<=r.to};
/* list order, newest first: by pickup moment when picked up, else by the time the ticket was made */
export const lastMove=t=>pickedAt(t)||(t.createdAt===undefined?0:t.createdAt&&t.createdAt.seconds!=null?t.createdAt.seconds*1000:Infinity);
export const byMove=(a,b)=>{const x=lastMove(a),y=lastMove(b);return x===y?0:y>x?1:-1};
export const periodQueries=r=>r?[query(col(),where('receivedDate','>=',r.from),where('receivedDate','<=',r.to)),query(col(),where('handover.at','>=',msOf(r.from)),where('handover.at','<',msOf(r.to,1)))]:[col()];

/* live tickets from several queries ("layers"), merged by code, newest first */
export function ticketStore(onChange){const L=new Map();let tm=0;
 const sec=x=>x===undefined?0:x&&x.seconds!=null?x.seconds:Infinity;/* a write not yet confirmed by the server has no time yet: it is the newest */
 const emit=()=>{if(tm)return;tm=setTimeout(()=>{tm=0;const M=new Map();for(const l of L.values())for(const s of l)for(const [k,t] of s.m){const o=M.get(k);if(!o||sec(t.updatedAt)>=sec(o.updatedAt))M.set(k,t)}
  onChange([...M.values()].sort((a,b)=>{const x=sec(a.createdAt),y=sec(b.createdAt);return x===y?0:y>x?1:-1}))},20)};
 const stop=l=>l&&l.forEach(s=>s.un());
 return {set(name,qs){const old=L.get(name),subs=qs.map(q=>{const s={m:new Map()};s.un=onSnapshot(q,r=>{s.m=new Map(r.docs.map(d=>[d.id,d.data()]));emit()},e=>console.warn('tickets',name,e.message));return s});L.set(name,subs);stop(old)},
  drop(name){if(!L.has(name))return;stop(L.get(name));L.delete(name);emit()},has:n=>L.has(n),names:()=>[...L.keys()]}}

/* queries that find old tickets from what is typed: start of the code, of the phone number, or of the first / last name */
export function lookupQueries(q){q=String(q||'').trim();if(q.length<3)return [];const pre=(f,v)=>query(col(),where(f,'>=',v),where(f,'<=',v+'\uf8ff')),d=q.replace(/[\s.\-/()]/g,'');
 if(/^rd-?/i.test(q)&&/^[a-z0-9-]+$/i.test(q))return [pre('code',q.toUpperCase())];
 if(/^\+?\d+$/.test(d)){const n=digits(d),L=new Set([q,d,n]);if(n.length>=9)phoneForms(n).forEach(x=>L.add(x));return d.length<4?[]:[...L].map(v=>pre('phone',v))}
 const w=q.split(/\s+/)[0],cap=w[0].toUpperCase()+w.slice(1).toLowerCase();return [...new Set([w,cap,w.toLowerCase(),w.toUpperCase()])].flatMap(v=>[pre('firstName',v),pre('lastName',v)])}

/* the ways one phone number is written on old tickets */
export function phoneForms(p){const n=digits(p).slice(-9);if(n.length<9)return [...new Set([String(p||'').trim(),digits(p)])].filter(Boolean);
 const g=n.replace(/^(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/,'$1 $2 $3 $4 $5'),a=g.split(' '),z='0'+n;
 return [...new Set([String(p).trim(),z,n,'+213'+n,'213'+n,'00213'+n,`0${a[0]} ${a.slice(1).join(' ')}`,`${z.slice(0,4)} ${z.slice(4,6)} ${z.slice(6,8)} ${z.slice(8)}`,`${z.slice(0,4)} ${z.slice(4,7)} ${z.slice(7)}`,`+213 ${n.slice(0,3)} ${n.slice(3,5)} ${n.slice(5,7)} ${n.slice(7)}`])]}
/* every ticket of one client, any age (loyalty discount, number of repairs): by client file, by phone, and by the tracking list of the
   phone number, which also finds numbers typed with other spaces */
export async function clientHistory(cid,phone){const M=new Map(),add=s=>s.docs.forEach(d=>M.set(d.id,d.data())),n=digits(phone).slice(-9),ph=digits(phone).length>=6;
 const codes=new Set(),jobs=[];if(cid)jobs.push(getDocs(query(col(),where('customerId','==',cid))).then(add));
 if(ph){jobs.push(getDocs(query(col(),where('phone','in',phoneForms(phone)))).then(add));
  (n.length===9?['0'+n,n,'213'+n,'00213'+n]:[digits(phone)]).forEach(k=>jobs.push(getDoc(doc(db,'trackingPhone',k)).then(s=>{if(s.exists())(s.data().codes||[]).forEach(c=>codes.add(c))}).catch(()=>{})))}
 await Promise.all(jobs);await Promise.all([...codes].filter(c=>!M.has(c)).slice(0,60).map(c=>getDoc(doc(db,'tickets',c)).then(s=>{if(s.exists())M.set(c,s.data())}).catch(()=>{})));
 return [...M.values()]}
