// Demo de recordatorios de pago por WhatsApp (pedido de Scott, 2026-12-04; fuera del MVP de 02, solo para mostrar
// la siguiente fase). En producción correría solo cada día; aquí el asesor lo dispara con un botón.
// El mensaje lleva el primer nombre del cliente (dato sintético de la demo) y la próxima cuota del último cronograma
// guardado: monto y fecha tal cual los devolvió la API (la web solo elige la fila, no calcula). Nunca DNI ni RUC.
// Los números de destino los fija el servidor (WHATSAPP_NUMEROS_DEMO): el navegador nunca envía un número.
import { BellRing } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api/cliente';
import { supabase } from '@/lib/supabase';
import { ORDEN_ESTADO, type Expediente } from '@/lib/datos';
import { fecha, num, soles } from '@/lib/formato';
import { Aviso, Boton, ErrorAviso, EtiquetaEstado, Modal } from '@/components/ui';

const MAX_RECORDATORIOS = 5; // el servicio tiene cupo anti-baneo por hora

/** Créditos con cronograma listo (en la demo hacen de "créditos vigentes"), aprobados primero. */
export function conCronograma(lista: Expediente[]): Expediente[] {
  return lista
    .filter((e) => ORDEN_ESTADO[e.estado] >= 4 && e.estado !== 'rechazado')
    .sort((a, b) => ORDEN_ESTADO[b.estado] - ORDEN_ESTADO[a.estado])
    .slice(0, MAX_RECORDATORIOS);
}

export type ProximaCuota = { monto: unknown; fecha: string };

/** Primera cuota con pago desde hoy, del último cronograma guardado de cada expediente (valores de la API). */
function useProximasCuotas(ids: string[], activo: boolean) {
  return useQuery({
    queryKey: ['proximas-cuotas', ids],
    enabled: activo && ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('cronogramas').select('expediente_id, version, salida')
        .in('expediente_id', ids).order('version', { ascending: false });
      if (error) throw error;
      const hoy = new Date().toISOString().slice(0, 10);
      const mapa: Record<string, ProximaCuota> = {};
      for (const c of data ?? []) {
        if (mapa[c.expediente_id]) continue; // ya tomamos la última versión
        const filas = ((c.salida as { cronograma_adaptado?: { fecha?: string; cuota?: unknown }[] })?.cronograma_adaptado ?? []);
        const prox = filas.find((f) => typeof f.fecha === 'string' && f.fecha.slice(0, 10) >= hoy && (num(f.cuota) ?? 0) > 0);
        if (prox?.fecha) mapa[c.expediente_id] = { monto: prox.cuota, fecha: prox.fecha };
      }
      return mapa;
    },
  });
}

/** Primer nombre del cliente; los nombres genéricos de la demo ("Cliente sintético…") no se usan. */
function primerNombre(e: Expediente): string | null {
  const n = (e.cliente_nombres ?? '').trim().split(/\s+/)[0] ?? '';
  return n && !/^cliente$/i.test(n) ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : null;
}

export function textoRecordatorio(e: Expediente, cuota?: ProximaCuota): string {
  const nombre = primerNombre(e);
  return [
    `👋 ¡Hola${nombre ? ` ${nombre}` : ''}! Esperamos que estés teniendo un excelente día. 😊`,
    '',
    '📅 Te escribimos para recordarte amablemente que tienes una cuota próxima a vencer.',
    '',
    '💳 Detalle del pago:',
    '• Concepto: Cuota mensual de crédito',
    ...(cuota ? [`• Monto: ${soles(cuota.monto)}`, `• Fecha de vencimiento: ${fecha(cuota.fecha)}`] : []),
    '',
    '📲 Puedes realizar tu pago por nuestros canales digitales o en cualquiera de nuestras agencias.',
    '',
    'Si ya realizaste el pago, por favor haz caso omiso a este mensaje. ✅ ¡Muchas gracias por tu puntualidad! 🙌',
    '',
    '_Planify · mensaje de prueba_',
  ].join('\n');
}
type Resultado = { codigo: string; ok: boolean; detalle?: string };

