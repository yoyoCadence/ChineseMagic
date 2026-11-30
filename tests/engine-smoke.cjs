// Run after python scripts/build.py.
const fs = require('node:fs');
const path = require('node:path');
const {loadPyodide} = require('../dist/runtime/pyodide.js');
(async () => {
  const dir = path.resolve(__dirname, '../dist/runtime');
  const py = await loadPyodide({indexURL: dir + '/'});
  py.unpackArchive(new Uint8Array(fs.readFileSync(path.join(dir,'engine.zip'))), 'zip', {extractDir:'/engine'});
  py.runPython(`
import sys, zoneinfo
sys.path.insert(0,'/engine')
zoneinfo.reset_tzpath(['/engine/zones'])
import qimen_cli, bazi_cli, ziwei_cli
p = dict(birth_time='1990-05-15 10:00', gender='女', query_year=2026, location={'timezone':'Asia/Taipei'})
b = bazi_cli.build_output(p)
assert len(b['pillars']) == 4 and b['liunian']
z = ziwei_cli.build_output(p)
assert len(z['chart']['palaces']) == 12
q = qimen_cli.build_output(dict(time_input='2026-11-30 10:00', location=p['location']))
assert len(q['chart']['palaces']) == 9
assert bazi_cli.build_output(dict(p, true_solar_time=True, location={'timezone':'Asia/Taipei','longitude':121.5}))['normalized_input']['true_solar_time']
`);
  console.log('Three real charts and true solar time passed in WebAssembly.');
})().catch(err=>{console.error(err.message);process.exitCode=1});
