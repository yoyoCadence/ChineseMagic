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
console.log('Three example layouts and Traditional Chinese calendar terms passed.');
