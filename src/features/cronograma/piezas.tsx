// Piezas del cronograma que también usa el reporte (P-008, P-009): gráfico, tablas, comparación y stress test.
// Todo valor viene de la respuesta guardada de /agent/cronograma; la web no recalcula nada.
import { useState } from 'react';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Cronograma, Cuota } from '@/lib/api/tipos';
import { fecha, mesCorto, num, numero, pct, pctDirecto, soles } from '@/lib/formato';
import { Etiqueta, EtiquetaFase, Negativo, Opciones, Tabla, Td, Th, claseFila } from '@/components/ui';

/** Comparar dos valores que da la API (cuota vs. capacidad de la misma fila) no es un cálculo (09 P-008). */
export const superaCapacidad = (fija: unknown, capacidad: unknown) => {
  const a = num(fija); const b = num(capacidad);
  return a !== null && b !== null && a > b;
};

export function GraficoCronograma({ c }: { c: Cronograma }) {
  const datos = (c.cronograma_adaptado ?? []).map((x) => ({
    mes: mesCorto(String(x.fecha).slice(0, 7)), capacidad: num(x.capacidad), adaptada: num(x.cuota), fija: num(x.cuota_fija),
    supera: superaCapacidad(x.cuota_fija, x.capacidad),
  }));
  const hay = datos.some((d) => d.supera);
  return (
    <div className="w-full">
      <div className="h-72">
        <ResponsiveContainer>
          <ComposedChart data={datos} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--graf-grilla)" />
            <XAxis dataKey="mes" tick={{ fontSize: 12, fill: 'var(--tinta-3)' }} axisLine={{ stroke: 'var(--borde)' }} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: 'var(--tinta-3)' }} axisLine={false} tickLine={false} width={56} tickFormatter={(v) => numero(v, 0)} domain={[0, 'auto']} />
            <Tooltip formatter={(v, n) => [soles(v), n === 'capacidad' ? 'Capacidad' : n === 'adaptada' ? 'Cuota adaptada' : 'Cuota fija']}
              contentStyle={{ borderRadius: 8, borderColor: 'var(--borde)', fontSize: 12 }} />
            <Bar dataKey="capacidad" fill="var(--graf-5)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            <Line dataKey="adaptada" stroke="var(--graf-2)" strokeWidth={2} dot={{ r: 3, fill: 'var(--graf-2)' }} isAnimationActive={false} />
            <Line dataKey="fija" stroke="var(--graf-1)" strokeWidth={1.5} strokeDasharray="5 4" isAnimationActive={false}
              dot={(p: { cx?: number; cy?: number; payload?: { supera: boolean }; index?: number }) =>
                p.payload?.supera ? <circle key={p.index} cx={p.cx} cy={p.cy} r={5} fill="var(--peligro)" stroke="var(--superficie)" strokeWidth={1.5} />
                  : <g key={p.index} />} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 flex flex-wrap gap-3 text-xs text-tinta-2">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-graf-5" />Capacidad</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-graf-2" />Cuota adaptada</span>
        <span className="flex items-center gap-1.5"><span className="h-0 w-4 border-t border-dashed border-graf-1" />Cuota fija</span>
        {hay && <span className="font-medium text-peligro">▼ Fija supera la capacidad</span>}
      </div>
    </div>
  );
}

export function TablaCuotas({ filas, detalle }: { filas: Cuota[]; detalle?: boolean }) {
  const diferidos = filas.some((x) => (num(x.interes_pendiente) ?? 0) > 0 || (num(x.seguro_pendiente) ?? 0) > 0);
  return (
    <Tabla>
      <thead><tr>
        <Th>N°</Th><Th>Fecha</Th><Th derecha>Capacidad</Th><Th derecha>Cuota fija</Th><Th derecha>Cuota adaptada</Th><Th>Fase</Th>
        {detalle && <><Th derecha>Días</Th><Th derecha>Seguro</Th><Th derecha>Interés</Th><Th derecha>Capital</Th><Th derecha>Saldo</Th></>}
        {detalle && diferidos && <><Th derecha>Interés diferido</Th><Th derecha>Seguro diferido</Th></>}
        {detalle && <Th>Explicación</Th>}
      </tr></thead>
      <tbody>
        {filas.map((x) => (
          <tr key={x.n} className={claseFila}>
            <Td>{x.n}</Td><Td>{fecha(x.fecha)}</Td><Td derecha>{soles(x.capacidad)}</Td>
            <Td derecha>{superaCapacidad(x.cuota_fija, x.capacidad) ? <Negativo>{soles(x.cuota_fija)}</Negativo> : soles(x.cuota_fija)}</Td>
            <Td derecha className="font-medium">
              {num(x.cuota) === 0 ? <Etiqueta>Sin pago</Etiqueta> : superaCapacidad(x.cuota, x.capacidad) ? <Negativo>{soles(x.cuota)}</Negativo> : soles(x.cuota)}
            </Td>
            <Td><EtiquetaFase fase={x.fase} /></Td>
            {detalle && <>
              <Td derecha>{x.dias ?? '—'}</Td><Td derecha>{soles(x.seguro)}</Td><Td derecha>{soles(x.interes)}</Td>
              <Td derecha>{soles(x.capital)}</Td><Td derecha>{soles(x.saldo_final)}</Td>
            </>}
            {detalle && diferidos && <><Td derecha>{soles(x.interes_pendiente)}</Td><Td derecha>{soles(x.seguro_pendiente)}</Td></>}
            {detalle && <Td className="min-w-[320px] whitespace-normal py-2 text-xs text-tinta-2">{x.explicacion ?? ''}</Td>}
          </tr>
        ))}
      </tbody>
    </Tabla>
  );
}

