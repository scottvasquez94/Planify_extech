// P-007 · Proyección (HU-008, RN-017, RN-018, RN-019, PA-074, PA-076).
// Todo número viene de la API (/agent/proyeccion) y se muestra tal cual. Solo se eligen factor y meses sin pago.
import { Gauge, Layers, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { api, FACTORES_DEMO, MODO_DEMO } from '@/lib/api/cliente';
import { peticionProyeccion } from '@/lib/api/armar';
import type { Periodo, Proyeccion as TProyeccion } from '@/lib/api/tipos';
import { rpc, supabase } from '@/lib/supabase';
import {
  editable, useEntrevista, useHistorico, useProyecciones, useReferencias, useRefrescar, type Expediente, type HistoricoMes,
} from '@/lib/datos';
import { FuentesHallazgos, TextoConEnlaces, hayFuentes } from './Fuentes';
import { factor as fmtFactor, mes as fmtMes, mesCorto, num, numero, soles, solesKpi, textoAlerta } from '@/lib/formato';
import { Encabezado } from '@/app/Layout';
import { useSesion } from '@/app/sesion';
import {
  AreaTexto, Aviso, Boton, Campo, Cargando, Entrada, ErrorAviso, Etiqueta, EtiquetaFase, Kpi, Opciones, PieSimulacion, Plegable,
  Seccion, Tabla, Tarjeta, Td, Th, claseFila, useTextoCarga,
} from '@/components/ui';

const COLOR_FASE: Record<string, string> = { cima: 'var(--graf-2)', transicion: 'var(--graf-4)', valle: 'var(--graf-3)' };

export function GraficoProyeccion({ p, historicoMeses }: { p: TProyeccion; historicoMeses?: HistoricoMes[] }) {
  // Barra gris clara delgada: el mismo mes del año anterior, tal cual de la serie validada (v_historico_mensual)
  const anterior = new Map((historicoMeses ?? []).map((h) => [h.mes.slice(5, 7), num(h.un)]));
  const datos = (p.periodos ?? []).map((x) => ({
    mes: mesCorto(x.mes), utilidad: num(x.utilidad_neta), fase: x.fase, anterior: anterior.get(String(x.mes).slice(5, 7)) ?? null,
  }));
  const utilidad = num(p.utilidad_promedio_historica);
  const limite = num(p.cuota_limite_base);
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart data={datos} margin={{ top: 16, right: 96, left: 0, bottom: 0 }} barGap={2}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--graf-grilla)" />
          <XAxis dataKey="mes" tick={{ fontSize: 12, fill: 'var(--tinta-3)' }} axisLine={{ stroke: 'var(--borde)' }} tickLine={false} />
          <YAxis tick={{ fontSize: 12, fill: 'var(--tinta-3)' }} axisLine={false} tickLine={false} width={56}
            tickFormatter={(v) => numero(v, 0)} domain={[0, 'auto']} />
          <Tooltip formatter={(v, n) => [soles(v), n === 'utilidad' ? 'Utilidad neta proyectada' : 'Mismo mes del año anterior']}
            contentStyle={{ borderRadius: 8, borderColor: 'var(--borde)', fontSize: 12 }} />
          {historicoMeses && <Bar dataKey="anterior" fill="var(--graf-5)" barSize={6} isAnimationActive={false} />}
          <Bar dataKey="utilidad" radius={[3, 3, 0, 0]} isAnimationActive={false}>
            {datos.map((d, i) => <Cell key={i} fill={COLOR_FASE[d.fase ?? ''] ?? 'var(--graf-5)'} />)}
          </Bar>
          {utilidad !== null && (
            <ReferenceLine y={utilidad} stroke="var(--tinta-2)" strokeWidth={1}
              label={{ value: `Utilidad estimada ${solesKpi(utilidad)}`, position: 'right', fontSize: 11, fill: 'var(--tinta-2)' }} />
          )}
          {limite !== null && (
            <ReferenceLine y={limite} stroke="var(--tinta)" strokeDasharray="4 3" strokeWidth={1}
              label={{ value: `Cuota límite ${solesKpi(limite)}`, position: 'right', fontSize: 11, fill: 'var(--tinta)' }} />
          )}
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-1 flex flex-wrap gap-3 text-xs text-tinta-2">
        {Object.entries({ cima: 'Cima', transicion: 'Transición', valle: 'Valle' }).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_FASE[k] }} />{v}</span>
        ))}
        {historicoMeses && <span className="flex items-center gap-1.5"><span className="h-2.5 w-1.5 rounded-sm bg-graf-5" />Mismo mes del año anterior</span>}
      </div>
    </div>
  );
}

