// records the real app laid out at 320 x 692 (the phone's proportions, so its type stays large) and drawn 2.5 times
// larger, as frames with their times
const { chromium } = require("C:/Users/awlic/.claude/jobs/8b5be970/tmp/node_modules/playwright"); const fs=require("fs");
const OUT=".tmp-perf/voertaal/frames/"; fs.rmSync(OUT,{recursive:true,force:true}); fs.mkdirSync(OUT,{recursive:true});
const HET=new Set("adres bedrijf werk gesprek kantoor nummer telefoonnummer team land jaar woord huis boek meisje kind e-mailadres project museum probleem weekend begin".split(" "));
(async()=>{const b=await chromium.launch({executablePath:"C:/Users/awlic/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe",args:["--force-device-scale-factor=2.5","--hide-scrollbars"]});
const c=await b.newContext({viewport:null,colorScheme:"light",locale:"en-GB"});const p=await c.newPage();const cdp=await c.newCDPSession(p);await cdp.send("Emulation.setDeviceMetricsOverride",{width:320,height:692,deviceScaleFactor:0,mobile:false});const er=[];p.on("pageerror",e=>er.push(e.message));
await p.addInitScript(()=>{
 // the page's own scroller, moved with an ease
 window.__to=(y,ms=700)=>new Promise(r=>{const m=document.querySelector("main"),a=m.scrollTop,t0=performance.now();const k=(t)=>{const u=Math.min(1,(t-t0)/ms),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;m.scrollTop=a+(y-a)*e;u<1?requestAnimationFrame(k):r(m.scrollTop);};requestAnimationFrame(k);});
});
const B="https://voertaal.netlify.app";const W=(ms)=>p.waitForTimeout(ms);
const toText=(re,top,ms)=>p.evaluate(async([re,top,ms])=>{const m=document.querySelector("main");const el=[...m.querySelectorAll("*")].filter(e=>e.children.length===0||/^(H\d|P|LABEL|BUTTON|A|SPAN)$/.test(e.tagName)).find(e=>new RegExp(re).test(e.textContent.trim())&&e.offsetParent);const y0=m.scrollTop;m.scrollTop=y0+100;const r1=el.getBoundingClientRect().top;m.scrollTop=y0;const r0=el.getBoundingClientRect().top;const per=(r0-r1)/((y0+100)-y0||1)||1;const want=m.getBoundingClientRect().top+top;return await window.__to(Math.max(0,y0+(r0-want)/per),ms);},[re,top,ms]);
const tap=async(l)=>{const r=await l.boundingBox();if(!r)throw new Error("no box");if(r.y+r.height>692)console.log("below the fold",r);await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await W(170);await p.mouse.up();};
await p.goto(B+"/");await W(2500);const y=await toText("^Sentence of the day$",30,10);await p.mouse.move(5,5);await W(600);
await p.screenshot({path:".tmp-perf/voertaal/r-home.png"});console.log("home scroll",y,await p.evaluate(()=>[innerWidth,document.querySelector("main").clientWidth]));
let n=0;const T=[];
cdp.on("Page.screencastFrame",async f=>{const k=String(n++).padStart(5,"0");fs.writeFileSync(OUT+k+".jpg",Buffer.from(f.data,"base64"));T.push([k,f.metadata.timestamp]);await cdp.send("Page.screencastFrameAck",{sessionId:f.sessionId}).catch(()=>{});});
await cdp.send("Page.startScreencast",{format:"jpeg",quality:95,everyNthFrame:1});
const t0=Date.now();const mark=(s)=>console.log(((Date.now()-t0)/1000).toFixed(1),s);
await W(2600);mark("to practice");await tap(p.locator("nav a:visible",{hasText:"Oefenen"}).last());await W(500);
await toText("^Games$",40,700);await W(500);
mark("de of het");await tap(p.locator("main a:visible",{hasText:"De of het"}).first());await W(900);
let hets=0;for(let i=0;i<4;i++){const w=await p.evaluate(()=>{const m=document.querySelector("main").innerText.split("\n").map(s=>s.trim()).filter(Boolean);const k=m.findIndex(s=>/^\d+ of \d+$/.test(s));return m[k+1];});const a=HET.has(w)?"het":"de";mark(w+" -> "+a);if(a==="het")hets++;await tap(p.getByRole("button",{name:new RegExp("^"+a+"\\b")}).first());await W(950);}
if(hets<1||hets>2){console.log("hets",hets);await b.close();process.exit(3);}
await tap(p.locator("main a:visible",{hasText:"Oefenen"}).first());await W(350);await toText("^Games$",40,500);await W(250);
mark("zinsbouw");await tap(p.locator("main a:visible",{hasText:"Zinsbouw"}).first());await W(500);await toText("^\\d of \\d$",16,600);await W(500);
console.log((await p.evaluate(()=>document.querySelector("main").innerText)).replace(/\n+/g," / ").slice(60,220));
const q=await p.evaluate(()=>document.querySelector("main").innerText);
const order=/Who are you/.test(q)?["Wie","ben","jij"]:null;if(!order)console.log("OTHER SENTENCE");
for(const w of order||[]){await tap(p.getByRole("button",{name:w,exact:true}).last());mark(w);await W(650);}
await W(200);await tap(p.getByRole("button",{name:"Check"}));mark("check");await W(700);console.log((await p.evaluate(()=>document.querySelector("main").innerText)).replace(/\n+/g," / ").slice(60,500));await W(2000);
await p.screenshot({path:".tmp-perf/voertaal/r-zin.png"});
mark("home");await tap(p.locator("nav a:visible",{hasText:"Cursus"}).last());await W(350);await toText("^Sentence of the day$",30,700);await p.mouse.move(5,5);await W(700);
await cdp.send("Page.stopScreencast");await p.screenshot({path:".tmp-perf/voertaal/r-home2.png"});
fs.writeFileSync(OUT+"times.json",JSON.stringify(T));console.log("frames",n,er.join("|")||"no errors");await b.close();})()
