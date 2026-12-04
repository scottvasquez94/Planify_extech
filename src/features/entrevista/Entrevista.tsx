// P-006 · Entrevista (HU-007, RN-030…032). La API formula hasta 6 preguntas, turno a turno, sin estado:
// la web envía lo acumulado y guarda cada turno. Respaldo: formulario manual con el mismo consolidado.
import { Bot, ClipboardList, Send } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { api, ErrorApi } from '@/lib/api/cliente';
import { historico, negocio } from '@/lib/api/armar';
import type { Consolidado, RespuestaEntrevista } from '@/lib/api/tipos';
import { rpc } from '@/lib/supabase';
import { editable, useAlertas, useEntrevista, useHistorico, useReferencias, useRefrescar, useTurnos, type Expediente } from '@/lib/datos';
import { nombreMes, soles, textoAlerta } from '@/lib/formato';
import { CASOS_DEMO } from '@/demo/casos';
import { Encabezado } from '@/app/Layout';
import { useSesion } from '@/app/sesion';
import { AreaTexto, Aviso, Boton, Campo, Cargando, Entrada, ErrorAviso, Etiqueta, Opciones, Tarjeta, cx, useTextoCarga } from '@/components/ui';

const lista = (v: unknown) => (Array.isArray(v) && v.length ? v.map((m) => nombreMes(m)).join(', ') : '—');

// Dato que Planify anotó de una respuesta, en palabras del asesor (solo formato: no se calcula nada).
const NOMBRE_DATO: Record<string, string> = {
  meses_altos: 'meses altos', meses_bajos: 'meses bajos', meses_compra_fuerte: 'meses de compra fuerte', campanas: 'campañas',
  gastos_fijos: 'gastos fijos', otras_deudas: 'otras deudas', carga_familiar_mensual: 'gasto familiar', capital_trabajo: 'destino del crédito',
};
function valorLegible(k: string, v: unknown): string {
  if (v == null || v === '') return '—';
  if (Array.isArray(v)) return v.length ? v.map((x) => (k.startsWith('meses') ? nombreMes(x) : String(x))).join(', ') : '—';
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if ('total_mensual' in o) return `${soles(o.total_mensual)} al mes`;
    if ('tiene' in o) return o.tiene ? `sí, ${soles(o.cuota_mensual)} al mes` : 'no tiene';
    return Object.values(o).filter((x) => x != null && x !== '').map(String).join(', ') || '—';
  }
  if (k === 'carga_familiar_mensual') return `${soles(v)} al mes`;
  return String(v);
}
const datoLegible = (d: Record<string, unknown>) =>
  Object.entries(d).map(([k, v]) => `${NOMBRE_DATO[k] ?? k.replace(/_/g, ' ')}: ${valorLegible(k, v)}`).join(' · ');

function Resumen({ c }: { c: Consolidado }) {
  const fila = (k: string, v: string) => (
    <div className="grid gap-1 border-b border-borde py-2 last:border-0 sm:grid-cols-[200px_1fr]"><dt className="text-xs text-tinta-2">{k}</dt><dd className="text-sm">{v}</dd></div>
  );
  return (
    <dl>
      {fila('Meses altos', lista(c.meses_altos))}
      {fila('Meses bajos', lista(c.meses_bajos))}
      {fila('Meses de compra fuerte', lista(c.meses_compra_fuerte))}
      {fila('Campañas', c.campanas?.length ? c.campanas.join(', ') : '—')}
      {fila('Gastos fijos', c.gastos_fijos?.total_mensual != null ? `${soles(c.gastos_fijos.total_mensual)} al mes` : '—')}
      {fila('Otras deudas', c.otras_deudas ? (c.otras_deudas.tiene ? `Sí · ${soles(c.otras_deudas.cuota_mensual)} al mes${c.otras_deudas.detalle ? ` · ${c.otras_deudas.detalle}` : ''}` : `No${c.otras_deudas.detalle ? ` · ${c.otras_deudas.detalle}` : ''}`) : '—')}
      {c.carga_familiar_mensual != null && fila('Carga familiar', `${soles(c.carga_familiar_mensual)} al mes`)}
    </dl>
  );
}

// ---------- Formulario manual (respaldo, RN-030) ----------
function SelectorMeses({ valor, onCambio, etiqueta }: { valor: number[]; onCambio: (v: number[]) => void; etiqueta: string }) {
  return (
    <div role="group" aria-label={etiqueta} className="flex flex-wrap gap-1">
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
        const on = valor.includes(m);
        return (
          <button key={m} type="button" aria-pressed={on} onClick={() => onCambio(on ? valor.filter((x) => x !== m) : [...valor, m])}
            className={cx('h-9 min-w-[44px] rounded-md border px-2 text-xs capitalize md:h-8',
              on ? 'border-primario bg-primario-suave text-primario-suave-texto' : 'border-borde-fuerte bg-superficie text-tinta-2')}>
            {nombreMes(m).slice(0, 3)}
          </button>
        );
      })}
    </div>
  );
}