export function TablaProyeccion({ periodos }: { periodos: Periodo[] }) {
  const conDeudas = periodos.some((x) => (num(x.otras_deudas) ?? 0) > 0);
  return (
    <Tabla>
      <thead><tr>
        <Th>N°</Th><Th>Mes</Th><Th derecha>Ingresos</Th><Th derecha>Costos</Th><Th derecha>Utilidad neta</Th>
        {conDeudas && <><Th derecha>Otras deudas</Th><Th derecha>Capacidad base</Th></>}
        <Th derecha>Índice estacional</Th><Th>Fase</Th><Th>Confianza</Th>
      </tr></thead>
      <tbody>
        {periodos.map((x) => (
          <tr key={x.periodo} className={claseFila}>
            <Td>{x.periodo}</Td><Td>{fmtMes(x.mes)}</Td><Td derecha>{soles(x.ingresos)}</Td><Td derecha>{soles(x.costos)}</Td>
            <Td derecha className="font-medium">{soles(x.utilidad_neta)}</Td>
            {conDeudas && <><Td derecha>{soles(x.otras_deudas)}</Td><Td derecha>{soles(x.capacidad_base)}</Td></>}
            <Td derecha>{numero(x.indice_estacional)}</Td><Td><EtiquetaFase fase={x.fase} /></Td>
            <Td><Etiqueta tono={x.confianza === 'alta' ? 'exito' : x.confianza === 'media' ? 'aviso' : 'neutral'}>{x.confianza ?? '—'}</Etiqueta></Td>
          </tr>
        ))}
      </tbody>
    </Tabla>
  );
}

export function Sustento({ p }: { p: TProyeccion }) {
  const pasos = p.extract_by ?? [];
  return (
    <div className="space-y-3">
      <p className="text-sm text-tinta-2">Método: {p.metodo ? String(p.metodo).replace(/_+_/g, ' + ').replace(/_/g, ' ') : '—'}</p>
      {(p.sector_cliente || p.actividad_zona) && (
        <p className="text-sm text-tinta-2">Sector: {p.sector_cliente ?? '—'} · Zona: {p.actividad_zona ?? '—'}</p>
      )}
      {pasos.map((s, i) => (
        <div key={i} className="rounded-md border border-borde p-3">
          <p className="text-sm font-medium">{s.paso} · {s.nombre}</p>
          <p className="mt-1 text-sm text-tinta-2">{s.sustento}</p>
        </div>
      ))}
    </div>
  );
}

