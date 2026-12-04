// P-009 · Reporte y decisión (HU-011, HU-012, HU-013, RN-050, RN-061, RN-066).
// Las cifras salen del cronograma guardado; el texto, de /agent/reporte tal cual. PDF por impresión del navegador.
import { AlertTriangle, BadgeCheck, CalendarRange, Printer, TrendingDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { api } from '@/lib/api/cliente';
import { negocio } from '@/lib/api/armar';
import type { PeticionReporte } from '@/lib/api/tipos';
import { rpc } from '@/lib/supabase';
import {
  useAlertas, useBitacora, useCronogramas, useDecisiones, useProyecciones, useReferencias, useReporte, useRefrescar, type Expediente,
} from '@/lib/datos';
import { factor as fmtFactor, fechaHora, solesKpi, textoAlerta } from '@/lib/formato';
const ORIGEN_ALERTA: Record<string, string> = { entrevista: 'Entrevista', proyeccion: 'Proyección', cronograma: 'Cronograma', reporte: 'Reporte', factor: 'Factor' };
import { NOMBRES, useSesion } from '@/app/sesion';
import {
  AreaTexto, Aviso, Boton, Campo, Cargando, ErrorAviso, Etiqueta, EtiquetaEstado, Kpi, Modal, Paginado, PieSimulacion, Plegable,
  Tabla, Tarjeta, Td, Th, claseFila, usePaginado, useTextoCarga,
} from '@/components/ui';
import { GraficoCronograma, Stress, TablaCuotas } from '@/features/cronograma/piezas';
import { Veredicto } from '@/features/cronograma/Cronograma';
import { FUENTES } from '@/features/registro/Voluntad';

const EVENTOS: Record<string, string> = {
  expediente_creado: 'Expediente creado', archivo_importado: 'Datos importados', mes_validado: 'Mes validado', mes_corregido: 'Mes corregido',
  mes_excluido: 'Mes excluido', entrevista_respondida: 'Pregunta de la entrevista respondida', entrevista_terminada: 'Entrevista terminada',
  proyeccion_generada: 'Proyección generada', cronograma_generado: 'Cronograma generado', estado_retrocedido: 'Estado retrocedido',
  reporte_generado: 'Reporte generado', enviado_a_riesgos: 'Enviado a Riesgos', decision_registrada: 'Decisión registrada',
  referencia_registrada: 'Referencia registrada', voluntad_evaluada: 'Voluntad de pago evaluada', expediente_descartado: 'Expediente descartado',
  meses_sin_pago_fijados: 'Meses sin pago fijados', factor_ajustado: 'Factor ajustado',
};
const DECISION: Record<string, string> = { conforme: 'Conforme', observa: 'Observa', aprueba: 'Aprueba', rechaza: 'Rechaza' };
const ESTADO_CIVIL: Record<string, string> = { soltero: 'Soltero', casado: 'Casado', conviviente: 'Conviviente', divorciado: 'Divorciado', viudo: 'Viudo' };

function detalleEvento(ev: { evento: string; detalle: Record<string, unknown> }): string {
  const d = ev.detalle ?? {};
  if (ev.evento === 'decision_registrada') return `${d.rol === 'comite' ? 'Comité' : 'Riesgos'}: ${DECISION[String(d.decision)] ?? d.decision}${d.comentario ? ` · ${d.comentario}` : ''}`;
  if (ev.evento === 'factor_ajustado') return `${d.anterior ?? '—'} → ${d.nuevo}${d.comentario ? ` · ${d.comentario}` : ''}`;
  if (ev.evento === 'cronograma_generado') return `v${d.version} · ${solesKpi(d.monto)} · ${d.plazo_meses} meses · ${d.viable ? 'viable' : 'no viable'}`;
  if (ev.evento === 'estado_retrocedido') return `${d.desde} → ${d.hacia}`;
  if (ev.evento === 'mes_corregido' || ev.evento === 'mes_validado' || ev.evento === 'mes_excluido') return String(d.mes ?? '');
  if (ev.evento === 'enviado_a_riesgos' && d.comentario) return `Reportado como inviable · ${d.comentario}`;
  if (d.version) return `v${d.version}`;
  return '';
}

function Confirmar({ abierto, titulo, texto, conComentario, obligatorio, boton, peligro, onCerrar, onConfirmar }: {
  abierto: boolean; titulo: string; texto: ReactNode; conComentario?: boolean; obligatorio?: boolean; boton: string; peligro?: boolean;
  onCerrar: () => void; onConfirmar: (comentario: string) => Promise<void>;
}) {
  const [comentario, setComentario] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [ocupado, setOcupado] = useState(false);
  return (
    <Modal titulo={titulo} abierto={abierto} onCerrar={onCerrar} pie={<>
      <Boton onClick={onCerrar}>Cancelar</Boton>
      <Boton variante={peligro ? 'peligro-solido' : 'primario'} cargando={ocupado} disabled={obligatorio && !comentario.trim()}
        onClick={async () => { setOcupado(true); setError(null); try { await onConfirmar(comentario); setComentario(''); onCerrar(); } catch (err) { setError(err); } finally { setOcupado(false); } }}>
        {boton}
      </Boton>
    </>}>
      <p className="text-sm text-tinta-2">{texto}</p>
      {conComentario && (
        <Campo etiqueta={obligatorio ? 'Comentario (obligatorio)' : 'Comentario (opcional)'} htmlFor="comentario-decision">
          <AreaTexto id="comentario-decision" value={comentario} onChange={(x) => setComentario(x.target.value)} />
        </Campo>
      )}
      <ErrorAviso error={error} />
    </Modal>
  );
}

type Accion = { clave: string; texto: string; titulo: string; detalle: string; comentario?: boolean; obligatorio?: boolean; peligro?: boolean;
  variante: 'primario' | 'secundario' | 'peligro'; ejecutar: (c: string) => Promise<unknown> };

export function Reporte() {
  const e = useOutletContext<Expediente>();
  const { rol } = useSesion();
  const proys = useProyecciones(e.id);
  const cronos = useCronogramas(e.id);
  const refs = useReferencias(e.id);
  const alertas = useAlertas(e.id);
  const decisiones = useDecisiones(e.id);
  const bitacora = useBitacora(e.id);
  const v = cronos.data?.[0];
  const rep = useReporte(e.id, v?.id);
  const refrescar = useRefrescar(e.id);
  const navegar = useNavigate();
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [accion, setAccion] = useState<Accion | null>(null);
  const carga = useTextoCarga(generando, 'Generando…', 'La IA está redactando el resumen para el Comité…');
  const pag = usePaginado(bitacora.data ?? []);

  const c = v?.salida;
  const r = rep.data?.salida;
  const proy = proys.data?.[0];
  const observacion = (decisiones.data ?? []).find((d) => d.decision === 'observa');
  const envioInviable = (bitacora.data ?? []).find((b) => b.evento === 'enviado_a_riesgos' && b.detalle?.comentario);

  const generar = async () => {
    if (!v || !proy) return;
    setGenerando(true); setError(null);
    try {
      const entrada = {
        expediente_id: e.codigo, negocio: negocio(e, refs.data ?? []),
        proyeccion: proy.salida, cronograma: v.salida,
      } as unknown as PeticionReporte;
      const salida = await api.reporte(entrada, v.entrada);
      await rpc('rpc_guardar_reporte', { p_expediente: e.id, p_entrada: entrada, p_salida: salida });
      refrescar();
    } catch (err) { setError(err); } finally { setGenerando(false); }
  };

  const decidir = (decision: string) => async (comentario: string) => {
    await rpc('rpc_registrar_decision', { p_expediente: e.id, p_decision: decision, p_comentario: comentario || null });
    refrescar();
  };
  const acciones: Accion[] = [];
  if (rol === 'asesor' && ['optimizado', 'observado'].includes(e.estado) && v) {
    acciones.push(v.viable
      ? { clave: 'enviar', texto: 'Enviar a Riesgos', titulo: 'Enviar a Riesgos', detalle: 'Después de enviar ya no podrás editar los datos del expediente.', variante: 'primario',
          ejecutar: async (x) => { await rpc('rpc_avanzar_estado', { p_expediente: e.id, p_nuevo: 'en_riesgos', p_comentario: x || null }); refrescar(); } }
      : { clave: 'enviar', texto: 'Reportar como inviable', titulo: 'Reportar como inviable', detalle: 'El plan no es viable. Explica por qué lo envías igual: Riesgos y el Comité verán tu comentario.',
          comentario: true, obligatorio: true, variante: 'primario',
          ejecutar: async (x) => { await rpc('rpc_avanzar_estado', { p_expediente: e.id, p_nuevo: 'en_riesgos', p_comentario: x }); refrescar(); } });
  }
  if (rol === 'riesgos' && e.estado === 'en_riesgos') {
    acciones.push({ clave: 'conforme', texto: 'Conforme', titulo: 'Dar conformidad', detalle: 'El expediente pasa al Comité de Créditos.', comentario: true, variante: 'primario', ejecutar: decidir('conforme') });
    acciones.push({ clave: 'observa', texto: 'Observa', titulo: 'Observar', detalle: 'El expediente vuelve al Asesor para corregir. El reenvío va a Riesgos.', comentario: true, obligatorio: true, variante: 'secundario', ejecutar: decidir('observa') });
  }
  if (rol === 'comite' && e.estado === 'en_comite') {
    if (v?.viable) acciones.push({ clave: 'aprueba', texto: 'Aprueba', titulo: 'Aprobar el crédito', detalle: 'El expediente queda aprobado.', comentario: true, variante: 'primario', ejecutar: decidir('aprueba') });
    acciones.push({ clave: 'observa', texto: 'Observa', titulo: 'Observar', detalle: 'El expediente vuelve al Asesor. El reenvío va primero a Riesgos.', comentario: true, obligatorio: true, variante: 'secundario', ejecutar: decidir('observa') });
    acciones.push({ clave: 'rechaza', texto: 'Rechaza', titulo: 'Rechazar el crédito', detalle: 'El expediente queda rechazado. No se puede deshacer.', comentario: true, peligro: true, variante: 'peligro', ejecutar: decidir('rechaza') });
  }

  const alertasTodas = [
    ...(alertas.data ?? []).map((a) => ({ origen: a.origen, detalle: a.detalle })),
    ...((r?.alertas ?? []) as string[]).map((d) => ({ origen: 'reporte', detalle: d })),
  ];
  const sobreMatriz = e.factor_capacidad != null && e.factor_sugerido != null && Number(e.factor_capacidad) > Number(e.factor_sugerido);
  const nAlertas = alertasTodas.length + (sobreMatriz ? 1 : 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{e.negocio_nombre ?? 'Negocio'} <span className="font-mono text-base text-tinta-2">· {e.codigo}</span></h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-tinta-2"><EtiquetaEstado estado={e.estado} /> Resumen para Riesgos y el Comité, con el plan, la comparación y el estrés.</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {c && <Boton icono={<Printer className="h-4 w-4" aria-hidden />} onClick={() => window.print()}>Descargar PDF</Boton>}
          {acciones.map((a) => <Boton key={a.clave} variante={a.variante} disabled={a.clave === 'enviar' && !r} onClick={() => setAccion(a)}>{a.texto}</Boton>)}
        </div>
      </div>
      {accion && (
        <Confirmar abierto titulo={accion.titulo} texto={accion.detalle} conComentario={accion.comentario} obligatorio={accion.obligatorio}
          boton={accion.texto} peligro={accion.peligro} onCerrar={() => setAccion(null)} onConfirmar={async (x) => { await accion.ejecutar(x); if (accion.clave === 'enviar') navegar('/expedientes'); }} />
      )}
      {rol === 'comite' && e.estado === 'en_riesgos' && <Aviso tipo="info">El Comité decide después de la conformidad de Riesgos.</Aviso>}
      {rol === 'comite' && e.estado === 'en_comite' && v && !v.viable && <Aviso tipo="aviso">Plan no viable: el Comité solo puede observar o rechazar.</Aviso>}
      {e.estado === 'observado' && observacion && (
        <Aviso tipo="aviso" titulo={`Observado por ${observacion.rol === 'comite' ? 'el Comité' : 'Riesgos'}`}>
          {observacion.comentario}
          {rol === 'asesor' && <div className="mt-2 print:hidden"><Boton chico onClick={() => navegar(`/expedientes/${e.id}/cronograma`)}>Corregir y volver a enviar</Boton></div>}
        </Aviso>
      )}
      {rol === 'asesor' && v && !r && ['optimizado', 'observado'].includes(e.estado) && (
        <Tarjeta>
          <p className="mb-3 text-sm text-tinta-2">Planify redacta el resumen solo con las cifras ya calculadas en la proyección y el cronograma.</p>
          <Boton variante="primario" cargando={generando} textoCargando={carga} onClick={generar}>Generar reporte</Boton>
        </Tarjeta>
      )}
      <ErrorAviso error={error} />
      {(cronos.isLoading || rep.isLoading) && <Cargando />}
      {!v && !cronos.isLoading && <Aviso tipo="info">Todavía no hay cronograma.</Aviso>}

      {r && (
        <Tarjeta titulo="Resumen ejecutivo" accion={r.narrativa_generada_por && <Etiqueta tono="info">Redactado con IA</Etiqueta>}>
          <p className="whitespace-pre-line text-sm leading-relaxed">{r.resumen_ejecutivo}</p>
          {r.recomendacion_asesor && (<><h3 className="mt-4 text-sm font-medium">Recomendación</h3><p className="mt-1 whitespace-pre-line text-sm text-tinta-2">{r.recomendacion_asesor}</p></>)}
          {r.explicaciones_por_fase && Object.keys(r.explicaciones_por_fase).length > 0 && (
            <div className="mt-4 grid gap-2 md:grid-cols-3">
              {Object.entries(r.explicaciones_por_fase).map(([fase, texto]) => (
                <div key={fase} className="rounded-md border border-borde p-3"><p className="text-xs font-medium capitalize text-tinta-2">{fase}</p><p className="mt-1 text-sm">{String(texto)}</p></div>
              ))}
            </div>
          )}
        </Tarjeta>
      )}

      {c && v && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi principal icono={<CalendarRange className="h-4 w-4" aria-hidden />} etiqueta="Monto y plazo propuestos" valor={`${solesKpi(v.monto)} · ${v.plazo_meses} m`}
              debajo={(Number(v.monto) !== Number(e.monto) || v.plazo_meses !== e.plazo_meses) ? `Solicitado ${solesKpi(e.monto)} · ${e.plazo_meses} m` : `factor ${fmtFactor(v.factor)}`} />
            <Kpi texto icono={<BadgeCheck className="h-4 w-4" aria-hidden />} etiqueta="Plan" valor={c.viable ? 'Viable' : <span className="text-peligro">▼ No viable</span>} />
            <Kpi icono={<TrendingDown className="h-4 w-4" aria-hidden />} etiqueta="Meses sobre capacidad" valor={`${c.comparacion?.meses_sobre_capacidad?.fija ?? '—'} → ${c.comparacion?.meses_sobre_capacidad?.adaptada ?? '—'}`} debajo="cuota fija → adaptada" />
            <Kpi icono={<AlertTriangle className="h-4 w-4" aria-hidden />} etiqueta="Alertas" valor={String(nAlertas)} />
          </div>
          <Veredicto c={c} e={{ factor_capacidad: v.factor }} />
          {envioInviable && <Aviso tipo="aviso" titulo="Comentario del asesor (reportado como inviable)">{String(envioInviable.detalle.comentario)}</Aviso>}
          {(nAlertas > 0) && (
            <Tarjeta titulo="Alertas">
              <ul className="space-y-2 text-sm">
                {sobreMatriz && <li><Etiqueta tono="aviso">factor</Etiqueta> Factor sobre la matriz: {fmtFactor(e.factor_capacidad)} (sugerido {fmtFactor(e.factor_sugerido)} · {e.factor_version}){e.factor_comentario ? ` · ${e.factor_comentario}` : ''}</li>}
                {alertasTodas.map((a, i) => <li key={i}><Etiqueta tono="aviso">{ORIGEN_ALERTA[a.origen] ?? a.origen}</Etiqueta> {textoAlerta(a.detalle)}</li>)}
              </ul>
            </Tarjeta>
          )}
          <Tarjeta titulo="Plan de pagos">
            <GraficoCronograma c={c} />
            <div className="mt-4"><TablaCuotas filas={c.cronograma_adaptado ?? []} /></div>
          </Tarjeta>
          <div className="break-before-page" />
          <Plegable titulo="¿Y si caen las ventas?" abierto><Stress c={c} /></Plegable>
          <Tarjeta titulo="Cliente y voluntad de pago">
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-tinta-2">Estado civil</dt><dd>{ESTADO_CIVIL[e.estado_civil ?? ''] ?? '—'}</dd></div>
              <div><dt className="text-xs text-tinta-2">Tiempo en el sector</dt><dd>{e.tiempo_sector_anios != null ? `${Number(e.tiempo_sector_anios)} años` : '—'}</dd></div>
              <div><dt className="text-xs text-tinta-2">Voluntad de pago</dt><dd className="capitalize">{e.voluntad_pago}</dd></div>
              <div><dt className="text-xs text-tinta-2">Referencias</dt><dd>{(refs.data ?? []).map((x) => FUENTES[x.fuente] ?? x.fuente).join(', ') || '—'}</dd></div>
            </dl>
          </Tarjeta>
        </>
      )}

      {(decisiones.data ?? []).length > 0 && (
        <Tarjeta titulo="Decisiones">
          <ul className="space-y-2 text-sm">
            {decisiones.data!.map((d) => <li key={d.id}>{fechaHora(d.creado_en)} · <strong>{d.rol === 'comite' ? 'Comité' : 'Riesgos'}</strong>: {DECISION[d.decision]}{d.comentario ? ` · ${d.comentario}` : ''}</li>)}
          </ul>
        </Tarjeta>
      )}

      <div className="print:hidden">
        <Plegable titulo="Ver bitácora">
          <Tabla>
            <thead><tr><Th>Fecha</Th><Th>Usuario</Th><Th>Evento</Th><Th>Detalle</Th></tr></thead>
            <tbody>
              {pag.visibles.map((b) => (
                <tr key={b.id} className={claseFila}>
                  <Td className="text-tinta-2">{fechaHora(b.creado_en)}</Td>
                  <Td>{b.evento === 'decision_registrada' ? NOMBRES[(b.detalle.rol as 'riesgos' | 'comite') ?? 'riesgos'] : NOMBRES.asesor}</Td>
                  <Td>{EVENTOS[b.evento] ?? b.evento}</Td>
                  <Td className="max-w-[360px] truncate text-tinta-2">{detalleEvento(b)}</Td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          <Paginado p={pag} />
        </Plegable>
      </div>
      <PieSimulacion />
    </div>
  );
}
