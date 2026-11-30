// Run: node tests/import-template.test.cjs   (needs Playwright with Chromium; screenshots go to the temp folder or the 2nd argument)
// Browser test of Stock → Import products: download the template, fill it like a PME Pro list, load it back. Needs the xlsx package (npm i xlsx@0.18.5) for the Excel library.
// The app files are served from the project folder through Playwright routing; Firebase is replaced by an in-memory fake.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const ROOT=process.argv[2]||path.resolve(__dirname,'..'),OUT=process.argv[3]||require('os').tmpdir(),HERE=__dirname,BASE='http://localhost:5555/';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.ico':'image/x-icon'};
const AUTH=`const U={uid:'u-admin',email:'admin@test.local',emailVerified:true,displayName:'Test admin'};const A={currentUser:U,authStateReady:()=>Promise.resolve()};
export const getAuth=()=>A;export const onAuthStateChanged=(_a,cb)=>{setTimeout(()=>cb(U),0);return ()=>{}};export const signOut=async()=>{};`;
const XL=(()=>{for(const p of [path.join(ROOT,'node_modules/xlsx'),process.env.XLSX_DIR||'','xlsx'])try{return {lib:require(p||'xlsx'),js:fs.readFileSync(require.resolve(path.join(p||'xlsx','dist/xlsx.full.min.js')),'utf8')}}catch(_){}throw new Error('install the xlsx package: npm i xlsx@0.18.5 (or set XLSX_DIR)')})();
const SEED={users:{'u-admin':{role:'admin',active:true,name:'Admin'}},products:{},parts:{}};
let failures=0;const check=(ok,msg)=>{console.log((ok?'✓ ':'✗ ')+msg);if(!ok)failures++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2,acceptDownloads:true});
 await ctx.addInitScript(s=>{try{if(window!==top&&top.__DB){window.__DB=top.__DB;return}}catch(_){}if(!window.__DB)window.__DB=JSON.parse(s)},JSON.stringify(SEED));
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.host==='cdnjs.cloudflare.com'&&/xlsx/.test(u.pathname))return r.fulfill({contentType:'text/javascript',body:XL.js});
  if(u.host==='www.gstatic.com'){const f=u.pathname.split('/').pop();return r.fulfill({contentType:'text/javascript',body:f==='firebase-app.js'?'export const initializeApp=()=>({});':f==='firebase-auth.js'?AUTH:fs.readFileSync(path.join(HERE,'fake-firestore.js'),'utf8')})}
  if(u.origin+'/'===BASE){const p=path.join(ROOT,decodeURIComponent(u.pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({contentType:TYPES[path.extname(p)]||'application/octet-stream',body:fs.readFileSync(p)})}
  return r.abort()});
 const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(BASE+'app.html#import.html');let f;for(let i=0;i<60&&!f;i++){f=page.frames().find(x=>/\/pages\/stock\/import\.html/.test(x.url()));if(f&&!(await f.$('#tpl').catch(()=>null)))f=null;if(!f)await page.waitForTimeout(250)}
 if(!f)throw new Error('import page did not load: '+errs.join(' | '));
 await page.screenshot({path:path.join(OUT,'10-import-template-button.png')});
 const [dl]=await Promise.all([page.waitForEvent('download'),f.click('#tpl')]);const file=path.join(OUT,dl.suggestedFilename());await dl.saveAs(file);
 const wb=XL.lib.readFile(file),sh=wb.Sheets[wb.SheetNames[0]],rows=XL.lib.utils.sheet_to_json(sh,{header:1,defval:''});
 check(dl.suggestedFilename()==='modele-catalogue-produits.xlsx'&&wb.SheetNames.join('|')==='Produits|Mode d’emploi','downloads modele-catalogue-produits.xlsx with sheets Produits + Mode d’emploi');
 check(rows[0].join('|').startsWith('Code|Désignation|Famille / Modèle|Marque|Quantité|Stock min|Prix achat|Prix gros|Prix réparation|Prix vente')&&rows.length===4,'15 column titles + 3 example lines');
 // fill it like a list copied from PME Pro: two real products under the example lines
 XL.lib.utils.sheet_add_aoa(sh,[['6901112223334','Écran Redmi Note 10','Redmi Note 10','Xiaomi',7,2,1900,2600,2800,3500,'A-07','LCD','Incell','Fournisseur Alger',''],['','Coque silicone iPhone 13','Coques','',40,10,150,250,'',450,'D-02','','','','']],{origin:-1});
 const filled=path.join(OUT,'catalogue-rempli.xlsx');XL.lib.writeFile(wb,filled);
 await f.setInputFiles('#fi',filled);await page.waitForTimeout(800);
 check((await f.textContent('#pvn')).startsWith('2 data lines'),'loading it back: the 3 example lines are skipped, 2 products remain ('+(await f.textContent('#pvn'))+')');
 await f.click('#n1');await page.waitForTimeout(400);
 const map=await f.$$eval('#mpb tr',r=>Object.fromEntries(r.map(x=>[x.dataset.k,+x.querySelector('[data-n]').value])));
 const want={sku:1,name:2,model:3,brand:4,qty:5,minQty:6,buy:7,wholesale:8,repair:9,normal:10,location:11,supplier:14,aliases:15};
 const bad=Object.entries(want).filter(([k,v])=>map[k]!==v);check(!bad.length,'every column is matched automatically'+(bad.length?' — wrong: '+bad.map(([k,v])=>k+'='+map[k]+' (want '+v+')').join(', '):''));
 await page.screenshot({path:path.join(OUT,'11-import-columns-matched.png')});
 // repair parts: part type and quality columns are matched too
 await f.click('#b2');await f.click('#rt label:has-text("Repair parts")');await f.setInputFiles('#fi',filled);await page.waitForTimeout(800);await f.click('#n1');await page.waitForTimeout(300);
 const m2=await f.$$eval('#mpb tr',r=>Object.fromEntries(r.map(x=>[x.dataset.k,+x.querySelector('[data-n]').value])));
 check(m2.type===12&&m2.quality===13&&m2.model===3,'repair parts: phone model, part type and quality matched');
 // a header row as PME Pro writes it
 const pme=path.join(OUT,'pme-pro.csv');fs.writeFileSync(pme,'﻿Référence;Désignation;Famille;Stock;Stock minimum;Prix d\'achat;Prix de vente;PV2\r\nA001;Écran A12;Galaxy A12;4;1;1200;2500;1650\r\n');
 await f.click('#b2');await f.click('#rt label:has-text("Accessories")');await f.setInputFiles('#fi',pme);await page.waitForTimeout(600);await f.click('#n1');await page.waitForTimeout(300);
 const m3=await f.$$eval('#mpb tr',r=>Object.fromEntries(r.map(x=>[x.dataset.k,+x.querySelector('[data-n]').value])));
 check(m3.sku===1&&m3.name===2&&m3.model===3&&m3.qty===4&&m3.minQty===5&&m3.buy===6&&m3.normal===7&&m3.wholesale===8,'a PME Pro style export is matched directly ('+JSON.stringify(m3)+')');
 check(!errs.length,'no JavaScript errors'+(errs.length?': '+errs.join(' | '):''));
 await b.close();console.log(failures?`\n${failures} check(s) FAILED`:'\nAll checks passed');process.exit(failures?1:0)})().catch(e=>{console.error('ERROR',e.message);process.exit(2)});
