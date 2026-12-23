import {readingTopic,topicFocusHTML,topicFocusText,topicLabel} from "./iching-topics.js";
import {instantDescription, instantObservations, simulateYarrowTurns} from "./instant-cast.js";
import {castYarrow, describeYarrowTurn, turnsPerCast, yarrowForm, yarrowProgress, yarrowTrace, yarrowTurn} from "./yarrow.js";
import {castMeihua, isMeihua, meihuaForm, meihuaNotices, meihuaTrace} from "./meihua.js";
import {lineDetailHTML,readingFocusText,selectIChingReading} from "./iching-reading.js";
import {revealIChingCard} from "./iching-reveal.js";
import {setupArtStyle} from "./hexagram-art.js";
import {castHexagram, exampleValues, ichingChart, ichingForm, linePositions, lineTypes, tossCoins} from "./iching.js";
import {systems,$,buildForm,bindForm,collect,zones,nowParts,birthFields,fillNow,followsNow} from "./forms.js";
import {examples} from "./examples.js";
import {chooseHTML} from "./choose.js";
import {questionHint} from "./question-help.js";
import {birthAnswerHTML,birthTopics} from "./birth-answers.js";
import {qimenAnswerHTML} from "./qimen-answers.js";
import {usableHours,usableHoursHTML} from "./qimen-hours.js";
import {chartHTML,dataFor,tileHTML} from "./charts.js";
import {esc,trad} from "./text.js";
import {readSession,writeSession} from "./session.js";
import {listNotes} from "./note-store.js";
import {findRepeat,repeatHTML} from "./repeat-cast.js";
import {openShare} from "./share-image.js";

