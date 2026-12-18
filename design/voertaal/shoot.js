// The screens behind make.py: the public app (voertaal.netlify.app), opened as any visitor would, nothing saved or sent.
//   node design/voertaal/shoot.js   then   py design/voertaal/make.py .tmp-perf/voertaal/raw
// "home.png" is the first frame of record.js, which films the phone's loop (run from the repo root, frames and times
// go to .tmp-perf/voertaal/frames; ffmpeg joins them at 30 frames a second).
const { chromium } = require("C:/Users/awlic/.claude/jobs/8b5be970/tmp/node_modules/playwright");
const R=".tmp-perf/voertaal/raw/",B="https://voertaal.netlify.app";const HET=new Set("adres bedrijf werk gesprek kantoor nummer telefoonnummer team land jaar woord huis boek meisje kind e-mailadres project museum probleem weekend begin".split(" "));
(async()=>{const b=await chromium.launch({executablePath:"C:/Users/awlic/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe",args:["--hide-scrollbars"]});
const mk=async(w,h,d)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:d,colorScheme:"light",locale:"en-GB"});const p=await c.newPage();p.W=(ms)=>p.waitForTimeout(ms);p.go=async(u)=>{await p.goto(B+u);await p.W(1500);};
 p.top=(re,top)=>p.evaluate(([re,top])=>{const m=document.querySelector("main");const sc=[m,document.scrollingElement].find(e=>e.scrollHeight>e.clientHeight+4)||m;const el=[...m.querySelectorAll("h1,h2,h3,h4,p,span,dt,th,td,div,li")].filter(e=>e.offsetParent&&new RegExp(re).test(e.textContent.trim())).sort((a,b)=>a.textContent.length-b.textContent.length)[0];if(!el)return "none "+re;const base=sc===m?m.getBoundingClientRect().top:0;sc.scrollTop+=el.getBoundingClientRect().top-base-top;return el.textContent.trim().slice(0,30);},[re,top]);
 p.shot=(n)=>p.screenshot({path:R+n+".png"});return p;};
let p=await mk(320,692,2.5);
await p.go("/");console.log(await p.top("^Basis$",34));await p.W(300);await p.shot("map");
await p.go("/unit/b1-04/doelen");console.log(await p.top("^Het sollicitatiegesprek$",24));await p.W(300);await p.shot("b104");
p=await mk(390,844,2);
await p.go("/unit/a2-05/doelen");console.log(await p.top("^Omdat$",24));await p.W(300);await p.shot("goal");
await p.go("/unit/a2-05/regel-2");console.log(await p.top("^omdat, dat, als",20));await p.W(300);await p.shot("rule");console.log(await p.top("^Linking word",20));await p.W(300);await p.shot("rule2");
await p.go("/unit/a2-05/woorden");console.log(await p.evaluate(()=>[...document.querySelectorAll("main h2,main h3")].map(h=>h.textContent.trim()).join(" | ")));console.log(await p.top("^het-words",420));await p.W(300);await p.shot("words");
for(let t=0;t<9;t++){await p.go("/oefenen/dehet");let het=0,last="";for(let i=0;i<7;i++){const w=await p.evaluate(()=>{const m=document.querySelector("main").innerText.split("\n").map(s=>s.trim()).filter(Boolean);const k=m.findIndex(s=>/^\d+ of \d+$/.test(s));return m[k+1];});last=w;if(i===6)break;const a=HET.has(w)?"het":"de";if(a==="het")het++;await p.getByRole("button",{name:new RegExp("^"+a+"\\b")}).first().click();await p.W(900);}console.log("game",t,het,last);if(het>=2&&het<=3)break;}await p.mouse.move(2,2);console.log(await p.top("^\\d+ of \\d+$",20));await p.W(300);await p.shot("dehet");
const up=(p,v)=>p.evaluate((v)=>{for(const e of [document.querySelector("main"),document.scrollingElement])e.scrollTop=v;},v);
for(let t=0;t<9;t++){await p.goto(B+"/oefenen/zinsbouw");await p.waitForTimeout(1500);if(/Who are you/.test(await p.evaluate(()=>document.querySelector("main").innerText)))break;}
const tap=async(n)=>{await p.getByRole("button",{name:n,exact:true}).last().click();await p.waitForTimeout(400);};
await tap("Wie");await p.mouse.move(2,2);await up(p,36);await p.waitForTimeout(300);await p.screenshot({path:R+"zin1.png"});
await tap("ben");await tap("jij");await tap("Check");await p.waitForTimeout(900);await p.mouse.move(2,2);await up(p,36);await p.waitForTimeout(300);await p.screenshot({path:R+"zin2.png"});
p=await mk(1440,900,1.6667);await p.goto(B+"/");await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>{const m=document.querySelector("main");const a=[...m.querySelectorAll("a,button,li,span")].filter(e=>/^A1\s*Basis$/.test(e.textContent.trim())).sort((x,y)=>x.textContent.length-y.textContent.length)[0];const d=a.getBoundingClientRect().top-34;document.scrollingElement.scrollTop+=d;m.scrollTop+=0;return [a.tagName,d,a.getBoundingClientRect().top];}));
await p.waitForTimeout(400);await p.screenshot({path:R+"wide1.png"});const bars=await p.evaluate(()=>{const seen=new Set();return [...document.querySelectorAll(".level-print")].map(l=>[...l.querySelectorAll(".print")].map(r=>[...r.querySelectorAll(".print-w")].map(w=>[(w.className.match(/wt-(\w+)/)||[])[1],+getComputedStyle(w).flexGrow,w.className.includes("is-clause")?2:w.className.includes("is-start")?1:0]))).filter(l=>{const k=JSON.stringify(l);if(seen.has(k))return false;seen.add(k);return l.length;});});
require("fs").writeFileSync("design/voertaal/course-map.json",JSON.stringify(bars));console.log("levels",bars.map(l=>l.length));
await b.close();})()
