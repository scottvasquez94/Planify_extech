// Barra superior, stepper de los 7 pasos y panel de resumen (spec-pack/09 §Reglas comunes, PA-073, PA-080).
import { Check, ChevronLeft, ChevronUp, Eye } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, MODO_DEMO } from '@/lib/api/cliente';
import { ORDEN_ESTADO, editable, useCronogramas, useExpediente, useProyecciones, type Estado, type Expediente, type Rol } from '@/lib/datos';
import { factor as fmtFactor, num, solesKpi } from '@/lib/formato';
import { Cargando, ErrorAviso, EtiquetaEstado, cx } from '@/components/ui';
import { useSesion } from './sesion';
import { BotonDescartar } from '@/features/registro/Descartar';

export function BarraSuperior({ centro }: { centro?: ReactNode }) {
  const { rol, cambiarPerfil } = useSesion();
  const navegar = useNavigate();
  const salud = useQuery({ queryKey: ['salud'], queryFn: () => api.salud(), staleTime: 60_000, retry: false });
  const [cambiando, setCambiando] = useState(false);
  return (
    <header className="sticky top-0 z-30 h-topbar border-b border-borde bg-superficie print:hidden">
      <div className="mx-auto flex h-full max-w-contenido items-center gap-3 px-3 md:px-6">
        <Link to="/expedientes" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-primario text-xs font-bold text-superficie">P</span>
          <span className="hidden sm:inline">Planify</span>
        </Link>
        <div className="min-w-0 flex-1">{centro}</div>
        {MODO_DEMO ? (
          <span className="hidden rounded-full bg-primario-suave px-2.5 py-0.5 text-xs font-medium text-primario-suave-texto sm:inline">Modo demo</span>
        ) : salud.data?.status === 'ok' ? (
          <span className="hidden rounded-full bg-exito-suave px-2.5 py-0.5 text-xs font-medium text-exito sm:inline"
            title={salud.data.llm_configurado === false ? 'La IA no está disponible: usa la carga manual' : undefined}>
            Conectado{salud.data.llm_configurado === false ? ' · sin IA' : ''}
          </span>
        ) : salud.isError ? (
          <span className="hidden rounded-full bg-aviso-suave px-2.5 py-0.5 text-xs font-medium text-aviso sm:inline">Sin conexión al cálculo</span>
        ) : null}
        <label className="flex items-center gap-1.5 text-xs text-tinta-2">
          <Eye className="h-4 w-4" aria-hidden />
          <span className="hidden md:inline">Ver como</span>
          <select
            aria-label="Ver como" value={rol} disabled={cambiando}
            onChange={async (e) => {
              setCambiando(true);
              try { await cambiarPerfil(e.target.value as Rol); navegar('/expedientes'); } finally { setCambiando(false); }
            }}
            className="h-9 rounded-md border border-borde-campo bg-superficie px-2 text-sm text-tinta focus:outline-none focus:shadow-foco"
          >
            <option value="asesor">Asesor</option>
            <option value="riesgos">Riesgos</option>
            <option value="comite">Comité</option>
          </select>
        </label>
      </div>
    </header>
  );
}

export function LayoutGeneral() {
  return (
    <div className="min-h-screen">
      <BarraSuperior />
      <main className="mx-auto max-w-contenido px-3 py-6 md:px-6"><Outlet /></main>
    </div>
  );
}

// ---------- Pasos ----------
export const PASOS = [
  { n: 1, ruta: 'registro', nombre: 'Registro', desde: 0, hecho: 1 },
  { n: 2, ruta: 'datos', nombre: 'Datos del negocio', desde: 0, hecho: 1 },
  { n: 3, ruta: 'validacion', nombre: 'Validación', desde: 0, hecho: 1 },
  { n: 4, ruta: 'entrevista', nombre: 'Entrevista', desde: 1, hecho: 2 },
  { n: 5, ruta: 'proyeccion', nombre: 'Proyección', desde: 2, hecho: 3 },
  { n: 6, ruta: 'cronograma', nombre: 'Cronograma', desde: 3, hecho: 4 },
  { n: 7, ruta: 'reporte', nombre: 'Reporte', desde: 4, hecho: 5 },
] as const;

/** Paso que corresponde al estado (al abrir desde la bandeja). */
export function pasoInicial(e: Pick<Expediente, 'estado' | 'voluntad_pago'>, rol: Rol): string {
  if (rol !== 'asesor') return ORDEN_ESTADO[e.estado] >= 4 ? 'reporte' : 'registro';
  switch (e.estado) {
    case 'en_captura': return e.voluntad_pago === 'positiva' ? 'datos' : 'registro';
    case 'validado': return 'entrevista';
    case 'entrevistado': return 'proyeccion';
    case 'proyectado': return 'cronograma';
    case 'descartado': return 'registro';
    default: return 'reporte';
  }
}

function habilitado(estado: Estado, desde: number) {
  if (estado === 'descartado') return desde === 0;
  return ORDEN_ESTADO[estado] >= desde;
}

