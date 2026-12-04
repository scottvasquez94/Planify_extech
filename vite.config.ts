import { fileURLToPath, URL } from 'node:url';
import type { IncomingMessage } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { entornoDesde, manejarProxy } from './api/_lib/proxy';

// Proxy /api/planify en local (spec-pack/07 §3.0): misma lógica que la función de Vercel.
// La llave se lee del entorno del servidor de desarrollo (PLANIFY_API_KEY, sin prefijo VITE_): nunca llega al navegador.
function proxyPlanify(env: Record<string, string>): Plugin {
  const leerCuerpo = (req: IncomingMessage) =>
    new Promise<string>((resolve, reject) => {
      let datos = '';
      req.on('data', (c) => (datos += c));
      req.on('end', () => resolve(datos));
      req.on('error', reject);
    });
  return {
    name: 'proxy-planify',
    configureServer(server) {
      server.middlewares.use('/api/planify', async (req, res) => {
        try {
          const metodo = (req.method || 'GET').toUpperCase();
          const cuerpo = metodo === 'GET' || metodo === 'HEAD' ? undefined : await leerCuerpo(req);
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
          const request = new Request(`http://localhost${req.originalUrl || req.url}`, { method: metodo, headers, body: cuerpo });
          const r = await manejarProxy(request, req.url || '/', entornoDesde({ ...process.env, ...env }));
          res.statusCode = r.status;
          res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
          res.end(await r.text());
        } catch {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/problem+json');
          res.end(JSON.stringify({ title: 'Proxy local', status: 502, detail: 'Error en el proxy local' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), proxyPlanify(env)],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
  };
});
