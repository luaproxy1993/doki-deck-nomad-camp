import { createRequire } from 'module';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
let pw;
for (const c of [
 '/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core',
 '/workspace/rv-zombie-survival-build/node_modules/playwright',
 'playwright-core','playwright'
]) { try { pw=require(c); break; } catch {} }
const { chromium }=pw;
const URL=process.argv[2] || 'https://doki-deck-nomad-camp.pages.dev/';
const OUT=process.argv[3] || '/workspace/doki-deck-nomad-camp/qa';
const EXTRA=process.env.QA_EXTRA || '/tmp/deck-v3-extra';
fs.mkdirSync(EXTRA,{recursive:true});

const metrics={
 ache:{top:24,bottom:890,waist:422},
 linxi:{top:24,bottom:890,waist:405},
 zhou:{top:24,bottom:890,waist:431},
 xiaoman:{top:24,bottom:890,waist:440}
};
const rooms=['rv01_cockpit','rv02_kitchen','rv03_desk','rv04_bedroom','rv05_shower','rv06_storage','rv07_airlock','rv08_lounge'];
const browser=await chromium.launch({
 headless:true,executablePath:'/usr/bin/google-chrome',
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']
});
const errors={console:[],page:[],http:[]};
function watch(page,tag){
 page.on('console',m=>{if(m.type()==='error') errors.console.push(tag+': '+m.text());});
 page.on('pageerror',e=>errors.page.push(tag+': '+String(e)));
 page.on('response',r=>{if(r.status()>=400) errors.http.push({tag,url:r.url(),status:r.status()});});
 page.on('console',m=>{if(m.type()==='error') console.error(tag,JSON.stringify(m.location()));});
}
async function ready(page){
 await page.waitForFunction(()=>{
   const v=document.querySelector('#rv-video');
   const i=document.querySelector('.rv-oc-sprite');
   return v && v.readyState>=2 && i && i.complete && i.naturalWidth>0;
 },null,{timeout:20000});
}
async function measure(page){
 return await page.evaluate((metrics)=>{
   const img=document.querySelector('.rv-oc-sprite');
   const wrap=document.querySelector('.rv-oc-wrap');
   const bubble=document.querySelector('.rv-oc-bubble');
   if(!img) return null;
   const r=img.getBoundingClientRect(), b=bubble.getBoundingClientRect();
   const id=wrap.dataset.ocId,m=metrics[id];
   const wr=wrap.getBoundingClientRect();
   const head=wr.top+wrap.offsetHeight*m.top/896;
   const waist=wr.top+wrap.offsetHeight*m.waist/896;
   const hud=document.querySelector('#hud-dock').getBoundingClientRect();
   return {
     room:window.__DECK_APP__.getState().activeRvRoom,id,
     landscape:wrap.classList.contains('is-landscape'),
     head:+(head/innerHeight*100).toFixed(2),
     waist:+(waist/innerHeight*100).toFixed(2),
     span:+((waist-head)/innerHeight*100).toFixed(2),
     bubble:[b.left,b.top,b.right,b.bottom].map(Math.round),
     hudTop:Math.round(hud.top),
     visibleSprites:[...document.querySelectorAll('.rv-oc-sprite')].filter(e=>e.getClientRects().length).length
   };
 },metrics);
}
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const report={desktop:[],matrixCount:0,mobile:[]};
try{
 for(const [w,h] of [[1280,800],[1440,900],[1920,1080]]){
   const ctx=await browser.newContext({viewport:{width:w,height:h}});
   const page=await ctx.newPage(); watch(page,w+'x'+h);
   await page.goto(URL,{waitUntil:'networkidle',timeout:45000});
   for(const [room,name] of [['rv02_kitchen','kitchen'],['rv08_lounge','lounge']]){
     await page.click('[data-room-id="'+room+'"]');
     await ready(page);
     await page.waitForTimeout(w===1280?3200:300);
     const m=await measure(page);
     report.desktop.push({viewport:w+'x'+h,...m});
     assert.ok(m.span>=72 && m.span<=78,JSON.stringify(m));
     assert.ok(m.head>=5 && m.head<=10,JSON.stringify(m));
     if(w===1280) await page.screenshot({path:OUT+'/'+(name==='kitchen'?'deck_v3_01_desktop_kitchen.png':'deck_v3_02_desktop_lounge.png')});
   }

   // Temporarily render every character/room combination through the normal ledger storage
   // by reloading is unnecessary: use the live ledger state and re-select the room.
   for(const id of Object.keys(metrics)){
     for(const room of rooms){
       await page.evaluate(({id,room})=>{
         const app=window.__DECK_APP__,s=app.getState();
         for(const [k,v] of Object.entries(s.npcLocations)){v.card='camp';v.roomOrZone='fire_left';}
         Object.assign(s.npcLocations[id],{card:'rv',roomOrZone:room});
         app.selectRvRoom(room);
       },{id,room});
       const m=await measure(page);
       assert.ok(m && m.id===id && m.landscape,JSON.stringify({id,room,m}));
       assert.ok(m.span>=72 && m.span<=78,JSON.stringify(m));
       assert.ok(m.head>=5 && m.head<=10,JSON.stringify(m));
       assert.equal(m.visibleSprites,1);
       // Actual visible upper-body bounds, derived from sprite image rectangle.
       const body=await page.evaluate(()=>{
         const id=document.querySelector('.rv-oc-wrap').dataset.ocId;
         const bounds={ache:[119,402,422],linxi:[126,383,405],zhou:[100,412,431],xiaoman:[106,425,440]}[id];
         const r=document.querySelector('.rv-oc-sprite').getBoundingClientRect();
         return [r.left+r.width*bounds[0]/512,r.top+r.height*24/896,r.left+r.width*bounds[1]/512,r.top+r.height*bounds[2]/896];
       });
       assert.ok(!overlap(m.bubble,body),'bubble overlaps character '+JSON.stringify({m,body}));
       assert.ok(m.bubble[0]>=0 && m.bubble[1]>=0 && m.bubble[2]<=w && m.bubble[3]<=m.hudTop,'bubble outside safe area '+JSON.stringify(m));
       assert.ok(body[0]>=-2 && body[2]<=w+2,'character clipped horizontally '+JSON.stringify({m,body}));
       report.matrixCount++;
       if(w===1280 && id==='xiaoman'){
         await ready(page);
         await page.evaluate(()=>document.querySelector('#toast')?.classList.add('hidden'));
         await page.screenshot({path:EXTRA+'/'+room+'.png'});
       }
     }
   }
   await ctx.close();
 }

 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await ctx.newPage();watch(page,'mobile');
 await page.goto(URL,{waitUntil:'networkidle',timeout:45000});
 await page.click('[data-room-id="rv02_kitchen"]');
 await ready(page);
 await page.waitForTimeout(3200);
 report.mobile.push(await measure(page));
 assert.equal(report.mobile[0].landscape,false);
 assert.ok(report.mobile[0].head>=0);
 await page.screenshot({path:OUT+'/deck_v3_03_mobile_kitchen.png'});

 // Drag across the background; the room must remain unchanged.
 const before=await page.evaluate(()=>document.querySelector('#rv-pan-canvas').style.transform);
 await page.mouse.move(385,60);await page.mouse.down();
 await page.mouse.move(250,60,{steps:8});await page.mouse.up();
 await page.waitForTimeout(400);
 report.pan={before,after:await page.evaluate(()=>document.querySelector('#rv-pan-canvas').style.transform),room:await page.evaluate(()=>window.__DECK_APP__.getState().activeRvRoom)};
 assert.notEqual(report.pan.before,report.pan.after);
 assert.equal(report.pan.room,'rv02_kitchen');

 await page.setViewportSize({width:844,height:390});
 await page.waitForTimeout(500);
 const rotated=await measure(page);report.mobile.push(rotated);
 assert.ok(rotated.landscape && rotated.span>=72 && rotated.span<=78,JSON.stringify(rotated));
 await page.screenshot({path:EXTRA+'/mobile-landscape.png'});

 await page.setViewportSize({width:390,height:844});
 await page.waitForTimeout(500);
 const restored=await measure(page);report.mobile.push(restored);
 assert.equal(restored.landscape,false);
 assert.equal(restored.visibleSprites,1);

 await page.click('[data-room-id="rv08_lounge"]');
 await ready(page);
 const lounge=await measure(page);report.mobile.push(lounge);
 assert.equal(lounge.landscape,false);
 assert.equal(await page.locator('#rv-fg-mask').evaluate(e=>e.classList.contains('hidden')),false);
 await page.screenshot({path:EXTRA+'/mobile-lounge.png'});

 await page.click('#btn-map');
 assert.equal(await page.locator('.map-oc-badge').count(),4);
 await page.click('#close-map');
 await ctx.close();
}finally{
 await browser.close();
 report.errors=errors;
 console.log(JSON.stringify(report,null,2));
}
if(errors.console.length||errors.page.length||errors.http.length) process.exitCode=1;
