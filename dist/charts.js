import {ichingDetails} from "./iching.js";
import {trad,esc} from "./text.js";
import {systems} from "./forms.js";
import * as terms from "./chart-terms.js";

const tx=v=>esc(trad(v));
const row=(label,value,note="")=>`<div class="detailrow"><b>${esc(label)}</b><span>${tx(value||"—")}${note?`<small class="termnote">${tx(note)}</small>`:""}</span></div>`;
// 奇門整盤格局的核心輸出：前三種只標在值符所落之宮，後四種八宮各標一次。
const wholeChart={"时干入墓":"","五不遇时":"","六仪击刑":"","伏吟":"九星與天盤干都留在本宮","反吟":"九星都落到對宮","门伏吟":"八門都留在本宮","门反吟":"八門都落到對宮"};
const patternText=p=>`${p.name}・${p.nature==="中"?"平":p.nature}（${wholeChart[p.name]||p.detail}）`;
function qimenPatterns(c){
 const whole=[...new Map(c.detected_patterns.filter(p=>p.name in wholeChart).map(p=>[p.name,p])).values()];
 const local=c.palaces.map(p=>[p.name,c.detected_patterns.filter(x=>x.palace===p.palace&&!(x.name in wholeChart))]).filter(([,list])=>list.length);
 return {whole,local};
}
const labels={year:"年柱",month:"月柱",day:"日柱",time:"時柱"};
function dataFor(kind,d){
 if(kind==="iching")return ichingDetails(d);
 if(kind==="qimen"){
  const c=d.chart;
  return {tiles:c.grid_order.map(n=>{const p=c.palaces.find(p=>p.palace===n);return {top:p.name+" · "+p.direction,el:p.element,main:p.is_center?"中五寄坤":p.door,sub:p.is_center?"地盤 "+p.earth_stem:p.star+" · "+p.god,center:p.is_center,detail:[
   ["方位",p.direction],["九星／寄星",[p.star,p.hosted_star].filter(Boolean).join("、"),terms.star([p.star,p.hosted_star])],["八門／八神",[p.door,p.god].filter(Boolean).join("、"),terms.doorAndGod(p.door,p.god)],["天盤／地盤",(p.sky_stems?.join("、")||"—")+" ／ "+p.earth_stem,p.is_center?"":terms.stems],["宮內格局",c.detected_patterns.filter(x=>x.palace===n).map(x=>`${x.name}・${x.nature==="中"?"平":x.nature}（${x.detail}）`).join("、")],["寄宮",p.hosting_note]]}}),
  metrics:[`${c.dun_type}${c.ju_number}局`,c.yuan,"值符 "+c.zhifu.star,"值使 "+c.zhishi.door],grid:"qgrid",summary:`${d.calendar.jieqi.active_jie} · ${d.ganzhi.year}年 ${d.ganzhi.month}月 ${d.ganzhi.day}日 ${d.ganzhi.time}時`,
  reading:`本局值使為${c.zhishi.door}，落在第${c.zhishi.palace}宮。值使是傳統問事時觀察事情如何推進的入口。點開該宮，對照同宮的星、神與地盤。${qimenPatterns(c).whole.length?`整盤格局有${qimenPatterns(c).whole.map(p=>p.name).join("、")}。`:""}`,question:"回到這件事，哪個條件已經確認？哪個仍需要找人核實？"};
 }
 if(kind==="ziwei"){
 const c=d.chart,h=d.horoscope,ordered="巳午未申辰酉卯戌寅丑子亥";
 const starList=a=>a.map(s=>s.name+(s.brightness?"（"+s.brightness+"）":"")+(s.sihua||"")).join("、");
 return {tiles:[...c.palaces].sort((a,b)=>ordered.indexOf(a.branch)-ordered.indexOf(b.branch)).map(p=>({top:p.ganzhi+(p.is_shen_gong?" · 身宮":""),main:p.name,sub:p.major_stars.map(x=>x.name).join("、")||"無主星",center:p.name==="命宫",detail:[["看什麼",terms.palace(p.name)],["主星",starList(p.major_stars),terms.mainStars(p.major_stars)],["輔星",starList(p.minor_stars),terms.helperStars(p.minor_stars)],["雜曜",p.adjective_stars.join("、"),p.adjective_stars.length?terms.minorStars:""],["大限",`${p.decadal.start_age}–${p.decadal.end_age} 虛歲`,terms.decade]]})),metrics:[c.wuxing_ju.name,"命宮在"+c.ming_gong.branch,"身宮在"+c.shen_gong.branch,c.decadal_direction],grid:"zgrid",summary:d.calendar.lunar_text+" · "+d.calendar.hour_branch,reading:`命宮在${c.ming_gong.branch}，身宮在${c.shen_gong.branch}。${h?`${h.query_lunar_year} 農曆流年命宮落在本命${h.yearly.ming_on_natal_palace==="命宫"?"命宫":h.yearly.ming_on_natal_palace+"宫"}。`:""}可先點開命宮，再對照與提問相關的宮位。`,question:"找一件符合這個解讀的經驗，再找一件反例。兩者的現實條件差在哪裡？"};
 }
 const m=d.day_master,l=d.liunian;
 return {tiles:Object.entries(d.pillars).map(([k,p])=>({top:labels[k],el:p.gan_wuxing,main:p.ganzhi,sub:p.shishen_gan,center:k==="day",detail:[["天干／地支",p.gan+" ／ "+p.zhi],["天干十神",p.shishen_gan,terms.tenGod(p.shishen_gan)],["藏干十神",p.hide_gan.map(s=>s.gan+" "+s.shishen).join("、"),terms.hiddenGods(p.hide_gan)],["納音",p.nayin,terms.nayin],["十二長生",p.dishi,terms.lifeStage(p.dishi)],["旬空",p.xunkong,terms.emptyBranches]]})),metrics:["日主 "+m.gan+m.wuxing,d.dayun.direction,"交運 "+d.dayun.start.solar_date],grid:"bgrid",summary:d.calendar.lunar_text,reading:`日主為${m.yinyang}${m.wuxing}（${m.gan}）。${l?`${l.year} 年立春後為${l.ganzhi}流年，大運${l.dayun_ganzhi||"未列入排運範圍"}。`:""}點開月柱，可對照月支藏干與十神。`,question:"在這段期間，你實際做了哪些選擇？哪些結果也可以由資源、時機或練習解釋？"};
}
function startOfLuck(s){
 const span=[[s.years,"年"],[s.months,"個月"],[s.days,"天"]].filter(([n])=>n).map(([n,unit])=>`${n} ${unit}`).join(" ")||"不到 1 天";
 const basis=s.precision==="minute"?"依出生到節氣的分鐘數，以三天折一年換算。出生時間每差 1 小時，交運日約差 5 天。":"這張盤以整個時辰換算，和現在以分鐘換算的結果可能差幾天，重新排盤即可更新。";
 return row("交運日",`約 ${s.solar_date}`)+row("距離出生",span)+`<p class="hint">${basis}</p>`;
}
function extra(kind,d){
 if(kind==="qimen")return row("旬首／遁干",d.chart.xunshou+" ／ "+d.chart.hidden_yi)+row("時旬空",d.chart.kongwang.join("、"))+row("時馬",d.chart.hour_yima.branch+" · 第"+d.chart.hour_yima.palace+"宮");
 // 出生當年就交運的人沒有交運前那一段，不列出倒過來的年份。
 if(kind==="bazi")return startOfLuck(d.dayun.start)+d.dayun.periods.filter(p=>p.start_year<=p.end_year).map(p=>row(`${p.start_year}–${p.end_year}`,`${p.ganzhi} · ${p.start_age}–${p.end_age} 虛歲`)).join("");
 const h=d.horoscope,hs=a=>(a||[]).map(x=>[x.type,x.star,x.palace||x.natal_palace||x.branch].filter(Boolean).join(" ")).join("、");
 return row("生年四化",hs(d.chart.year_sihua))+(h?row("流年四化",hs(h.yearly.sihua))+(h.decadal?row("大限",`${h.decadal.ganzhi} · ${h.decadal.start_age}–${h.decadal.end_age} 虛歲`)+row("大限四化",hs(h.decadal.sihua)):""):"");
}
function patternsHTML(c){
 const {whole,local}=qimenPatterns(c),line=list=>list.map(patternText).join("、");
 return `<details class="more" id="qimen-patterns"><summary>本局格局</summary>
 <p class="hint">名稱與條件依《煙波釣叟歌》與《遁甲演義》。吉凶是原典對行軍、出行等事的評語，用來對照盤面，不代表這件事的結果。</p>
 ${row("整盤",line(whole)||"無")}${local.map(([name,list])=>row(trad(name),line(list))).join("")}</details>`;
}
// 2026.12.22.12 以前的手記沒有 notes，提醒和說明混在一起，照舊收在口徑裡。
const noteList=list=>(list||[]).map(w=>`<p class="note">${tx(w)}</p>`).join("");
function rulesHTML(kind,d){
 const rules=Object.entries(d.ruleset).filter(([k])=>k.endsWith("_rule")).map(([,x])=>`<p class="hint">${tx(typeof x==="object"?x.description:x)}</p>`).join("");
 return `<details class="more"><summary>${d.notes?"本盤口徑":"本盤口徑與提醒"}</summary><p>${tx(systems[kind].rule)}</p>${rules}${noteList(d.notes||d.warnings)}</details>`;
}
function chartHTML(kind,d,demo,answer=""){
 const v=dataFor(kind,d);
 const when=kind==="qimen"?d.calendar.solar.ymd_hms:d.normalized_input.civil_solar_datetime;
 return `<div class="sectionhead"><span class="redline"></span><h2>${demo?"示範盤局":"本次盤局"}</h2><span class="tag">${esc(systems[kind].title)}</span></div>${answer}
 <p class="chartintro">${demo?"範例資料 · ":""}${esc(when)} · ${tx(v.summary)}　／　點一格看白話說明</p><div class="${v.grid}" id="chartgrid">${v.tiles.map((p,i)=>`<button class="tile ${p.center?"center":""}" data-tile="${i}"><span class="tiletop">${tx(p.top)}${p.el?`<span class="element">${tx(p.el)}</span>`:""}</span><strong>${tx(p.main)}</strong><small>${tx(p.sub)}</small></button>`).join("")}${kind==="ziwei"?'<div class="zwcenter"><small>紫微斗數</small><b>本命十二宮</b></div>':""}</div>
 <div class="metrics">${v.metrics.map(m=>`<span class="metric">${tx(m)}</span>`).join("")}</div>
 ${d.notes?noteList(d.warnings):""}${answer&&kind!=="qimen"?`<details class="more"><summary>盤面摘要</summary><div class="reading"><p>${tx(v.reading)}</p></div></details>`:`<div class="reading"><h3>盤面怎麼讀</h3><p>${tx(v.reading)}</p></div>`}
 ${kind==="qimen"?patternsHTML(d.chart):""}<details class="more"><summary>${kind==="qimen"?"旬首、旬空與時馬":kind==="ziwei"?"大限、流年與四化":"各步大運"}</summary>${extra(kind,d)}</details>
 ${rulesHTML(kind,d)}
 <div class="actions" id="chartactions"><button class="secondarybtn" id="ai">複製 AI 解讀稿</button><button class="linebtn" id="raw">完整排盤 JSON</button></div>`;
}

// 格位細節：每一項附一句白話，最後列出處。
const tileHTML=(kind,t)=>`<h2>${tx(t.top+" · "+t.main)}</h2>${t.detail.map(v=>row(...v)).join("")}<p class="hint">說明是現代摘要，引號內是原文，單看一格不算結論。出處：${terms.termSources[kind].map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)} ↗</a>`).join("、")}</p>`;

export {dataFor, chartHTML, row, tileHTML};