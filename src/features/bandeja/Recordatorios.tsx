// Demo de recordatorios de pago por WhatsApp (pedido de Scott, 2026-12-04; fuera del MVP de 02, solo para mostrar
// la siguiente fase). En producción correría solo cada día; aquí el asesor lo dispara con un botón.
// El mensaje no lleva nombres, DNI ni montos: solo el código del expediente y la actividad. Los números de destino
// los fija el servidor (WHATSAPP_NUMEROS_DEMO): el navegador nunca envía un número.
import { BellRing } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/lib/api/cliente';
import { ORDEN_ESTADO, type Expediente } from '@/lib/datos';
import { Aviso, Boton, ErrorAviso, EtiquetaEstado, Modal } from '@/components/ui';

const MAX_RECORDATORIOS = 5; // el servicio tiene cupo anti-baneo por hora

/** Créditos con cronograma listo (en la demo hacen de "créditos vigentes"), aprobados primero. */
export function conCronograma(lista: Expediente[]): Expediente[] {
  return lista
    .filter((e) => ORDEN_ESTADO[e.estado] >= 4 && e.estado !== 'rechazado')
    .sort((a, b) => ORDEN_ESTADO[b.estado] - ORDEN_ESTADO[a.estado])
    .slice(0, MAX_RECORDATORIOS);
}

export function textoRecordatorio(e: Expediente): string {
  return [
    'Planify · Recordatorio de pago (mensaje de prueba)',
    '',
    `Hola, te recordamos que se acerca la fecha de pago de la cuota de tu crédito ${e.codigo}${e.actividad ? ` (${e.actividad})` : ''}.`,
    'Pagar a tiempo te mantiene al día y cuida tu historial.',
    'Si ya pagaste, ignora este mensaje.',
  ].join('\n');
}

type Resultado = { codigo: string; ok: boolean; detalle?: string };

export function BotonRecordatorios({ expedientes }: { expedientes: Expediente[] }) {
  const [abierto, setAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const lista = conCronograma(expedientes);

  async function enviar() {
    setEnviando(true); setError(null); setResultados(null);
    const res: Resultado[] = [];
    try {
      for (const e of lista) {
        try {
          const r = await api.recordatorio(textoRecordatorio(e));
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
            <Boton variante="primario" onClick={enviar} cargando={enviando} textoCargando="Enviando…" disabled={lista.length === 0 || !!resultados}>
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
                        <span className="block truncate text-xs text-tinta-2">{e.actividad ?? '—'}</span>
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
                <pre className="mt-2 whitespace-pre-wrap rounded-md bg-fondo p-2 font-sans">{textoRecordatorio(lista[0])}</pre>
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
