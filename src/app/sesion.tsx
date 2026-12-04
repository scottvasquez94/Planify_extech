// Entrada sin login (PLN-PA-080): sesión anónima de Supabase + rpc_preparar_demo + perfil "Ver como".
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { rpc, supabase } from '@/lib/supabase';
import type { Rol } from '@/lib/datos';
import { Aviso, Boton } from '@/components/ui';

interface Sesion {
  rol: Rol;
  nombre: string;
  cambiarPerfil: (rol: Rol) => Promise<void>;
}
const Contexto = createContext<Sesion | null>(null);

export const NOMBRES: Record<Rol, string> = {
  asesor: 'Asesor Demo · Agencia Trujillo Centro',
  riesgos: 'Analista de Riesgos Demo',
  comite: 'Comité de Créditos Demo',
};

export function useSesion() {
  const s = useContext(Contexto);
  if (!s) throw new Error('Sin sesión');
  return s;
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [rol, setRol] = useState<Rol | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const qc = useQueryClient();

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        setError(null);
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          const r = await supabase.auth.signInAnonymously();
          if (r.error) throw new Error(r.error.message);
        }
        const res = await rpc<{ resultado: 1; mensaje: string; rol: Rol }>('rpc_preparar_demo');
        if (vivo) setRol(res.rol);
      } catch (e) {
        if (vivo) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => { vivo = false; };
  }, [intento]);

  const cambiarPerfil = useCallback(async (nuevo: Rol) => {
    await rpc('rpc_cambiar_perfil', { p_rol: nuevo });
    setRol(nuevo);
    qc.invalidateQueries();
  }, [qc]);

  if (error) {
    return (
      <main className="mx-auto max-w-md space-y-3 p-8">
        <Aviso tipo="peligro" titulo="No se pudo preparar la demo">{error}</Aviso>
        <Boton variante="primario" onClick={() => setIntento(intento + 1)}>Reintentar</Boton>
      </main>
    );
  }
  if (!rol) {
    return <main className="grid min-h-screen place-items-center text-sm text-tinta-2">Preparando la demo…</main>;
  }
  return <Contexto.Provider value={{ rol, nombre: NOMBRES[rol], cambiarPerfil }}>{children}</Contexto.Provider>;
}
