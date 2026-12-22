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
  py.globals.set('fixture_inputs', JSON.stringify(fixtures.map(({kind, input}) => ({kind, input}))));
  const [actual, projected] = JSON.parse(py.runPython(`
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
json.dumps([outputs, projected], ensure_ascii=False)
`));
  for (const [i, fixture] of fixtures.entries()) {
    for (const [key, expected] of Object.entries(fixture.expected)) {
      assert.deepEqual(key.split('.').reduce((data, part) => data?.[part], actual[i]), expected, fixture.name + ' / ' + key);
    }
  }
  for (const [i, { kind, input, expected }] of independent.entries()) {
    assert.deepEqual(projected[i], expected, `${kind} 與獨立來源不一致：${JSON.stringify(input)}`);
  }
  console.log(`${independent.length} charts match independent sources.`);
  console.log(`${fixtures.length} CPython reference cases match WebAssembly. Meihua lunar, DST and late-zi fixtures passed.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