export function BotonRecordatorios({ expedientes }: { expedientes: Expediente[] }) {
  const [abierto, setAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const lista = conCronograma(expedientes);
  const cuotas = useProximasCuotas(lista.map((e) => e.id), abierto);

  async function enviar() {
    setEnviando(true); setError(null); setResultados(null);
    const res: Resultado[] = [];
    try {
      for (const e of lista) {
        try {
          const r = await api.recordatorio(textoRecordatorio(e, cuotas.data?.[e.id]));
          res.push({ codigo: e.codigo, ok: r.status === 'success', detalle: r.status === 'success' ? undefined : `${r.sent} de ${r.total} enviados` });
        } catch (err) {
          res.push({ codigo: e.codigo, ok: false, detalle: err instanceof Error ? err.message : 'No se pudo enviar' });
        }
        setResultados([...res]);
      }
    } catch (err) {
      setError(err);
    } finally {
      setEnviando(false);
    }
  }

  const cerrar = () => { if (!enviando) { setAbierto(false); setResultados(null); setError(null); } };

  return (
    <>
      <Boton icono={<BellRing className="h-4 w-4" aria-hidden />} onClick={() => setAbierto(true)}>Recordatorios de pago</Boton>
      <Modal titulo="Recordatorios de pago" abierto={abierto} onCerrar={cerrar}
        pie={
          <div className="flex justify-end gap-2">
            <Boton onClick={cerrar} disabled={enviando}>Cerrar</Boton>
            <Boton variante="primario" onClick={enviar} cargando={enviando} textoCargando="Enviando…" disabled={lista.length === 0 || !!resultados || cuotas.isLoading}>
              Enviar ahora
            </Boton>
          </div>
        }>
        <div className="space-y-3 text-sm">
          <p className="text-tinta-2">
            Cada día, Planify avisa por WhatsApp a los clientes cuya cuota vence pronto. Aquí lo ejecutas a mano para la demostración.
          </p>
          {lista.length === 0 ? (
            <Aviso tipo="info">Aún no hay créditos con cronograma. Lleva un expediente hasta el paso de Cronograma para probarlo.</Aviso>
          ) : (
            <>
              <ul className="divide-y divide-borde rounded-md border border-borde">
                {lista.map((e) => {
                  const r = resultados?.find((x) => x.codigo === e.codigo);
                  return (
                    <li key={e.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span className="min-w-0">
                        <span className="block font-mono text-xs">{e.codigo}</span>
                        <span className="block truncate text-xs text-tinta-2">
                          {e.actividad ?? '—'}
                          {cuotas.data?.[e.id] && <> · {soles(cuotas.data[e.id].monto)} vence el {fecha(cuotas.data[e.id].fecha)}</>}
                        </span>
                      </span>
                      {r ? (
                        <span className={r.ok ? 'text-xs font-medium text-exito' : 'text-xs font-medium text-peligro'}>
                          {r.ok ? 'Enviado' : r.detalle ?? 'No enviado'}
                        </span>
                      ) : <EtiquetaEstado estado={e.estado} />}
                    </li>
                  );
                })}
              </ul>
              <details className="text-xs text-tinta-2">
                <summary className="cursor-pointer">Ver el mensaje</summary>
                <pre className="mt-2 whitespace-pre-wrap rounded-md bg-fondo p-2 font-sans">{textoRecordatorio(lista[0], cuotas.data?.[lista[0].id])}</pre>
              </details>
              <p className="text-xs text-tinta-3">Demo: los mensajes llegan al celular de prueba del equipo, no a clientes reales.</p>
            </>
          )}
          {resultados && !enviando && resultados.every((r) => r.ok) && <Aviso tipo="exito">Recordatorios enviados.</Aviso>}
          <ErrorAviso error={error} />
        </div>
      </Modal>
    </>
  );
}
