// Small helpers for pages that belong together under one menu entry.
// switchBar: a "Parts | Accessories" style switch at the top of a section, opening the other page in the app.
// movedTabs: old links to a tab that was removed (it was a duplicate) open the page that now does the job.
import {goPage} from "./common.js?v=72";
const CSS=`.swb{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.swb a{border:1px solid var(--line,#d9e0e6);border-radius:99px;padding:7px 16px;font-weight:700;text-decoration:none;color:inherit;background:var(--card,#fff);cursor:pointer}.swb a.on{background:var(--ac,#0f7b7b);border-color:var(--ac,#0f7b7b);color:#fff;cursor:default}`;
export function switchBar(hostId,items,current){
 if(!document.getElementById('swb-css')){const s=document.createElement('style');s.id='swb-css';s.textContent=CSS;document.head.appendChild(s)}
 const host=document.getElementById(hostId);if(!host)return;const d=document.createElement('div');d.className='swb';d.setAttribute('role','tablist');
 items.forEach(([href,label],i)=>{const a=document.createElement('a');a.textContent=label;a.setAttribute('role','tab');a.setAttribute('aria-selected',String(i===current));
  if(i===current)a.className='on';else{a.href='#';a.onclick=e=>{e.preventDefault();goPage(href)}}d.appendChild(a)});
 host.prepend(d)}
export function movedTabs(map){const go=()=>{const h=location.hash.slice(1);if(map[h])goPage(map[h])};go();addEventListener('hashchange',go)}
