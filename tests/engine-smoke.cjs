// Run after python scripts/build.py.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');

async function main() {
  const { loadPyodide } = await import('../dist/runtime/pyodide.mjs');
  const dir = path.resolve(__dirname, '../dist/runtime');
  const py = await loadPyodide({ indexURL: dir + '/' });
  py.unpackArchive(new Uint8Array(fs.readFileSync(path.join(dir, 'engine.zip'))), 'zip', { extractDir: '/engine' });

  const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, 'engine-fixtures.json'), 'utf8'));
  py.globals.set('fixture_inputs', JSON.stringify(fixtures.map(({kind, input}) => ({kind, input}))));
  const actual = JSON.parse(py.runPython(`
import json, sys, zoneinfo
sys.path.insert(0, '/engine')
zoneinfo.reset_tzpath(['/engine/zones'])
import qimen_cli, bazi_cli, ziwei_cli
engines = {'qimen': qimen_cli, 'bazi': bazi_cli, 'ziwei': ziwei_cli}
outputs = []
for case in json.loads(fixture_inputs):
    try:
        result = engines[case['kind']].build_output(case['input'])
    except ValueError as error:
        result = {'error': str(error)}
    outputs.append(result)
json.dumps(outputs, ensure_ascii=False)
`));
  for (const [i, fixture] of fixtures.entries()) {
    for (const [key, expected] of Object.entries(fixture.expected)) {
      assert.deepEqual(key.split('.').reduce((data, part) => data?.[part], actual[i]), expected, fixture.name + ' / ' + key);
    }
  }
  console.log(`${fixtures.length} original CPython reference cases match WebAssembly.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