function FormularioManual({ e, inicial, alGuardar, alCancelar }: { e: Expediente; inicial?: Consolidado; alGuardar: () => void; alCancelar: () => void }) {
  const [altos, setAltos] = useState<number[]>(inicial?.meses_altos ?? []);
  const [bajos, setBajos] = useState<number[]>(inicial?.meses_bajos ?? []);
  const [compra, setCompra] = useState<number[]>(inicial?.meses_compra_fuerte ?? []);
  const [campanas, setCampanas] = useState((inicial?.campanas ?? []).join(', '));
  const [gastos, setGastos] = useState(String(inicial?.gastos_fijos?.total_mensual ?? ''));
  const [tieneDeuda, setTieneDeuda] = useState<'si' | 'no'>(inicial?.otras_deudas?.tiene ? 'si' : 'no');
  const [cuota, setCuota] = useState(String(inicial?.otras_deudas?.cuota_mensual ?? ''));
  const [detalle, setDetalle] = useState(inicial?.otras_deudas?.detalle ?? '');
  const [familiar, setFamiliar] = useState(String(inicial?.carga_familiar_mensual ?? ''));
  const [error, setError] = useState<unknown>(null);
  const [guardando, setGuardando] = useState(false);
  const refrescar = useRefrescar(e.id);

  const guardar = async () => {
    setGuardando(true); setError(null);
    const consolidado: Consolidado = {
      meses_altos: [...altos].sort((a, b) => a - b), meses_bajos: [...bajos].sort((a, b) => a - b), meses_compra_fuerte: [...compra].sort((a, b) => a - b),
      campanas: campanas.split(',').map((s) => s.trim()).filter(Boolean),
      gastos_fijos: { items: gastos ? [Number(gastos)] : [], total_mensual: Number(gastos || 0) },
      otras_deudas: { tiene: tieneDeuda === 'si', cuota_mensual: tieneDeuda === 'si' ? Number(cuota || 0) : 0, detalle },
      carga_familiar_mensual: Number(familiar || 0),
    };
    try {
      await rpc('rpc_guardar_entrevista', { p_expediente: e.id, p_consolidado: consolidado, p_origen: 'manual' });
      refrescar(); alGuardar();
    } catch (err) { setError(err); } finally { setGuardando(false); }
  };

  return (
    <Tarjeta titulo="Completar a mano" accion={<Boton chico variante="fantasma" onClick={alCancelar}>Cancelar</Boton>}>
      <p className="mb-3 text-sm text-tinta-2">Los 6 temas de la entrevista, sin IA. Produce el mismo resumen que la entrevista guiada.</p>
      <div className="space-y-4">
        <Campo etiqueta="1 · Meses en que vende más"><SelectorMeses etiqueta="Meses altos" valor={altos} onCambio={setAltos} /></Campo>
        <Campo etiqueta="2 · Meses en que vende menos"><SelectorMeses etiqueta="Meses bajos" valor={bajos} onCambio={setBajos} /></Campo>
        <Campo etiqueta="3 · Meses de compra fuerte"><SelectorMeses etiqueta="Meses de compra fuerte" valor={compra} onCambio={setCompra} /></Campo>
        <Campo etiqueta="4 · Campañas (separadas por coma)" htmlFor="campanas"><Entrada id="campanas" value={campanas} onChange={(x) => setCampanas(x.target.value)} /></Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="5 · Gastos fijos del negocio al mes (S/)" htmlFor="gastos"><Entrada id="gastos" type="number" min={0} value={gastos} onChange={(x) => setGastos(x.target.value)} /></Campo>
          <Campo etiqueta="Carga familiar al mes (S/, opcional)" htmlFor="familiar"><Entrada id="familiar" type="number" min={0} value={familiar} onChange={(x) => setFamiliar(x.target.value)} /></Campo>
        </div>
        <Campo etiqueta="6 · ¿Tiene otras deudas?">
          <Opciones etiqueta="Otras deudas" valor={tieneDeuda} onCambio={setTieneDeuda} opciones={[{ valor: 'no', texto: 'No' }, { valor: 'si', texto: 'Sí' }]} />
        </Campo>
        {tieneDeuda === 'si' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Cuota mensual de otras deudas (S/)" htmlFor="cuota"><Entrada id="cuota" type="number" min={0} value={cuota} onChange={(x) => setCuota(x.target.value)} /></Campo>
            <Campo etiqueta="Detalle (sin nombres)" htmlFor="detalle"><Entrada id="detalle" value={detalle} onChange={(x) => setDetalle(x.target.value)} /></Campo>
          </div>
        )}
        <ErrorAviso error={error} />
        <div className="flex justify-end"><Boton variante="primario" cargando={guardando} textoCargando="Guardando…" disabled={!altos.length || !bajos.length} onClick={guardar}>Guardar entrevista</Boton></div>
      </div>
    </Tarjeta>
  );
}

