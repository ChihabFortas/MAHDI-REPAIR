/* Shop-wide repair settings (settings/repairs): warranty, what it does not cover, receipt footer,
   customer signature on the tablet (off unless switched on), and the register that receives deposits. */
import {db} from "./common.js?v=72";
import {doc,onSnapshot,setDoc} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
export const REP_DEF={warrantyDays:30,conditions:['فتح الجهاز أو إصلاحه في محل آخر','تعرض الجهاز للماء أو السوائل','كسر أو تشقق الشاشة بعد التسليم','سقوط الجهاز أو أي ضرر مادي بعد التسليم'],footer:'',signature:false,depositRegister:''};
export const repCfg=d=>({...REP_DEF,...(d||{}),conditions:Array.isArray(d&&d.conditions)?d.conditions.filter(x=>String(x).trim()):REP_DEF.conditions});
export const watchRepairCfg=cb=>onSnapshot(doc(db,'settings','repairs'),s=>cb(repCfg(s.data())),()=>cb(repCfg(null)));
export const saveRepairCfg=c=>setDoc(doc(db,'settings','repairs'),c,{merge:true});
