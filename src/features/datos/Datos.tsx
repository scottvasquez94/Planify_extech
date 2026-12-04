// P-004 · Datos del negocio (HU-003, HU-004, HU-005). No llama a la API: el archivo solo va a Supabase.
import { Download, FileSpreadsheet, PencilLine, Upload, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { rpc, supabase } from '@/lib/supabase';
import { useMeses, useRefrescar, type Expediente, type MesImportado } from '@/lib/datos';
import { mes as fmtMes, soles } from '@/lib/formato';
import { Encabezado } from '@/app/Layout';
import { useSesion } from '@/app/sesion';
import { Aviso, Boton, Cargando, Entrada, ErrorAviso, Etiqueta, Tabla, Td, Th, Tarjeta, claseFila, cx } from '@/components/ui';
import { leerArchivo, MAX_BYTES, tipoArchivo, type FilaLeida, type Rechazo } from './leerArchivo';
import { CASOS_DEMO } from '@/demo/casos';

export const ALERTAS: Record<string, string> = { no_cuadra: 'No cuadra', estimado: 'Dato estimado', fuera_de_periodo: 'Fuera del periodo' };

export function EtiquetaMes({ m }: { m: MesImportado }) {
  if (m.estado === 'excluido') return <Etiqueta>Excluido</Etiqueta>;
  if (m.estado === 'pendiente') return <Etiqueta tono="aviso">{ALERTAS[m.alerta ?? ''] ?? 'Pendiente'}</Etiqueta>;
  if (m.validado_por && m.valores_archivo && Number(m.valores_archivo.ventas) !== Number(m.ventas)) return <Etiqueta tono="info">Corregido</Etiqueta>;
  if (m.alerta) return <Etiqueta tono="exito">Validado por asesor</Etiqueta>;
  return <Etiqueta tono="exito">{m.origen === 'manual' ? 'Manual' : 'Validado'}</Etiqueta>;
}

export function TablaMeses({ meses }: { meses: MesImportado[] }) {
  return (
    <Tabla>
      <thead><tr><Th>Mes</Th><Th derecha>Ventas</Th><Th derecha>Costo de ventas</Th><Th derecha>Gastos del negocio</Th>
        <Th derecha>Utilidad (archivo)</Th><Th derecha>Saldo disponible</Th><Th>Fuente</Th><Th>Estado</Th></tr></thead>
      <tbody>
        {meses.map((m) => (
          <tr key={m.id} className={cx(claseFila, m.estado === 'pendiente' && 'bg-aviso-suave')}>
            <Td>{fmtMes(m.mes)}</Td><Td derecha>{soles(m.ventas)}</Td><Td derecha>{soles(m.costo_ventas)}</Td>
            <Td derecha>{soles(m.gastos_negocio)}</Td><Td derecha>{soles(m.un_archivo)}</Td><Td derecha>{soles(m.saldo_disponible)}</Td>
            <Td className="max-w-[220px] truncate text-tinta-2">{m.fuente ?? (m.origen === 'manual' ? 'Carga manual' : '—')}</Td>
            <Td><EtiquetaMes m={m} /></Td>
          </tr>
        ))}
      </tbody>
    </Tabla>
  );
}

function CargaManual({ e, alTerminar }: { e: Expediente; alTerminar: () => void }) {
  const meses = useMemo(() => {
    const desde = e.periodo_desde ?? '2026-01';
    const anio = Number(desde.slice(0, 4));
    return Array.from({ length: 12 }, (_, i) => `${anio}-${String(i + 1).padStart(2, '0')}`);
  }, [e.periodo_desde]);
  type FilaManual = { ventas: string; costo: string; gastos: string; un: string; saldo: string; fuente: string };
  const [filas, setFilas] = useState<Record<string, FilaManual>>(() =>
    Object.fromEntries(meses.map((m) => [m, { ventas: '', costo: '', gastos: '', un: '', saldo: '', fuente: '' }])));
  const [error, setError] = useState<unknown>(null);
  const [guardando, setGuardando] = useState(false);
  const refrescar = useRefrescar(e.id);
  const cambiar = (m: string, k: keyof FilaManual, v: string) => setFilas((f) => ({ ...f, [m]: { ...f[m], [k]: v } }));
  const llenas = meses.filter((m) => filas[m].ventas !== '' && filas[m].costo !== '' && filas[m].gastos !== '');

  const guardar = async () => {
    setGuardando(true); setError(null);
    try {
      const p_filas = llenas.map((m) => ({
        mes: m, ventas: Number(filas[m].ventas), costo_ventas: Number(filas[m].costo), gastos_negocio: Number(filas[m].gastos),
        un_archivo: filas[m].un === '' ? null : Number(filas[m].un), saldo_disponible: filas[m].saldo === '' ? null : Number(filas[m].saldo),
        fuente: filas[m].fuente || 'Carga manual del asesor',
      }));
      await rpc('rpc_importar_meses', { p_expediente: e.id, p_archivo_id: null, p_filas });
      refrescar(); alTerminar();
    } catch (err) { setError(err); } finally { setGuardando(false); }
  };
  const celda = (m: string, k: keyof FilaManual, tipo = 'number') => (
    <Entrada aria-label={`${k} ${m}`} type={tipo} min={0} value={filas[m][k]} onChange={(x) => cambiar(m, k, x.target.value)} className="h-9 min-w-[110px] text-right md:h-8" />
  );
  return (
    <Tarjeta titulo="Carga manual" accion={<Boton chico variante="fantasma" icono={<X className="h-4 w-4" />} onClick={alTerminar}>Cerrar</Boton>}>
      <p className="mb-3 text-sm text-tinta-2">Una fila por mes del periodo evaluado. Quedan validados por ti, salvo los que no cuadren.</p>
      <Tabla>
        <thead><tr><Th>Mes</Th><Th derecha>Ventas</Th><Th derecha>Costo de ventas</Th><Th derecha>Gastos del negocio</Th><Th derecha>Utilidad neta</Th><Th derecha>Saldo disponible</Th><Th>Fuente</Th></tr></thead>
        <tbody>
          {meses.map((m) => (
            <tr key={m}>
              <Td>{fmtMes(m)}</Td><Td>{celda(m, 'ventas')}</Td><Td>{celda(m, 'costo')}</Td><Td>{celda(m, 'gastos')}</Td>
              <Td>{celda(m, 'un')}</Td><Td>{celda(m, 'saldo')}</Td><Td>{celda(m, 'fuente', 'text')}</Td>
            </tr>
          ))}
        </tbody>
      </Tabla>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <ErrorAviso error={error} />
        <Boton variante="primario" disabled={llenas.length === 0} cargando={guardando} textoCargando="Guardando…" onClick={guardar}>
          Guardar {llenas.length} meses
        </Boton>
      </div>
    </Tarjeta>
  );
}

export function Datos() {
  const e = useOutletContext<Expediente>();
  const caso = CASOS_DEMO.find((c) => c.clave === e.caso_demo);
  const { rol } = useSesion();
  const meses = useMeses(e.id);
  const refrescar = useRefrescar(e.id);
  const puede = rol === 'asesor' && e.estado === 'en_captura';
  const entrada = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [lectura, setLectura] = useState<{ filas: FilaLeida[]; rechazos: Rechazo[] } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [importando, setImportando] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);

  const elegir = async (f: File | undefined) => {
    setError(null); setResultado(null); setLectura(null); setArchivo(null);
    if (!f) return;
    if (!tipoArchivo(f)) { setError(new Error('Solo se aceptan archivos .xlsx o .csv')); return; }
    if (f.size > MAX_BYTES) { setError(new Error('El archivo supera 5 MB')); return; }
    try {
      setLectura(await leerArchivo(f)); setArchivo(f);
    } catch (err) { setError(err); }
  };
  const quitar = () => { setArchivo(null); setLectura(null); if (entrada.current) entrada.current.value = ''; };

  const importar = async () => {
    if (!archivo || !lectura) return;
    setImportando(true); setError(null);
    try {
      const mime = tipoArchivo(archivo)!;
      const ruta = `${e.id}/${crypto.randomUUID()}.${mime === 'text/csv' ? 'csv' : 'xlsx'}`;
      const sub = await supabase.storage.from('archivos').upload(ruta, archivo, { contentType: mime, upsert: false });
      if (sub.error) throw new Error(`No se pudo guardar el archivo: ${sub.error.message}`);
      const reg = await rpc<{ resultado: 1; mensaje: string; id: string }>('rpc_registrar_archivo', {
        p_expediente: e.id, p_nombre: archivo.name, p_ruta: ruta, p_mime: mime,
        p_filas_leidas: lectura.filas.length + lectura.rechazos.length, p_filas_rechazadas: lectura.rechazos.length, p_errores: lectura.rechazos,
      });
      const r = await rpc('rpc_importar_meses', {
        p_expediente: e.id, p_archivo_id: reg.id,
        p_filas: lectura.filas.map(({ fila: _f, ...resto }) => resto),
      });
      setResultado(r.mensaje); quitar(); refrescar();
    } catch (err) { setError(err); } finally { setImportando(false); }
  };

  const pendientes = (meses.data ?? []).filter((m) => m.estado === 'pendiente').length;

  return (
    <div className="space-y-4">
      <Encabezado
        titulo="Datos del negocio"
        linea="Sube el Excel mensual del negocio (o llénalo a mano). Planify revisa el cuadre de cada mes y marca lo que debes revisar."
        accion={<a href="/plantillas/plantilla-datos-negocio.xlsx" download><Boton chico icono={<Download className="h-4 w-4" aria-hidden />}>Descargar plantilla</Boton></a>}
      />
      {!puede && <Aviso tipo="info">Solo lectura: los datos se cargan como Asesor y en captura.</Aviso>}

      {puede && !manual && (
        <Tarjeta>
          <div
            onDragOver={(x) => { x.preventDefault(); setArrastrando(true); }} onDragLeave={() => setArrastrando(false)}
            onDrop={(x) => { x.preventDefault(); setArrastrando(false); elegir(x.dataTransfer.files[0]); }}
            className={cx('flex flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-center',
              arrastrando ? 'border-primario bg-primario-suave' : 'border-borde-fuerte bg-fondo')}
          >
            <FileSpreadsheet className="h-6 w-6 text-tinta-3" aria-hidden />
            <p className="text-sm">Arrastra el archivo aquí o</p>
            <Boton icono={<Upload className="h-4 w-4" aria-hidden />} onClick={() => entrada.current?.click()}>Elegir archivo</Boton>
            <p className="text-xs text-tinta-3">.xlsx o .csv, hasta 5 MB, con el formato de la plantilla. {caso && <>¿Usas el caso de prueba? <a className="underline" href={caso.excel} download>Descarga el Excel de «{caso.nombre}»</a>.</>}</p>
            <input ref={entrada} type="file" accept=".xlsx,.csv" className="hidden" aria-label="Archivo de datos del negocio" onChange={(x) => elegir(x.target.files?.[0])} />
          </div>
          <div className="mt-3 flex justify-end">
            <Boton variante="fantasma" icono={<PencilLine className="h-4 w-4" aria-hidden />} onClick={() => setManual(true)}>Cargar manualmente</Boton>
          </div>
        </Tarjeta>
      )}
      {puede && manual && <CargaManual e={e} alTerminar={() => setManual(false)} />}

      <ErrorAviso error={error} />
      {!!error && puede && !manual && <Boton variante="fantasma" onClick={() => setManual(true)}>Cargar manualmente</Boton>}

      {lectura && archivo && (
        <Tarjeta titulo={`Vista previa · ${archivo.name}`}
          accion={<div className="flex gap-2">
            <Boton chico variante="fantasma" icono={<X className="h-4 w-4" aria-hidden />} onClick={quitar}>Quitar archivo</Boton>
          </div>}>
          <Tabla>
            <thead><tr><Th>Mes</Th><Th derecha>Ventas</Th><Th derecha>Costo de ventas</Th><Th derecha>Gastos del negocio</Th><Th derecha>Utilidad neta operativa</Th><Th derecha>Saldo disponible</Th><Th>Fuente del dato</Th><Th>Observación</Th></tr></thead>
            <tbody>
              {lectura.filas.map((f) => (
                <tr key={f.mes} className={claseFila}>
                  <Td>{f.mes}</Td><Td derecha>{soles(f.ventas)}</Td><Td derecha>{soles(f.costo_ventas)}</Td><Td derecha>{soles(f.gastos_negocio)}</Td>
                  <Td derecha>{soles(f.un_archivo)}</Td><Td derecha>{soles(f.saldo_disponible)}</Td>
                  <Td className="max-w-[200px] truncate">{f.fuente}</Td><Td className="max-w-[200px] truncate text-tinta-2">{f.observacion}</Td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          {lectura.rechazos.length > 0 && (
            <Aviso tipo="aviso" titulo={`${lectura.rechazos.length} filas rechazadas (no se importan)`} className="mt-3">
              <ul className="list-disc pl-4">{lectura.rechazos.map((r) => <li key={r.fila}>Fila {r.fila}: {r.motivo}</li>)}</ul>
            </Aviso>
          )}
          <div className="mt-3 flex justify-end">
            <Boton variante="primario" disabled={lectura.filas.length === 0} cargando={importando} textoCargando="Importando…" onClick={importar}>
              Importar {lectura.filas.length} meses
            </Boton>
          </div>
        </Tarjeta>
      )}

      {resultado && <Aviso tipo={pendientes ? 'aviso' : 'exito'}>{resultado}</Aviso>}
      {meses.isLoading && <Cargando />}
      {meses.data && meses.data.length > 0 && (
        <Tarjeta titulo="Meses guardados" accion={pendientes > 0 && <Link to={`/expedientes/${e.id}/validacion`}><Boton variante="primario" chico>Revisar {pendientes} pendientes →</Boton></Link>}>
          <TablaMeses meses={meses.data} />
          <p className="mt-2 text-xs text-tinta-3">Saldo disponible es informativo: se guarda tal cual y no se usa para calcular nada.</p>
        </Tarjeta>
      )}
    </div>
  );
}
