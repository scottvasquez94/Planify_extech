// Voluntad de pago: referencias y evaluación (PLN-RN-070, RN-073, HU-018). Se evalúa antes que la capacidad.
import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { rpc } from '@/lib/supabase';
import { useParametros, useReferencias, useRefrescar, type Expediente } from '@/lib/datos';
import { CASOS_DEMO } from '@/demo/casos';
import { useSesion } from '@/app/sesion';
import { AreaTexto, Aviso, Boton, Campo, ErrorAviso, Etiqueta, Opciones, Selector, Tarjeta } from '@/components/ui';
import { BotonDescartar } from './Descartar';

export const FUENTES: Record<string, string> = {
  historial_crediticio: 'Historial crediticio', redes_sociales: 'Redes sociales', vecino: 'Vecinos',
  negocio_cercano: 'Negocios cercanos o similares', proveedor: 'Proveedor', cliente: 'Cliente', trabajo: 'Trabajo', otra: 'Otra',
};
const RESULTADOS: Record<string, string> = { positiva: 'Positiva', observada: 'Observada', negativa: 'Negativa' };
const TONO = { positiva: 'exito', observada: 'aviso', negativa: 'peligro', pendiente: 'neutral' } as const;

export function Voluntad({ e }: { e: Expediente }) {
  const { rol } = useSesion();
  const refs = useReferencias(e.id);
  const params = useParametros();
  const refrescar = useRefrescar(e.id);
  const minimas = params.data?.referencias_minimas ?? 2;
  const puedeEditar = rol === 'asesor' && e.estado === 'en_captura';

  const [fuente, setFuente] = useState('proveedor');
  const [resultadoRef, setResultadoRef] = useState('positiva');
  const [comentarioRef, setComentarioRef] = useState('');
  const [resultado, setResultado] = useState<string>(e.voluntad_pago === 'pendiente' ? 'positiva' : e.voluntad_pago);
  const [comentario, setComentario] = useState(e.voluntad_comentario ?? CASOS_DEMO.find((c) => c.clave === e.caso_demo)?.voluntad ?? '');
  const [error, setError] = useState<unknown>(null);
  const [ocupado, setOcupado] = useState<'ref' | 'vol' | null>(null);
  useEffect(() => { setComentario((c) => e.voluntad_comentario ?? c); }, [e.voluntad_comentario]);

  const n = refs.data?.length ?? 0;
  const agregar = async () => {
    setOcupado('ref'); setError(null);
    try {
      await rpc('rpc_registrar_referencia', { p_expediente: e.id, p_fuente: fuente, p_resultado: resultadoRef, p_comentario: comentarioRef });
      setComentarioRef(''); refrescar();
    } catch (err) { setError(err); } finally { setOcupado(null); }
  };
  const evaluar = async () => {
    setOcupado('vol'); setError(null);
    if (resultado === 'positiva' && n < minimas) { setError(new Error(`Se necesitan al menos ${minimas} referencias`)); setOcupado(null); return; }
    try {
      await rpc('rpc_evaluar_voluntad', { p_expediente: e.id, p_resultado: resultado, p_comentario: comentario });
      refrescar();
    } catch (err) { setError(err); } finally { setOcupado(null); }
  };

  return (
    <Tarjeta
      titulo="Voluntad de pago"
      accion={<Etiqueta tono={TONO[e.voluntad_pago]}>{e.voluntad_pago === 'pendiente' ? 'Pendiente' : RESULTADOS[e.voluntad_pago]}</Etiqueta>}
    >
      <p className="mb-3 text-sm text-tinta-2">Primero la voluntad, después la capacidad: registra referencias de campo y tu evaluación.</p>

      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-medium">Referencias</h3>
        <span className={n >= minimas ? 'text-xs text-exito' : 'text-xs text-tinta-2'}>{n} de {minimas} referencias mínimas</span>
      </div>
      {n > 0 && (
        <ul className="mb-3 divide-y divide-borde rounded-md border border-borde">
          {refs.data!.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
              <span className="font-medium">{FUENTES[r.fuente] ?? r.fuente}</span>
              <Etiqueta tono={TONO[r.resultado as keyof typeof TONO] ?? 'neutral'}>{RESULTADOS[r.resultado] ?? r.resultado}</Etiqueta>
              <span className="text-tinta-2">{r.comentario}</span>
            </li>
          ))}
        </ul>
      )}
      {puedeEditar && (
        <div className="mb-4 grid gap-2 rounded-md bg-fondo p-3 md:grid-cols-[1fr_140px_2fr_auto] md:items-end">
          <Campo etiqueta="Fuente" htmlFor="fuente">
            <Selector id="fuente" value={fuente} onChange={(x) => setFuente(x.target.value)}>
              {Object.entries(FUENTES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Selector>
          </Campo>
          <Campo etiqueta="Resultado" htmlFor="resultado-ref">
            <Selector id="resultado-ref" value={resultadoRef} onChange={(x) => setResultadoRef(x.target.value)}>
              {Object.entries(RESULTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Selector>
          </Campo>
          <Campo etiqueta="Comentario" htmlFor="comentario-ref"><input id="comentario-ref" value={comentarioRef} onChange={(x) => setComentarioRef(x.target.value)}
            className="h-11 w-full rounded-md border border-borde-campo bg-superficie px-3 text-sm focus:border-primario focus:shadow-foco focus:outline-none md:h-9" /></Campo>
          <Boton icono={<Plus className="h-4 w-4" aria-hidden />} disabled={!comentarioRef.trim()} cargando={ocupado === 'ref'} onClick={agregar}>Agregar referencia</Boton>
        </div>
      )}

      {puedeEditar && (
        <div className="space-y-3 border-t border-borde pt-3">
          <Campo etiqueta="Resultado de la voluntad de pago" htmlFor="voluntad">
            <Opciones etiqueta="Resultado de la voluntad de pago" valor={resultado} onCambio={setResultado}
              opciones={Object.entries(RESULTADOS).map(([k, v]) => ({ valor: k, texto: v }))} />
          </Campo>
          <Campo etiqueta="Comentario de la voluntad" htmlFor="comentario-voluntad" ayuda="No escribas nombres, DNI ni teléfonos.">
            <AreaTexto id="comentario-voluntad" value={comentario} onChange={(x) => setComentario(x.target.value)} />
          </Campo>
          <div className="flex justify-end">
            <Boton variante={e.voluntad_pago === 'positiva' ? 'secundario' : 'primario'} cargando={ocupado === 'vol'} textoCargando="Guardando…" onClick={evaluar}>
              Guardar evaluación
            </Boton>
          </div>
        </div>
      )}

      <div className="mt-3 space-y-2">
        <ErrorAviso error={error} />
        {e.voluntad_pago === 'observada' && <Aviso tipo="aviso">Pide referencias adicionales.</Aviso>}
        {e.voluntad_pago === 'negativa' && (
          <Aviso tipo="aviso" titulo="No se puede continuar: descarta el expediente">
            {puedeEditar && <div className="mt-2"><BotonDescartar e={e} sugerido="voluntad_negativa" /></div>}
          </Aviso>
        )}
        {e.voluntad_pago === 'positiva' && e.estado === 'en_captura' && rol === 'asesor' && (
          <Aviso tipo="exito">Voluntad positiva. Sigue con <Link className="font-medium underline" to={`/expedientes/${e.id}/datos`}>Datos del negocio</Link>.</Aviso>
        )}
      </div>
    </Tarjeta>
  );
}
