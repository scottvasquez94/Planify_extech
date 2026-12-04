// Descartar expediente con motivo y comentario (PLN-RN-071, HU-019). Confirmación: no se puede deshacer.
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { rpc } from '@/lib/supabase';
import { useRefrescar, type Expediente } from '@/lib/datos';
import { AreaTexto, Aviso, Boton, Campo, ErrorAviso, Modal, Selector } from '@/components/ui';

export const MOTIVOS: Record<string, string> = {
  voluntad_negativa: 'Voluntad de pago negativa',
  utilidad_no_positiva: 'Utilidad no positiva',
  no_es_oportunidad: 'No es una oportunidad',
  cliente_desiste: 'El cliente desiste',
  otro: 'Otro',
};

export function BotonDescartar({ e, sugerido }: { e: Expediente; sugerido?: string }) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState(sugerido ?? '');
  const [comentario, setComentario] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);
  const refrescar = useRefrescar(e.id);
  const navegar = useNavigate();
  const listo = motivo && comentario.trim();
  return (
    <>
      <Boton variante="peligro" icono={<Trash2 className="h-4 w-4" aria-hidden />} onClick={() => { setMotivo(sugerido ?? motivo); setAbierto(true); }}>
        Descartar expediente
      </Boton>
      <Modal
        titulo="Descartar expediente" abierto={abierto} onCerrar={() => setAbierto(false)}
        pie={<>
          <Boton onClick={() => setAbierto(false)}>Cancelar</Boton>
          <Boton variante="peligro-solido" disabled={!listo} cargando={enviando} textoCargando="Descartando…"
            onClick={async () => {
              setEnviando(true); setError(null);
              try {
                await rpc('rpc_descartar', { p_expediente: e.id, p_motivo: motivo, p_comentario: comentario });
                refrescar(); setAbierto(false); navegar('/expedientes');
              } catch (err) { setError(err); } finally { setEnviando(false); }
            }}>
            Descartar
          </Boton>
        </>}
      >
        <Aviso tipo="aviso">El expediente pasa a Descartado y no se puede deshacer. Queda en la bitácora.</Aviso>
        <Campo etiqueta="Motivo" htmlFor="motivo">
          <Selector id="motivo" value={motivo} onChange={(x) => setMotivo(x.target.value)}>
            <option value="">Elige un motivo</option>
            {Object.entries(MOTIVOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Selector>
        </Campo>
        <Campo etiqueta="Comentario (obligatorio)" htmlFor="comentario-descarte">
          <AreaTexto id="comentario-descarte" value={comentario} onChange={(x) => setComentario(x.target.value)} />
        </Campo>
        <ErrorAviso error={error} />
      </Modal>
    </>
  );
}
