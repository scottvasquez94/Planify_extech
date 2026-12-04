// Corre las pruebas pgTAP de supabase/tests/ contra el proyecto Supabase **dev** enlazado, sin Docker.
// Cada archivo se convierte en un bloque DO que termina siempre con RAISE EXCEPTION: la base deshace todo
// (no queda ningún dato) y el resultado llega en el mensaje de error.
// Uso: node scripts/probar-db.js [archivo.test.sql ...]    (necesita la CLI de Supabase enlazada al proyecto dev)
// Nunca contra el proyecto de la demo.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const CLI = process.env.SUPABASE_CLI || 'supabase';

function convertir(src) {
  const sentencias = [];
  let actual = '';
  let enDolar = false;
  for (const linea of src.replace(/\r/g, '').split('\n')) {
    const sinComentario = enDolar ? linea : linea.replace(/--.*$/, '');
    if (!enDolar && !sinComentario.trim()) continue;
    actual += sinComentario + '\n';
    enDolar = ((actual.match(/\$\$/g) || []).length % 2) === 1;
    if (!enDolar && /;\s*$/.test(sinComentario)) { sentencias.push(actual.trim().replace(/;$/, '')); actual = ''; }
  }
  let cuerpo = '';
  for (const s of sentencias) {
    const low = s.toLowerCase();
    if (low === 'begin' || low === 'rollback') continue;
    if (s.includes('$q$')) throw new Error('La sentencia contiene $q$');
    if (low.startsWith('select')) {
      cuerpo += `  for r in execute $q$${s}$q$ loop if r like $f$ok %$f$ then ok := ok + 1; elsif r like $f$not ok%$f$ or r like $f$#%$f$ then salida := salida || r || chr(10); end if; total := total + (case when r like $f$%ok %$f$ then 1 else 0 end); end loop;\n`;
    } else {
      cuerpo += `  execute $q$${s}$q$;\n`;
    }
  }
  return `do $bloque$\ndeclare\n  r text;\n  salida text := '';\n  ok int := 0;\n  total int := 0;\nbegin\n${cuerpo}  raise exception E'RESULTADO_TAP pasaron % de % · fallas y avisos: [%]', ok, total, salida;\nend\n$bloque$;\n`;
}

const dir = path.join(RAIZ, 'supabase', 'tests');
const archivos = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(dir).filter((f) => f.endsWith('.test.sql')).sort().map((f) => path.join(dir, f));

let fallo = false;
for (const archivo of archivos) {
  const tmp = path.join(os.tmpdir(), `planify-${path.basename(archivo)}.do.sql`);
  fs.writeFileSync(tmp, convertir(fs.readFileSync(archivo, 'utf8')));
  let salida = '';
  try {
    salida = execFileSync(CLI, ['db', 'query', '--remote', '--yes', '-f', tmp], { encoding: 'utf8', stdio: 'pipe' });
  } catch (e) {
    salida = String(e.stdout || '') + String(e.stderr || '');
  }
  const m = salida.match(/RESULTADO_TAP pasaron (\d+) de (\d+) · fallas y avisos: \[(.*?)\]\\+n/s);
  if (!m) {
    fallo = true;
    console.log(`✗ ${path.basename(archivo)}: no terminó\n${salida.slice(0, 1500)}`);
    continue;
  }
  const ok = m[1] === m[2] && !m[3].includes('not ok');
  if (!ok) fallo = true;
  console.log(`${ok ? '✓' : '✗'} ${path.basename(archivo)}: ${m[1]} de ${m[2]}`);
  if (m[3]) console.log(m[3].replace(/\\\\n/g, '\n').replace(/\\n/g, '\n'));
}
process.exit(fallo ? 1 : 0);
