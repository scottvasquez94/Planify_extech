// Paso 7 · Plan comercial (meses de alta) y acompañamiento (meses de baja), de /agent/plan-comercial (PLN-PA-084).
// Se genera con el cronograma, la proyección y la entrevista ya guardados; la respuesta se guarda y se muestra tal cual.
// "planificado": la API no ejecuta envíos; los mensajes y guiones son sugerencias para el asesor.
import { CalendarDays, MessageCircle, Phone, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/lib/api/cliente';
import { peticionPlanComercial } from '@/lib/api/armar';
import type { AccionPlan, Consolidado, Cronograma, MesPlan, ProductoPlan, Proyeccion } from '@/lib/api/tipos';
import { rpc } from '@/lib/supabase';
import { usePlanComercial, useRefrescar, type Expediente, type Referencia } from '@/lib/datos';
import { mes as fmtMes, soles, textoAlerta } from '@/lib/formato';
import { useSesion } from '@/app/sesion';
import { Aviso, Boton, ErrorAviso, Etiqueta, EtiquetaFase, Plegable, Tarjeta, useTextoCarga } from '@/components/ui';
import { TextoConEnlaces } from '@/features/proyeccion/Fuentes';

const ENFOQUE: Record<string, string> = {
  cross_sell_alta: 'Mes alto: ofrecer productos',
  acompanamiento_baja: 'Mes bajo: acompañar',
  puente_transicion: 'Transición: preparar',
  solo_inclusion: 'Solo inclusión financiera',
  bloqueado_riesgo: 'Sin ofertas por riesgo',
};
const CANAL: Record<string, string> = {
  whatsapp: 'WhatsApp', sms: 'SMS', app_push: 'Notificación en la app', llamada_asesor: 'Llamada del asesor',
  taller_virtual: 'Taller virtual', presencial_feria: 'Feria presencial', asesoria_negocio: 'Asesoría al negocio',
};
const ESTADOS_GENERA = ['optimizado', 'observado', 'en_riesgos', 'en_comite', 'aprobado'];

function IconoAccion({ tipo }: { tipo?: string }) {
  const c = 'mt-0.5 h-4 w-4 shrink-0 text-tinta-3';
  if (tipo === 'llamada') return <Phone className={c} aria-hidden />;
  if (tipo === 'actividad') return <CalendarDays className={c} aria-hidden />;
  return <MessageCircle className={c} aria-hidden />;
}

function Producto({ p }: { p: ProductoPlan }) {
  return (
    <li className="space-y-1 rounded-md border border-borde px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{p.nombre}</span>
        <Etiqueta tono={p.es_credito ? 'aviso' : 'info'}>{p.es_credito ? 'Crédito adicional' : String(p.categoria ?? '')}</Etiqueta>
        {p.monto_sugerido != null && <span className="text-xs text-tinta-2">Sugerido: {soles(p.monto_sugerido)}{p.plazo_sugerido_dias ? ` · ${p.plazo_sugerido_dias} días` : ''}</span>}
      </div>
      {p.justificacion && <p className="text-tinta-2">{p.justificacion}</p>}
      {p.canal_oferta && <p className="text-xs text-tinta-3">Canal: {p.canal_oferta}</p>}
      {p.nota_politica && <p className="text-xs text-tinta-3">{p.nota_politica}</p>}
    </li>
  );
}

function Accion({ a }: { a: AccionPlan }) {
  return (
    <li className="flex gap-2 rounded-md border border-borde px-3 py-2.5">
      <IconoAccion tipo={a.tipo} />
      <div className="min-w-0 space-y-1">
        <p className="font-medium">{a.titulo}</p>
        <p className="text-xs text-tinta-3">{CANAL[a.canal ?? ''] ?? a.canal}{a.dia_gatillo ? ` · ${a.dia_gatillo}` : ''}</p>
        {a.objetivo && <p className="text-tinta-2">{a.objetivo}</p>}
        {a.copy_o_guion && <p className="whitespace-pre-wrap rounded-md bg-fondo px-2 py-1.5 text-xs text-tinta-2">{a.copy_o_guion}</p>}
      </div>
    </li>
  );
}

function Mes({ m }: { m: MesPlan }) {
  const productos = m.productos_recomendados ?? [];
  const acciones = m.acciones ?? [];
  return (
    <div className="space-y-2 border-b border-borde py-3 last:border-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{fmtMes(m.mes)}</span>
        <EtiquetaFase fase={m.fase} />
        <span className="text-xs text-tinta-2">{ENFOQUE[m.enfoque ?? ''] ?? m.enfoque}</span>
        <span className="ml-auto text-xs tabular-nums text-tinta-2">Cuota {soles(m.cuota)} · queda {soles(m.excedente_post_cuota)}</span>
      </div>
      {productos.length > 0 && <ul className="space-y-2 text-sm">{productos.map((p, i) => <Producto key={i} p={p} />)}</ul>}
      {acciones.length > 0 && <ul className="space-y-2 text-sm">{acciones.map((a, i) => <Accion key={i} a={a} />)}</ul>}
    </div>
  );
}

export function PlanComercialTarjeta({ e, cronogramaId, crono, proy, refs, entrevista }: {
  e: Expediente; cronogramaId: string; crono: Cronograma; proy?: Proyeccion | null; refs: Referencia[]; entrevista?: Consolidado | null;
}) {
  const { rol } = useSesion();
  const plan = usePlanComercial(e.id, cronogramaId);
  const refrescar = useRefrescar(e.id);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const textoCarga = useTextoCarga(generando, 'Generando…', 'Armando el plan mes a mes…');
  const p = plan.data?.salida;
  const r = p?.resumen;
  const puede = rol === 'asesor' && ESTADOS_GENERA.includes(e.estado) && !!proy;

  const generar = async () => {
    if (!proy) return;
    setGenerando(true); setError(null);
    try {
      const entrada = peticionPlanComercial(e, refs, proy, crono, entrevista);
      const salida = await api.planComercial(entrada);
      if (salida.status === 'error') throw new Error(salida.error || 'No se pudo generar el plan comercial');
      await rpc('rpc_guardar_plan_comercial', { p_expediente: e.id, p_entrada: entrada, p_salida: salida });
      refrescar();
    } catch (err) { setError(err); } finally { setGenerando(false); }
  };

  return (
    <Tarjeta titulo="Plan comercial y acompañamiento" accion={puede && (
      <Boton chico variante={p ? 'secundario' : 'primario'} icono={<Sparkles className="h-4 w-4" aria-hidden />}
        cargando={generando} textoCargando={textoCarga} onClick={generar}>
        {p ? 'Volver a generar' : 'Generar plan comercial'}
      </Boton>
    )}>
      {!p && (
        <p className="text-sm text-tinta-2">
          Planify sugiere qué ofrecer al cliente en sus meses altos y cómo acompañarlo en sus meses bajos, según este cronograma.
          {!puede && rol === 'asesor' && ' Disponible cuando el cronograma está listo.'}
        </p>
      )}
      <ErrorAviso error={error} />
      {p && (
        <div className="space-y-3 text-sm">
          {p.generado_por_llm && <Etiqueta tono="info">Redactado con IA</Etiqueta>}
          {r && (
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ['Meses con ofertas', r.meses_cross_sell], ['Meses de acompañamiento', r.meses_acompanamiento],
                ['Mensajes', r.total_mensajes], ['Llamadas', r.total_llamadas], ['Actividades', r.total_actividades],
                ['Ahorro sugerido', soles(r.ahorro_fondo_valle_estimado)],
              ].map(([k, v]) => (
                <div key={String(k)} className="rounded-md bg-fondo px-3 py-2">
                  <dt className="text-xs text-tinta-2">{k}</dt><dd className="font-semibold tabular-nums">{String(v ?? '—')}</dd>
                </div>
              ))}
            </dl>
          )}
          {(p.alertas ?? []).map((a, i) => <Aviso key={i} tipo="aviso"><TextoConEnlaces texto={textoAlerta(a)} /></Aviso>)}
          <Plegable titulo="Ver estrategia y plan mes a mes">
            <div className="space-y-3 text-sm">
              {p.estrategia_general && <p className="text-tinta-2">{p.estrategia_general}</p>}
              <div>{(p.plan_mensual ?? []).map((m) => <Mes key={m.periodo} m={m} />)}</div>
              <p className="text-xs text-tinta-3">Todo queda planificado: Planify no envía mensajes ni ofrece productos por su cuenta; el asesor decide qué usar.</p>
            </div>
          </Plegable>
        </div>
      )}
    </Tarjeta>
  );
}
