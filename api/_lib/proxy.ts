// Proxy hacia la API Planify (spec-pack/07 §3.0, PLN-PA-078, PLN-PA-080). Sin dependencias.
// Lo usan la función de Vercel (api/planify-proxy.ts) y el servidor de Vite en local (vite.config.ts).
// 1. Solo 6 rutas: GET /health y POST /agent/{entrevista,proyeccion,cronograma,reporte,plan-comercial}; otra → 403 sin llamar a la API.
// 2. Exige una sesión válida de Supabase (también la anónima de la demo); sin sesión → 401.
// 3. Límite de 30 llamadas por minuto por sesión (en memoria de la función) → 429.
// 4. Agrega X-API-Key desde PLANIFY_API_KEY (variable de servidor). La llave nunca llega al navegador ni a la respuesta.

// 5. Demo de recordatorios (pedido de Scott, 2026-12-04): POST /whatsapp/recordatorios → servicio de WhatsApp
//    (WHATSAPP_API_URL + /api/v1/messages/) con WHATSAPP_API_KEY. Solo envía a WHATSAPP_NUMEROS_DEMO (números
//    del equipo, fijados en el servidor): el navegador manda solo el texto, nunca un número.

export interface EntornoProxy {
  apiUrl: string;
  apiKey: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  waUrl: string;
  waKey: string;
  waNumeros: string[];
}

const RUTA_WHATSAPP = '/whatsapp/recordatorios';
const MAX_MENSAJE = 1000;
const PAUSA_ENTRE_ENVIOS_MS = 2000;

const PERMITIDAS: Record<string, 'GET' | 'POST'> = {
  '/health': 'GET',
  '/agent/entrevista': 'POST',
  '/agent/proyeccion': 'POST',
  '/agent/cronograma': 'POST',
  '/agent/reporte': 'POST',
  '/agent/plan-comercial': 'POST', // Paso 7 (PLN-PA-084)
};
const LIMITE_POR_MINUTO = 30;
const MAX_CUERPO = 1_000_000; // 1 MB: el reporte lleva la proyección y el cronograma completos

const llamadas = new Map<string, number[]>();
const sesiones = new Map<string, { usuario: string; hasta: number }>();

function problema(status: number, title: string, detail: string): Response {
  return new Response(JSON.stringify({ type: 'about:blank', title, status, detail }), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  });
}

