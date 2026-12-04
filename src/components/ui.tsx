// Componentes base con los tokens de la guía visual v2 (spec-pack/11, 09 §Cómo se aplica la guía v2).
// Ningún color suelto: solo los nombres de tailwind.config.ts.
import {
  AlertTriangle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Info, Loader2, X, XCircle,
} from 'lucide-react';
import { forwardRef, useEffect, useId, useMemo, useState, type ButtonHTMLAttributes, type InputHTMLAttributes,
  type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

// ---------- Botones ----------
type Variante = 'primario' | 'secundario' | 'peligro' | 'peligro-solido' | 'fantasma';
const VARIANTES: Record<Variante, string> = {
  primario: 'bg-primario text-superficie hover:bg-primario-hover active:bg-primario-activo border border-transparent',
  secundario: 'bg-superficie text-tinta border border-borde-fuerte hover:bg-fondo',
  peligro: 'bg-superficie text-peligro border border-borde-fuerte hover:bg-peligro-suave',
  'peligro-solido': 'bg-peligro text-superficie border border-transparent hover:opacity-90',
  fantasma: 'bg-transparent text-tinta-2 border border-transparent hover:bg-apagado',
};

interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  cargando?: boolean;
  textoCargando?: string;
  icono?: ReactNode;
  chico?: boolean;
}
export function Boton({ variante = 'secundario', cargando, textoCargando, icono, chico, className, children, disabled, ...p }: BotonProps) {
  return (
    <button
      {...p}
      disabled={disabled || cargando}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-rapida',
        'focus-visible:outline-none focus-visible:shadow-foco disabled:cursor-not-allowed disabled:opacity-50',
        chico ? 'h-8 px-3 text-xs' : 'h-11 px-4 text-sm md:h-9',
        VARIANTES[variante],
        className,
      )}
    >
      {cargando ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icono}
      {cargando && textoCargando ? textoCargando : children}
    </button>
  );
}