export function Proyeccion() {
  const e = useOutletContext<Expediente>();
  const { rol } = useSesion();
  const proys = useProyecciones(e.id);
  const ent = useEntrevista(e.id);
  const refs = useReferencias(e.id);
  const hist = useHistorico(e.id);
  const refrescar = useRefrescar(e.id);
  const navegar = useNavigate();
  const puede = rol === 'asesor' && editable(e.estado) && !['en_captura', 'validado'].includes(e.estado);

  const sugerido = useQuery({
    queryKey: ['factor', e.id, e.monto_propuesto, e.monto],
    queryFn: async () => {
      const r = await supabase.rpc('rpc_factor_vigente', { p_expediente: e.id });
      if (r.error) throw new Error(r.error.message);
      return r.data as { resultado: 0 | 1; mensaje: string; factor?: number; version?: string };
    },
  });
  const sug = sugerido.data?.resultado === 1 ? Number(sugerido.data.factor) : null;
  const [factorTxt, setFactorTxt] = useState('');
  const [comentario, setComentario] = useState(e.factor_comentario ?? '');
  const [error, setError] = useState<unknown>(null);
  const [ocupado, setOcupado] = useState(false);
  const carga = useTextoCarga(ocupado, 'Proyectando…', `Proyectando ${e.plazo_propuesto ?? e.plazo_meses} meses…`);
  useEffect(() => {
    setFactorTxt(e.factor_capacidad != null ? String(Number(e.factor_capacidad)) : sug != null ? String(sug) : '');
  }, [e.factor_capacidad, sug]);

  const f = Number(factorTxt);
  const fueraRango = factorTxt !== '' && !(f > 0 && f < 1);
  const editado = sug != null && factorTxt !== '' && f !== sug;
  const sobreMatriz = sug != null && f > sug;
  const faltaComentario = editado && !comentario.trim();
  const noDemo = MODO_DEMO && factorTxt !== '' && !FACTORES_DEMO.some((x) => Math.abs(x - f) < 1e-9);
  const ultima = proys.data?.[0];
  const p = ultima?.salida;
  const cambioFactor = !!p && e.factor_capacidad != null && Number(p.factor_aplicado) !== Number(e.factor_capacidad);

  const cambiarMeses = async (n: number) => {
    setError(null);
    try { await rpc('rpc_fijar_meses_sin_pago', { p_expediente: e.id, p_n: n }); refrescar(); } catch (err) { setError(err); }
  };

  const proyectar = async () => {
    setOcupado(true); setError(null);
    try {
      if (!ent.data) throw new Error('Falta la entrevista');
      if (Number(e.factor_capacidad) !== f || (editado && comentario !== (e.factor_comentario ?? ''))) {
        await rpc('rpc_fijar_factor', { p_expediente: e.id, p_factor: f, p_comentario: editado ? comentario : null });
      }
      const exp = { ...e, factor_capacidad: f };
      const entrada = peticionProyeccion(exp, refs.data ?? [], hist.data ?? [], ent.data.consolidado, e.plazo_propuesto ?? e.plazo_meses);
      const salida = await api.proyeccion(entrada);
      await rpc('rpc_guardar_calculo', { p_expediente: e.id, p_tipo: 'proyeccion', p_entrada: entrada, p_salida: salida });
      refrescar();
    } catch (err) { setError(err); refrescar(); } finally { setOcupado(false); }
  };

  const resumen = p?.resumen;
  const confMedia = num(resumen?.confianza_media);
  const mesesMedia = (p?.periodos ?? []).filter((x) => x.confianza === 'media').length;
  const utilidadNoPositiva = p && (num(p.utilidad_promedio_historica) ?? 1) <= 0;

  return (
    <div className="space-y-4">
      <Encabezado titulo="Proyección" linea="Planify proyecta la utilidad de cada mes del plazo con los meses validados, el perfil del sector y la entrevista, y marca cimas, valles y transiciones." />

      {puede && (
        <Tarjeta titulo="Antes de proyectar">
          <div className="grid gap-4 md:grid-cols-2">
            <Campo etiqueta="Meses sin pago" ayuda="Meses en que el cliente no paga (cuota S/ 0). Planify los ubica en los meses más flojos.">
              <Opciones etiqueta="Meses sin pago" valor={e.meses_sin_pago} onCambio={cambiarMeses}
                opciones={[0, 1, 2].map((n) => ({ valor: n, texto: String(n) }))} />
            </Campo>
            <Campo etiqueta={<span className="flex items-center gap-2">Factor de capacidad {editado && <Etiqueta tono="aviso">editado</Etiqueta>}</span>} htmlFor="factor"
              error={fueraRango ? 'El factor debe estar entre 0 y 1 (sin incluirlos)' : undefined}
              ayuda={sug != null ? `Sugerido ${fmtFactor(sug)} · ${sugerido.data?.version}. Cuota límite = utilidad neta estimada × factor. Entre 0 y 1, sin incluirlos.` : undefined}>
              <Entrada id="factor" type="number" step="0.01" min="0.01" max="0.99" value={factorTxt} error={fueraRango}
                onChange={(x) => setFactorTxt(x.target.value)} disabled={sug == null} />
            </Campo>
          </div>
          {editado && (
            <Campo etiqueta="Comentario del cambio (obligatorio)" htmlFor="comentario-factor" className="mt-3" error={faltaComentario ? 'Escribe por qué cambias el factor sugerido' : undefined}>
              <AreaTexto id="comentario-factor" value={comentario} onChange={(x) => setComentario(x.target.value)} error={faltaComentario} />
            </Campo>
          )}
          <div className="mt-3 space-y-2">
            {sugerido.data?.resultado === 0 && <Aviso tipo="aviso">{sugerido.data.mensaje}</Aviso>}
            {sobreMatriz && !fueraRango && <Aviso tipo="aviso">Por encima de la matriz: quedará como alerta en el reporte.</Aviso>}
            {noDemo && <Aviso tipo="aviso">En la demo solo se pueden probar los factores 0.80, 0.85 y 0.95</Aviso>}
          </div>
          <div className="mt-3 flex justify-end">
            <Boton variante="primario" cargando={ocupado} textoCargando={carga}
              disabled={sug == null || fueraRango || faltaComentario || noDemo || !factorTxt || !ent.data}
              onClick={proyectar}>{p ? 'Volver a proyectar' : 'Proyectar'}</Boton>
          </div>
        </Tarjeta>
      )}
      <ErrorAviso error={error} />
      {proys.isLoading && <Cargando />}
      {cambioFactor && <Aviso tipo="aviso">Cambiaste el factor: vuelve a proyectar.</Aviso>}
      {e.estado === 'validado' && ultima && <Aviso tipo="aviso">Datos cambiados: vuelve a proyectar.</Aviso>}

      {p && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Kpi principal icono={<Gauge className="h-4 w-4" aria-hidden />} etiqueta="Cuota límite" valor={solesKpi(p.cuota_limite_base)}
              debajo={`factor ${fmtFactor(p.factor_aplicado)}`} />
            <Kpi icono={<TrendingUp className="h-4 w-4" aria-hidden />} etiqueta="Utilidad neta estimada" valor={solesKpi(p.utilidad_promedio_historica)} debajo="al mes" />
            <Kpi texto icono={<Layers className="h-4 w-4" aria-hidden />} etiqueta="Cimas · valles · transiciones"
              valor={`${resumen?.cimas ?? '—'} · ${resumen?.valles ?? '—'} · ${resumen?.transiciones ?? '—'}`} />
          </div>
          {confMedia !== null && confMedia > 0 && mesesMedia > 0 && <Aviso tipo="aviso">{mesesMedia} meses con confianza media</Aviso>}
          {(p.alertas ?? []).map((a, i) => <Aviso key={i} tipo="aviso"><TextoConEnlaces texto={textoAlerta(a)} /></Aviso>)}
          {utilidadNoPositiva && rol === 'asesor' && <Aviso tipo="aviso">La utilidad estimada no es positiva: considera descartar el expediente.</Aviso>}
          <Tarjeta titulo={`Utilidad proyectada · versión ${ultima!.version}`}>
            <GraficoProyeccion p={p} historicoMeses={hist.data} />
            {p.posicion_actual_macrociclo?.diagnostico && (
              <p className="mt-3 border-t border-borde pt-3 text-sm text-tinta-2"><span className="font-medium text-tinta">¿Por qué esta proyección? </span>{p.posicion_actual_macrociclo.diagnostico}</p>
            )}
          </Tarjeta>
          <Plegable titulo="Ver cómo se calculó"><Sustento p={p} /></Plegable>
          <Plegable titulo="Ver mes a mes"><TablaProyeccion periodos={p.periodos ?? []} /></Plegable>
          {hayFuentes(p) && <Plegable titulo="Ver fuentes de los hallazgos"><FuentesHallazgos p={p} /></Plegable>}
          {rol === 'asesor' && !cambioFactor && ['proyectado', 'optimizado', 'observado'].includes(e.estado) && (
            <div className="flex justify-end"><Boton variante={puede ? 'secundario' : 'primario'} onClick={() => navegar(`/expedientes/${e.id}/cronograma`)}>Ir al cronograma →</Boton></div>
          )}
          {proys.data && proys.data.length > 1 && <><Seccion>Versiones anteriores</Seccion><p className="text-xs text-tinta-3">{proys.data.slice(1).map((v) => `v${v.version}`).join(' · ')} (historial)</p></>}
        </>
      )}
      {p && <PieSimulacion />}
    </div>
  );
}
