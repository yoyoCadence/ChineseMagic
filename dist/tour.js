import {castHexagram} from "./iching.js";
import {referenceLabel,selectIChingReading} from "./iching-reading.js";
import {active,modal,toast,setPage,runEngine} from "./app.js";
import {systems,$} from "./forms.js";
import {dataFor,row} from "./charts.js";
import {esc,trad} from "./text.js";

function showIChingGuide(revealed = false){
 if(!revealed){
  modal(`<div class="guide"><h2>試一次易經起卦</h2><p class="note">範例問題：這件事現在適合開始嗎？</p><p>問題可留白。按一下，系統會排卦並指出該先讀哪裡。</p><button type="button" class="primary full" id="guide-cast">一鍵起卦（範例）</button></div>`);
  $("#guide-cast").onclick=()=>showIChingGuide(true);
  $("#guide-cast").focus();
  return;
 }
 const result=castHexagram([9,7,7,7,7,7]);
 const reading=selectIChingReading(result),[ref]=reading.references;
 modal(`<div class="guide"><h2>結果：${esc(result.primary.name)}卦</h2><p>${esc(reading.guidance)}</p><div class="note"><strong>先讀 ${esc(referenceLabel(ref))}</strong><p>${esc(ref.note)}</p></div><p>如果六爻都沒有變，這個方法會讀本卦卦辭。真正起卦時，也可以選問點、寫問題和儲存手記。</p><button type="button" class="primary full" id="guide-finish">回到起卦</button></div>`);
 $("#guide-finish").onclick=()=>$("#dialog").close();
 $("#guide-finish").focus();
}

function installGuide({buildNote,storeNote}){
 let step=0,k="iching",session=0,busy=false,chart,chosen=null,judgment="",criterion="";
 const topics={qimen:["其他事情","這次提案，現在適合送出去嗎？"],ziwei:["職涯選擇","怎麼用官祿宮回顧職涯選擇？"],bazi:["年度回顧","如何用大運與流年對照我的年度筆記？"]};
 const button=(id,label,primary=true)=>`<button type="button" id="${id}" class="${primary?"primary":"secondarybtn"}">${label}</button>`;
 const sample=()=>{const [theme,question]=topics[k],input={calendar_type:"solar",location:{timezone:"Asia/Taipei"}};
 if(k==="qimen")Object.assign(input,{time_input:"2026-11-30 10:00",question_type:theme,question_goal:question});
 else Object.assign(input,{birth_time:"1990-05-15 10:00",gender:"女",query_year:2026});return {kind:k,theme,question,input,demo:true}};
 const titles=["選一種術數","用範例親手起盤","點開一個格位","寫下可回顧的判斷"];
 function render(){
 let body="";
 if(step===0)body=`<p>這段練習約一分鐘，使用虛構資料。先選你想試的工具。</p>${Object.entries(systems).map(([id,s])=>`<label class="guidechoice"><input type="radio" name="practicekind" value="${id}" ${id===k?"checked":""}>${s.title}<small>${esc(s.desc)}</small></label>`).join("")}<div class="actions">${button("gnext","下一步")}</div>`;
 if(step===1){const c=sample();body=`<p>${esc(c.question)}</p><div class="note">${systems[k].title} · 臺北時區<br>${k==="qimen"?"範例事件　2026-11-30 10:00":"虛構出生資料　1990-05-15 10:00，女<br>查詢流年　2026"}</div><p class="hint">按下按鈕會用正式引擎重新計算這張盤。</p><p role="status" id="gstatus"></p><div class="actions">${button("gback","上一步",false)}${button("gcalc",busy?"本機排盤中…":"計算範例盤")}</div>`}
 if(step===2){const v=dataFor(k,chart.result),tile=v.tiles[chosen];body=`<p>點選${k==="bazi"?"一柱":"一宮"}，找出構成解讀的資料。</p><div class="${v.grid}">${v.tiles.map((p,i)=>`<button class="tile ${p.center?"center":""} ${i===chosen?"pick":""}" data-gtile="${i}"><span class="tiletop">${esc(trad(p.top))}</span><strong>${esc(trad(p.main))}</strong></button>`).join("")}</div>${tile?`<div class="note"><b>${esc(trad(tile.top+" · "+tile.main))}</b>${tile.detail.slice(0,3).map(x=>row(...x)).join("")}</div>`:""}<div class="actions">${button("gback","上一步",false)}${button("gnext","下一步")}</div>`}
 if(step===3)body=`<p>先留下判斷，再定義什麼結果能驗證它。你可以只做練習，也可以把它存到自己的手記。</p><label for="gthought">我的判斷</label><textarea id="gthought" maxlength="3000" placeholder="例如：我猜提案的阻力來自驗收標準還不明確。">${esc(judgment)}</textarea><label for="gcriterion">驗證條件</label><textarea id="gcriterion" maxlength="3000" placeholder="例如：會議後確認雙方能否寫出相同的驗收條件。">${esc(criterion)}</textarea><p role="status" id="gstatus"></p><div class="actions">${button("gback","上一步",false)}${button("gsave","儲存示範手記")}${button("gfinish","完成練習",false)}</div>`;
 modal(`<div class="guide"><div class="guidefoot"><span>互動導覽　${step+1} / 4</span><button type="button" class="linebtn" id="gskip">略過導覽</button></div><div class="guideprogress">${titles.map((_,i)=>`<i class="${i<=step?"on":""}"></i>`).join("")}</div><h2>${titles[step]}</h2>${body}</div>`);
 $("#gskip").onclick=()=>$("#dialog").close();
 if($("#gback")){$("#gback").disabled=busy;$("#gback").onclick=()=>{if(step===3){judgment=$("#gthought").value;criterion=$("#gcriterion").value}step--;render()}}
 if($("#gnext")){$("#gnext").disabled=step===2&&chosen===null;$("#gnext").onclick=()=>{if(step===0){k=$('input[name="practicekind"]:checked').value;if(k==="iching"){showIChingGuide();return}}step++;render()}}
 if(step===1){$("#gcalc").disabled=busy;$("#gcalc").onclick=async()=>{const token=session;busy=true;render();try{const c=sample();c.result=await runEngine(k,c.input);if(token!==session||!$("#dialog").open)return;chart=c;chosen=null;step=2;busy=false;render()}catch{if(token!==session)return;busy=false;render();$("#gstatus").textContent="排盤載入失敗，請再次計算。"}}}
 if(step===2)document.querySelectorAll("[data-gtile]").forEach(b=>b.onclick=()=>{chosen=Number(b.dataset.gtile);render();$("#gnext").focus()});
 if(step===3){$("#gfinish").onclick=()=>{$("#dialog").close();toast("導覽完成，可以開始自己的排盤")};$("#gsave").onclick=()=>{const h=$("#gthought").value.trim();if(!h){$("#gstatus").textContent="請先寫下一句判斷。";$("#gthought").focus();return}if(storeNote(buildNote(chart,h,$("#gcriterion").value.trim()))){$("#dialog").close();setPage("journal");toast("已儲存示範手記")}}}
 }
 $("#dialog").addEventListener("close",()=>{session++;busy=false});
 $("#startguide").onclick=()=>{session++;step=0;k=active().kind;chosen=null;judgment="";criterion="";chart=null;busy=false;if(k==="iching")showIChingGuide();else render()};
}

export {installGuide};
