/* Repair levels (L0–L3), set automatically on each ticket from its problems.
   settings/repairLevels = {faults:[{name,level}], fallback}: the admin picks which fault goes to which level
   (Team → Pay & bonuses). A ticket gets the highest level among its problems; a ticket whose problems are not
   in the list gets `fallback`. The bonus amount per level stays in settings/bonus (rates + per-technician overrides). */
import {db} from "./common.js?v=72";
import {doc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const LV_NAMES=['Basic','Normal','Difficult','Most difficult'];
/* the shop's starting list, used until the admin saves their own */
export const DEFAULT_FAULTS=[
 {name:'Charging port replacement',level:0},{name:'Speaker not working',level:0},{name:'Earpiece not working',level:0},
 {name:'Broken back glass',level:0},{name:'Back door replacement',level:0},
 {name:'Cracked screen',level:1},{name:'Screen not working',level:1},
 {name:'Charging fault (board)',level:2},
 {name:'CPU fault',level:3},{name:'RAM / memory fault',level:3},{name:'Water damage',level:3}];
export const DEFAULT_LEVELS={faults:DEFAULT_FAULTS,fallback:1,saved:false};

const key=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const clamp=n=>Math.min(3,Math.max(0,Math.round(Number(n)||0)));
export function cleanLevels(d){const x=d||{};const faults=Array.isArray(x.faults)?x.faults.filter(f=>f&&String(f.name||'').trim()).map(f=>({name:String(f.name).trim(),level:clamp(f.level)})):DEFAULT_FAULTS;
 return {faults,fallback:x.fallback==null?1:clamp(x.fallback),saved:Array.isArray(x.faults)}}

/* problems: an array of names or the ticket text "A + B". Returns {level, by:[faults that decided it], auto:true} */
export function levelOf(problems,cfg){const C=cfg||DEFAULT_LEVELS,list=Array.isArray(problems)?problems:String(problems||'').split(' + ');
 const map=new Map(C.faults.map(f=>[key(f.name),f]));let lv=-1,by=[];
 list.map(key).filter(Boolean).forEach(p=>{const f=map.get(p);if(!f)return;if(f.level>lv){lv=f.level;by=[f.name]}else if(f.level===lv)by.push(f.name)});
 return lv<0?{level:clamp(C.fallback),by:[]}:{level:lv,by}}

let CUR=DEFAULT_LEVELS;
export const levelsNow=()=>CUR;
export function watchLevels(cb){return onSnapshot(doc(db,'settings','repairLevels'),s=>{CUR=cleanLevels(s.exists()?s.data():null);cb&&cb(CUR)},()=>{cb&&cb(CUR)})}

/* bonus: settings/bonus = {rates:[L0..L3], overrides:{techId:[L0..L3 or null]}}. Warranty returns earn no bonus
   (same rule as Statistics → Repairs & technicians). */
export const lvOf=t=>clamp(t.repairLevel??t.level);
export function rateOf(BN,who,l){const o=((BN||{}).overrides||{})[who];return o&&o[l]!=null?Number(o[l])||0:Number(((BN||{}).rates||[])[l])||0}
export const bonusOf=(BN,t)=>t.isReturn?0:rateOf(BN,t.repairedBy||t.techId,lvOf(t));