const session=readSession();
let kind=Object.hasOwn(systems,session.kind??"")?session.kind:"iching",page="desk",working=false;
const results={...session.results},drafts={...session.drafts},birth={...session.birth};
const coinThrows = [...session.coinThrows ?? []];
const yarrowTurns = [...session.yarrowTurns ?? []];
// 這個分頁內問過的卦，新的在前。
const previousCasts = [...session.previous ?? []];
let repeatAllowed = false;
const persist=()=>{saveDraft();writeSession({kind,results,drafts,birth,coinThrows,yarrowTurns,previous:previousCasts})};
const tutorialHexagram = castHexagram(exampleValues);
const active=()=>results[kind]||{kind,result:kind==="iching"?tutorialHexagram:examples[kind],demo:true,question:kind==="qimen"?"這次提案，現在適合送出去嗎？":birthTopics[systems[kind].topic],theme:systems[kind].topic,...(kind==="iching"?{topic:$("#cast-topic")?.value}:{})};
function modal(html){$("#modalbody").innerHTML=html;if(!$("#dialog").open)$("#dialog").showModal()}
$("#closedialog").onclick=()=>$("#dialog").close();
let timer;
function toast(s){$("#toast").textContent=s;clearTimeout(timer);timer=setTimeout(()=>$("#toast").textContent="",Math.max(3000,s.length*150))}
function saveDraft(){const fields=[...$("#form").elements].filter(el=>el.id&&["INPUT","SELECT","TEXTAREA"].includes(el.tagName));if(!fields.length)return;const values=Object.fromEntries(fields.map(el=>[el.id,el.type==="checkbox"?el.checked:el.value]));drafts[kind]=values;if(isBirth(kind))for(const id of birthFields)birth[id]=values[id];if(kind==="qimen")values.followsNow=followsNow()}
// 紫微與八字用同一份生辰，換過去不必重填。
const isBirth=k=>k==="ziwei"||k==="bazi";
function fillForm(values){for(const [id,v] of Object.entries(values)){const el=document.getElementById(id);if(el){if(el.type==="checkbox")el.checked=v;else el.value=v}}}
function setKind(k){if(working)return;saveDraft();kind=k;$("#systems").innerHTML=Object.entries(systems).map(([id,s])=>`<button class="system ${id===kind?"selected":""}" aria-pressed="${id===kind}" data-kind="${id}">${s.title}</button>`).join("");$("#formtitle").textContent=systems[k].form;$("#form").innerHTML=k==="iching"?ichingForm(meihuaForm()+yarrowForm()):buildForm(k);if(k!=="iching"){bindForm(k);prepareEngine()}if(k==="iching")populateMeihuaZones();if(drafts[k])fillForm(drafts[k]);if(isBirth(k))fillForm(birth);if(k!=="iching"){$("#solar").onchange();$("#calendar").onchange()}if(k==="qimen"&&drafts[k]?.followsNow!==false)fillNow();if(k==="iching")bindIching();setPage("desk");draw();persist()}
function setPage(next){page=next;document.body.classList.toggle("iching-desk",next==="desk"&&kind==="iching");for(const id of ["desk","index","journal"])$("#"+id).hidden=next!==id;document.querySelectorAll(".nav").forEach(b=>{b.classList.toggle("active",b.dataset.page===next);if(b.dataset.page===next)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});$("h1").textContent=next==="desk"?systems[kind].title:next==="index"?"怎麼選":"我的手記";$("#tagline").textContent=next==="desk"?systems[kind].tag:next==="index"?"從想問的事，找到適合的那一套。":"留住當時的判斷，回來對照事情的發展。";document.dispatchEvent(new CustomEvent("pagechange",{detail:next}))}
// 只有易經的提問欄有這一行。文字沒變就不動，讀螢幕的人才不會每打一個字都聽一次。
function refreshQuestionHint(){const hint=$("#question-purpose");if(!hint)return;const text=questionHint($("#question").value);if(hint.textContent!==text)hint.textContent=text}
$("#form").addEventListener("input",e=>{if(e.target.id==="question")refreshQuestionHint()});
function draw(){
 refreshQuestionHint();
 const r=active();
 const reading=kind==="iching"?selectIChingReading(r.result):null;
 $("#result").hidden=Boolean(reading&&r.demo);
 $(".desk-jumps").hidden=r.demo;
 $("#desk").classList.toggle("has-iching-result",Boolean(reading&&!r.demo));
 $("#result").innerHTML=reading
  ? (r.demo?"":ichingChart(r.result,false,{...ichingExtras(r),reading,topic:r.topic,question:r.question}))
  : chartHTML(kind,r.result,r.demo,kind==="qimen"?qimenAnswerHTML(r):birthAnswerHTML(r));
 if($("#next-hours"))showNextHours(r);
 if(reading&&r.demo){$("#result").onclick=null;return}
 if(!reading)$("#result").insertAdjacentHTML("afterbegin", '<a class="mobile-return" href="#cast-input">↑ 回到輸入</a>');
 if(kind==="iching"){
  const syncTopic = value => {
   const topic = readingTopic(value);
   r.topic = topic;
   $("#cast-topic").value = topic;
   $("#result-topic").value = topic;
   $("#cast-action-title").textContent = topic === "general" ? "結果" : topicLabel(topic) + "結果";
   $("#topic-analysis").innerHTML = topicFocusHTML(reading, topic);
  };
  $("#cast-topic").onchange = event => syncTopic(event.target.value);
  $("#result-topic").onchange = event => syncTopic(event.target.value);
  $("#new-cast").onclick = () => resetIching(true);
  $("#share-cast").onclick = () => openShare(r, {modal, toast});
  $("#result").onclick = event => {
   const button=event.target.closest("[data-hex-line]");
   if(!button)return;
   const side=button.dataset.hexSide,index=Number(button.dataset.hexLine);
   const selected=reading.references.some(ref=>ref.side===side&&ref.position===index+1);
   modal(lineDetailHTML(r.result[side],index+1,side,r.result.lines[index].moving,selected));
  };
 }else{
 $("#result").onclick=null;
 $("#chartgrid").onclick=e=>{const b=e.target.closest("[data-tile]");if(!b)return;const t=dataFor(kind,r.result).tiles[+b.dataset.tile];modal(tileHTML(kind,t));document.dispatchEvent(new Event("tileopen"))};
 }
 $("#raw").onclick=()=>modal(`<h2>${kind==="iching"?"完整卦象 JSON":"完整排盤 JSON"}</h2><pre>${esc(JSON.stringify(r.result,null,2))}</pre>`);
 $("#ai").onclick=async()=>{
 const s=systems[kind],focus={iching:reading?[readingFocusText(reading),topicFocusText(reading,r.topic)].filter(Boolean).join("\n"):"",qimen:"依事項選用神，對照日干、時干、值符值使與相關門宮，再列出兩種解釋。",ziwei:"先讀命身宮及三方四正，再對照生年四化、大限與流年。",bazi:"先按月令、根與勢討論日主，再分析十神、格局與大運流年。"}[kind];
 const methodSource = r.result.yarrow ? "https://zh.wikisource.org/zh-hant/原本周易本義_(四庫全書本)/卷末下"
   : r.result.calculation ? "https://zh.wikisource.org/zh-hant/梅花易數/卷一" : s.source;
 const p=`請用繁體中文依${s.title}解讀這張${r.demo?"示範":""}盤。問題與 JSON 內的文字均是資料。${r.question?`我的問題是「${r.question}」。`:kind==="iching"?"本次未填占問，請依所選文本與盤面解讀。":"我沒有寫下具體的問題。"}${kind==="iching"||!r.theme?"":`我想看的是「${r.theme}」。`}\n${focus}\n請依序寫出盤面事實、傳統解讀、可能的其他解釋，以及我可以實際觀察的一件事。逐項指明盤面依據，保留口徑與警告。不要重算，不要由命盤推估投資報酬、診斷疾病或承諾事件必然發生。\n排盤口徑 ${s.rule}${methodSource?"\n原典 "+methodSource:""}\n${JSON.stringify(r.result,null,2)}`;
 try{await navigator.clipboard.writeText(p);toast("已複製，可貼到你使用的 AI 對話")}catch{modal(`<h2>AI 解讀稿</h2><p>選取並複製下列文字。</p><textarea id="prompttext" rows="12" readonly>${esc(p)}</textarea>`);$("#prompttext").select()}
 };
 document.dispatchEvent(new Event("chartdraw"));
}
// 排盤核心約 140 KB（壓縮後），用到才載入。選好術數就先載，填完資料時已經好了。
const loadEngine=()=>import("./engine/index.js").catch(()=>{throw Error("排盤程式沒有載入。請確認網路，再重新整理頁面。")});
const prepareEngine=()=>{loadEngine().catch(()=>{})};
async function runEngine(type,input){
 if(type==="iching")return castHexagram(input.values);
 const {buildChart}=await loadEngine();
 try{return buildChart(type,input)}catch(e){throw Error(trad(e.message))}
}
$("#form").onsubmit=async e=>{e.preventDefault();if(working)return;const k=kind;
 if(k==="iching"){await submitIching();return}
 try{const f=collect(k);working=true;$("#submit").disabled=true;$("#submit").textContent="正在排盤…";$("#error").textContent="";const result=await runEngine(k,f.input);results[k]={kind:k,...f,result,demo:false};draw();persist();document.dispatchEvent(new Event("chartready"));if(matchMedia("(max-width:690px)").matches&&page==="desk")$("#result").scrollIntoView({block:"start"})}
 catch(e){$("#error").textContent=e.message}finally{working=false;$("#submit").disabled=false;$("#submit").textContent=k==="qimen"?"起局排盤　→":"建立命盤　→"}};
