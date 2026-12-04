// Lectura del Excel mensual con SheetJS (PLN-RN-020, PLN-PA-067). Solo convierte filas en JSON y rechaza
// las de formato inválido; el cuadre, el dato estimado y el mes fuera del periodo los marca la BD.
import * as XLSX from 'xlsx';

export interface FilaLeida {
  fila: number;
  mes: string;
  ventas: number;
  costo_ventas: number;
  gastos_negocio: number;
  un_archivo: number | null;
  saldo_disponible: number | null;
  fuente: string;
  observacion: string;
}
export interface Rechazo { fila: number; motivo: string }

export const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const MAX_BYTES = 5 * 1024 * 1024;

const norm = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const COLUMNAS: Record<string, string[]> = {
  mes: ['mes'],
  ventas: ['ventas (s/)', 'ventas'],
  costo_ventas: ['costo de ventas (s/)', 'costo de ventas'],
  gastos_negocio: ['gastos del negocio (s/)', 'gastos del negocio'],
  un_archivo: ['utilidad neta operativa (s/)', 'utilidad neta operativa'],
  saldo_disponible: ['saldo disponible (s/)', 'saldo disponible'],
  fuente: ['fuente del dato'],
  observacion: ['observacion del asesor'],
};

function monto(v: unknown): number | null | 'invalido' {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  if (typeof v === 'number') return v;
  const n = Number(String(v).replace(/[S/\s,]/g, ''));
  return Number.isFinite(n) ? n : 'invalido';
}

export function tipoArchivo(f: File): string | null {
  const n = f.name.toLowerCase();
  if (n.endsWith('.xlsx')) return MIME_XLSX;
  if (n.endsWith('.csv')) return 'text/csv';
  return null;
}

export async function leerArchivo(archivo: File): Promise<{ filas: FilaLeida[]; rechazos: Rechazo[] }> {
  const libro = XLSX.read(await archivo.arrayBuffer(), { type: 'array', raw: false, cellDates: false });
  const hoja = libro.Sheets[libro.SheetNames[0]];
  const matriz = XLSX.utils.sheet_to_json<unknown[]>(hoja, { header: 1, raw: true, blankrows: true, defval: '' });
  const iCab = matriz.findIndex((r) => r.some((c) => norm(c) === 'mes'));
  if (iCab < 0) throw new Error('No se encontró la columna "Mes": usa la plantilla');
  const cab = matriz[iCab].map(norm);
  const col: Record<string, number> = {};
  for (const [k, nombres] of Object.entries(COLUMNAS)) col[k] = cab.findIndex((c) => nombres.includes(c));
  for (const k of ['mes', 'ventas', 'costo_ventas', 'gastos_negocio']) {
    if (col[k] < 0) throw new Error(`Falta la columna "${COLUMNAS[k][0]}": usa la plantilla`);
  }

  const filas: FilaLeida[] = [];
  const rechazos: Rechazo[] = [];
  const vistos = new Set<string>();
  matriz.slice(iCab + 1).forEach((r, i) => {
    const nFila = iCab + i + 2; // número de fila en Excel
    const celda = (k: string) => (col[k] >= 0 ? r[col[k]] : '');
    const textoMes = String(celda('mes') ?? '').trim();
    if (!textoMes) return; // fila vacía
    const t = norm(textoMes);
    if (t.startsWith('total') || t.startsWith('promedio') || t.startsWith('nota')) return; // se ignoran (RN-020)
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(textoMes)) { rechazos.push({ fila: nFila, motivo: 'mes inválido, usa YYYY-MM' }); return; }
    if (vistos.has(textoMes)) { rechazos.push({ fila: nFila, motivo: `mes ${textoMes} repetido` }); return; }
    const montos: Record<string, number | null> = {};
    for (const [k, nombre] of [['ventas', 'ventas'], ['costo_ventas', 'costo de ventas'], ['gastos_negocio', 'gastos del negocio']] as const) {
      const v = monto(celda(k));
      if (v === null) { rechazos.push({ fila: nFila, motivo: `${nombre} vacías` }); return; }
      if (v === 'invalido') { rechazos.push({ fila: nFila, motivo: `${nombre} no es un número` }); return; }
      if (v < 0) { rechazos.push({ fila: nFila, motivo: `${nombre} negativas` }); return; }
      montos[k] = v;
    }
    const un = monto(celda('un_archivo'));
    const saldo = monto(celda('saldo_disponible'));
    vistos.add(textoMes);
    filas.push({
      fila: nFila, mes: textoMes, ventas: montos.ventas!, costo_ventas: montos.costo_ventas!, gastos_negocio: montos.gastos_negocio!,
      un_archivo: un === 'invalido' ? null : un, saldo_disponible: saldo === 'invalido' ? null : saldo,
      fuente: String(celda('fuente') ?? '').trim(), observacion: String(celda('observacion') ?? '').trim(),
    });
  });
  return { filas, rechazos };
}
