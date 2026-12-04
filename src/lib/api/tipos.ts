// Tipos del contrato, tomados de src/types/api.d.ts (generado con npm run sync-contrato; nunca a mano).
import type { components, paths } from '@/types/api';

type Post<P extends keyof paths> = paths[P] extends { post: infer O } ? O : never;
type Cuerpo<O> = O extends { requestBody: { content: { 'application/json': infer B } } } ? B : never;
type Respuesta<O> = O extends { responses: { 200: { content: { 'application/json': infer R } } } } ? R : never;

export type RutaApi = '/agent/entrevista' | '/agent/proyeccion' | '/agent/cronograma' | '/agent/reporte' | '/agent/plan-comercial';
export type PeticionDe<P extends RutaApi> = Cuerpo<Post<P>>;
export type RespuestaDe<P extends RutaApi> = Respuesta<Post<P>>;

export type Salud = components['schemas']['HealthResponseDTO'];
export type Negocio = components['schemas']['BusinessContext'];
export type PeticionEntrevista = PeticionDe<'/agent/entrevista'>;
export type RespuestaEntrevista = RespuestaDe<'/agent/entrevista'>;
export type PeticionProyeccion = PeticionDe<'/agent/proyeccion'>;
export type Proyeccion = RespuestaDe<'/agent/proyeccion'>;
export type PeticionCronograma = PeticionDe<'/agent/cronograma'>;
export type Cronograma = RespuestaDe<'/agent/cronograma'>;
export type PeticionReporte = PeticionDe<'/agent/reporte'>;
export type Reporte = RespuestaDe<'/agent/reporte'>;
export type PeticionPlanComercial = PeticionDe<'/agent/plan-comercial'>;
export type PlanComercial = RespuestaDe<'/agent/plan-comercial'>;
export type MesPlan = NonNullable<PlanComercial['plan_mensual']>[number];
export type ProductoPlan = NonNullable<MesPlan['productos_recomendados']>[number];
export type AccionPlan = NonNullable<MesPlan['acciones']>[number];

export type Periodo = NonNullable<Proyeccion['periodos']>[number];
export type Cuota = NonNullable<Cronograma['cronograma_adaptado']>[number];
export type Consolidado = components['schemas']['InterviewConsolidated-Input'];
export type PasoSustento = components['schemas']['ExtractionStep'];