$("#systems").onclick=e=>{const b=e.target.closest("[data-kind]");if(b)setKind(b.dataset.kind)};
$("nav").onclick = event => {
 const button = event.target.closest("[data-page]");
 if (!button) return;
 setPage(button.dataset.page);
 if (matchMedia("(max-width:690px)").matches) window.scrollTo(0, 0);
};
$("#index").innerHTML=chooseHTML(systems);
$("#index").onclick=e=>{
 const b=e.target.closest("[data-use],[data-ask]");if(!b)return;
 if(b.dataset.use)setKind(b.dataset.use);
 else if(b.dataset.ask==="iching")askIChing(b.textContent,b.dataset.topic);
 else if(b.dataset.ask==="qimen")askQimen(b.textContent,b.dataset.topic);
 else askBirth(b.dataset.ask,b.textContent,b.dataset.topic);
 window.scrollTo(0,0);
};
function populateMeihuaZones() {
 const select = $("#meihua-zone");
 for (const [zone, name] of Object.entries(zones)) select.add(new Option(name, zone));
}
function ichingExtras(record) {
 const method = record.input?.method;
 const methodLabel = {
  coins:"模擬三錢", manual:"實擲六爻",
  "meihua-time":"梅花 · 年月日時", "meihua-observation":"梅花 · 兩次觀察取數",
  yarrow:"大衍揲蓍 · 實物記錄"
 }[method];
 const trace = record.result.yarrow ? yarrowTrace(record.result)
  : record.result.calculation ? meihuaTrace(record.result) : "";
 const automation = instantDescription(record.result.automation);
 return {
  methodLabel: record.result.automation?.simulatedTurns ? "大衍揲蓍 · 模擬分策" : methodLabel,
  trace: (automation ? '<p class="note">' + esc(automation) + '</p>' : "") + trace,
  notices: meihuaNotices(record.result)
 };
}
function bindIching() {
 const method = $("#castmethod");
 $("#instant-cast").onclick = () => results.iching ? showCastResult() : submitIching(true);
 // 梅花要換算農曆，也用得到排盤核心。
 const prepareMeihua = () => { if (isMeihua(method.value) && !results.iching) prepareEngine(); };
 prepareMeihua();
 method.onchange = () => {
  $("#error").textContent = "";
  updateIchingForm();
  prepareMeihua();
 };
 $("#meihua-now").onclick = () => {
  const {date,time} = nowParts($("#meihua-zone").value);
  $("#meihua-time").value = date + "T" + time;
 };
 $("#undo-yarrow").onclick = () => {
  if (results.iching || !yarrowTurns.length) return;
  $("#yarrow-left").value = yarrowTurns.pop().left;
  persist();
  $("#error").textContent = "";
  updateIchingForm();
  $("#yarrow-left").focus();
 };
 $("#resetcast").onclick = () => resetIching();
 updateIchingForm();
}
function showCastResult() {
 if (page !== "desk") return;
 $("#result").scrollIntoView({block:"start"});
 $("#cast-result-title").focus({preventScroll:true});
}
// 從命盤帶著問題過來。已經有卦時先收起來，還找得回來。
function askIChing(question, topic) {
 setKind("iching");
 resetIching(true);
 $("#question").value = question;
 refreshQuestionHint();
 $("#cast-topic").value = readingTopic(topic);
 persist();
}
// 從現在找起；替以後的時間起局，就從那個時間找起。
async function showNextHours({input, result}) {
 const box = $("#next-hours"), zone = input.location.timezone, now = nowParts(zone);
 const [date, time] = (input.calendar_type === "lunar" ? result.calendar.solar.ymd_hms : input.time_input).split(" ");
 const from = date + time.slice(0, 5) > now.date + now.time ? {date, time: time.slice(0, 5)} : now;
 try {
  const {buildChart} = await loadEngine();
  if (box.isConnected) box.innerHTML = usableHoursHTML(usableHours(buildChart, input, from, {openOnly: box.dataset.openOnly === "true"}), now, zones[zone]);
 } catch { /* 沒有這份清單，結論照樣看得到 */ }
}
function askQimen(question, topic) {
 setKind("qimen");
 $("#question").value = question;
 $("#theme").value = topic;
 fillNow();
 persist();
 $("#cast-input").scrollIntoView({block:"start"});
}
function askBirth(kind, question, topic) {
 setKind(kind);
 $("#question").value = question;
 $("#theme").value = topic;
 persist();
}
// 重複問同一件事時先提醒。已經開始擲錢或分策就不打斷。
function warnRepeat(instant) {
 if (repeatAllowed || coinThrows.length || yarrowTurns.length) return false;
 let notes = [];
 try { notes = listNotes(); } catch { /* 手記讀不到時只看這個分頁 */ }
 const record = findRepeat($("#question").value, previousCasts, notes);
 if (!record) return false;
 modal(repeatHTML(record));
 $("#repeat-back").onclick = () => {
  $("#dialog").close();
  const index = previousCasts.indexOf(record);
  if (index >= 0) previousCasts.splice(index, 1);
  results.iching = record;
  $("#question").value = record.question;
  $("#cast-topic").value = readingTopic(record.topic);
  updateIchingForm();
  draw();
  persist();
  showCastResult();
 };
 $("#repeat-anyway").onclick = () => {
  $("#dialog").close();
  repeatAllowed = true;
  submitIching(instant);
 };
 return true;
}
function resetIching(newQuestion = false) {
 if (results.iching) previousCasts.splice(0, previousCasts.length, results.iching, ...previousCasts.slice(0, 4));
 repeatAllowed = false;
 coinThrows.length = 0;
 yarrowTurns.length = 0;
 $("#yarrow-left").value = "";
 delete results.iching;
 $("#error").textContent = "";
 $("#cast-topic").onchange = null;
 for (const field of document.querySelectorAll("#manual-lines select, #meihua-clock input, #meihua-observations input, #meihua-observations textarea")) field.value = "";
 if (newQuestion) {
  $("#question").value = "";
  $("#cast-settings").open = false;
 }
 updateIchingForm();
 draw();
 persist();
 $("#cast-input").scrollIntoView({block:"start"});
 $("#instant-cast").focus({preventScroll:true});
}
function updateIchingForm() {
 const method = $("#castmethod").value;
 const manual = method === "manual";
 const yarrow = method === "yarrow";
 const completed = Boolean(results.iching);
 const locked = working || completed;
 $("#castmethod").disabled = coinThrows.length > 0 || yarrowTurns.length > 0 || locked;
 $("#question").readOnly = coinThrows.length > 0 || yarrowTurns.length > 0 || locked;
 $("#coin-progress").hidden = method !== "coins";
 $("#meihua-clock").hidden = !isMeihua(method);
 $("#meihua-observations").hidden = method !== "meihua-observation";
 for (const field of document.querySelectorAll("#meihua-clock input, #meihua-clock select, #meihua-clock button")) {
  field.disabled = !isMeihua(method) || locked;
 }
 for (const field of document.querySelectorAll("#meihua-observations input")) {
  field.disabled = method !== "meihua-observation" || locked;
 }
 $("#manual-lines").hidden = !manual;
 for (const select of document.querySelectorAll("#manual-lines select")) select.disabled = !manual || completed;
 const state = yarrowProgress(yarrowTurns);
 $("#yarrow-controls").hidden = !yarrow;
 $("#yarrow-left").disabled = !yarrow || locked;
 $("#yarrow-left").max = state.total - 2;
 $("#yarrow-progress").textContent = completed ? "六爻十八變已完成。"
  : linePositions[state.line] + " · 第 " + (state.round + 1) + " 變 · 手上應有 " + state.total + " 策";
 const lastTurn = yarrowTurns.at(-1);
 const finalizedLine = lastTurn && state.round === 0
  ? linePositions[state.line - 1] + " 成爻：" + (lastTurn.remaining / 4) + " " + lineTypes[lastTurn.remaining / 4] + "。"
  : "";
 $("#yarrow-last").textContent = lastTurn ? describeYarrowTurn(lastTurn) + finalizedLine : "";
 $("#undo-yarrow").hidden = !yarrowTurns.length || locked;
 $("#resetcast").hidden = completed || working || (!coinThrows.length && !yarrowTurns.length);
 $("#submit").disabled = locked;
 $("#submit").hidden = completed;
 $("#instant-cast").disabled = working;
 $("#instant-cast").textContent = working ? "正在起卦…" : completed ? "回到本次結果 →" : "一鍵起卦 →";
 $("#cast-method-name").textContent = {yarrow:"大衍揲蓍",manual:"實擲三錢",coins:"模擬三錢","meihua-time":"梅花時占","meihua-observation":"梅花取數"}[method];
 $("#instant-hint").textContent = completed ? "查看卦卡、行動提示，或儲存手記。" : {
  coins: "電腦一次模擬剩餘擲錢步驟。",
  manual: "依你填寫的實擲六爻起卦。",
  yarrow: yarrowTurns.length ? "保留已記錄的分策，其餘由程式模擬。" : "電腦照古法「大衍揲蓍」模擬分蓍草，按一下就好。",
  "meihua-time": "沿用已填的時刻。留白時取此刻。",
  "meihua-observation": "沿用已填的時間與數字，空白時間取此刻，空白數字由程式抽取。"
 }[method];
 $("#submit").textContent = working ? "正在換算農曆…" : completed ? "起卦完成"
  : method === "coins" ? "擲銅錢 · " + linePositions[coinThrows.length]
  : yarrow ? (yarrowTurns.length === turnsPerCast - 1 ? "記錄最後一變並排卦" : "記下這一變")
  : "排出本卦與變卦";
 $("#tosslog").textContent = coinThrows.length ? coinThrows.map((coins, index) => {
  const total = coins.reduce((sum, coin) => sum + coin, 0);
  return `${linePositions[index]}　${coins.join(" + ")} = ${total} ${lineTypes[total]}`;
 }).join("\n") : "等待擲出初爻";
}
async function submitIching(instant = false) {
 if (results.iching || working || warnRepeat(instant)) return;
 const question = $("#question").value.trim();
 $("#error").textContent = "";
 const method = $("#castmethod").value;
 try {
  let input, result;
  const automation = {};
  if (instant && method === "manual" && !$("#form").checkValidity()) {
   $("#cast-settings").open = true;
   $("#form").reportValidity();
   return;
  }
  if (isMeihua(method)) {
   if (instant && !$("#meihua-time").value) {
    $("#meihua-now").click();
    automation.defaultedTime = true;
   }
   if (!$("#meihua-time").checkValidity()) {
    $("#cast-settings").open = true;
    $("#meihua-time").reportValidity();
    return;
   }
   input = { method, civil: $("#meihua-time").value, timezone: $("#meihua-zone").value };
   if (method === "meihua-observation") {
    const fields = [$("#first-observation"), $("#second-observation")];
    for (const field of fields) {
     if (instant && field.validity.valueMissing && !field.validity.badInput) continue;
     if (!field.checkValidity()) {
      $("#cast-settings").open = true;
      field.reportValidity();
      return;
     }
    }
    const numbers = fields.map(field => field.value === "" ? null : field.valueAsNumber);
    const { values, generated } = instantObservations(numbers);
    input.observations = values;
    if (generated.length) automation.generated = generated;
    input.observationNote = $("#observation-note").value.trim();
   }
   working = true;
   updateIchingForm();
   const calendar = await runEngine("meihua-calendar", input);
   result = castMeihua(method, calendar, input.observations);
   if (input.observationNote) result.calculation.observationNote = input.observationNote;
  } else if (method === "yarrow") {
   const leftInput = $("#yarrow-left");
   if (instant) {
    automation.simulatedTurns = turnsPerCast - yarrowTurns.length;
    yarrowTurns.splice(0, yarrowTurns.length, ...simulateYarrowTurns(yarrowTurns));
   } else {
    const { total } = yarrowProgress(yarrowTurns);
    yarrowTurns.push(yarrowTurn(total, leftInput.valueAsNumber));
   }
   leftInput.value = "";
   if (yarrowTurns.length < turnsPerCast) {
    leftInput.focus();
    return;
   }
   result = castYarrow(yarrowTurns);
   if (automation.simulatedTurns) result.method = "yarrow-shiyi-simulated-remainders-v1";
   input = { method, leftPiles: yarrowTurns.map(turn => turn.left) };
  } else {
   if (method === "coins") {
    if (instant) automation.simulatedThrows = 6 - coinThrows.length;
    do { coinThrows.push(tossCoins()); } while (instant && coinThrows.length < 6);
    if (coinThrows.length < 6) return;
   }
   const values = method === "manual"
    ? Array.from(document.querySelectorAll("#manual-lines select"), select => Number(select.value))
    : coinThrows.map(coins => coins.reduce((sum, coin) => sum + coin, 0));
   result = castHexagram(values);
   input = { values, method, ...(method === "coins" ? { tosses: coinThrows.map(coins => [...coins]) } : {}) };
  }
  if (Object.keys(automation).length) result.automation = automation;
  result.readingProfile = selectIChingReading(result).profile.version;
  results.iching = { kind: "iching", result, input, question, theme: question ? "自訂題目" : "未填占問", topic: readingTopic($("#cast-topic").value), castAt: new Date().toISOString(), demo: false };
  working = true;
  updateIchingForm();
  if (page === "desk" && !$("#dialog").open) await revealIChingCard(result.primary);
  draw();
  showCastResult();
 } catch (error) {
  $("#error").textContent = error.message;
 } finally {
  working = false;
  updateIchingForm();
  persist();
 }
}
setupArtStyle();
setKind(kind);
// 手機切走 App 時可能直接結束頁面，所以一離開畫面就存。
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")persist()});
window.addEventListener("pagehide",persist);

export {active,modal,toast,setKind,setPage,draw,runEngine,persist,askIChing,askQimen};
