import assert from 'node:assert/strict';
import {trad} from '../dist/text.js';
import {dataFor, chartHTML} from '../dist/charts.js';
import {examples} from '../dist/examples.js';

assert.equal(trad('日干 己丑 北斗 天冲'), '日干 己丑 北斗 天沖');
for (const [system, count] of Object.entries({qimen:9, ziwei:12, bazi:4})) {
  assert.equal(dataFor(system, examples[system]).tiles.length, count);
  assert.ok(chartHTML(system, examples[system], true).includes('示範盤局'));
}
console.log('Three example layouts and Traditional Chinese calendar terms passed.');
