// Genera src/types/api.d.ts desde el openapi.json público de la API (no necesita llave).
// Uso: npm run sync-contrato   (opcional: PLANIFY_API_URL; por defecto la URL publicada)
// Los tipos nunca se escriben a mano (CLAUDE.md, spec-pack/07 §3).
// --default-non-nullable false: un campo con valor por defecto queda opcional en la petición (la API pone el default).
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const api = (process.env.PLANIFY_API_URL || 'https://planify-caja-trujillo.fastapicloud.dev').replace(/\/$/, '');
const cli = path.join(raiz, 'node_modules', 'openapi-typescript', 'bin', 'cli.js');

execFileSync(process.execPath, [cli, `${api}/openapi.json`, '--default-non-nullable', 'false', '-o', path.join(raiz, 'src', 'types', 'api.d.ts')], {
  stdio: 'inherit',
});