function Stepper({ e }: { e: Expediente }) {
  const { pathname } = useLocation();
  const orden = ORDEN_ESTADO[e.estado];
  return (
    <nav aria-label="Pasos del expediente" className="border-b border-borde bg-superficie print:hidden">
      <ol className="mx-auto flex max-w-contenido gap-1 overflow-x-auto px-3 py-2 md:px-6">
        {PASOS.map((p) => {
          const activo = pathname.endsWith('/' + p.ruta);
          const hecho = e.estado !== 'descartado' && orden >= p.hecho;
          const ok = habilitado(e.estado, p.desde);
          const circulo = (
            <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold',
              activo ? 'border-2 border-primario text-primario' : hecho ? 'bg-tinta text-superficie' : 'border border-borde-fuerte text-tinta-3')}>
              {hecho && !activo ? <Check className="h-3.5 w-3.5" aria-hidden /> : p.n}
            </span>
          );
          const texto = <span className={cx('whitespace-nowrap', activo ? 'font-medium text-tinta' : 'text-tinta-2', !activo && 'hidden md:inline')}>{p.nombre}</span>;
          return (
            <li key={p.ruta}>
              {ok ? (
                <NavLink to={`/expedientes/${e.id}/${p.ruta}`} aria-current={activo ? 'step' : undefined}
                  className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm hover:bg-fondo md:min-h-9">
                  {circulo}{texto}
                </NavLink>
              ) : (
                <span aria-disabled className="flex min-h-11 cursor-not-allowed items-center gap-2 px-2 text-sm opacity-50 md:min-h-9">{circulo}{texto}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// ---------- Panel de resumen (solo datos guardados o de la API) ----------
function Riel({ e }: { e: Expediente }) {
  const proy = useProyecciones(e.id);
  const crono = useCronogramas(e.id);
  // En pantallas angostas el resumen empieza cerrado para que el contenido del paso quede a la vista
  const [abierto, setAbierto] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const ultimaProy = proy.data?.[0]?.salida;
  const ultimo = crono.data?.[0];
  const cuotas = (ultimo?.salida.cronograma_adaptado ?? []).map((c) => num(c.cuota)).filter((x): x is number => x !== null);
  const fila = (k: string, v: ReactNode) => (
    <div className="flex items-baseline justify-between gap-3 border-b border-borde py-2 last:border-0">
      <dt className="text-xs text-tinta-2">{k}</dt><dd className="text-right text-sm font-medium tabular-nums">{v}</dd>
    </div>
  );
  return (
    <aside className="lg:sticky lg:top-[72px] lg:w-riel lg:shrink-0 lg:self-start print:hidden">
      <div className="rounded-lg border border-borde bg-superficie shadow-tarjeta">
        <button type="button" onClick={() => setAbierto(!abierto)} aria-expanded={abierto}
          className="flex w-full items-center justify-between px-4 py-3 text-left lg:cursor-default">
          <span><span className="block text-seccion uppercase text-tinta-3">Resumen</span><span className="font-mono text-sm">{e.codigo}</span></span>
          <ChevronUp className={cx('h-4 w-4 text-tinta-3 lg:hidden', !abierto && 'rotate-180')} aria-hidden />
        </button>
        <dl className={cx('border-t border-borde px-4 pb-2', !abierto && 'hidden lg:block')}>
          {fila('Actividad', e.actividad ?? '—')}
          {fila('Estado', <EtiquetaEstado estado={e.estado} />)}
          {fila('Monto', e.monto_propuesto ? <>{solesKpi(e.monto_propuesto)} <span className="text-xs font-normal text-tinta-3">(pidió {solesKpi(e.monto)})</span></> : solesKpi(e.monto))}
          {fila('Plazo', e.plazo_propuesto ? <>{e.plazo_propuesto} meses <span className="text-xs font-normal text-tinta-3">(pidió {e.plazo_meses})</span></> : `${e.plazo_meses} meses`)}
          {fila('Factor', e.factor_capacidad != null ? `${fmtFactor(e.factor_capacidad)}${e.factor_version ? ` · ${e.factor_version}` : ''}` : '—')}
          {fila('Cuota límite', solesKpi(ultimaProy?.cuota_limite_base))}
          {fila('Cuota adaptada más alta', cuotas.length ? solesKpi(Math.max(...cuotas)) : '—')}
          {fila('Avance', `${PASOS.filter((p) => e.estado !== 'descartado' && ORDEN_ESTADO[e.estado] >= p.hecho).length} de 7 pasos`)}
        </dl>
      </div>
    </aside>
  );
}

export function LayoutExpediente() {
  const { id = '' } = useParams();
  const exp = useExpediente(id);
  const { rol } = useSesion();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]); // scrollTo devuelve una promesa en Chromium: no debe ser la limpieza
  const centro = exp.data && (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <Link to="/expedientes" className="flex items-center gap-1 text-tinta-2 hover:text-tinta">
        <ChevronLeft className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">Bandeja</span>
      </Link>
      <span className="truncate font-mono text-xs text-tinta-2 sm:text-sm">{exp.data.codigo}</span>
    </div>
  );
  return (
    <div className="min-h-screen">
      <BarraSuperior centro={centro} />
      {exp.isLoading && <div className="p-6"><Cargando /></div>}
      {exp.error && <div className="p-6"><ErrorAviso error={exp.error} /></div>}
      {exp.data && (
        <>
          <Stepper e={exp.data} />
          <div className="mx-auto flex max-w-contenido flex-col gap-4 px-3 py-4 md:px-6 md:py-6 lg:flex-row-reverse lg:items-start">
            <Riel e={exp.data} />
            <main className="min-w-0 flex-1 space-y-4">
              <Outlet context={exp.data} />
              {rol === 'asesor' && editable(exp.data.estado) && !pathname.endsWith('/reporte') && (
                <div className="flex justify-end print:hidden"><BotonDescartar e={exp.data} /></div>
              )}
            </main>
          </div>
        </>
      )}
    </div>
  );
}

/** Encabezado de cada pantalla: título + una línea de para qué sirve (09). */
export function Encabezado({ titulo, linea, accion }: { titulo: ReactNode; linea: ReactNode; accion?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{titulo}</h1>
        <p className="mt-1 text-sm text-tinta-2">{linea}</p>
      </div>
      {accion}
    </div>
  );
}