export function Comparacion({ c }: { c: Cronograma }) {
  const k = c.comparacion;
  if (!k) return <p className="text-sm text-tinta-2">No hay comparación para esta versión.</p>;
  const fila = (t: string, fija: string, adaptada: string) => (
    <tr className={claseFila}><Td>{t}</Td><Td derecha>{fija}</Td><Td derecha className="font-medium">{adaptada}</Td></tr>
  );
  return (
    <Tabla>
      <thead><tr><Th>Indicador</Th><Th derecha>Cuota fija</Th><Th derecha>Adaptada</Th></tr></thead>
      <tbody>
        {fila('Máx. cuota ÷ utilidad', pct(k.max_cuota_sobre_utilidad?.fija, 1), pct(k.max_cuota_sobre_utilidad?.adaptada, 1))}
        {fila('TCEA', pctDirecto(k.tcea?.fija), pctDirecto(k.tcea?.adaptada))}
        {fila('Intereses', soles(k.intereses?.fija), soles(k.intereses?.adaptada))}
        {fila('Seguros', soles(k.seguros?.fija), soles(k.seguros?.adaptada))}
        {fila('Meses sobre capacidad', String(k.meses_sobre_capacidad?.fija ?? '—'), String(k.meses_sobre_capacidad?.adaptada ?? '—'))}
      </tbody>
    </Tabla>
  );
}

type EscenarioStress = '0' | '0.1' | '0.2' | '0.3' | 'nino';
const esNino = (s: { escenario?: string | null }) => /ni[ñn]o/i.test(s.escenario ?? '');

export function Stress({ c }: { c: Cronograma }) {
  const [esc, setEsc] = useState<EscenarioStress>('0.3');
  const adicional = c.stress_adicional ?? [];
  const nino = adicional.find(esNino);
  let fija: unknown; let adaptada: unknown; let nota: string | null = null;
  if (esc === '0') { fija = c.comparacion?.meses_sobre_capacidad?.fija; adaptada = c.comparacion?.meses_sobre_capacidad?.adaptada; }
  else if (esc === 'nino') { fija = nino?.meses_sobre_capacidad_fija; adaptada = nino?.meses_sobre_capacidad_adaptada; nota = nino?.descripcion ? String(nino.descripcion) : null; }
  else {
    const s = (c.stress_test ?? []).find((x) => Math.abs(Number(x.caida_utilidad) - Number(esc)) < 1e-9);
    fija = s?.meses_sobre_capacidad_fija; adaptada = s?.meses_sobre_capacidad_adaptada;
  }
  const otros = adicional.filter((s) => !esNino(s));
  return (
    <div className="space-y-3">
      <p className="text-sm text-tinta-2">Si las ventas caen, ¿en cuántos meses la cuota supera lo que el negocio puede pagar? El cronograma no cambia: solo se cuentan los meses.</p>
      <Opciones etiqueta="Escenario" valor={esc} onCambio={setEsc} opciones={[
        { valor: '0', texto: '0%' }, { valor: '0.1', texto: '−10%' }, { valor: '0.2', texto: '−20%' }, { valor: '0.3', texto: '−30%' },
        ...(nino ? [{ valor: 'nino' as const, texto: 'El Niño' }] : []),
      ]} />
      <p className="text-sm">Meses sobre capacidad: <span className="font-semibold tabular-nums">fija {String(fija ?? '—')}</span> · <span className="font-semibold tabular-nums">adaptada {String(adaptada ?? '—')}</span></p>
      {nota && <p className="text-xs text-tinta-2">{nota}</p>}
      {otros.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-tinta-2">
          {otros.map((s, i) => <li key={i}>{String(s.descripcion ?? s.escenario ?? '').replace(/\.\s*$/, '')}: fija {String(s.meses_sobre_capacidad_fija ?? '—')} · adaptada {String(s.meses_sobre_capacidad_adaptada ?? '—')}</li>)}
        </ul>
      )}
    </div>
  );
}

const TEXTO_RESTRICCION: Record<string, string> = {
  capacidad_insuficiente: 'La capacidad de pago no alcanza para cancelar el crédito en el plazo',
  cuota_excede_capacidad: 'Alguna cuota supera el factor × la utilidad del mes',
  diferimiento_excesivo: 'Habría que diferir intereses o seguros en más de 2 meses',
  tea_excede_tope_bcrp: 'La TEA supera el tope del BCRP',
};
/** Código → texto (09 P-008); lo que la API agrega después de ":" se muestra tal cual. */
export function Restriccion({ r }: { r: string }) {
  const [codigo, ...resto] = r.split(':');
  const texto = TEXTO_RESTRICCION[codigo.trim()];
  if (!texto) return <li>{r}</li>;
  return <li>{texto}{resto.length ? <span className="block text-xs opacity-80">{resto.join(':').trim()}</span> : null}</li>;
}

export const alLimite = (c: Cronograma) =>
  c.viable === true && ((num(c.uso_holgura) ?? 0) >= 0.85 ||
    (c.cronograma_adaptado ?? []).some((x) => (num(x.interes_pendiente) ?? 0) > 0 || (num(x.seguro_pendiente) ?? 0) > 0));
