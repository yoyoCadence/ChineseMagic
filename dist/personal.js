import {topicLabel} from "./iching-topics.js";
import {active,modal,toast,setPage,persist,askIChing,askQimen} from "./app.js";
import {systems,$} from "./forms.js";
import {dataFor} from "./charts.js";
import {esc,trad} from "./text.js";
import {installGuide} from "./tour.js";
import {dateAfter,defaultReviewDays,noteFacts,noteReading,noteTitle,isReviewed,judgementSummary,matchChoices,matchesNote,noteFilters,reviewChoices,reviewStatus} from "./note-review.js";
import {birthTopics} from "./birth-answers.js";
import {qimenTopics} from "./qimen-answers.js";
import {listNotes,notePrefix,readNotes} from "./note-store.js";
import {calendarFile,calendarFileName} from "./calendar-file.js";
import {maxBackupBytes,parseBackup,planImport} from "./note-backup.js";

function noteText(note){return [note.demo?"示範紀錄":"排盤手記",systems[note.kind].title,localDate(note.created),noteTitle(note),note.topic&&note.topic!=="general"?"問點 "+topicLabel(note.topic):"","", "我的判斷",note.hypothesis,"","驗證條件",note.evidence,"",...(note.reviewOn?["回來對照的日期 "+note.reviewOn,""]:[]),"事後結果",note.outcome||(note.match?"沒有寫":"尚未回顧"),...(note.match?["","和當時的判斷比",matchChoices[note.match]]:[])].join("\n")}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function storeNote(note){try{localStorage.setItem(notePrefix+note.id,JSON.stringify(note));return true}catch{toast("裝置儲存空間不足或儲存受限，請先匯出手記。");return false}}
function buildNote({noteId,...chart},hypothesis,evidence,reviewDays=0){return {...chart,id:crypto.randomUUID(),created:new Date().toISOString(),hypothesis,evidence,outcome:"",...(reviewDays?{reviewOn:dateAfter(reviewDays)}:{})}}
const reviewSelect=(id,selected)=>`<select id="${id}">${reviewChoices.map(([days,label])=>`<option value="${days}"${days===selected?" selected":""}>${label}</option>`).join("")}</select>`;
const reviewHint="到時候打開搖個籤，首頁會提醒你。這裡不會發通知，怕忘記就加到行事曆。";
const calendarHint="下載後點開檔案，就能加進行事曆。裡面只寫「回來對照」，不會寫你問了什麼。";
function addToCalendar(note){download(calendarFileName,calendarFile(note,new URL(".",location.href).href),"text/calendar;charset=utf-8");toast(calendarHint)}
function localDate(s){return new Intl.DateTimeFormat("zh-TW",{dateStyle:"medium",timeStyle:"short"}).format(new Date(s))}
function editNew(){
 const c=active(),v=dataFor(c.kind,c.result);modal(`<h2>寫入手記</h2><p class="hint">${esc(c.question||systems[c.kind].title)}${c.demo?"（示範盤局）":""}</p><form id="noteform" class="journalfields"><label for="hyp">我現在怎麼判斷？</label><textarea id="hyp" required maxlength="3000" placeholder="記下你現在的判斷，事後可以回來核對。"></textarea><label for="evidence">什麼觀察會讓我改變判斷？</label><textarea id="evidence" maxlength="3000" placeholder="${esc(v.question)}"></textarea><label for="review-days">什麼時候回來對照？</label>${reviewSelect("review-days",defaultReviewDays)}<p class="hint">${reviewHint}</p><label class="check" id="calendar-choice"><input type="checkbox" id="add-calendar"> 順便加到行事曆</label><button class="primary full">儲存到此裝置</button></form>`);
 $("#noteform").onsubmit=e=>{e.preventDefault();const h=$("#hyp").value.trim();if(!h){$("#hyp").focus();return}const note=buildNote(c,h,$("#evidence").value.trim(),Number($("#review-days").value));if(storeNote(note)){const calendar=note.reviewOn&&$("#add-calendar").checked;$("#dialog").close();toast("已存入我的手記");if(calendar)addToCalendar(note)}};
 $("#review-days").onchange=()=>{$("#calendar-choice").hidden=$("#review-days").value==="0"};
}
function showNote(n){
 const v=dataFor(n.kind,n.result);
 const topic=n.topic&&n.topic!=="general"?` · 問點 ${esc(topicLabel(n.topic))}`:"";
 const reflection=n.kind==="iching"
  ? `<label for="note-hypothesis">當時判斷</label><textarea id="note-hypothesis" maxlength="3000" placeholder="${reviewStatus(n).due?"當時沒寫就留空。知道結果後再補，容易記成自己早就料到。":"我現在傾向怎麼做？為什麼？"}">${esc(n.hypothesis)}</textarea><label for="note-evidence">驗證條件</label><textarea id="note-evidence" maxlength="3000" placeholder="看到什麼，就表示我的判斷錯了？">${esc(n.evidence)}</textarea>`
  : `<h3>當時判斷</h3><p class="noteview">${esc(n.hypothesis)}</p><h3>驗證條件</h3><p class="noteview">${esc(n.evidence||"建檔時未填寫")}</p>`;
 modal(`<h2>${esc(noteTitle(n))}</h2><p class="meta">${systems[n.kind].title} · ${localDate(n.created)}${topic}${n.demo?" · 示範紀錄":""}</p><div class="metrics">${v.metrics.map(x=>`<span class="metric">${esc(trad(x))}</span>`).join("")}</div><div class="note">${noteReading(n).map(x=>`<p>${esc(x)}</p>`).join("")}</div><div class="journalfields">${reflection}<label for="outcome">事後結果</label><textarea id="outcome" maxlength="5000" placeholder="實際發生了什麼？原判斷哪一部分需要修正？">${esc(n.outcome)}</textarea>${n.hypothesis?`<label for="note-match">和當時的判斷比</label><select id="note-match"><option value="">還沒比對</option>${Object.entries(matchChoices).map(([value,label])=>`<option value="${value}"${value===n.match?" selected":""}>${label}</option>`).join("")}</select>`:""}<label for="note-review">回來對照的日期（可留空）</label><input type="date" id="note-review" value="${esc(n.reviewOn??"")}"><button type="button" class="linebtn" id="note-calendar">加到行事曆</button></div><div class="actions"><button class="primary" id="savenote">儲存</button><button class="secondarybtn" id="exportnote">匯出紀錄</button></div><details class="more"><summary>當時完整盤面</summary><pre>${esc(JSON.stringify(n.result,null,2))}</pre></details>`);
 const {match:_,...kept}=n;
 const updatedNote=()=>({...kept,...(($("#note-match")?.value??n.match)?{match:$("#note-match")?.value??n.match}:{}),hypothesis:$("#note-hypothesis")?.value.trim()??n.hypothesis,evidence:$("#note-evidence")?.value.trim()??n.evidence,outcome:$("#outcome").value.trim(),...(n.reviewOn||$("#note-review").value?{reviewOn:$("#note-review").value}:{})});
 // 只存日期，讓首頁的提醒和行事曆同一天。其他欄位等按下儲存。
 $("#note-calendar").onclick=()=>{const reviewOn=$("#note-review").value;if(!reviewOn){toast("先選回來對照的日期。");$("#note-review").focus();return}if(reviewOn===n.reviewOn||storeNote({...n,reviewOn})){n.reviewOn=reviewOn;addToCalendar(n);if(!$("#journal").hidden)showJournal();refreshDue();refreshCast()}};
 $("#savenote").onclick=()=>{if(storeNote(updatedNote())){$("#dialog").close();if(!$("#journal").hidden)showJournal();refreshDue();refreshCast();toast("手記已儲存")}};
 $("#exportnote").onclick=()=>download("搖個籤-排盤手記.md",noteText(updatedNote())+"\n\n```json\n"+JSON.stringify(n.result,null,2)+"\n```","text/markdown;charset=utf-8");
}
async function importNotes(file){
 let plan,unreadable,saved=0,full=false;
 try{
  if(file.size>maxBackupBytes)throw Error("檔案太大，不是手記備份檔。");
  const backup=parseBackup(await file.text());
  unreadable=backup.unreadable;
  plan=planImport(listNotes(),backup.notes);
 }catch(e){modal(`<h2>沒有匯入手記</h2><p>${esc(e.message)}</p><p class="hint">原有的手記沒有變動。</p>`);return}
 for(const note of plan.add){try{localStorage.setItem(notePrefix+note.id,JSON.stringify(note));saved+=1}catch{full=true;break}}
 showJournal();refreshDue();
 const lines=[`新增 ${saved} 則。`];
 if(full)lines.push(`裝置儲存空間不足，還有 ${plan.add.length-saved} 則沒有匯入。`);
 if(plan.same)lines.push(`${plan.same} 則原本就有，沒有重複加入。`);
 if(plan.different)lines.push(`${plan.different} 則和目前的內容不同，保留目前這份。備份檔裡的版本仍在檔案中。`);
 if(unreadable)lines.push(`${unreadable} 則無法讀取，已略過。`);
 modal(`<h2>${full?"只匯入了一部分":"匯入完成"}</h2>${lines.map(line=>`<p>${line}</p>`).join("")}`);
}
// 只有 Apple 的瀏覽器有 navigator.standalone；false 表示不是從主畫面開啟。
const safariNotice=()=>navigator.standalone===false?'<p class="note">Safari 可能清除 7 天沒有互動的網站資料，手記也包含在內。請定期匯出備份，或加入主畫面使用。主畫面版的手記與 Safari 分開存放，搬過去時要先在這裡匯出，再到主畫面版匯入。</p>':"";
// 六則以上才需要找。條件留在記憶體，存檔重畫後還在。
const findFrom=6;let noteQuery="",noteFilter="all";
const findHTML=notes=>notes.length<findFrom?"":`<div class="note-find"><div class="field"><label for="note-search">找手記</label><input type="search" id="note-search" value="${esc(noteQuery)}" placeholder="問題、判斷、結果或卦名"></div><div class="field"><label for="note-filter">只看</label><select id="note-filter">${Object.entries(noteFilters).map(([value,label])=>`<option value="${value}"${value===noteFilter?" selected":""}>${label}</option>`).join("")}</select></div></div><p class="hint" id="note-count" role="status"></p>`;
function filterNotes(notes){
 if(notes.length<findFrom){noteQuery="";noteFilter="all";return}
 const items=document.querySelectorAll("#journal .journalitem");let shown=0;
 notes.forEach((note,i)=>{const match=matchesNote(note,noteQuery.trim(),noteFilter);items[i].hidden=!match;shown+=match});
 $("#note-count").textContent=shown===notes.length?`共 ${notes.length} 則`:shown?`找到 ${shown} 則，共 ${notes.length} 則`:"沒有符合的手記。換個字，或改看全部。";
}
function showJournal(){
 let notes,unreadable;try{({notes,unreadable}=readNotes());const due=n=>reviewStatus(n).due?0:1;notes.sort((a,b)=>due(a)-due(b))}catch{$("#journal").innerHTML="<h2>無法讀取手記</h2><p>請確認瀏覽器允許本機儲存。</p>";return}
 $("#journal").innerHTML=`<div class="sectionhead"><h2>我的手記</h2><div class="journaltools"><button class="smallbtn" id="importall">匯入備份</button>${notes.length?'<button class="smallbtn" id="exportall">匯出全部</button>':""}</div><input type="file" id="importfile" accept=".json,application/json" hidden></div><p class="hint">保存在目前瀏覽器。換裝置或清除瀏覽資料前，可先匯出備份，之後再匯入。</p>${safariNotice()}${judgementSummary(notes).length?`<div class="note" id="judgement">${judgementSummary(notes).map(line=>`<p>${line}</p>`).join("")}</div>`:""}${unreadable?`<p class="note">有 ${unreadable} 則手記的資料不完整，無法顯示，也不在匯出的檔案裡。其他手記不受影響。如果有匯出過備份，可以匯入來補回。</p>`:""}${findHTML(notes)}${notes.length?notes.map((n,i)=>`<article class="journalitem"><div><p class="meta">${esc(systems[n.kind].title)} · ${localDate(n.created)} · <span class="${reviewStatus(n).due?"review-now":""}">${esc(reviewStatus(n).label)}</span>${n.demo?" · 示範":""}</p><h3>${esc(noteTitle(n))}</h3><div class="metrics">${noteFacts(n).map(x=>`<span class="metric">${esc(x)}</span>`).join("")}</div><p class="mutable">${esc(n.hypothesis.slice(0,140))}</p></div><div class="actions"><button class="secondarybtn" data-note="${i}">開啟手記</button><button class="linebtn" data-remove="${i}">刪除</button></div></article>`).join(""):`<div class="blank"><h3>還沒有手記</h3><p>排好一張盤後，按「寫入手記」，留下你當時的問題與判斷。</p><button class="secondarybtn" id="backdesk">回到排盤工作台</button></div>`}`;
 filterNotes(notes);
 if($("#note-search")){
  $("#note-search").oninput=e=>{noteQuery=e.target.value;filterNotes(notes)};
  $("#note-filter").onchange=e=>{noteFilter=e.target.value;filterNotes(notes)};
 }
 $("#journal").onclick=e=>{const b=e.target.closest("button");if(!b)return;
 if(b.id==="backdesk")setPage("desk");
 if(b.id==="importall")$("#importfile").click();
 if(b.id==="exportall")download("搖個籤-全部手記.json",JSON.stringify(notes,null,2),"application/json");
 if(b.dataset.note!==undefined)showNote(notes[Number(b.dataset.note)]);
 if(b.dataset.remove!==undefined){const n=notes[Number(b.dataset.remove)];modal(`<h2>刪除這則手記？</h2><p>${esc(noteTitle(n))}</p><button class="primary" id="confirmremove">確認刪除</button>`);$("#confirmremove").onclick=()=>{try{localStorage.removeItem(notePrefix+n.id);$("#dialog").close();showJournal();refreshDue();toast("已刪除手記")}catch{toast("刪除失敗，請檢查瀏覽器儲存權限")}}}
 };
 $("#importfile").onchange=e=>{const input=e.target;if(input.files[0])importNotes(input.files[0]).finally(()=>{input.value=""})};
}
// 宮位自己的大限可能在幾十年後，對照已發生的事要用查詢那一年走到的大限。
const palaceName=name=>name==="命宫"?name:name+"宫";
function currentDecade(h){
 if(!h)return "";
 const now=`${h.query_lunar_year} 年虛歲 ${h.nominal_age}`,d=h.decadal;
 return d?`${now}，走的是虛歲 ${d.start_age} 至 ${d.end_age} 的大限，落在${palaceName(d.natal_palace)}。要拿發生過的事對照，請用這十年。`:`${now}，還沒進入第一個大限。`;
}
function focusText(c){
 const r=c.result,t=c.theme;
 if(c.kind==="iching"||t in birthTopics)return "";
 if(c.kind==="qimen"){
 if(t in qimenTopics)return "";
 const door={"專案推進":"开门","職涯選擇":"开门","投資紀律":"生门"}[t];if(!door)return `日干${r.chart.day_stem.stem}落第${r.chart.day_stem.palace}宮。傳統上以日干觀察提問者，以時干${r.chart.time_stem_visible}觀察所問之事。`;
 const p=r.chart.palaces.find(x=>x.door===door);return `這次以「${t}」提問，依用神表先看${p.door}。它在${p.name}，同宮有${p.star}、${p.god}。日干${r.chart.day_stem.stem}在第${r.chart.day_stem.palace}宮，可對照自己與事情所在的位置。`;
 }
 if(c.kind==="ziwei"){
 const palace=({"職涯選擇":"官禄","專案推進":"官禄","人際溝通":"交友","投資紀律":"财帛"})[t]||"命宫",p=r.chart.palaces.find(x=>x.name===palace);
 return `依問題主題可先看${palaceName(p.name)}，主星${p.major_stars.map(s=>s.name).join("、")||"未入本宮"}。${currentDecade(r.horoscope)}`;
 }
 const p=r.pillars.month;return `月柱為${p.ganzhi}，${p.zhi}中藏${p.hide_gan.map(x=>x.gan+"（"+x.shishen+"）").join("、")}。判斷日主強弱還須合看通根與全盤生剋，單靠五行數量不足以定喜忌。`;
}
// 「要不要」「會不會」「是否」「……嗎」這類問法，問的多半是眼前的一件事。
const decision=/(.)不\1|是否|嗎[\s？?！!。]*$/u;
// 後四項是 2026.12.22.14 以前的主題，還沒存的結果可能仍在用。
const askTopics={"工作事業":"project","錢財收支":"wealth","感情婚姻":"relationship","人際朋友":"people","專案推進":"project","職涯選擇":"promotion","投資紀律":"wealth","人際溝通":"people"};
// 投資不對應到「求財收款」，那一類只看收款與談價。
const qimenTopicOf={"工作事業":"升遷職位","錢財收支":"求財收款","感情婚姻":"感情婚事","人際朋友":"見人談事","職涯選擇":"升遷職位","人際溝通":"見人談事"};
function suggestIChing(c){
 if(c.demo||!["ziwei","bazi"].includes(c.kind)||!decision.test(c.question))return;
 const card=$("#result .answer-card");
 (card??$("#result .reading")).insertAdjacentHTML(card?"afterend":"beforebegin",`<div class="note ask-iching"><p>你問的是「${esc(c.question)}」。如果這是眼前的一個決定，命盤看的是長期傾向，不會直接給答案。想知道該怎麼做，用易經；想知道現在適不適合動手，用奇門。</p><div class="actions"><button class="secondarybtn" type="button" id="ask-iching">改用易經</button><button class="secondarybtn" type="button" id="ask-qimen">改用奇門</button></div></div>`);
 $("#ask-iching").onclick=()=>askIChing(c.question,askTopics[c.theme]);
 $("#ask-qimen").onclick=()=>askQimen(c.question,qimenTopicOf[c.theme]??"其他事情");
}
let refreshCast=()=>{};
function attachCastNote(c){
 const save=$("#result .cast-summary #writenote");
 if(c.demo||!save)return;
 const saved=()=>{
  try{return JSON.parse(localStorage.getItem(notePrefix+c.noteId))}catch{return null}
 };
 const refresh=()=>{
  const note=saved();
  save.textContent=note?"已儲存到手記":"儲存到我的手記";
  save.setAttribute("aria-disabled",String(Boolean(note)));
  $("#after-save")?.remove();
  if(!note||isReviewed(note))return;
  $("#result .cast-result-actions").insertAdjacentHTML("afterend",`<div class="after-save" id="after-save"><label for="cast-review">什麼時候回來對照？</label>${reviewSelect("cast-review")}<p class="hint">${note.reviewOn?`預計 ${esc(note.reviewOn)}。`:""}${reviewHint}</p><div class="actions"><button class="secondarybtn" type="button" id="write-judgement">${note.hypothesis?"修改我的判斷":"補寫現在的判斷"}</button>${note.reviewOn?'<button class="secondarybtn" type="button" id="cast-calendar">加到行事曆</button>':""}</div></div>`);
  if(note.reviewOn)$("#cast-calendar").onclick=()=>addToCalendar(saved()??note);
  const chosen=reviewChoices.find(([days])=>days?note.reviewOn===dateAfter(days,new Date(note.created)):!note.reviewOn);
  const choice=$("#cast-review");
  if(chosen)choice.value=chosen[0];else choice.add(new Option(note.reviewOn,"",true,true),0);
  choice.onchange=()=>{
   const {reviewOn,...rest}=saved()??note,days=Number(choice.value);
   if(storeNote(days?{...rest,reviewOn:dateAfter(days,new Date(note.created))}:rest))refresh();
  };
  $("#write-judgement").onclick=()=>showNote(saved()??note);
 };
 refresh();
 refreshCast=()=>{if(save.isConnected)refresh()};
 save.onclick=()=>{
  if(saved())return;
  const note=buildNote(c,"","",defaultReviewDays);
  if(!storeNote(note))return;
  c.noteId=note.id;
  persist();
  refresh();
  toast("已存入我的手記");
 };
}
function attach(){
 const c=active();
 if(c.kind==="iching"){attachCastNote(c);return}
 $("#chartactions").insertAdjacentHTML("afterbegin",'<button class="primary" id="writenote">寫入手記</button>');
 $("#writenote").onclick=editNew;
 suggestIChing(c);
 if(focusText(c))$("#result .reading")?.insertAdjacentHTML("beforeend",`<p>${esc(trad(focusText(c)))}</p>`);
}
// 到期的手記：選單上顯示則數，首頁給一則提醒。
function dueNotes(){try{return listNotes().filter(n=>reviewStatus(n).due)}catch{return []}}
function refreshDue(){
 const due=dueNotes(),nav=document.querySelector('[data-page="journal"]'),box=$("#review-due");
 nav.innerHTML=`我的手記${due.length?`<span class="nav-count" aria-label="${due.length} 則該回來對照">${due.length}</span>`:""}`;
 box.hidden=!due.length;
 box.innerHTML=due.length?`<p><strong>${due.length===1?`「${esc(noteTitle(due[0]))}」該回來對照了`:`有 ${due.length} 則手記該回來對照了`}</strong><span>趁還記得，寫下實際發生的事。</span></p><div class="actions"><button class="primary" type="button" id="review-open">去對照</button><button class="linebtn" type="button" id="review-later">一週後再提醒</button></div>`:"";
 if(!due.length)return;
 $("#review-open").onclick=()=>{setPage("journal");if(due.length===1)showNote(due[0])};
 $("#review-later").onclick=()=>{if(due.every(n=>storeNote({...n,reviewOn:dateAfter(7)})))toast("一週後再提醒");refreshDue()};
}
refreshDue();
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")refreshDue()});
document.addEventListener("chartdraw",attach);attach();
document.addEventListener("pagechange",e=>{
 if(e.detail==="journal")showJournal();
 if(e.detail==="desk"&&active().kind==="iching")attachCastNote(active());
});
window.addEventListener("storage",()=>{refreshDue();if(!$("#journal").hidden)showJournal()});

installGuide({buildNote,storeNote});
