// Lecturas de Supabase (con RLS: cada sesión ve lo suyo) y tipos de las filas (spec-pack/07 §2.1).
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { revisar, supabase } from '@/lib/supabase';
import type { Consolidado, Cronograma, PeticionCronograma, PeticionProyeccion, Proyeccion, Reporte } from '@/lib/api/tipos';

export type Estado =
  | 'en_captura' | 'validado' | 'entrevistado' | 'proyectado' | 'optimizado'
  | 'en_riesgos' | 'en_comite' | 'aprobado' | 'rechazado' | 'observado' | 'descartado';
export type Rol = 'asesor' | 'riesgos' | 'comite';

export interface Expediente {
  id: string; codigo: string; estado: Estado; asesor_id: string;
  cliente_nombres: string; cliente_documento: string | null; cliente_edad: number | null; estado_civil: string | null;
  negocio_nombre: string | null; actividad: string | null; ciiu: string | null; distrito: string | null; provincia: string | null;
  antiguedad_anios: number | null; tiempo_sector_anios: number | null; regimen: string | null; trabajadores: number | null;
  tipo_operacion: string | null; producto: string | null; monto: number; plazo_meses: number;
  monto_propuesto: number | null; plazo_propuesto: number | null; destino: string | null;
  fecha_desembolso: string | null; periodo_desde: string | null; periodo_hasta: string | null; caso_demo: string | null;
  meses_sin_pago: number; factor_capacidad: number | null; factor_sugerido: number | null; factor_version: string | null;
  factor_comentario: string | null; voluntad_pago: 'pendiente' | 'positiva' | 'observada' | 'negativa';
  voluntad_comentario: string | null; motivo_descarte: string | null; comentario_descarte: string | null;
  creado_en: string; actualizado_en: string;
}
export interface Referencia { id: string; fuente: string; resultado: string; comentario: string; creado_en: string }
export interface MesImportado {
  id: string; archivo_id: string | null; mes: string; ventas: number; costo_ventas: number; gastos_negocio: number;
  un_archivo: number | null; un_calculada: number; saldo_disponible: number | null; fuente: string | null;
  fuente_tipo: 'documentado' | 'estimado'; observacion: string | null; valores_archivo: Record<string, unknown> | null;
  alerta: 'no_cuadra' | 'estimado' | 'fuera_de_periodo' | null; origen: 'importado' | 'manual';
  estado: 'pendiente' | 'validado' | 'excluido'; validado_por: string | null; validado_en: string | null;
}
export interface HistoricoMes { mes: string; ventas: number; compras: number; fijos: number; un: number; confianza: number; saldo_disponible: number | null }
export interface Turno { id: string; orden: number; pregunta_id: string | null; pregunta: string; respuesta_texto: string | null;
  dato_extraido: Record<string, unknown> | null; entrevista_actualizada: Record<string, unknown> | null }
export interface Entrevista { id: string; consolidado: Consolidado; origen: 'ia' | 'manual'; creado_en: string }
export interface Alerta { id: string; origen: string; detalle: string; creado_en: string }
export interface ProyeccionGuardada { id: string; version: number; entrada: PeticionProyeccion; salida: Proyeccion; creado_en: string }
export interface CronogramaGuardado { id: string; proyeccion_id: string; version: number; monto: number; plazo_meses: number;
  factor: number; factor_version: string | null; viable: boolean; entrada: PeticionCronograma; salida: Cronograma; creado_en: string }
export interface ReporteGuardado { id: string; cronograma_id: string; salida: Reporte; creado_en: string }
export interface Decision { id: string; rol: 'riesgos' | 'comite'; decision: string; comentario: string | null; creado_en: string }
export interface EventoBitacora { id: number; evento: string; detalle: Record<string, unknown>; creado_en: string; usuario_id: string | null }

export const ORDEN_ESTADO: Record<Estado, number> = {
  en_captura: 0, validado: 1, entrevistado: 2, proyectado: 3, optimizado: 4, observado: 4,
  en_riesgos: 5, en_comite: 6, aprobado: 7, rechazado: 7, descartado: -1,
};
/** El Asesor edita hasta optimizado u observado (RN-062). */
export const editable = (e: Estado) => ['en_captura', 'validado', 'entrevistado', 'proyectado', 'optimizado', 'observado'].includes(e);

// ---------- Consultas ----------
export const claves = {
  expedientes: ['expedientes'] as const,
  expediente: (id: string) => ['expediente', id] as const,
  referencias: (id: string) => ['referencias', id] as const,
  meses: (id: string) => ['meses', id] as const,
  historico: (id: string) => ['historico', id] as const,
  turnos: (id: string) => ['turnos', id] as const,
  entrevista: (id: string) => ['entrevista', id] as const,
  alertas: (id: string) => ['alertas', id] as const,
  proyecciones: (id: string) => ['proyecciones', id] as const,
  cronogramas: (id: string) => ['cronogramas', id] as const,
  reporte: (id: string) => ['reporte', id] as const,
  plan: (id: string) => ['plan-comercial', id] as const,
  decisiones: (id: string) => ['decisiones', id] as const,
  bitacora: (id: string) => ['bitacora', id] as const,
  catalogos: ['catalogos'] as const,
  parametros: ['parametros'] as const,
};

