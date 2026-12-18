// The screens behind make.py: the public app (voertaal.netlify.app), opened as any visitor would, nothing saved or sent.
//   node design/voertaal/shoot.js   then   py design/voertaal/make.py .tmp-perf/voertaal/raw
// "home.png" is the loop's first frame: record.js films the app, loop.py makes the loop (both from the repo root).
// No made-up progress: every screen is what a first visit shows.
const { chromium } = require("C:/Users/awlic/.claude/jobs/8b5be970/tmp/node_modules/playwright");
const R=".tmp-perf/voertaal/raw/",B="https://voertaal.netlify.app";const HET=new Set("adres bedrijf werk gesprek kantoor nummer telefoonnummer team land jaar woord huis boek meisje kind e-mailadres project museum probleem weekend begin".split(" "));
(async()=>{const b=await chromium.launch({executablePath:"C:/Users/awlic/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe",args:["--hide-scrollbars"]});
const mk=async(w,h,d)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:d,colorScheme:"light",locale:"en-GB"});const p=await c.newPage();p.W=(ms)=>p.waitForTimeout(ms);p.go=async(u)=>{await p.goto(B+u);await p.W(2600);};
 p.top=(re,top)=>p.evaluate(([re,top])=>{const m=document.querySelector("main");const sc=[m,document.scrollingElement].find(e=>e.scrollHeight>e.clientHeight+4)||m;const el=[...m.querySelectorAll("h1,h2,h3,h4,p,span,dt,th,td,div,li")].filter(e=>e.offsetParent&&new RegExp(re).test(e.textContent.trim())).sort((a,b)=>a.textContent.length-b.textContent.length)[0];if(!el)return "none "+re;const base=sc===m?m.getBoundingClientRect().top:0;sc.scrollTop+=el.getBoundingClientRect().top-base-top;return el.textContent.trim().slice(0,30);},[re,top]);
 p.shot=(n)=>p.screenshot({path:R+n+".png"});return p;};
let p=await mk(320,692,2.5);
await p.go("/");await p.getByRole("button",{name:"B1",exact:true}).click();await p.mouse.move(2,2);await p.W(1500);await p.shot("start");
p=await mk(320,692,2.5);await p.go("/unit/b1-04/doelen");console.log(await p.evaluate(()=>{const m=document.querySelector("main");m.scrollTop+=m.querySelector("h1").getBoundingClientRect().top-m.getBoundingClientRect().top-16;return m.querySelector("h1").textContent;}));await p.W(900);await p.shot("b104");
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
p=await mk(1440,900,1.6667);await p.go("/");await p.getByRole("button",{name:/Look around first/}).click();await p.W(1800);
await p.evaluate(()=>{const h=[...document.querySelectorAll("main h2")].find(h=>/^A1/.test(h.textContent.trim()));document.scrollingElement.scrollTop+=h.getBoundingClientRect().top-112;});await p.mouse.move(2,2);await p.W(1500);await p.shot("wide1");
await b.close();})()
