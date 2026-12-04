// Cliente HTTP de la API Planify (spec-pack/07 §3.0, §3.1, §3.3).
// El navegador llama a /api/planify/* (el proxy agrega la llave). En modo demo devuelve las respuestas grabadas
// de la API real (src/demo/fixtures/<caso>/<endpoint>__<variante>.res.json). La web nunca calcula los valores.
import { supabase } from '@/lib/supabase';
import type {
  Cronograma, PeticionCronograma, PeticionEntrevista, PeticionPlanComercial, PeticionProyeccion, PeticionReporte, PlanComercial, Proyeccion, Reporte,
  RespuestaEntrevista, Salud,
} from './tipos';

export const MODO_DEMO = import.meta.env.VITE_MODO_DEMO === 'true';

export class ErrorApi extends Error {
  constructor(mensaje: string, public status = 0, public detalle?: unknown) {
    super(mensaje);
  }
}

// ---------- Modo demo ----------
const fixtures = import.meta.glob('../../demo/fixtures/*/*.res.json', { import: 'default' }) as Record<string, () => Promise<unknown>>;

export const FACTORES_DEMO = [0.8, 0.85, 0.95];

async function fixture<T>(endpoint: string, variante: string, caso = 'calzado'): Promise<T> {
  const cargar = fixtures[`../../demo/fixtures/${caso}/${endpoint}__${variante}.res.json`];
  if (!cargar) {
    throw new ErrorApi(`La demo no tiene grabada esta combinación (${endpoint} · ${variante}). Usa los valores del caso de demo.`, 404);
  }
  await new Promise((r) => setTimeout(r, 500)); // para que se vea el estado de carga, como con la API real
  return structuredClone(await cargar()) as T;
}

function sufijoFactor(factor: unknown): string {
  const f = Number(factor);
  if (Math.abs(f - 0.85) < 1e-9) return '';
  if (Math.abs(f - 0.8) < 1e-9) return '-f080';
  if (Math.abs(f - 0.95) < 1e-9) return '-f095';
  throw new ErrorApi('En la demo solo se pueden probar los factores 0.80, 0.85 y 0.95', 400);
}

function varianteCronograma(p: PeticionCronograma): string {
  const monto = Math.round(Number(p.parametros.monto));
  const base = `${monto}-${p.parametros.plazo_meses}`;
  const huecos = Number(p.parametros.max_meses_oportunidad_nula || 0);
  const f = sufijoFactor(p.parametros.factor_capacidad);
  if (huecos > 0 && f) throw new ErrorApi('En la demo no se combinan meses sin pago con otro factor', 400);
  return base + (huecos > 0 ? `-h${huecos}` : f);
}

// ---------- API real (a través del proxy) ----------
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo?: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  let r: Response;
  try {
    r = await fetch(`/api/planify${ruta}`, {
      method: metodo,
      headers: {
        Accept: 'application/json',
        ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi('No se pudo conectar con el servicio de cálculo. Revisa tu conexión e inténtalo de nuevo.', 0);
  }
  const texto = await r.text();
  let json: unknown = null;
  try {
    json = texto ? JSON.parse(texto) : null;
  } catch {
    json = null;
  }
  if (r.status === 422) {
    console.error('Datos incompletos para la API', (json as { detail?: unknown })?.detail);
    throw new ErrorApi('Faltan datos para el cálculo. Revisa los pasos anteriores.', 422, (json as { detail?: unknown })?.detail);
  }
  if (!r.ok) {
    const p = json as { detail?: unknown; title?: string } | null;
    const detalle = typeof p?.detail === 'string' ? p.detail : p?.title || `El servicio de cálculo no respondió (código ${r.status}). Inténtalo de nuevo.`;
    throw new ErrorApi(detalle, r.status, p);
  }
  const ok = json as { status?: unknown; error?: string | null };
  if (ok && ok.status === 'error') throw new ErrorApi(ok.error || 'El servicio de cálculo devolvió un error', r.status, json);
  return json as T;
}

// ---------- Endpoints que usa la web (07 §3.2) ----------
export const api = {
  salud(): Promise<Salud> {
    return MODO_DEMO ? fixture('salud', 'base') : llamar('GET', '/health');
  },
  entrevista(p: PeticionEntrevista): Promise<RespuestaEntrevista> {
    return MODO_DEMO ? fixture('entrevista', `turno-${Math.min(p.turno ?? 0, 5)}`) : llamar('POST', '/agent/entrevista', p);
  },
  proyeccion(p: PeticionProyeccion): Promise<Proyeccion> {
    if (MODO_DEMO) {
      const f = sufijoFactor(p.factor_capacidad);
      if (f && p.plazo_meses !== 12) throw new ErrorApi('En la demo, otro factor solo está grabado a 12 meses', 400);
      return fixture('proyeccion', `${p.plazo_meses}${f}`);
    }
    return llamar('POST', '/agent/proyeccion', p);
  },
  cronograma(p: PeticionCronograma): Promise<Cronograma> {
    return MODO_DEMO ? fixture('cronograma', varianteCronograma(p)) : llamar('POST', '/agent/cronograma', p);
  },
  /** Paso 7 (PLN-PA-084). Sin respuesta grabada para el modo demo: solo con la API real. */
  planComercial(p: PeticionPlanComercial): Promise<PlanComercial> {
    if (MODO_DEMO) throw new ErrorApi('El plan comercial no está grabado en el modo demo: pruébalo con el cálculo real.', 404);
    return llamar('POST', '/agent/plan-comercial', p);
  },
  /** Demo de recordatorios por WhatsApp: el proxy fija los números de prueba; aquí solo va el texto. Siempre real. */
  recordatorio(mensaje: string): Promise<{ status: 'success' | 'partial' | 'failed'; total: number; sent: number; failed: number }> {
    return llamar('POST', '/whatsapp/recordatorios', { mensaje });
  },
  reporte(p: PeticionReporte, cronograma: PeticionCronograma): Promise<Reporte> {
    if (MODO_DEMO) {
      const v = `${Math.round(Number(cronograma.parametros.monto))}-${cronograma.parametros.plazo_meses}`;
      return fixture('reporte', v);
    }
    return llamar('POST', '/agent/reporte', p);
  },
};