// ---------- Chat con la API ----------
interface Pendiente { orden: number; pregunta_id: string | null; pregunta: string; acumulado: Record<string, unknown>; realizadas: string[]; restantes: number }

export function Entrevista() {
  const e = useOutletContext<Expediente>();
  const { rol } = useSesion();
  const turnos = useTurnos(e.id);
  const ent = useEntrevista(e.id);
  const alertas = useAlertas(e.id);
  const refs = useReferencias(e.id);
  const hist = useHistorico(e.id);
  const refrescar = useRefrescar(e.id);
  const navegar = useNavigate();
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const sugerida = pendiente?.pregunta_id ? CASOS_DEMO.find((c) => c.clave === e.caso_demo)?.respuestas[pendiente.pregunta_id] : undefined;
  const [respuesta, setRespuesta] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [falloApi, setFalloApi] = useState(false);
  const [manual, setManual] = useState(false);
  const carga = useTextoCarga(ocupado, 'Procesando…', 'La IA está leyendo la respuesta…');

  const enEntrevista = rol === 'asesor' && e.estado === 'validado';
  const puedeCorregir = rol === 'asesor' && editable(e.estado) && !['en_captura', 'validado'].includes(e.estado);
  const alertasEntrevista = (alertas.data ?? []).filter((a) => a.origen === 'entrevista');

  const llamar = async (fn: () => Promise<void>) => {
    setOcupado(true); setError(null);
    try { await fn(); } catch (err) {
      setError(err);
      if (err instanceof ErrorApi && (err.status >= 500 || err.status === 0)) setFalloApi(true);
    } finally { setOcupado(false); }
  };

  const siguiente = (r: RespuestaEntrevista, realizadas: string[]) => {
    if (r.completa || !r.siguiente_pregunta) { setPendiente(null); return; }
    setPendiente({ orden: r.turno + 1, pregunta_id: r.siguiente_pregunta_id ?? null, pregunta: r.siguiente_pregunta,
      acumulado: (r.entrevista_actualizada ?? {}) as Record<string, unknown>, realizadas, restantes: r.preguntas_restantes });
  };

  const iniciar = () => llamar(async () => {
    const r = await api.entrevista({ negocio: negocio(e, refs.data ?? []), turno: 0, historico_mensual: historico(hist.data ?? []) });
    setRespuesta(''); siguiente(r, []);
  });

  const responder = () => llamar(async () => {
    if (!pendiente) return;
    const realizadas = [...pendiente.realizadas, ...(pendiente.pregunta_id ? [pendiente.pregunta_id] : [])];
    const r = await api.entrevista({
      negocio: negocio(e, refs.data ?? []), turno: pendiente.orden, pregunta_id: pendiente.pregunta_id, pregunta: pendiente.pregunta,
      respuesta_texto: respuesta, entrevista_acumulada: pendiente.acumulado, preguntas_realizadas: realizadas,
      historico_mensual: historico(hist.data ?? []),
    });
    await rpc('rpc_guardar_turno', {
      p_expediente: e.id, p_orden: pendiente.orden, p_pregunta_id: pendiente.pregunta_id, p_pregunta: pendiente.pregunta,
      p_respuesta: respuesta, p_dato: r.dato_extraido ?? {}, p_actualizada: r.entrevista_actualizada ?? {}, p_alertas: r.alertas ?? [],
    });
    if (r.completa) {
      await rpc('rpc_guardar_entrevista', { p_expediente: e.id, p_consolidado: r.entrevista_actualizada ?? {}, p_origen: 'ia' });
    }
    setRespuesta(''); refrescar(); siguiente(r, realizadas);
  });

  if (manual) {
    return (
      <div className="space-y-4">
        <Encabezado titulo="Entrevista" linea="Formulario de respaldo: los 6 temas de la entrevista sin IA." />
        <FormularioManual e={e} inicial={ent.data?.consolidado} alCancelar={() => setManual(false)}
          alGuardar={() => { setManual(false); setPendiente(null); }} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Encabezado
        titulo="Entrevista"
        linea="El asistente hace hasta 6 preguntas sobre el ciclo del negocio y convierte cada respuesta en un dato. No pregunta datos personales."
        accion={(enEntrevista || puedeCorregir) && (
          <Boton chico variante="fantasma" icono={<ClipboardList className="h-4 w-4" aria-hidden />} onClick={() => setManual(true)}>
            {puedeCorregir ? 'Corregir a mano' : 'Completar a mano'}
          </Boton>
        )}
      />
      {(turnos.isLoading || ent.isLoading) && <Cargando />}

      {(turnos.data ?? []).length > 0 && (
        <Tarjeta>
          <ol className="space-y-4">
            {turnos.data!.map((t) => (
              <li key={t.id} className="space-y-1.5">
                <p className="flex gap-2 text-sm"><Bot className="mt-0.5 h-4 w-4 shrink-0 text-tinta-3" aria-hidden /><span>{t.pregunta}</span></p>
                <p className="ml-6 rounded-md bg-fondo px-3 py-2 text-sm">{t.respuesta_texto}</p>
                {t.dato_extraido && Object.keys(t.dato_extraido).length > 0 && (
                  <p className="ml-6 text-xs text-tinta-2">Dato anotado: {datoLegible(t.dato_extraido)}</p>
                )}
              </li>
            ))}
          </ol>
        </Tarjeta>
      )}

      {enEntrevista && !pendiente && (turnos.data ?? []).length === 0 && (
        <Tarjeta>
          <p className="mb-3 text-sm text-tinta-2">Planify formula la primera pregunta a partir de los datos del negocio validados.</p>
          <Boton variante="primario" cargando={ocupado} textoCargando={carga} onClick={iniciar}>Iniciar entrevista</Boton>
        </Tarjeta>
      )}
      {enEntrevista && !pendiente && (turnos.data ?? []).length > 0 && (
        <Aviso tipo="info">
          La entrevista quedó a medias. <button type="button" className="font-medium underline" onClick={iniciar}>Empezar de nuevo</button> o complétala a mano.
        </Aviso>
      )}

      {enEntrevista && pendiente && (
        <Tarjeta>
          <p className="mb-2 text-xs text-tinta-2">Pregunta {pendiente.orden} de hasta 6 · quedan {pendiente.restantes}</p>
          <p className="flex gap-2 text-sm font-medium"><Bot className="mt-0.5 h-4 w-4 shrink-0 text-tinta-3" aria-hidden />{pendiente.pregunta}</p>
          {sugerida && (
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="text-xs text-tinta-3">Respuesta sugerida (caso de prueba):</span>
              <button type="button" onClick={() => setRespuesta(sugerida)}
                className="rounded-full border border-borde-fuerte bg-superficie px-3 py-1 text-left text-xs text-tinta-2 hover:text-tinta">
                {sugerida}
              </button>
            </div>
          )}
          <div className="mt-3 space-y-2">
            <AreaTexto aria-label="Respuesta del cliente" value={respuesta} onChange={(x) => setRespuesta(x.target.value)} placeholder="Escribe lo que respondió el cliente" />
            <div className="flex justify-end">
              <Boton variante="primario" icono={<Send className="h-4 w-4" aria-hidden />} disabled={!respuesta.trim()} cargando={ocupado} textoCargando={carga} onClick={responder}>Responder</Boton>
            </div>
          </div>
        </Tarjeta>
      )}

      <ErrorAviso error={error} />
      {falloApi && enEntrevista && <Aviso tipo="aviso" titulo="La entrevista guiada no está disponible">Puedes seguir con el formulario: <button type="button" className="font-medium underline" onClick={() => setManual(true)}>Completar a mano</button>.</Aviso>}

      {alertasEntrevista.map((a) => <Aviso key={a.id} tipo="aviso">{textoAlerta(a.detalle)}</Aviso>)}

      {ent.data && (
        <Tarjeta titulo="Consolidado de la entrevista" accion={<Etiqueta tono={ent.data.origen === 'ia' ? 'info' : 'neutral'}>{ent.data.origen === 'ia' ? 'Con IA' : 'Completado a mano'}</Etiqueta>}>
          <Resumen c={ent.data.consolidado} />
          {alertasEntrevista.length === 0 && <Aviso tipo="exito" className="mt-3">Entrevista consistente con los datos del negocio</Aviso>}
          {rol === 'asesor' && e.estado === 'entrevistado' && (
            <div className="mt-3 flex justify-end"><Boton variante="primario" onClick={() => navegar(`/expedientes/${e.id}/proyeccion`)}>Ir a la proyección →</Boton></div>
          )}
        </Tarjeta>
      )}
    </div>
  );
}
