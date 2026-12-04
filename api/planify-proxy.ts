// Función de Vercel: proxy /api/planify/* → API Planify con X-API-Key (spec-pack/07 §3.0).
// vercel.json reescribe /api/planify/<ruta> → /api/planify-proxy?ruta=<ruta>: fuera de Next.js, Vercel no
// enruta rutas de varios tramos (/agent/entrevista) a un archivo [...ruta].ts.
// La lógica vive en api/_lib/proxy.ts (la misma que usa Vite en local).
// Con extensión .js: en Vercel la función corre como ESM de Node, que no resuelve imports sin extensión.
import { entornoDesde, manejarProxy } from './_lib/proxy.js';

function ruta(request: Request): string {
  const url = new URL(request.url);
  const q = url.searchParams.get('ruta');
  if (q) return '/' + q;
  return url.pathname.replace(/^\/api\/planify(-proxy)?/, '') || '/';
}

export async function GET(request: Request): Promise<Response> {
  return manejarProxy(request, ruta(request), entornoDesde(process.env));
}

export async function POST(request: Request): Promise<Response> {
  return manejarProxy(request, ruta(request), entornoDesde(process.env));
}