export function useExpedientes() {
  return useQuery({
    queryKey: claves.expedientes,
    queryFn: async () => revisar(await supabase.from('expedientes').select('*').order('actualizado_en', { ascending: false })) as Expediente[],
  });
}
export function useExpediente(id: string) {
  return useQuery({
    queryKey: claves.expediente(id),
    queryFn: async () => revisar(await supabase.from('expedientes').select('*').eq('id', id).single()) as Expediente,
  });
}
export function useReferencias(id: string) {
  return useQuery({
    queryKey: claves.referencias(id),
    queryFn: async () => revisar(await supabase.from('referencias').select('*').eq('expediente_id', id).order('creado_en')) as Referencia[],
  });
}
export function useMeses(id: string) {
  return useQuery({
    queryKey: claves.meses(id),
    queryFn: async () => revisar(await supabase.from('meses_importados').select('*').eq('expediente_id', id).order('mes')) as MesImportado[],
  });
}
export function useHistorico(id: string) {
  return useQuery({
    queryKey: claves.historico(id),
    queryFn: async () => revisar(await supabase.from('v_historico_mensual').select('*').eq('expediente_id', id).order('mes')) as HistoricoMes[],
  });
}
export function useTurnos(id: string) {
  return useQuery({
    queryKey: claves.turnos(id),
    queryFn: async () => revisar(await supabase.from('entrevista_turnos').select('*').eq('expediente_id', id).order('orden')) as Turno[],
  });
}
export function useEntrevista(id: string) {
  return useQuery({
    queryKey: claves.entrevista(id),
    queryFn: async () => revisar(await supabase.from('entrevistas').select('*').eq('expediente_id', id).maybeSingle()) as Entrevista | null,
  });
}
export function useAlertas(id: string) {
  return useQuery({
    queryKey: claves.alertas(id),
    queryFn: async () => revisar(await supabase.from('alertas').select('*').eq('expediente_id', id).order('creado_en')) as Alerta[],
  });
}
export function useProyecciones(id: string) {
  return useQuery({
    queryKey: claves.proyecciones(id),
    queryFn: async () => revisar(await supabase.from('proyecciones').select('*').eq('expediente_id', id).order('version', { ascending: false })) as ProyeccionGuardada[],
  });
}
export function useCronogramas(id: string) {
  return useQuery({
    queryKey: claves.cronogramas(id),
    queryFn: async () => revisar(await supabase.from('cronogramas').select('*').eq('expediente_id', id).order('version', { ascending: false })) as CronogramaGuardado[],
  });
}
export function useReporte(id: string, cronogramaId?: string) {
  return useQuery({
    queryKey: [...claves.reporte(id), cronogramaId],
    enabled: !!cronogramaId,
    queryFn: async () => revisar(await supabase.from('reportes').select('*').eq('cronograma_id', cronogramaId!).maybeSingle()) as ReporteGuardado | null,
  });
}
export type PlanGuardado = { id: string; expediente_id: string; cronograma_id: string; entrada: unknown; salida: import('@/lib/api/tipos').PlanComercial; creado_en: string };
export function usePlanComercial(id: string, cronogramaId?: string) {
  return useQuery({
    queryKey: [...claves.plan(id), cronogramaId],
    enabled: !!cronogramaId,
    queryFn: async () => revisar(await supabase.from('planes_comerciales').select('*').eq('cronograma_id', cronogramaId!).maybeSingle()) as PlanGuardado | null,
  });
}
export function useDecisiones(id: string) {
  return useQuery({
    queryKey: claves.decisiones(id),
    queryFn: async () => revisar(await supabase.from('decisiones').select('*').eq('expediente_id', id).order('creado_en', { ascending: false })) as Decision[],
  });
}
export function useBitacora(id: string) {
  return useQuery({
    queryKey: claves.bitacora(id),
    queryFn: async () => revisar(await supabase.from('bitacora').select('*').eq('expediente_id', id).order('id', { ascending: false })) as EventoBitacora[],
  });
}
export function useCatalogos() {
  return useQuery({
    queryKey: claves.catalogos,
    staleTime: Infinity,
    queryFn: async () => {
      const [d, c] = await Promise.all([
        supabase.from('catalogo_distritos').select('*').order('distrito'),
        supabase.from('catalogo_ciiu').select('*').order('codigo'),
      ]);
      return {
        distritos: revisar(d) as { distrito: string; provincia: string }[],
        ciiu: revisar(c) as { codigo: string; descripcion: string }[],
      };
    },
  });
}
export function useParametros() {
  return useQuery({
    queryKey: claves.parametros,
    staleTime: Infinity,
    queryFn: async () => {
      const filas = revisar(await supabase.from('parametros').select('clave, valor')) as { clave: string; valor: number }[];
      return Object.fromEntries(filas.map((f) => [f.clave, Number(f.valor)])) as Record<string, number>;
    },
  });
}

/** Después de una RPC, vuelve a leer todo lo del expediente. */
export function useRefrescar(id?: string) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: claves.expedientes });
    if (id) {
      for (const k of Object.values(claves)) {
        if (typeof k === 'function') qc.invalidateQueries({ queryKey: k(id) });
      }
      qc.invalidateQueries({ queryKey: ['reporte', id] });
    }
  };
}
