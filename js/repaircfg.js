/* Shop-wide repair settings (settings/repairs): warranty, what it does not cover, receipt footer,
   customer signature on the tablet (off unless switched on), and the register that receives deposits. */
import {db} from "./common.js?v=72";
import {doc,onSnapshot,setDoc} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
/* warrantyRules: warranty days by problem. A rule matches a ticket problem with the same name, or whose name contains
   the rule's words (rule "Battery" matches "Battery replacement"). Problems with no rule get warrantyDays (the default). */
export const DEFAULT_WARRANTY_RULES=[{name:'Charging port',days:7},{name:'Charging connector',days:7},{name:'Screen',days:30},{name:'LCD',days:30},{name:'Mainboard',days:7},{name:'Board',days:7},{name:'Battery',days:7}];
export const REP_DEF={warrantyDays:30,warrantyRules:DEFAULT_WARRANTY_RULES,conditions:['فتح الجهاز أو إصلاحه في محل آخر','تعرض الجهاز للماء أو السوائل','كسر أو تشقق الشاشة بعد التسليم','سقوط الجهاز أو أي ضرر مادي بعد التسليم'],footer:'',signature:false,depositRegister:''};
const days=n=>Math.max(0,Math.floor(Number(n)||0));
export const cleanRules=r=>Array.isArray(r)?r.filter(x=>x&&String(x.name||'').trim()).map(x=>({name:String(x.name).trim(),days:days(x.days)})):DEFAULT_WARRANTY_RULES;
export const repCfg=d=>({...REP_DEF,...(d||{}),conditions:Array.isArray(d&&d.conditions)?d.conditions.filter(x=>String(x).trim()):REP_DEF.conditions,warrantyRules:cleanRules(d&&d.warrantyRules)});
const key=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const hasWords=(p,r)=>(' '+p.replace(/[^\p{L}\p{N}]+/gu,' ')+' ').includes(' '+r.replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ');
/* the rule for one problem: exact name first, then the longest rule whose words are in the problem name */
export function ruleFor(problem,cfg){const p=key(problem),R=(cfg||REP_DEF).warrantyRules||[];if(!p)return null;
 return R.find(r=>key(r.name)===p)||R.filter(r=>key(r.name)&&hasWords(p,key(r.name))).sort((a,b)=>b.name.length-a.name.length)[0]||null}
/* warranty of a ticket from its problems (array or "A + B"): each problem gets its rule's days or the default;
   the ticket keeps the longest. by = [{problem,days,rule}] for the receipt. */
export function warrantyFor(problems,cfg){const C=cfg||REP_DEF,list=(Array.isArray(problems)?problems:String(problems||'').split(' + ')).map(x=>String(x).trim()).filter(Boolean);
 const by=list.map(p=>{const r=ruleFor(p,C);return {problem:p,days:r?r.days:days(C.warrantyDays),rule:r?r.name:''}});
 return {days:by.length?Math.max(...by.map(x=>x.days)):days(C.warrantyDays),by}}
export const watchRepairCfg=cb=>onSnapshot(doc(db,'settings','repairs'),s=>cb(repCfg(s.data())),()=>cb(repCfg(null)));
export const saveRepairCfg=c=>setDoc(doc(db,'settings','repairs'),c,{merge:true});
