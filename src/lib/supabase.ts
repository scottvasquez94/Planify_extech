import { createClient } from '@supabase/supabase-js';

// Cliente de Supabase con la llave pública (la seguridad la dan RLS y las RPC, spec-pack/07 §2).
// Si la URL viene con /rest/v1 al final (copiada del panel), se quita: supabase-js arma sus rutas desde la raíz.
const URL_SUPABASE = String(import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/(rest\/v1\/?)?$/, '').replace(/\/+$/, '');

export const supabase = createClient(URL_SUPABASE, import.meta.env.VITE_SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
});

export interface RespuestaRpc {
  resultado: 0 | 1;
  mensaje: string;
  [k: string]: unknown;
}

export class ErrorRpc extends Error {}

/** Llama a una RPC que devuelve { resultado, mensaje, ... }. Si resultado = 0, lanza el mensaje tal cual (09 §Errores). */
export async function rpc<T extends RespuestaRpc = RespuestaRpc>(nombre: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(nombre, args);
  if (error) throw new ErrorRpc(error.message);
  const r = data as T;
  if (!r || r.resultado !== 1) throw new ErrorRpc(r?.mensaje || 'No se pudo completar la acción');
  return r;
}

/** Lectura con RLS: lanza el error de Supabase tal cual. */
export function revisar<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new ErrorRpc(r.error.message);
  return r.data as T;
}
