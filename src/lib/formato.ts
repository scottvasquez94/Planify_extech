// Formato de montos, fechas y porcentajes (spec-pack/09 §Formato). Solo presentación: ningún cálculo financiero.
// La API manda los montos como texto ("2519.96"): aquí solo se convierten para darles formato.

export const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const fmt2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** Tablas: S/ 1,445.69 */
export const soles = (v: unknown): string => {
  const n = num(v);
  return n === null ? '—' : `S/ ${fmt2.format(n)}`;
};
/** Indicadores grandes: S/ 1,446 */
export const solesKpi = (v: unknown): string => {
  const n = num(v);
  return n === null ? '—' : `S/ ${fmt0.format(n)}`;
};
export const numero = (v: unknown, decimales = 2): string => {
  const n = num(v);
  return n === null ? '—' : new Intl.NumberFormat('en-US', { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(n);
};
/** Fracción → porcentaje: 0.43 → 43% (indicadores) o 43.0% (tablas) */
export const pct = (v: unknown, decimales = 0): string => {
  const n = num(v);
  return n === null ? '—' : `${(n * 100).toFixed(decimales)}%`;
};
/** Valor que ya viene en porcentaje (comparacion.tcea): 31.21 → 31.2% */
export const pctDirecto = (v: unknown, decimales = 1): string => {
  const n = num(v);
  return n === null ? '—' : `${n.toFixed(decimales)}%`;
};
export const factor = (v: unknown): string => {
  const n = num(v);
  return n === null ? '—' : n.toFixed(2);
};

/** 2027-02-15 → 15/02/2027 */
export const fecha = (v: unknown): string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(v)) return '—';
  const [a, m, d] = v.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};
export const fechaHora = (v: unknown): string => {
  if (typeof v !== 'string') return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  const p = (x: number) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** 2027-02 → feb 2027 */
export const mes = (v: unknown): string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}/.test(v)) return String(v ?? '—');
  return `${MESES[Number(v.slice(5, 7)) - 1]} ${v.slice(0, 4)}`;
};
export const mesCorto = (v: unknown): string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}/.test(v)) return String(v ?? '');
  return `${MESES[Number(v.slice(5, 7)) - 1]} ${v.slice(2, 4)}`;
};
export const nombreMes = (n: unknown): string => MESES_LARGOS[Number(n) - 1] ?? String(n);

/** Quita el código técnico al inicio de una alerta ("holgura_ajustada: texto" → "Texto"). Solo formato. */
export const textoAlerta = (v: unknown): string => {
  const s = String(v ?? '').replace(/^[a-z0-9_]+:s*/, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
