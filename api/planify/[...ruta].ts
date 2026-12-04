// Función de Vercel: proxy /api/planify/* → API Planify con X-API-Key (spec-pack/07 §3.0).
// La lógica vive en api/_lib/proxy.ts (la misma que usa Vite en local).
import { entornoDesde, manejarProxy } from '../_lib/proxy';

function ruta(request: Request): string {
  const { pathname } = new URL(request.url);
  return pathname.replace(/^\/api\/planify/, '') || '/';
}

export async function GET(request: Request): Promise<Response> {
  return manejarProxy(request, ruta(request), entornoDesde(process.env));
}

export async function POST(request: Request): Promise<Response> {
  return manejarProxy(request, ruta(request), entornoDesde(process.env));
}

export async function PUT(request: Request): Promise<Response> {
  return manejarProxy(request, ruta(request), entornoDesde(process.env));
}

export async function DELETE(request: Request): Promise<Response> {
  return manejarProxy(request, ruta(request), entornoDesde(process.env));
}