async function usuarioDeLaSesion(token: string, env: EntornoProxy): Promise<string | null> {
  const ahora = Date.now();
  const cache = sesiones.get(token);
  if (cache && cache.hasta > ahora) return cache.usuario;
  const r = await fetch(`${env.supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: env.supabaseAnonKey },
  });
  if (!r.ok) return null;
  const u = (await r.json()) as { id?: string };
  if (!u.id) return null;
  sesiones.set(token, { usuario: u.id, hasta: ahora + 60_000 });
  if (sesiones.size > 5000) sesiones.clear();
  return u.id;
}

function dentroDelLimite(usuario: string): boolean {
  const ahora = Date.now();
  const recientes = (llamadas.get(usuario) || []).filter((t) => ahora - t < 60_000);
  if (recientes.length >= LIMITE_POR_MINUTO) {
    llamadas.set(usuario, recientes);
    return false;
  }
  recientes.push(ahora);
  llamadas.set(usuario, recientes);
  return true;
}

/** `ruta` es lo que va después de /api/planify (p. ej. "/agent/cronograma"). */
export async function manejarProxy(request: Request, ruta: string, env: EntornoProxy): Promise<Response> {
  const metodo = request.method.toUpperCase();
  const limpia = '/' + ruta.split('?')[0].replace(/^\/+|\/+$/g, '');
  if (limpia === RUTA_WHATSAPP && metodo === 'POST') return enviarRecordatorio(request, env);
  if (PERMITIDAS[limpia] !== metodo) {
    return problema(403, 'Ruta no permitida', `La web solo usa GET /health y POST /agent/entrevista, /agent/proyeccion, /agent/cronograma, /agent/reporte y /agent/plan-comercial`);
  }
  if (!env.apiKey || !env.apiUrl) {
    return problema(500, 'Proxy sin configurar', 'Falta PLANIFY_API_URL o PLANIFY_API_KEY en el servidor');
  }
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    return problema(500, 'Proxy sin configurar', 'Falta la URL o la llave pública de Supabase en el servidor');
  }

  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  const usuario = token ? await usuarioDeLaSesion(token, env).catch(() => null) : null;
  if (!usuario) {
    return problema(401, 'Sesión no válida', 'Abre la web de nuevo para iniciar la sesión de la demo');
  }
  if (!dentroDelLimite(usuario)) {
    return problema(429, 'Demasiadas llamadas', `Máximo ${LIMITE_POR_MINUTO} llamadas por minuto. Espera un momento y vuelve a intentar`);
  }

  let cuerpo: string | undefined;
  if (metodo === 'POST') {
    cuerpo = await request.text();
    if (cuerpo.length > MAX_CUERPO) return problema(413, 'Petición muy grande', 'La petición supera 1 MB');
  }

  let r: Response;
  try {
    r = await fetch(env.apiUrl.replace(/\/$/, '') + limpia, {
      method: metodo,
      headers: {
        Accept: 'application/json',
        ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(limpia.startsWith('/agent/') ? { 'X-API-Key': env.apiKey } : {}),
      },
      body: cuerpo,
    });
  } catch {
    return problema(502, 'API no disponible', 'No se pudo conectar con la API Planify');
  }
  const texto = await r.text();
  return new Response(texto, {
    status: r.status,
    headers: { 'Content-Type': r.headers.get('content-type') || 'application/json' },
  });
}

async function enviarRecordatorio(request: Request, env: EntornoProxy): Promise<Response> {
  if (!env.waUrl || !env.waKey || env.waNumeros.length === 0) {
    return problema(500, 'Recordatorios sin configurar', 'Falta WHATSAPP_API_URL, WHATSAPP_API_KEY o WHATSAPP_NUMEROS_DEMO en el servidor');
  }
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    return problema(500, 'Proxy sin configurar', 'Falta la URL o la llave pública de Supabase en el servidor');
  }
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  const usuario = token ? await usuarioDeLaSesion(token, env).catch(() => null) : null;
  if (!usuario) return problema(401, 'Sesión no válida', 'Abre la web de nuevo para iniciar la sesión de la demo');
  if (!dentroDelLimite(usuario)) {
    return problema(429, 'Demasiadas llamadas', `Máximo ${LIMITE_POR_MINUTO} llamadas por minuto. Espera un momento y vuelve a intentar`);
  }
  let mensaje = '';
  try {
    const cuerpo = (await request.json()) as { mensaje?: unknown };
    mensaje = typeof cuerpo.mensaje === 'string' ? cuerpo.mensaje.trim() : '';
  } catch {
    mensaje = '';
  }
  if (!mensaje || mensaje.length > MAX_MENSAJE) {
    return problema(422, 'Mensaje inválido', `El mensaje debe tener entre 1 y ${MAX_MENSAJE} caracteres`);
  }
  // El servicio envía de a un número: se llama una vez por número, en el orden de WHATSAPP_NUMEROS_DEMO,
  // y cada uno empieza cuando el anterior terminó (pedido de Scott, 2026-12-04).
  // Con una pausa de 2 s entre número y número (pedido de Scott, 2026-12-04).
  let enviados = 0;
  let ultimoFallo = '';
  for (const [i, numero] of env.waNumeros.entries()) {
    if (i > 0) await new Promise((r) => setTimeout(r, PAUSA_ENTRE_ENVIOS_MS));
    try {
      const r = await fetch(env.waUrl.replace(/\/+$/, '') + '/api/v1/messages/', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-API-Key': env.waKey },
        body: JSON.stringify({ phone_numbers: [numero], message: mensaje }),
      });
      const json = (await r.json().catch(() => null)) as { sent?: number; detail?: unknown } | null;
      if (r.ok && (json?.sent ?? 1) > 0) enviados++;
      else ultimoFallo = typeof json?.detail === 'string' ? json.detail : `código ${r.status}`;
    } catch (e) {
      // Solo el código técnico del fallo (sin la llave, la URL ni el número) para poder diagnosticar desde la pantalla
      const err = e as { name?: string; cause?: { code?: string } };
      ultimoFallo = `No se pudo conectar con el servicio de mensajes (${err.cause?.code || err.name || 'desconocido'})`;
    }
  }
  const total = env.waNumeros.length;
  if (enviados === 0) return problema(502, 'WhatsApp no disponible', ultimoFallo || 'No se envió ningún mensaje');
  return new Response(JSON.stringify({ status: enviados === total ? 'success' : 'partial', total, sent: enviados, failed: total - enviados }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function entornoDesde(env: Record<string, string | undefined>): EntornoProxy {
  return {
    apiUrl: env.PLANIFY_API_URL || 'https://planify-caja-trujillo.fastapicloud.dev',
    apiKey: env.PLANIFY_API_KEY || '',
    supabaseUrl: (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/(rest\/v1\/?)?$/, '').replace(/\/+$/, ''),
    supabaseAnonKey: env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '',
    // trim: en Vercel el valor se escribe en un cuadro de varias líneas y un salto de línea al final rompe la URL
    waUrl: (env.WHATSAPP_API_URL || '').trim().replace(/\/docs.*$/, ''),
    waKey: (env.WHATSAPP_API_KEY || '').trim(),
    // Celulares peruanos de 9 dígitos que empiezan con 9; máximo 10 (límite del servicio)
    waNumeros: (env.WHATSAPP_NUMEROS_DEMO || '').split(',').map((n) => n.replace(/\D/g, '').replace(/^51(?=9\d{8}$)/, ''))
      .filter((n) => /^9\d{8}$/.test(n)).slice(0, 10),
  };
}
