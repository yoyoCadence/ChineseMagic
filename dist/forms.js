import {esc} from "./text.js";
import {qimenTopics} from "./qimen-answers.js";

const systems={
 iching:{title:"易經卜卦",form:"起一卦",tag:"先寫下想問的事，再一鍵起卦。",topic:"自訂題目",desc:"用三錢、梅花易數或實物揲蓍起卦，對照本卦、動爻、變卦與《周易》原文。",rule:"三錢、梅花易數與揲蓍",source:"https://zh.wikisource.org/wiki/周易"},
 qimen:{title:"奇門遁甲",form:"問事起局",tag:"一事一問，從此刻起一張局。",topic:"其他事情",desc:"適合有明確時間、目標與進度的單一事件。九宮呈現八門、九星、八神及天地盤。",rule:"時家轉盤 · 拆補法 · 中五寄坤"},
 ziwei:{title:"紫微斗數",form:"生辰排盤",tag:"從十二宮位，看見本命與流年的交會。",topic:"職涯選擇",desc:"用出生年月日時排十二宮、主輔星與四化，再觀察大限與流年落在哪個宮位。",rule:"三合派 · 生年四化 · 農曆流年"},
 bazi:{title:"四柱八字",form:"生辰排盤",tag:"以四柱為序，對照十神、大運與流年。",topic:"年度回顧",desc:"用節氣定年月，列出四柱、日主、藏干與十神，將個人事件放回大運流年對照。",rule:"子平法 · 立春換年 · 節氣換月"}
};
const zones={"Asia/Taipei":"臺北","Asia/Hong_Kong":"香港","Asia/Shanghai":"上海","Asia/Tokyo":"東京","Asia/Singapore":"新加坡","America/Los_Angeles":"洛杉磯","America/New_York":"紐約","Europe/London":"倫敦","UTC":"世界協調時間"};
const birthThemes={"專案推進":"下次提案前，我最需要先確認哪個條件？","職涯選擇":"接受新任務以前，我該如何釐清自己的角色？","投資紀律":"這次我有什麼理由想偏離原本的配置規則？","人際溝通":"這場對話中，我最需要釐清哪個期待？","年度回顧":"今年哪件事最能檢驗我原先的判斷？","自訂題目":""};
const themesOf=kind=>kind==="qimen"?qimenTopics:birthThemes;
const $=s=>document.querySelector(s);
const field=(id,label,body)=>`<div class="field"><label for="${id}">${label}</label>${body}</div>`;
const opts=(items,selected)=>Object.entries(items).map(([val,label])=>`<option value="${esc(val)}" ${selected===val?"selected":""}>${esc(label)}</option>`).join("");
function nowParts(tz){const a=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return {date:`${a.year}-${a.month}-${a.day}`,time:`${a.hour}:${a.minute}`,year:a.year}}
const birthFields=["calendar","date","lunarinput","leap","time","zone","gender","solar","longitude"];
// 奇門以此刻起局。沒有自己改過日期時間，就在送出時取當下，頁面開著多久都不會拿到舊時辰。
const followsNow=()=>$("#time").dataset.now==="1";
function fillNow(){const n=nowParts($("#zone").value);$("#calendar").value="solar";$("#calendar").onchange();$("#date").value=n.date;$("#time").value=n.time;$("#time").dataset.now="1"}
function buildForm(kind){
 const q=kind==="qimen",z=kind==="ziwei",now=nowParts("Asia/Taipei"),themes=themesOf(kind);
 const theme=field("theme",q?"問哪一類的事":"提問主題",`<select id="theme">${opts(Object.fromEntries(Object.keys(themes).map(v=>[v,v])),systems[kind].topic)}</select>`);
 const zone=field("zone","所在地時區",`<select id="zone">${opts(zones,"Asia/Taipei")}</select>`);
 const question=`<div class="field"><div class="labelrow"><label for="question">${q?"你想問什麼？":"想從命盤瞭解什麼？"}</label><button type="button" class="linebtn" id="fillquestion">帶入範例提問</button></div><textarea id="question" rows="2" maxlength="500" ${q?"required":""} placeholder="${themes[systems[kind].topic]}"></textarea></div>`;
 const when=`<div class="labelrow"><label for="date">${q?"起局":"出生"}日期與時間</label>${q?'<button class="linebtn" id="now" type="button">使用現在時間</button>':""}</div>
 <div class="row field"><input id="date" aria-label="日期" type="date" ${q?`value="${now.date}"`:""} required min="1900-01-01" max="2099-12-31"><input id="time" aria-label="時間" type="time" required ${q?`value="${now.time}"`:""}></div>`;
 // 奇門先問事；紫微與八字先填生辰。送出鈕放在進階設定前，手機不用捲動就按得到。
 return `${q?`${question}<div class="row">${theme}${zone}</div>${when}`
  :`${when}<div class="row">${field("gender","排運性別",`<select id="gender" required><option value="">請選擇</option><option>女</option><option>男</option></select>`)}${zone}</div><div class="row">${field("year",z?"流年（農曆年）":"流年（西元年）",`<input type="number" id="year" min="1900" max="2199" value="${now.year}" required>`)}${theme}</div>${question}`}
 <p id="error" role="alert" class="err"></p><button class="primary full" id="submit" type="submit">${q?"起局排盤":"建立命盤"}　→</button>
 <details class="advanced"><summary>曆法與進階設定</summary>
 ${field("calendar","輸入曆法",`<select id="calendar"><option value="solar">國曆</option><option value="lunar">農曆（以數字輸入年月日）</option></select>`)}
 <div id="lunardate" hidden>${field("lunarinput","農曆年月日",`<input id="lunarinput" placeholder="例 1990-04-21" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}">`)}<label class="check"><input type="checkbox" id="leap"> 閏月</label></div>
 ${q?"":field("latezi","子時換日",`<select id="latezi">${opts({same_day:"夜子時，日柱／日期仍取當日",next_day:"23:00 起換日"},z?"next_day":"same_day")}</select>`)}
 ${z?field("leaprule","閏月歸屬",`<select id="leaprule">${opts({split_15:"十五以前本月，十六起下月",current:"整月按本月",next:"整月按下月"},"split_15")}</select>`):""}
 <label class="check"><input type="checkbox" id="solar"> 真太陽時校正</label><div id="lonwrap" hidden>${field("longitude","所在地經度（東經為正）",`<input id="longitude" type="number" step="any" min="-180" max="180" placeholder="例 121.5654">`)}</div><p class="hint">${systems[kind].rule}${q?" · 23 時換日":""}</p></details>`;
}
function bindForm(kind){
 $("#fillquestion").onclick=()=>{$("#question").value=themesOf(kind)[$("#theme").value]||"";$("#question").focus()};
 if(kind==="qimen"){
  $("#now").onclick=fillNow;
  for(const id of ["date","time","lunarinput","calendar"])$("#"+id).addEventListener("input",()=>{delete $("#time").dataset.now});
  $("#zone").onchange=()=>{if(followsNow())fillNow()};
 }
 $("#solar").onchange=()=>{const active=$("#solar").checked;$("#lonwrap").hidden=!active;$("#longitude").required=active};
 $("#calendar").onchange=()=>{const lunar=$("#calendar").value==="lunar";$("#lunardate").hidden=!lunar;$("#date").disabled=lunar;$("#lunarinput").required=lunar;$("#date").title=lunar?"請在進階設定輸入農曆日期":""};
}
function collect(kind){
 if(kind==="qimen"&&followsNow())fillNow();
 const q=kind==="qimen",v=id=>$("#"+id).value, lunar=v("calendar")==="lunar";
 const date=lunar?v("lunarinput"):v("date"),time=v("time"),zone=v("zone"),question=v("question").trim();
 if(q&&!question)throw Error("請寫下一件想問的事，或帶入範例提問。");
 if(lunar&&!/^(19|20)\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|30)$/.test(date))throw Error("農曆日期請使用 YYYY-MM-DD，年份範圍為 1900–2099。");
 const p={calendar_type:v("calendar"),is_leap_month:lunar&&$("#leap").checked,true_solar_time:$("#solar").checked,location:{timezone:zone}};
 if(p.true_solar_time)p.location.longitude=Number(v("longitude"));
 if(q)Object.assign(p,{time_input:date+" "+time,question_type:v("theme"),question_goal:question});
 else Object.assign(p,{birth_time:date+" "+time,gender:v("gender"),late_zi_rule:v("latezi"),query_year:Number(v("year"))});
 if(kind==="ziwei")p.leap_month_rule=v("leaprule");
 return {input:p,question,theme:v("theme")};
}

export {systems,zones,$,nowParts,buildForm,bindForm,collect,birthFields,fillNow,followsNow};
