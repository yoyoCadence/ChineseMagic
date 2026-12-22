import assert from 'node:assert/strict';
import {trad} from '../dist/text.js';
import {dataFor, chartHTML} from '../dist/charts.js';
import {examples} from '../dist/examples.js';

assert.equal(trad('日干 己丑 北斗 天冲'), '日干 己丑 北斗 天沖');
for (const [system, count] of Object.entries({qimen:9, ziwei:12, bazi:4})) {
  assert.equal(dataFor(system, examples[system]).tiles.length, count);
  assert.ok(chartHTML(system, examples[system], true).includes('示範盤局'));
}

// 整盤格局八宮各標一次，畫面只列一次；舊手記裡已移除的「值符得位」不再出現。
const board = structuredClone(examples.qimen);
board.chart.detected_patterns = [
  ...board.chart.palaces.filter(p => !p.is_center).map(p => ({name:'伏吟', palace:p.palace, detail:'天地盘同', nature:'凶'})),
  {name:'五不遇时', palace:1, detail:'甲日庚午时，时干克日干', nature:'凶'},
  {name:'荧入太白', palace:3, detail:'天盘丙加地盘庚', nature:'凶'}
];
const patterns = chartHTML('qimen', board, false).split('id="qimen-patterns"')[1].split('</details>')[0];
assert.equal(patterns.split('伏吟').length - 1, 1);
assert.match(patterns, /整盤<\/b><span>伏吟・凶（九星與天盤干都留在本宮）、五不遇時・凶（甲日庚午時，時干克日干）/);
assert.match(patterns, /震宮<\/b><span>熒入太白・凶（天盤丙加地盤庚）/);
assert.match(trad(dataFor('qimen', board).reading), /整盤格局有伏吟、五不遇時。/);
assert.doesNotMatch(trad(dataFor('qimen', examples.qimen).reading), /整盤格局/);

// 交運說明：新盤寫分鐘換算，舊手記沒有 precision，註明當時的算法；出生當年交運時不列倒過來的年份。
const luck = data => chartHTML('bazi', data, false).split('各步大運</summary>')[1].split('</details>')[0];
assert.match(luck(examples.bazi), /交運日<\/b><span>約 1993-06-22<\/span>.*距離出生<\/b><span>3 年 1 個月 7 天</);
assert.match(luck(examples.bazi), /出生時間每差 1 小時，交運日約差 5 天/);
const older = structuredClone(examples.bazi);
delete older.dayun.start.precision;
assert.match(luck(older), /這張盤以整個時辰換算/);
const early = structuredClone(examples.bazi);
Object.assign(early.dayun.start, {years:0, months:0, days:0});
Object.assign(early.dayun.periods[0], {start_year:1990, end_year:1989});
assert.match(luck(early), /距離出生<\/b><span>不到 1 天</);
assert.doesNotMatch(luck(early), /1990–1989/);

// 影響結果的提醒直接列在盤面下；只說明算法的收在口徑裡。舊手記沒有分開，全部收在口徑裡。
const place = (data, text) => {
  const html = chartHTML('qimen', data, false), at = html.indexOf(text);
  assert.ok(at > 0, text);
  return html.lastIndexOf('<details', at) > html.lastIndexOf('</details>', at) ? '口徑' : '盤面';
};
const noted = {...structuredClone(examples.qimen), notes:['说明甲'], warnings:['提醒乙']};
assert.equal(place(noted, '說明甲'), '口徑');
assert.equal(place(noted, '提醒乙'), '盤面');
const {notes, ...legacy} = noted;
assert.equal(place(legacy, '提醒乙'), '口徑');
assert.equal(trad('谷雨 芒种'), '穀雨 芒種');
console.log('Three example layouts and Traditional Chinese calendar terms passed.');
