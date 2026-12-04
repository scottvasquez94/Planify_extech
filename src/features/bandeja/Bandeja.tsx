// P-002 · Bandeja de expedientes (HU-001). Se trae completa y se filtra y pagina en el navegador (PA-077).
import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useExpedientes, type Estado } from '@/lib/datos';
import { fechaHora, solesKpi } from '@/lib/formato';
import { Encabezado, pasoInicial } from '@/app/Layout';
import { useSesion } from '@/app/sesion';
import { BotonRecordatorios } from './Recordatorios';
import { Boton, Cargando, Entrada, ErrorAviso, EtiquetaEstado, Paginado, Tabla, Td, Th, claseFila, cx, textoEstado, usePaginado } from '@/components/ui';

/** Lo que ve cada perfil (07 §4.3). */
const DEL_PERFIL: Record<string, Estado[] | null> = {
  asesor: null,
  riesgos: ['en_riesgos', 'en_comite', 'aprobado', 'rechazado', 'observado'],
  comite: ['en_comite', 'aprobado', 'rechazado'],
};
const LINEA: Record<string, string> = {
  asesor: 'Tus expedientes. Ábrelos para seguir en el paso que corresponde a su estado.',
  riesgos: 'Expedientes enviados a revisión de Riesgos y los que ya revisaste.',
  comite: 'Expedientes con la conformidad de Riesgos y los ya decididos.',
};

export function Bandeja() {
  const { rol } = useSesion();
  const q = useExpedientes();
  const navegar = useNavigate();
  const [filtro, setFiltro] = useState<string>('activos');
  const [buscar, setBuscar] = useState('');

  const delPerfil = useMemo(() => {
    const permitidos = DEL_PERFIL[rol];
    return (q.data ?? []).filter((e) => !permitidos || permitidos.includes(e.estado));
  }, [q.data, rol]);
  const estados = useMemo(() => [...new Set(delPerfil.map((e) => e.estado))], [delPerfil]);
  const filas = useMemo(() => {
    const t = buscar.trim().toLowerCase();
    return delPerfil.filter((e) =>
      (filtro === 'todos' || (filtro === 'activos' ? e.estado !== 'descartado' : e.estado === filtro)) &&
      (!t || e.codigo.toLowerCase().includes(t) || (e.negocio_nombre ?? '').toLowerCase().includes(t) || (e.actividad ?? '').toLowerCase().includes(t)));
  }, [delPerfil, filtro, buscar]);
  const pag = usePaginado(filas);

  const chip = (valor: string, texto: string) => (
    <button key={valor} type="button" onClick={() => setFiltro(valor)} aria-pressed={filtro === valor}
      className={cx('h-9 rounded-full border px-3 text-xs font-medium md:h-7',
        filtro === valor ? 'border-primario bg-primario-suave text-primario-suave-texto' : 'border-borde-fuerte bg-superficie text-tinta-2 hover:text-tinta')}>
      {texto}
    </button>
  );

  return (
    <div className="space-y-4">
      <Encabezado
        titulo="Expedientes"
        linea={LINEA[rol]}
        accion={rol === 'asesor' && (
          <div className="flex flex-wrap gap-2">
            <BotonRecordatorios expedientes={q.data ?? []} />
            <Link to="/expedientes/nuevo"><Boton variante="primario" icono={<Plus className="h-4 w-4" aria-hidden />}>Nuevo expediente</Boton></Link>
          </div>
        )}
      />
      <div className="flex flex-wrap items-center gap-2">
        {chip('activos', 'Activos')}
        {chip('todos', 'Todos')}
        {estados.filter((e) => e !== 'descartado').map((e) => chip(e, textoEstado(e)))}
        {rol === 'asesor' && chip('descartado', 'Descartados')}
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tinta-3" aria-hidden />
          <Entrada aria-label="Buscar por código o negocio" placeholder="Buscar por código o negocio" value={buscar}
            onChange={(e) => setBuscar(e.target.value)} className="pl-9" />
        </div>
      </div>
      {q.isLoading && <Cargando />}
      <ErrorAviso error={q.error} />
      {q.data && filas.length === 0 && (
        <p className="rounded-lg border border-borde bg-superficie p-8 text-center text-sm text-tinta-2">
          {rol === 'asesor' ? 'Crea tu primer expediente' : 'No tienes expedientes en revisión'}
        </p>
      )}
      {filas.length > 0 && (
        <div>
          <Tabla>
            <thead>
              <tr><Th>Código</Th><Th>Negocio</Th><Th>Actividad</Th><Th derecha>Monto</Th><Th derecha>Plazo</Th><Th>Estado</Th><Th>Actualizado</Th></tr>
            </thead>
            <tbody>
              {pag.visibles.map((e) => (
                <tr key={e.id} className={cx(claseFila, 'cursor-pointer')} tabIndex={0}
                  onClick={() => navegar(`/expedientes/${e.id}/${pasoInicial(e, rol)}`)}
                  onKeyDown={(k) => k.key === 'Enter' && navegar(`/expedientes/${e.id}/${pasoInicial(e, rol)}`)}>
                  <Td className="font-mono text-xs">{e.codigo}</Td>
                  <Td>{e.negocio_nombre ?? '—'}</Td>
                  <Td className="text-tinta-2">{e.actividad ?? '—'}</Td>
                  <Td derecha>{solesKpi(e.monto_propuesto ?? e.monto)}</Td>
                  <Td derecha>{e.plazo_propuesto ?? e.plazo_meses} m</Td>
                  <Td><EtiquetaEstado estado={e.estado} /></Td>
                  <Td className="text-tinta-2">{fechaHora(e.actualizado_en)}</Td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          <Paginado p={pag} />
        </div>
      )}
    </div>
  );
}
