// P-005 · Validación (HU-006, HU-017). El asesor confirma, corrige o excluye cada mes pendiente.
// La diferencia del cuadre la da la BD (un_calculada); la web solo la muestra.
import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { rpc } from '@/lib/supabase';
import { editable, useMeses, useRefrescar, type Expediente, type MesImportado } from '@/lib/datos';
import { mes as fmtMes, soles } from '@/lib/formato';
import { Encabezado } from '@/app/Layout';
import { useSesion } from '@/app/sesion';
import { Aviso, Boton, Campo, Cargando, Entrada, ErrorAviso, Etiqueta, Plegable, Tarjeta } from '@/components/ui';
import { ALERTAS, EtiquetaMes, TablaMeses } from '@/features/datos/Datos';

function motivo(m: MesImportado): string {
  if (m.alerta === 'no_cuadra') return `No cuadra: ventas − costo − gastos = ${soles(m.un_calculada)} y el archivo dice ${soles(m.un_archivo)}`;
  if (m.alerta === 'estimado') return `${m.fuente ?? 'Dato estimado'}: confírmalo`;
  if (m.alerta === 'fuera_de_periodo') return 'Fuera del periodo evaluado: sugerencia, excluir';
  return '';
}

function TarjetaMes({ m, e, modo }: { m: MesImportado; e: Expediente; modo: 'pendiente' | 'corregir' }) {
  const [ventas, setVentas] = useState(String(m.ventas));
  const [costo, setCosto] = useState(String(m.costo_ventas));
  const [gastos, setGastos] = useState(String(m.gastos_negocio));
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const refrescar = useRefrescar(e.id);
  const cambio = Number(ventas) !== Number(m.ventas) || Number(costo) !== Number(m.costo_ventas) || Number(gastos) !== Number(m.gastos_negocio);

  const accion = async (a: 'confirmar' | 'corregir' | 'excluir') => {
    setOcupado(a); setError(null);
    try {
      const r = await rpc<{ resultado: 1; mensaje: string; retrocedido: boolean }>('rpc_validar_mes', {
        p_mes_id: m.id, p_accion: a,
        ...(a === 'corregir' ? { p_ventas: Number(ventas), p_costo_ventas: Number(costo), p_gastos_negocio: Number(gastos) } : {}),
      });
      if (r.retrocedido) setAviso('Datos cambiados: vuelve a proyectar');
      refrescar();
    } catch (err) { setError(err); } finally { setOcupado(null); }
  };

  return (
    <Tarjeta titulo={fmtMes(m.mes)} accion={modo === 'pendiente' ? <Etiqueta tono="aviso">{ALERTAS[m.alerta ?? ''] ?? 'Pendiente'}</Etiqueta> : <EtiquetaMes m={m} />}>
      {modo === 'pendiente' && <p className="text-sm">{motivo(m)}</p>}
      {(m.fuente || m.observacion) && (
        <p className="mt-1 text-xs text-tinta-2">Fuente: {m.fuente ?? '—'}{m.observacion ? ` · Observación: ${m.observacion}` : ''}</p>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Campo etiqueta="Ventas (S/)" htmlFor={`v-${m.id}`}><Entrada id={`v-${m.id}`} type="number" min={0} value={ventas} onChange={(x) => setVentas(x.target.value)} /></Campo>
        <Campo etiqueta="Costo de ventas (S/)" htmlFor={`c-${m.id}`}><Entrada id={`c-${m.id}`} type="number" min={0} value={costo} onChange={(x) => setCosto(x.target.value)} /></Campo>
        <Campo etiqueta="Gastos del negocio (S/)" htmlFor={`g-${m.id}`}><Entrada id={`g-${m.id}`} type="number" min={0} value={gastos} onChange={(x) => setGastos(x.target.value)} /></Campo>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Boton variante="peligro" cargando={ocupado === 'excluir'} onClick={() => accion('excluir')}>Excluir</Boton>
        {cambio && <Boton cargando={ocupado === 'corregir'} textoCargando="Guardando…" onClick={() => accion('corregir')}>Guardar corrección</Boton>}
        {modo === 'pendiente' && !cambio && <Boton cargando={ocupado === 'confirmar'} onClick={() => accion('confirmar')}>Confirmar</Boton>}
      </div>
      <div className="mt-2 space-y-2"><ErrorAviso error={error} />{aviso && <Aviso tipo="aviso">{aviso}</Aviso>}</div>
    </Tarjeta>
  );
}

export function Validacion() {
  const e = useOutletContext<Expediente>();
  const { rol } = useSesion();
  const meses = useMeses(e.id);
  const refrescar = useRefrescar(e.id);
  const navegar = useNavigate();
  const [error, setError] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);
  const todos = meses.data ?? [];
  const pendientes = todos.filter((m) => m.estado === 'pendiente');
  const resueltos = todos.filter((m) => m.estado !== 'pendiente' && m.alerta);
  const limpios = todos.filter((m) => m.estado === 'validado' && !m.alerta);
  const asesor = rol === 'asesor';
  const enCaptura = e.estado === 'en_captura';
  const puedeCorregir = asesor && editable(e.estado) && !enCaptura;

  const continuar = async () => {
    setEnviando(true); setError(null);
    try {
      await rpc('rpc_avanzar_estado', { p_expediente: e.id, p_nuevo: 'validado' });
      refrescar(); navegar(`/expedientes/${e.id}/entrevista`);
    } catch (err) { setError(err); } finally { setEnviando(false); }
  };

  return (
    <div className="space-y-4">
      <Encabezado titulo="Validación" linea="Revisa solo los meses que Planify marcó para revisar: confirma, corrige o excluye. Sin pendientes, la proyección puede usar los datos." />
      {meses.isLoading && <Cargando />}
      {meses.data && todos.length === 0 && (
        <Aviso tipo="info">Todavía no hay meses. <Link className="underline" to={`/expedientes/${e.id}/datos`}>Carga los datos del negocio</Link>.</Aviso>
      )}
      {todos.length > 0 && (pendientes.length > 0
        ? <Aviso tipo="aviso">Quedan {pendientes.length} meses por revisar</Aviso>
        : <Aviso tipo="exito">Datos validados</Aviso>)}
      {enCaptura && e.voluntad_pago !== 'positiva' && (
        <Aviso tipo="aviso">Para continuar, la voluntad de pago debe ser Positiva. <Link className="underline" to={`/expedientes/${e.id}/registro`}>Ir al registro</Link>.</Aviso>
      )}

      {asesor && enCaptura && pendientes.map((m) => <TarjetaMes key={m.id} m={m} e={e} modo="pendiente" />)}
      {resueltos.length > 0 && (
        <div className="flex flex-wrap gap-2 text-sm">
          {resueltos.map((m) => <span key={m.id} className="flex items-center gap-1.5">{fmtMes(m.mes)} <EtiquetaMes m={m} /></span>)}
        </div>
      )}
      {limpios.length > 0 && <p className="text-sm text-tinta-2">Los demás {limpios.length} meses cuadran y quedan validados.</p>}

      {todos.length > 0 && (
        <Plegable titulo={puedeCorregir ? 'Ver o corregir los meses' : 'Ver todos los meses'}>
          {puedeCorregir ? (
            <div className="space-y-3">
              <Aviso tipo="info">Si corriges o excluyes un mes, el expediente vuelve a Validado y hay que volver a proyectar. La proyección y el cronograma anteriores quedan como versiones.</Aviso>
              {todos.filter((m) => m.estado === 'validado').map((m) => <TarjetaMes key={m.id} m={m} e={e} modo="corregir" />)}
            </div>
          ) : <TablaMeses meses={todos} />}
        </Plegable>
      )}

      <ErrorAviso error={error} />
      {asesor && enCaptura && (
        <div className="flex justify-end">
          <Boton variante="primario" disabled={pendientes.length > 0 || todos.length === 0 || e.voluntad_pago !== 'positiva'}
            cargando={enviando} textoCargando="Validando…" onClick={continuar}>Continuar</Boton>
        </div>
      )}
    </div>
  );
}
