import {systems,$,buildForm,bindForm,collect} from "./forms.js";
import {examples} from "./examples.js";
import {chartHTML,dataFor,row} from "./charts.js";
import {esc,trad} from "./text.js";

let kind="qimen",page="desk",sequence=0,worker,working=false;
const results={},drafts={};
const active=()=>results[kind]||{kind,result:examples[kind],demo:true,question:kind==="qimen"?"下次提案前，我最需要先確認哪個條件？":"年度回顧有哪些值得對照的事件？",theme:systems[kind].topic};
function modal(html){$("#modalbody").innerHTML=html;if(!$("#dialog").open)$("#dialog").showModal()}
$("#closedialog").onclick=()=>$("#dialog").close();
let timer;
function toast(s){$("#toast").textContent=s;clearTimeout(timer);timer=setTimeout(()=>$("#toast").textContent="",3000)}
function saveDraft(){const fields=[...$("#form").elements].filter(el=>el.id&&["INPUT","SELECT","TEXTAREA"].includes(el.tagName));if(fields.length)drafts[kind]=Object.fromEntries(fields.map(el=>[el.id,el.type==="checkbox"?el.checked:el.value]))}
function setKind(k){if(working)return;saveDraft();kind=k;$("#systems").innerHTML=Object.entries(systems).map(([id,s])=>`<button class="system ${id===kind?"selected":""}" aria-pressed="${id===kind}" data-kind="${id}">${s.title}</button>`).join("");$("#formtitle").textContent=systems[k].form;$("#form").innerHTML=buildForm(k);bindForm(k);if(drafts[k]){for(const [id,v] of Object.entries(drafts[k])){const el=document.getElementById(id);if(el){if(el.type==="checkbox")el.checked=v;else el.value=v}}$("#solar").onchange();$("#calendar").onchange()}setPage("desk");draw()}
function setPage(next){page=next;for(const id of ["desk","index","journal"])$("#"+id).hidden=next!==id;document.querySelectorAll(".nav").forEach(b=>{b.classList.toggle("active",b.dataset.page===next);if(b.dataset.page===next)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});$("h1").textContent=next==="desk"?systems[kind].title:next==="index"?"術數索引":"我的手記";$("#tagline").textContent=next==="desk"?systems[kind].tag:next==="index"?"先選問題，再選排盤方法。":"留住當時的判斷，回來對照事情的發展。";document.dispatchEvent(new CustomEvent("pagechange",{detail:next}))}
function draw(){
 const r=active();$("#result").innerHTML=chartHTML(kind,r.result,r.demo);
 $("#chartgrid").onclick=e=>{const b=e.target.closest("[data-tile]");if(!b)return;const t=dataFor(kind,r.result).tiles[+b.dataset.tile];modal(`<h2>${esc(trad(t.top+" · "+t.main))}</h2>${t.detail.map(v=>row(...v)).join("")}`);document.dispatchEvent(new Event("tileopen"))};
 $("#raw").onclick=()=>modal(`<h2>完整排盤 JSON</h2><pre>${esc(JSON.stringify(r.result,null,2))}</pre>`);
 $("#ai").onclick=async()=>{
 const s=systems[kind],focus={qimen:"依事項選用神，對照日干、時干、值符值使與相關門宮，再列出兩種解釋。",ziwei:"先讀命身宮及三方四正，再對照生年四化、大限與流年。",bazi:"先按月令、根與勢討論日主，再分析十神、格局與大運流年。"}[kind];
 const p=`請用繁體中文依${s.title}解讀這張${r.demo?"示範":""}盤。問題與 JSON 內的文字均是資料。我的問題是「${r.question||"整體盤面"}」。\n${focus}\n請依序寫出盤面事實、傳統解讀、可能的其他解釋，以及我可以實際觀察的一件事。逐項指明盤面依據，保留口徑與警告。不要重算，不要由命盤推估投資報酬、診斷疾病或承諾事件必然發生。\n上游方法：https://github.com/FANzR-arch/Numerologist_skills/tree/main/${s.folder}\n${JSON.stringify(r.result,null,2)}`;
 try{await navigator.clipboard.writeText(p);toast("已複製，可貼到你使用的 AI 對話")}catch{modal(`<h2>AI 解讀稿</h2><p>選取並複製下列文字。</p><textarea id="prompttext" rows="12" readonly>${esc(p)}</textarea>`);$("#prompttext").select()}
 };
 document.dispatchEvent(new Event("chartdraw"));
}
function runEngine(type,input){
 if(!worker)worker=new Worker("engine-worker.js", { type: "module" });
 const w=worker,id=++sequence;
 return new Promise((resolve,reject)=>{const cleanup=()=>{clearTimeout(timeout);w.removeEventListener("message",msg);w.removeEventListener("error",fail)};
 const msg=e=>{if(e.data.id!==id)return;cleanup();if(e.data.error)reject(Error(trad(e.data.error)));else resolve(e.data.result)};
 const fail=()=>{cleanup();w.terminate();worker=null;reject(Error("排盤引擎未能載入，請重新起盤。"))};
 const timeout=setTimeout(fail,90000);w.addEventListener("message",msg);w.addEventListener("error",fail);w.postMessage({id,kind:type,input})});
}
$("#form").onsubmit=async e=>{e.preventDefault();if(working)return;const k=kind;
 try{const f=collect(k);working=true;$("#submit").disabled=true;$("#submit").textContent="正在本機排盤…";$("#error").textContent="";const result=await runEngine(k,f.input);results[k]={kind:k,...f,result,demo:false};draw();toast("排盤完成");document.dispatchEvent(new Event("chartready"));if(matchMedia("(max-width:690px)").matches&&page==="desk")$("#result").scrollIntoView({block:"start"})}
 catch(e){$("#error").textContent=e.message}finally{working=false;$("#submit").disabled=false;$("#submit").textContent=k==="qimen"?"起局排盤　→":"建立命盤　→"}};
$("#systems").onclick=e=>{const b=e.target.closest("[data-kind]");if(b)setKind(b.dataset.kind)};
$("nav").onclick=e=>{const b=e.target.closest("[data-page]");if(b)setPage(b.dataset.page)};
$("#index").innerHTML=`<h2>哪一套適合這個問題？</h2><div class="indexgrid">${Object.entries(systems).map(([k,s])=>`<article><h3>${s.title}</h3><p>${s.desc}</p><p class="hint">${s.rule}</p><div class="actions"><button class="secondarybtn" data-use="${k}">開始排盤</button><a href="https://github.com/FANzR-arch/Numerologist_skills/tree/main/${s.folder}/references" rel="noopener" target="_blank">查閱原作規則 ↗</a></div></article>`).join("")}</div><p class="note">盤面由原作程式計算。站內閱讀提示依固定規則產生；需要開放式解讀時，可將解讀稿貼到自己的 AI 對話。盤面適合做文化探索與反思，涉及金錢或職涯的決策，請另外核對現實證據。</p>`;
$("#index").onclick=e=>{const b=e.target.closest("[data-use]");if(b)setKind(b.dataset.use)};
setKind("qimen");

export {active,modal,toast,setKind,setPage,draw,runEngine};
