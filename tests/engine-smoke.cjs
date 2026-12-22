// Run after python scripts/build.py.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');

async function main() {
  const { loadPyodide } = await import('../dist/runtime/pyodide.mjs');
  const dir = path.resolve(__dirname, '../dist/runtime');
  const py = await loadPyodide({ indexURL: dir + '/' });
  py.unpackArchive(new Uint8Array(fs.readFileSync(path.join(dir, 'engine.zip'))), 'zip', { extractDir: '/engine' });
  assert.equal(py.FS.readFile('/engine/LICENSE-upstream.txt', { encoding: 'utf8' }),
    fs.readFileSync(path.resolve(__dirname, '../dist/engine/LICENSE-upstream.txt'), 'utf8'));

  const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, 'engine-fixtures.json'), 'utf8'));
  // 期望值來自 iztro、sxtwl 與另寫的公式，不是本站核心自己算的。見 docs/engine-verification.md。
  const independent = JSON.parse(fs.readFileSync(path.join(__dirname, 'engine-crosscheck.json'), 'utf8'));
  py.FS.writeFile('/engine/project.py', fs.readFileSync(path.resolve(__dirname, '../scripts/crosscheck/project.py'), 'utf8'));
  py.globals.set('crosscheck_inputs', JSON.stringify(independent.map(({kind, input}) => ({kind, input}))));
  // 《遁甲演義》逐格例題，節氣、局數、時辰與落宮都照原書。見 docs/qimen-patterns.md。
  const classical = JSON.parse(fs.readFileSync(path.join(__dirname, 'qimen-classical-examples.json'), 'utf8'));
  // 首頁示範盤由核心產生。核心改變時執行 node tests/engine-smoke.cjs --write-examples。
  const birth = { calendar_type: 'solar', birth_time: '1990-05-15 10:00', gender: '女', query_year: 2026, location: { timezone: 'Asia/Taipei' } };
  const demos = {
    qimen: { calendar_type: 'solar', time_input: '2026-11-30 10:00', question_goal: '如何準備專案提案？', location: { timezone: 'Asia/Taipei' } },
    ziwei: birth, bazi: birth
  };
  py.globals.set('classical_inputs', JSON.stringify(classical.map(({input}) => input)));
  py.globals.set('demo_inputs', JSON.stringify(demos));
  py.globals.set('fixture_inputs', JSON.stringify(fixtures.map(({kind, input}) => ({kind, input}))));
  const [actual, projected, classics, demoCharts] = JSON.parse(py.runPython(`
import json, sys, zoneinfo
sys.path.insert(0, '/engine')
zoneinfo.reset_tzpath(['/engine/zones'])
import qimen_cli, bazi_cli, ziwei_cli, meihua_calendar, project
engines = {'qimen': qimen_cli, 'bazi': bazi_cli, 'ziwei': ziwei_cli}
outputs = []
for case in json.loads(fixture_inputs):
    try:
        result = engines[case['kind']].build_output(case['input'])
    except ValueError as error:
        result = {'error': str(error)}
    outputs.append(result)
# HKO 2025/2026 civil-to-lunar conversion tables.
def meihua_date(civil, zone='Asia/Taipei'):
    return meihua_calendar.build_output({'civil': civil, 'timezone': zone})
def lunar_fields(result):
    return tuple(result[key] for key in ('lunarYear', 'yearBranch', 'month', 'day', 'isLeap'))
assert lunar_fields(meihua_date('2026-02-16T23:59')) == (2025, '巳', 12, 29, False)
assert lunar_fields(meihua_date('2026-02-17T00:00')) == (2026, '午', 1, 1, False)
assert lunar_fields(meihua_date('2025-07-25T10:00')) == (2025, '巳', 6, 1, True)
assert meihua_date('2025-11-02T01:30', 'America/New_York')['ambiguous']
try:
    meihua_date('2025-03-09T02:30', 'America/New_York')
except ValueError as exc:
    assert '不存在' in str(exc)
else:
    raise AssertionError('DST gap must be rejected')
summer = meihua_date('2026-07-01T11:30', 'America/New_York')
assert (summer['hour'], summer['dstMinutes'], summer['standard']) == (10, 60, '2026-07-01 10:30')
overlap = meihua_date('2025-11-02T00:30', 'America/New_York')
assert (overlap['standard'], overlap['day'], overlap['hour']) == ('2025-11-01 23:30', 12, 23)
late = meihua_date('2026-02-16T23:30')
assert (late['day'], late['hour']) == (29, 23)
assert lunar_fields(late['nextDay']) == (2026, '午', 1, 1, False)
assert 'nextDay' not in meihua_date('2026-02-17T00:00')
projected = [project.project(case['kind'], engines[case['kind']].build_output(case['input']))
    for case in json.loads(crosscheck_inputs)]
classics = [qimen_cli.build_output(case) for case in json.loads(classical_inputs)]
demo_charts = {kind: engines[kind].build_output(case) for kind, case in json.loads(demo_inputs).items()}
json.dumps([outputs, projected, classics, demo_charts], ensure_ascii=False)
`));
  for (const [i, fixture] of fixtures.entries()) {
    for (const [key, expected] of Object.entries(fixture.expected)) {
      assert.deepEqual(key.split('.').reduce((data, part) => data?.[part], actual[i]), expected, fixture.name + ' / ' + key);
    }
  }
  for (const [i, { kind, input, expected }] of independent.entries()) {
    // 八字的交運日列出可接受的結果，因為兩套曆法的節氣可能差到 1 分鐘。
    if (kind === 'bazi') {
      assert.ok(expected.start.includes(projected[i].start), `交運 ${projected[i].start} 不在 ${expected.start}：${JSON.stringify(input)}`);
      projected[i].start = expected.start;
    }
    assert.deepEqual(projected[i], expected, `${kind} 與獨立來源不一致：${JSON.stringify(input)}`);
  }
  for (const [i, { pattern, palace, chart, input }] of classical.entries()) {
    const { calendar, ganzhi, chart: board } = classics[i], found = board.detected_patterns;
    assert.equal(`${calendar.jieqi.active_jie} ${board.dun_type}${board.ju_number} ${ganzhi.day} ${ganzhi.time}`, chart, input.time_input);
    assert(found.some(p => p.name === pattern && (palace === null || p.palace === palace)), `${pattern} 應在 ${palace} 宮：${chart}`);
    if (found.some(p => ['伏吟', '反吟', '五不遇时'].includes(p.name))) {
      assert(!found.some(p => ['三奇配吉门', '天遁', '地遁', '人遁'].includes(p.name) && p.nature === '吉'), `${chart} 奇門不可用時不得標吉`);
    }
  }
  console.log(`${classical.length} worked examples from 遁甲演義 match.`);
  const examplesFile = path.resolve(__dirname, '../dist/examples.js');
  if (process.argv.includes('--write-examples')) {
    fs.writeFileSync(examplesFile, `export const examples = ${JSON.stringify(demoCharts)};\n`);
  } else {
    assert.deepEqual((await import(examplesFile)).examples, demoCharts, '示範盤已過時，執行 node tests/engine-smoke.cjs --write-examples');
  }
  console.log(`${independent.length} charts match independent sources.`);
  console.log(`${fixtures.length} CPython reference cases match WebAssembly. Meihua lunar, DST and late-zi fixtures passed.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
