// P-008 · Cronograma (HU-009, HU-010, RN-012, RN-013, RN-017, PA-076, PA-077).
// Monto, plazo, factor y meses sin pago no se piden aquí: vienen del expediente y de la proyección.
import { CalendarRange, Download, Repeat, TrendingDown } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { api } from '@/lib/api/cliente';
import { peticionCronograma } from '@/lib/api/armar';
import type { Cronograma as TCronograma } from '@/lib/api/tipos';
import { rpc } from '@/lib/supabase';
import {
  editable, useCronogramas, useEntrevista, useParametros, useProyecciones, useReferencias, useRefrescar, type CronogramaGuardado, type Expediente,
} from '@/lib/datos';
import { FuentesHallazgos, TextoConEnlaces, hayFuentes } from '@/features/proyeccion/Fuentes';
import { factor as fmtFactor, fecha, num, pct, solesKpi, textoAlerta } from '@/lib/formato';
import { Encabezado } from '@/app/Layout';
import { useSesion } from '@/app/sesion';
import { Aviso, Boton, Cargando, ErrorAviso, Kpi, PieSimulacion, Plegable, Tarjeta, useTextoCarga } from '@/components/ui';
import { Comparacion, GraficoCronograma, Restriccion, Stress, TablaCuotas, alLimite } from './piezas';
import { PlanComercialTarjeta } from './PlanComercial';

export function rangoCuotas(c: TCronograma) {
  const cuotas = (c.cronograma_adaptado ?? []).map((x) => num(x.cuota)).filter((x): x is number => x !== null);
  const positivas = cuotas.filter((x) => x > 0);
  return { max: cuotas.length ? Math.max(...cuotas) : null, min: positivas.length ? Math.min(...positivas) : null };
}

export function Veredicto({ c, e }: { c: TCronograma; e: Pick<Expediente, 'factor_capacidad'> }) {
  const k = c.comparacion;
  if (c.viable) {
    return (
      <div className="space-y-2">
        <Aviso tipo="exito" titulo="Plan adaptado viable">
          Ninguna cuota supera {fmtFactor(e.factor_capacidad)} × utilidad. La cuota fija de {solesKpi(k?.cuota_fija)} supera la capacidad en {k?.meses_sobre_capacidad?.fija ?? '—'} de {(c.cronograma_adaptado ?? []).length} meses.
        </Aviso>
        {alLimite(c) && <Aviso tipo="aviso">Plan viable pero al límite: una caída de ventas lo pone en riesgo. Revisa el stress test.</Aviso>}
      </div>
    );
  }
  return (
    <Aviso tipo="aviso" titulo="Alerta de inviabilidad">
      <ul className="mt-1 list-disc space-y-1 pl-4">{(c.restricciones_incumplidas ?? []).map((r, i) => <Restriccion key={i} r={r} />)}</ul>
    </Aviso>
  );
}