// ---------- Tarjetas ----------
export function Tarjeta({ titulo, accion, children, className }: { titulo?: ReactNode; accion?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-lg border border-borde bg-superficie p-4 shadow-tarjeta md:p-5', className)}>
      {(titulo || accion) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {titulo && <h2 className="text-base font-semibold tracking-tight">{titulo}</h2>}
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

export function Seccion({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 text-seccion uppercase text-tinta-3">{children}</h3>;
}

// ---------- Avisos ----------
type TipoAviso = 'aviso' | 'exito' | 'peligro' | 'info';
const AVISOS: Record<TipoAviso, { caja: string; icono: ReactNode }> = {
  aviso: { caja: 'bg-aviso-suave text-aviso', icono: <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-aviso-solido" aria-hidden /> },
  exito: { caja: 'bg-exito-suave text-exito', icono: <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> },
  peligro: { caja: 'bg-peligro-suave text-peligro', icono: <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> },
  info: { caja: 'bg-info-suave text-info', icono: <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> },
};
export function Aviso({ tipo = 'aviso', titulo, children, className }: { tipo?: TipoAviso; titulo?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div role={tipo === 'peligro' ? 'alert' : 'status'} className={cx('flex gap-2 rounded-md px-3 py-2.5 text-sm', AVISOS[tipo].caja, className)}>
      {AVISOS[tipo].icono}
      <div className="min-w-0">
        {titulo && <p className="font-medium">{titulo}</p>}
        {children && <div className={cx(titulo ? 'mt-0.5' : null, 'break-words')}>{children}</div>}
      </div>
    </div>
  );
}

export function ErrorAviso({ error }: { error: unknown }) {
  if (!error) return null;
  const m = error instanceof Error ? error.message : String(error);
  return <Aviso tipo="peligro">{m}</Aviso>;
}

// ---------- Campos ----------
export function Campo({ etiqueta, ayuda, error, children, htmlFor, className }: {
  etiqueta: ReactNode; ayuda?: ReactNode; error?: ReactNode; children: ReactNode; htmlFor?: string; className?: string;
}) {
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-xs font-medium text-tinta-2">{etiqueta}</label>
      {children}
      {error ? <p className="text-xs text-peligro">{error}</p> : ayuda ? <p className="text-xs text-tinta-3">{ayuda}</p> : null}
    </div>
  );
}

const claseCampo = (error?: boolean) => cx(
  'h-11 w-full rounded-md border bg-superficie px-3 text-sm text-tinta md:h-9',
  'placeholder:text-tinta-3 focus:outline-none focus:border-primario focus:shadow-foco',
  'read-only:bg-solo-lectura disabled:bg-solo-lectura disabled:text-tinta-2',
  error ? 'border-peligro focus:border-peligro focus:shadow-foco-peligro' : 'border-borde-campo',
);

export const Entrada = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { error?: boolean }>(
  ({ error, className, ...p }, ref) => <input ref={ref} {...p} className={cx(claseCampo(error), className)} />,
);
Entrada.displayName = 'Entrada';

export const Selector = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean }>(
  ({ error, className, children, ...p }, ref) => (
    <select ref={ref} {...p} className={cx(claseCampo(error), 'pr-8', className)}>{children}</select>
  ),
);
Selector.displayName = 'Selector';

export const AreaTexto = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }>(
  ({ error, className, ...p }, ref) => (
    <textarea ref={ref} {...p} className={cx(claseCampo(error), 'h-auto min-h-[72px] py-2 md:h-auto', className)} />
  ),
);
AreaTexto.displayName = 'AreaTexto';

// ---------- Opciones en chips (selector segmentado) ----------
export function Opciones<T extends string | number>({ opciones, valor, onCambio, deshabilitado, etiqueta }: {
  opciones: { valor: T; texto: ReactNode }[]; valor: T; onCambio: (v: T) => void; deshabilitado?: boolean; etiqueta?: string;
}) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="inline-flex flex-wrap gap-1 rounded-md border border-borde bg-fondo p-1">
      {opciones.map((o) => (
        <button
          key={String(o.valor)} type="button" role="radio" aria-checked={o.valor === valor} disabled={deshabilitado}
          onClick={() => onCambio(o.valor)}
          className={cx(
            'h-9 min-w-[44px] rounded-sm px-3 text-sm font-medium transition-colors duration-rapida md:h-7',
            'focus-visible:outline-none focus-visible:shadow-foco disabled:cursor-not-allowed disabled:opacity-50',
            o.valor === valor ? 'bg-superficie text-primario shadow-tarjeta ring-1 ring-primario' : 'text-tinta-2 hover:text-tinta',
          )}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

// ---------- KPI ----------
export function Kpi({ etiqueta, icono, valor, principal, texto, debajo }: {
  etiqueta: ReactNode; icono?: ReactNode; valor: ReactNode; principal?: boolean; texto?: boolean; debajo?: ReactNode;
}) {
  return (
    <div className="flex min-h-[120px] flex-col justify-between rounded-lg border border-borde bg-superficie p-4 shadow-tarjeta">
      <p className="flex items-center gap-1.5 text-xs text-tinta-2">{icono}{etiqueta}</p>
      <p className={cx('mt-2 tabular-nums text-tinta', texto ? 'text-lg font-semibold' : principal ? 'text-metrica-lg' : 'text-metrica-md')}>{valor}</p>
      {debajo && <p className="mt-1 text-xs text-tinta-2">{debajo}</p>}
    </div>
  );
}

// ---------- Etiquetas ----------
const ESTADOS: Record<string, { texto: string; clase: string }> = {
  en_captura: { texto: 'En captura', clase: 'bg-apagado text-tinta-2' },
  validado: { texto: 'Validado', clase: 'bg-info-suave text-info' },
  entrevistado: { texto: 'Entrevistado', clase: 'bg-info-suave text-info' },
  proyectado: { texto: 'Proyectado', clase: 'bg-info-suave text-info' },
  optimizado: { texto: 'Optimizado', clase: 'bg-info-suave text-info' },
  en_riesgos: { texto: 'En Riesgos', clase: 'bg-info-suave text-info' },
  observado: { texto: 'Observado', clase: 'bg-aviso-suave text-aviso' },
  en_comite: { texto: 'En Comité', clase: 'bg-revision-suave text-revision' },
  aprobado: { texto: 'Aprobado', clase: 'bg-exito-suave text-exito' },
  rechazado: { texto: 'Rechazado', clase: 'bg-peligro-suave text-peligro' },
  descartado: { texto: 'Descartado', clase: 'bg-apagado text-tinta-3 line-through' },
};
const ICONO_ESTADO: Record<string, ReactNode> = {
  aprobado: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />,
  rechazado: <XCircle className="h-3.5 w-3.5" aria-hidden />,
  observado: <AlertTriangle className="h-3.5 w-3.5" aria-hidden />,
};
export const textoEstado = (e: string) => ESTADOS[e]?.texto ?? e;
export function EtiquetaEstado({ estado }: { estado: string }) {
  const s = ESTADOS[estado] ?? { texto: estado, clase: 'bg-apagado text-tinta-2' };
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', s.clase)}>
      {ICONO_ESTADO[estado] ?? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {s.texto}
    </span>
  );
}

const FASES: Record<string, { texto: string; punto: string }> = {
  cima: { texto: 'Cima', punto: 'bg-graf-2' },
  transicion: { texto: 'Transición', punto: 'bg-graf-4' },
  valle: { texto: 'Valle', punto: 'bg-graf-3' },
};
export function EtiquetaFase({ fase }: { fase?: string | null }) {
  const f = FASES[fase ?? ''] ?? { texto: fase ?? '—', punto: 'bg-graf-5' };
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-apagado px-2 py-0.5 text-xs text-tinta-2">
      <span className={cx('h-2 w-2 rounded-full', f.punto)} aria-hidden />{f.texto}
    </span>
  );
}

export function Etiqueta({ children, tono = 'neutral' }: { children: ReactNode; tono?: 'neutral' | 'aviso' | 'exito' | 'peligro' | 'info' }) {
  const c = { neutral: 'bg-apagado text-tinta-2', aviso: 'bg-aviso-suave text-aviso', exito: 'bg-exito-suave text-exito',
    peligro: 'bg-peligro-suave text-peligro', info: 'bg-info-suave text-info' }[tono];
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', c)}>{children}</span>;
}

// ---------- Plegable ----------
export function Plegable({ titulo, children, abierto: inicial = false }: { titulo: ReactNode; children: ReactNode; abierto?: boolean }) {
  const [abierto, setAbierto] = useState(inicial);
  const id = useId();
  return (
    <div className="rounded-lg border border-borde bg-superficie shadow-tarjeta">
      <button
        type="button" aria-expanded={abierto} aria-controls={id} onClick={() => setAbierto(!abierto)}
        className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium focus-visible:outline-none focus-visible:shadow-foco"
      >
        {titulo}
        <ChevronDown className={cx('h-4 w-4 text-tinta-3 transition-transform duration-base', abierto && 'rotate-180')} aria-hidden />
      </button>
      {abierto && <div id={id} className="border-t border-borde p-4">{children}</div>}
    </div>
  );
}

// ---------- Tablas ----------
export function Tabla({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('overflow-x-auto rounded-lg border border-borde bg-superficie', className)}>
      <table className="w-full border-collapse text-sm tabular-nums">{children}</table>
    </div>
  );
}
export function Th({ children, derecha, className }: { children?: ReactNode; derecha?: boolean; className?: string }) {
  return (
    <th className={cx('sticky top-0 h-10 whitespace-nowrap border-b border-borde bg-fondo px-3 text-xs font-medium text-tinta-3',
      derecha ? 'text-right' : 'text-left', className)}>{children}</th>
  );
}
export function Td({ children, derecha, className, colSpan }: { children?: ReactNode; derecha?: boolean; className?: string; colSpan?: number }) {
  return <td colSpan={colSpan} className={cx('h-[52px] whitespace-nowrap border-b border-borde px-3', derecha && 'text-right', className)}>{children}</td>;
}
export const claseFila = 'hover:bg-fondo';

/** Valor negativo o fuera de regla: danger con ▼ delante (09). */
export function Negativo({ children }: { children: ReactNode }) {
  return <span className="font-medium text-peligro">▼ {children}</span>;
}

// ---------- Paginado (PLN-PA-077) ----------
export function usePaginado<T>(filas: T[], inicial = 25) {
  const [porPagina, setPorPagina] = useState(inicial);
  const [pagina, setPagina] = useState(0);
  const total = filas.length;
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  useEffect(() => { if (pagina > paginas - 1) setPagina(0); }, [pagina, paginas]);
  const visibles = useMemo(() => filas.slice(pagina * porPagina, (pagina + 1) * porPagina), [filas, pagina, porPagina]);
  return { visibles, pagina, setPagina, porPagina, setPorPagina, total, paginas };
}

export function Paginado({ p }: { p: ReturnType<typeof usePaginado> }) {
  const desde = p.total === 0 ? 0 : p.pagina * p.porPagina + 1;
  const hasta = Math.min(p.total, (p.pagina + 1) * p.porPagina);
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 px-1 py-3 text-xs text-tinta-2">
      <label className="flex items-center gap-2">
        Filas por página
        <select
          value={p.porPagina}
          onChange={(e) => { p.setPorPagina(Number(e.target.value)); p.setPagina(0); }}
          className="h-8 rounded-sm border border-borde-campo bg-superficie px-2 text-xs focus:outline-none focus:shadow-foco"
        >
          {[25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <span className="tabular-nums">{desde}–{hasta} de {p.total}</span>
      <div className="flex gap-1">
        <button type="button" aria-label="Página anterior" disabled={p.pagina === 0} onClick={() => p.setPagina(p.pagina - 1)}
          className="grid h-8 w-8 place-items-center rounded-sm border border-borde-fuerte bg-superficie disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" aria-label="Página siguiente" disabled={p.pagina >= p.paginas - 1} onClick={() => p.setPagina(p.pagina + 1)}
          className="grid h-8 w-8 place-items-center rounded-sm border border-borde-fuerte bg-superficie disabled:opacity-40">
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

// ---------- Modal ----------
export function Modal({ titulo, abierto, onCerrar, children, pie }: {
  titulo: ReactNode; abierto: boolean; onCerrar: () => void; children: ReactNode; pie?: ReactNode;
}) {
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierto, onCerrar]);
  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-velo p-4" onClick={onCerrar}>
      <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-lg bg-superficie shadow-modal" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-borde px-5 py-3">
          <h2 className="text-base font-semibold">{titulo}</h2>
          <button type="button" aria-label="Cerrar" onClick={onCerrar} className="rounded-sm p-1 text-tinta-3 hover:bg-apagado"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-3 px-5 py-4">{children}</div>
        {pie && <div className="flex flex-wrap justify-end gap-2 border-t border-borde px-5 py-3">{pie}</div>}
      </div>
    </div>
  );
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <p className="flex items-center gap-2 py-6 text-sm text-tinta-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />{texto}</p>
  );
}

/** Texto de carga que, si tarda más de 3 s, dice qué está haciendo (09 §Cargando). */
export function useTextoCarga(activo: boolean, corto: string, largo: string) {
  const [lento, setLento] = useState(false);
  useEffect(() => {
    if (!activo) { setLento(false); return; }
    const t = setTimeout(() => setLento(true), 3000);
    return () => clearTimeout(t);
  }, [activo]);
  return lento ? largo : corto;
}

export function PieSimulacion() {
  return (
    <p className="mt-6 border-t border-borde pt-3 text-xs text-tinta-3">
      Simulación con datos sintéticos. TEA, factor y seguro son ilustrativos; no representan condiciones de Caja Trujillo.
    </p>
  );
}
