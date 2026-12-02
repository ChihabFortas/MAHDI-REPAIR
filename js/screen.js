// Customer tablet at the counter (pages/repairs/tablet.html), linked to the reception desk through counterScreens/main.
// The desk sends a request ({mode, req}); the tablet shows it to the customer and writes the answer in `res`.
// The tablet only receives what it shows (customer first name, device model, ticket code) – never ticket data.
import {db,user} from "./common.js?v=72";
import {doc,onSnapshot,setDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
export const SCREEN='main';
export const screenRef=()=>doc(db,'counterScreens',SCREEN);
const ms=x=>!x?0:x.toMillis?x.toMillis():x.seconds!==undefined?x.seconds*1000:+x||0;
/* the tablet says "I'm here" every 30 s: it counts as connected for 75 s */
export const online=s=>!!(s&&(Date.now()-ms(s.seen)<75000||Date.now()-(+s.seenMs||0)<75000));
const subs=new Set();let last=null,started=false;
export function watchScreen(cb){subs.add(cb);if(!started){started=true;onSnapshot(screenRef(),s=>{last=s.exists()?s.data():null;subs.forEach(f=>{try{f(last)}catch(e){console.warn(e)}})},()=>{})}else cb(last);return ()=>subs.delete(cb)}
export async function ask(mode,data){const id=Math.random().toString(36).slice(2,10);
 await setDoc(screenRef(),{mode,req:{id,mode,...data,at:Date.now(),by:(user&&user.email)||''},res:null},{merge:true});return id}
export const cancelAsk=()=>setDoc(screenRef(),{mode:'idle',req:null},{merge:true});
export const answer=(id,res)=>setDoc(screenRef(),{mode:'idle',req:null,res:{id,...res,at:Date.now()}},{merge:true});
export const heartbeat=()=>setDoc(screenRef(),{seen:serverTimestamp(),seenMs:Date.now(),device:(navigator.userAgent||'').slice(0,90)},{merge:true});
