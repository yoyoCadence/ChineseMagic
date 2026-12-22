import {topicLabel} from "./iching-topics.js";
import {active,modal,toast,setPage} from "./app.js";
import {systems,$} from "./forms.js";
import {dataFor} from "./charts.js";
import {esc,trad} from "./text.js";
import {installGuide} from "./tour.js";
import {maxBackupBytes,parseBackup,planImport} from "./note-backup.js";

const prefix="xuanguan.note.v1.";
const savedCasts = new WeakMap();
function list(){return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>JSON.parse(localStorage.getItem(k))).sort((a,b)=>b.created.localeCompare(a.created))}
function noteText(note){return [note.demo?"示範紀錄":"排盤手記",systems[note.kind].title,note.created,note.question,note.topic&&note.topic!=="general"?"問點 "+topicLabel(note.topic):"","", "我的判斷",note.hypothesis,"","驗證條件",note.evidence,"","事後結果",note.outcome||"尚未回顧"].join("\n")}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function storeNote(note){try{localStorage.setItem(prefix+note.id,JSON.stringify(note));return true}catch{toast("裝置儲存空間不足或儲存受限，請先匯出手記。");return false}}
function buildNote(chart,hypothesis,evidence){return {...chart,id:crypto.randomUUID(),created:new Date().toISOString(),hypothesis,evidence,outcome:""}}
function localDate(s){return new Intl.DateTimeFormat("zh-TW",{timeZone:"Asia/Taipei",dateStyle:"medium",timeStyle:"short"}).format(new Date(s))}
function editNew(){
 const c=active(),v=dataFor(c.kind,c.result);modal(`<h2>寫入手記</h2><p class="hint">${esc(c.question||systems[c.kind].title)}${c.demo?"（示範盤局）":""}</p><form id="noteform" class="journalfields"><label for="hyp">我現在怎麼判斷？</label><textarea id="hyp" required maxlength="3000" placeholder="記下你現在的判斷，事後可以回來核對。"></textarea><label for="evidence">什麼觀察會讓我改變判斷？</label><textarea id="evidence" maxlength="3000" placeholder="${esc(v.question)}"></textarea><button class="primary full">儲存到此裝置</button></form>`);
 $("#noteform").onsubmit=e=>{e.preventDefault();const h=$("#hyp").value.trim();if(!h){$("#hyp").focus();return}if(storeNote(buildNote(c,h,$("#evidence").value.trim()))){$("#dialog").close();toast("已存入我的手記");}};
}
function showNote(n){
 const v=dataFor(n.kind,n.result);
 const topic=n.topic&&n.topic!=="general"?` · 問點 ${esc(topicLabel(n.topic))}`:"";
 const reflection=n.kind==="iching"
  ? `<label for="note-hypothesis">當時判斷</label><textarea id="note-hypothesis" maxlength="3000">${esc(n.hypothesis)}</textarea><label for="note-evidence">驗證條件</label><textarea id="note-evidence" maxlength="3000">${esc(n.evidence)}</textarea>`
  : `<h3>當時判斷</h3><p class="noteview">${esc(n.hypothesis)}</p><h3>驗證條件</h3><p class="noteview">${esc(n.evidence||"建檔時未填寫")}</p>`;
 modal(`<h2>${esc(n.question||systems[n.kind].title)}</h2><p class="meta">${systems[n.kind].title} · ${localDate(n.created)}${topic}${n.demo?" · 示範紀錄":""}</p><div class="metrics">${v.metrics.map(x=>`<span class="metric">${esc(trad(x))}</span>`).join("")}</div><div class="journalfields">${reflection}<label for="outcome">事後結果</label><textarea id="outcome" maxlength="5000" placeholder="實際發生了什麼？原判斷哪一部分需要修正？">${esc(n.outcome)}</textarea></div><div class="actions"><button class="primary" id="savenote">儲存回顧</button><button class="secondarybtn" id="exportnote">匯出紀錄</button></div><details class="more"><summary>當時完整盤面</summary><pre>${esc(JSON.stringify(n.result,null,2))}</pre></details>`);
 const updatedNote=()=>({...n,hypothesis:$("#note-hypothesis")?.value.trim()??n.hypothesis,evidence:$("#note-evidence")?.value.trim()??n.evidence,outcome:$("#outcome").value.trim()});
 $("#savenote").onclick=()=>{if(storeNote(updatedNote())){$("#dialog").close();showJournal();toast("回顧已儲存")}};
 $("#exportnote").onclick=()=>download("搖個籤-排盤手記.md",noteText(updatedNote())+"\n\n```json\n"+JSON.stringify(n.result,null,2)+"\n```","text/markdown;charset=utf-8");
}
async function importNotes(file){
 let plan,unreadable,saved=0,full=false;
 try{
  if(file.size>maxBackupBytes)throw Error("檔案太大，不是手記備份檔。");
  const backup=parseBackup(await file.text());
  unreadable=backup.unreadable;
  plan=planImport(list(),backup.notes);
 }catch(e){modal(`<h2>沒有匯入手記</h2><p>${esc(e.message)}</p><p class="hint">原有的手記沒有變動。</p>`);return}
 for(const note of plan.add){try{localStorage.setItem(prefix+note.id,JSON.stringify(note));saved+=1}catch{full=true;break}}
 showJournal();
 const lines=[`新增 ${saved} 則。`];
 if(full)lines.push(`裝置儲存空間不足，還有 ${plan.add.length-saved} 則沒有匯入。`);
 if(plan.same)lines.push(`${plan.same} 則原本就有，沒有重複加入。`);
 if(plan.different)lines.push(`${plan.different} 則和目前的內容不同，保留目前這份。備份檔裡的版本仍在檔案中。`);
 if(unreadable)lines.push(`${unreadable} 則無法讀取，已略過。`);
 modal(`<h2>${full?"只匯入了一部分":"匯入完成"}</h2>${lines.map(line=>`<p>${line}</p>`).join("")}`);
}
// 只有 Apple 的瀏覽器有 navigator.standalone；false 表示不是從主畫面開啟。
const safariNotice=()=>navigator.standalone===false?'<p class="note">Safari 可能清除 7 天沒有互動的網站資料，手記也包含在內。請定期匯出備份，或加入主畫面使用。主畫面版的手記與 Safari 分開存放，搬過去時要先在這裡匯出，再到主畫面版匯入。</p>':"";
function showJournal(){
 let notes;try{notes=list()}catch{$("#journal").innerHTML="<h2>無法讀取手記</h2><p>請確認瀏覽器允許本機儲存。</p>";return}
 $("#journal").innerHTML=`<div class="sectionhead"><h2>我的手記</h2><div class="journaltools"><button class="smallbtn" id="importall">匯入備份</button>${notes.length?'<button class="smallbtn" id="exportall">匯出全部</button>':""}</div><input type="file" id="importfile" accept=".json,application/json" hidden></div><p class="hint">保存在目前瀏覽器。換裝置或清除瀏覽資料前，可先匯出備份，之後再匯入。</p>${safariNotice()}${notes.length?notes.map((n,i)=>`<article class="journalitem"><div><p class="meta">${esc(systems[n.kind].title)} · ${localDate(n.created)} · ${n.outcome?"已回顧":"待回顧"}${n.demo?" · 示範":""}</p><h3>${esc(n.question||systems[n.kind].title)}</h3><p class="mutable">${esc(n.hypothesis.slice(0,140))}</p></div><div class="actions"><button class="secondarybtn" data-note="${i}">開啟手記</button><button class="linebtn" data-remove="${i}">刪除</button></div></article>`).join(""):`<div class="blank"><h3>還沒有手記</h3><p>排好一張盤後，按「寫入手記」，留下你當時的問題與判斷。</p><button class="secondarybtn" id="backdesk">回到排盤工作台</button></div>`}`;
 $("#journal").onclick=e=>{const b=e.target.closest("button");if(!b)return;
 if(b.id==="backdesk")setPage("desk");
 if(b.id==="importall")$("#importfile").click();
 if(b.id==="exportall")download("搖個籤-全部手記.json",JSON.stringify(notes,null,2),"application/json");
 if(b.dataset.note!==undefined)showNote(notes[Number(b.dataset.note)]);
 if(b.dataset.remove!==undefined){const n=notes[Number(b.dataset.remove)];modal(`<h2>刪除這則手記？</h2><p>${esc(n.question||systems[n.kind].title)}</p><button class="primary" id="confirmremove">確認刪除</button>`);$("#confirmremove").onclick=()=>{try{localStorage.removeItem(prefix+n.id);$("#dialog").close();showJournal();toast("已刪除手記")}catch{toast("刪除失敗，請檢查瀏覽器儲存權限")}}}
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
 if(c.kind==="iching")return "";
 if(c.kind==="qimen"){
 const door={"專案推進":"开门","職涯選擇":"开门","投資紀律":"生门"}[t];if(!door)return `日干${r.chart.day_stem.stem}落第${r.chart.day_stem.palace}宮。傳統上以日干觀察提問者，以時干${r.chart.time_stem_visible}觀察所問之事。`;
 const p=r.chart.palaces.find(x=>x.door===door);return `這次以「${t}」提問，依用神表先看${p.door}。它在${p.name}，同宮有${p.star}、${p.god}。日干${r.chart.day_stem.stem}在第${r.chart.day_stem.palace}宮，可對照自己與事情所在的位置。`;
 }
 if(c.kind==="ziwei"){
 const palace=({"職涯選擇":"官禄","專案推進":"官禄","人際溝通":"交友","投資紀律":"财帛"})[t]||"命宫",p=r.chart.palaces.find(x=>x.name===palace);
 return `依問題主題可先看${palaceName(p.name)}，主星${p.major_stars.map(s=>s.name).join("、")||"未入本宮"}。${currentDecade(r.horoscope)}`;
 }
 const p=r.pillars.month;return `月柱為${p.ganzhi}，${p.zhi}中藏${p.hide_gan.map(x=>x.gan+"（"+x.shishen+"）").join("、")}。判斷日主強弱還須合看通根與全盤生剋，單靠五行數量不足以定喜忌。`;
}
function attachCastNote(c){
 const save=$("#result .cast-summary #writenote");
 if(c.demo||!save)return;
 const isSaved=()=>{
  const id=savedCasts.get(c);
  try{return Boolean(id&&localStorage.getItem(prefix+id))}catch{return false}
 };
 const refresh=()=>{
  const saved=isSaved();
  save.textContent=saved?"已儲存到手記":"儲存到我的手記";
  save.setAttribute("aria-disabled",String(saved));
 };
 refresh();
 save.onclick=()=>{
  if(isSaved())return;
  const note=buildNote(c,"","");
  if(!storeNote(note))return;
  savedCasts.set(c,note.id);
  refresh();
  toast("已存入我的手記");
 };
}
function attach(){
 const c=active();
 if(c.kind==="iching"){attachCastNote(c);return}
 $("#chartactions").insertAdjacentHTML("afterbegin",'<button class="primary" id="writenote">寫入手記</button>');
 $("#writenote").onclick=editNew;
 $("#result .reading")?.insertAdjacentHTML("beforeend",`<p>${esc(trad(focusText(c)))}</p>`);
}
document.addEventListener("chartdraw",attach);attach();
document.addEventListener("pagechange",e=>{
 if(e.detail==="journal")showJournal();
 if(e.detail==="desk"&&active().kind==="iching")attachCastNote(active());
});
window.addEventListener("storage",()=>{if(!$("#journal").hidden)showJournal()});

installGuide({buildNote,storeNote});