function descargarExcel(e: Expediente, v: CronogramaGuardado) {
  const c = v.salida;
  const n = (x: unknown) => num(x) ?? '';
  const filas: (string | number)[][] = [
    ['Planify · Cronograma de pagos adaptado'],
    ['Expediente', e.codigo], ['Monto', v.monto], ['Plazo (meses)', v.plazo_meses], ['Factor', Number(v.factor)],
    ['Meses sin pago', Number(v.entrada.parametros.max_meses_oportunidad_nula ?? 0)], ['Versión', v.version], ['Fecha', fecha(v.creado_en.slice(0, 10))],
    ['Viable', c.viable ? 'Sí' : 'No'], [],
    ['N°', 'Fecha', 'Fase', 'Capacidad', 'Cuota fija', 'Cuota adaptada', 'Días', 'Seguro', 'Interés', 'Capital', 'Saldo',
      'Interés diferido', 'Seguro diferido', 'Explicación'],
    ...(c.cronograma_adaptado ?? []).map((x) => [
      x.n, fecha(x.fecha), x.fase ?? '', n(x.capacidad), n(x.cuota_fija), n(x.cuota), x.dias ?? '', n(x.seguro), n(x.interes),
      n(x.capital), n(x.saldo_final), n(x.interes_pendiente), n(x.seguro_pendiente), x.explicacion ?? '',
    ]),
    [], ['Simulación con datos sintéticos. TEA, factor y seguro son ilustrativos; no representan condiciones de Caja Trujillo.'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(filas);
  ws['!cols'] = [6, 12, 12, 12, 12, 14, 6, 10, 10, 12, 12, 12, 12, 80].map((w) => ({ wch: w }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Cronograma');
  XLSX.writeFile(wb, `cronograma-${e.codigo}-v${v.version}.xlsx`);
}

export function Cronograma() {
  const e = useOutletContext<Expediente>();
  const { rol } = useSesion();
  const proys = useProyecciones(e.id);
  const cronos = useCronogramas(e.id);
  const refs = useReferencias(e.id);
  const entrevista = useEntrevista(e.id);
  const params = useParametros();
  const refrescar = useRefrescar(e.id);
  const navegar = useNavigate();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const carga = useTextoCarga(!!ocupado, 'Generando…', 'Optimizando las cuotas según el ciclo…');

  const proy = proys.data?.[0];
  // Las fuentes del cronograma son las de la proyección con la que se generó (la respuesta guardada)
  const proyDe = (x: { proyeccion_id?: string | null }) => (proys.data?.find((y) => y.id === x.proyeccion_id) ?? proy)?.salida;
  const v = cronos.data?.[0];
  const c = v?.salida;
  const monto = Number(e.monto_propuesto ?? e.monto);
  const plazo = Number(e.plazo_propuesto ?? e.plazo_meses);
  const puede = rol === 'asesor' && ['proyectado', 'optimizado', 'observado'].includes(e.estado);
  const cambioFactor = !!proy && Number(proy.salida.factor_aplicado) !== Number(e.factor_capacidad);
  const datosCambiados = ['validado', 'entrevistado'].includes(e.estado) && !!v;
  const mesesCambiados = !!v && Number(v.entrada.parametros.max_meses_oportunidad_nula ?? 0) !== e.meses_sin_pago;

  const generar = async (m: number, p: number, clave: string) => {
    if (!proy || !params.data) return;
    setOcupado(clave); setError(null);
    try {
      const entrada = peticionCronograma(e, refs.data ?? [], proy.salida, m, p, params.data);
      const salida = await api.cronograma(entrada);
      await rpc('rpc_guardar_calculo', { p_expediente: e.id, p_tipo: 'cronograma', p_entrada: entrada, p_salida: salida });
      refrescar();
    } catch (err) { setError(err); } finally { setOcupado(null); }
  };

  const rango = c ? rangoCuotas(c) : null;
  const alertas = (c?.alertas ?? []).map((a, i) => <Aviso key={i} tipo="aviso"><TextoConEnlaces texto={textoAlerta(a)} /></Aviso>);
  // Las propuestas de la API siguen a la vista después de aplicar una (guion de la demo, PA-052):
  // se toman de la última versión no viable generada con la proyección vigente.
  const conSugerencias = cronos.data?.find((x) => x.proyeccion_id === proy?.id && !x.viable && x.salida.sugerencias);
  const sug = conSugerencias?.salida.sugerencias;
  const maximo = num(sug?.monto_maximo_viable);
  const vMonto = conSugerencias ? Number(conSugerencias.monto) : monto;
  const vPlazo = conSugerencias ? Number(conSugerencias.plazo_meses) : plazo;
  const aplicado = (m: number, p: number) => !!v && Number(v.monto) === m && Number(v.plazo_meses) === p;

  return (
    <div className="space-y-4">
      <Encabezado titulo="Cronograma" linea="Planify arma un cronograma que paga más en las cimas y menos en los valles, sin superar la capacidad de cada mes, y lo compara con la cuota fija." />

      <Tarjeta>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            <span className="font-medium">{solesKpi(monto)} · {plazo} meses · factor {fmtFactor(e.factor_capacidad)}{e.factor_comentario ? ' (editado)' : ''} · {e.meses_sin_pago} meses sin pago</span>
            <span className="text-tinta-2"> · TEA {pct(params.data?.tea)} y seguro {pct(params.data?.seguro_mensual, 2)} ilustrativos</span>
            {puede && <> · <Link className="text-tinta-2 underline" to={`/expedientes/${e.id}/proyeccion`}>Cambiar en Proyección</Link></>}
          </p>
          {puede && (
            <Boton variante={c ? 'secundario' : 'primario'} cargando={ocupado === 'base'} textoCargando={carga}
              disabled={!proy || !params.data || refs.isLoading || cambioFactor || !!ocupado} onClick={() => generar(monto, plazo, 'base')}>
              {c ? 'Volver a generar' : 'Generar cronograma'}
            </Boton>
          )}
        </div>
        {(e.monto_propuesto || e.plazo_propuesto) && (
          <p className="mt-2 text-sm text-tinta-2">Solicitado: {solesKpi(e.monto)} · {e.plazo_meses} meses → Propuesto: {solesKpi(monto)} · {plazo} meses</p>
        )}
      </Tarjeta>

      {cambioFactor && <Aviso tipo="aviso">Cambiaste el factor: vuelve a proyectar.</Aviso>}
      {datosCambiados && <Aviso tipo="aviso">Datos cambiados: vuelve a proyectar. El cronograma de abajo es una versión histórica.</Aviso>}
      {mesesCambiados && puede && <Aviso tipo="info">Cambiaste los meses sin pago: genera una versión nueva.</Aviso>}
      {!proy && !proys.isLoading && <Aviso tipo="info">Primero genera la proyección.</Aviso>}
      <ErrorAviso error={error} />
      {cronos.isLoading && <Cargando />}

      {c && v && (
        <>
          <Veredicto c={c} e={e} />
          {sug && (
            <Tarjeta titulo={c.viable ? 'Otros ajustes posibles' : 'Ajustes sugeridos'}>
              <div className="space-y-3 text-sm">
                {maximo !== null && maximo > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>Monto máximo viable a {vPlazo} meses: <strong>{solesKpi(maximo)}</strong></span>
                    {puede && <Boton variante="primario" cargando={ocupado === 'max'} textoCargando={carga} disabled={!!ocupado || cambioFactor || aplicado(maximo, vPlazo)}
                      onClick={() => generar(maximo, vPlazo, 'max')}>Aplicar {solesKpi(maximo)}</Boton>}
                  </div>
                )}
                {(sug.plazos_viables ?? []).length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>Con {solesKpi(vMonto)} es viable a {(sug.plazos_viables ?? []).join(' o ')} meses</span>
                    {puede && <div className="flex gap-2">{(sug.plazos_viables ?? []).map((p) => (
                      <Boton key={p} cargando={ocupado === `p${p}`} textoCargando={carga} disabled={!!ocupado || cambioFactor || aplicado(vMonto, p)}
                        onClick={() => generar(vMonto, p, `p${p}`)}>{p} meses</Boton>
                    ))}</div>}
                  </div>
                )}
              </div>
            </Tarjeta>
          )}
          {(c.cronograma_adaptado ?? []).length === 0 && alertas}

          {(c.cronograma_adaptado ?? []).length > 0 && (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <Kpi principal icono={<CalendarRange className="h-4 w-4" aria-hidden />} etiqueta="Cuota adaptada más alta" valor={solesKpi(rango?.max)}
                  debajo={`la más baja ${solesKpi(rango?.min)}`} />
                <Kpi icono={<Repeat className="h-4 w-4" aria-hidden />} etiqueta="Cuota fija" valor={solesKpi(c.comparacion?.cuota_fija)} debajo="todos los meses" />
                <Kpi icono={<TrendingDown className="h-4 w-4" aria-hidden />} etiqueta="Meses sobre capacidad"
                  valor={`${c.comparacion?.meses_sobre_capacidad?.fija ?? '—'} → ${c.comparacion?.meses_sobre_capacidad?.adaptada ?? '—'}`} debajo="cuota fija → adaptada" />
              </div>
              <PlanComercialTarjeta e={e} cronogramaId={v.id} crono={c} proy={proyDe(v)} refs={refs.data ?? []} entrevista={entrevista.data?.consolidado} />
              <Tarjeta titulo={`Cuotas · versión ${v.version}`} accion={
                <Boton chico icono={<Download className="h-4 w-4" aria-hidden />} onClick={() => descargarExcel(e, v)}>Descargar cronograma (Excel)</Boton>
              }>
                <GraficoCronograma c={c} />
                <div className="mt-4"><TablaCuotas filas={c.cronograma_adaptado ?? []} /></div>
              </Tarjeta>
              <Plegable titulo="Ver detalle de cada cuota"><TablaCuotas filas={c.cronograma_adaptado ?? []} detalle /></Plegable>
              {alertas}
              <Plegable titulo="Comparar cuota fija y adaptada"><Comparacion c={c} /></Plegable>
              <Plegable titulo="¿Y si caen las ventas?"><Stress c={c} /></Plegable>
              {hayFuentes(proyDe(v)) && <Plegable titulo="Ver fuentes de los hallazgos"><FuentesHallazgos p={proyDe(v)!} /></Plegable>}
            </>
          )}
          {cronos.data && cronos.data.length > 1 && (
            <p className="text-xs text-tinta-3">Versiones anteriores: {cronos.data.slice(1).map((x) => `v${x.version} (${solesKpi(x.monto)} · ${x.plazo_meses} m · ${x.viable ? 'viable' : 'no viable'})`).join(' · ')}</p>
          )}
          {rol === 'asesor' && editable(e.estado) && ['optimizado', 'observado'].includes(e.estado) && (
            <div className="flex justify-end">
              <Boton variante={c.viable ? 'primario' : 'secundario'} onClick={() => navegar(`/expedientes/${e.id}/reporte`)}>
                {c.viable ? 'Generar reporte →' : 'Reportar como inviable →'}
              </Boton>
            </div>
          )}
          <PieSimulacion />
        </>
      )}
    </div>
  );
}
