// Arma las peticiones a la API con los datos guardados (spec-pack/07 §3.2, §3.3). Solo copia valores: no calcula nada.
// Nunca envía nombres, DNI, RUC, estado civil ni tiempo en el sector (PLN-RN-052, RN-072, RN-073).
import type { Expediente, HistoricoMes, Referencia } from '@/lib/datos';
import type { Consolidado, Cronograma, Negocio, PeticionCronograma, PeticionPlanComercial, PeticionProyeccion, Proyeccion } from './tipos';

const RUBRO: Record<string, string> = { '1520': 'calzado', '0122': 'agricultura', '4771': 'ropa' };

/** Nombre genérico del negocio: nunca el nombre comercial ni el del cliente (PLN-PA-049). */
export const nombreGenerico = (e: Expediente) => (RUBRO[e.ciiu ?? ''] ? `Negocio de ${RUBRO[e.ciiu ?? '']}` : 'Negocio MYPE');

export function voluntad(e: Expediente, refs: Referencia[]): NonNullable<Negocio['voluntad_pago']> {
  const estado = e.voluntad_pago === 'positiva' ? 'favorable' : e.voluntad_pago === 'negativa' ? 'desfavorable' : 'observada';
  return {
    estado,
    referencias_verificadas: refs.length,
    fuente_referencias: [...new Set(refs.map((r) => r.fuente))].join(', '),
    resumen_referencias: e.voluntad_comentario ?? '', // la BD ya rechaza DNI y celulares (RN-073)
  };
}

export function negocio(e: Expediente, refs: Referencia[]): Negocio {
  return {
    nombre: nombreGenerico(e),
    actividad: e.actividad ?? '',
    ciiu: e.ciiu ?? '',
    distrito: e.distrito ?? '',
    ...(e.provincia ? { provincia: e.provincia } : {}),
    ...(e.antiguedad_anios != null ? { antiguedad_anios: Number(e.antiguedad_anios) } : {}),
    ...(e.regimen ? { regimen: e.regimen } : {}),
    ...(e.trabajadores != null ? { trabajadores: Number(e.trabajadores) } : {}),
    ...(e.destino ? { destino_credito: e.destino } : {}),
    ...(e.producto ? { producto: e.producto } : {}),
    voluntad_pago: voluntad(e, refs),
  };
}

/** historico_mensual tal cual sale de la vista v_historico_mensual (sin saldo_disponible, PLN-PA-064). */
export const historico = (h: HistoricoMes[]) =>
  h.map(({ mes, ventas, compras, fijos, un, confianza }) => ({
    mes, ventas: Number(ventas), compras: Number(compras), fijos: Number(fijos), un: Number(un), confianza: Number(confianza),
  }));

export function peticionProyeccion(e: Expediente, refs: Referencia[], h: HistoricoMes[], entrevista: Consolidado, plazo: number): PeticionProyeccion {
  return {
    negocio: negocio(e, refs),
    historico_mensual: historico(h),
    entrevista,
    plazo_meses: plazo,
    desembolso: e.fecha_desembolso ?? '2027-01-15',
    factor_capacidad: Number(e.factor_capacidad),
    aplicar_ajuste_climatico: false, // siempre (PLN-PA-045)
    aplicar_consulta_externa: false, // siempre (PLN-PA-070)
  };
}

export function peticionCronograma(e: Expediente, refs: Referencia[], proy: Proyeccion, monto: number, plazo: number,
  parametros: Record<string, number>): PeticionCronograma {
  return {
    proyeccion_id: proy.proyeccion_id ?? 'PRY-STATELESS',
    periodos: (proy.periodos ?? []) as PeticionCronograma['periodos'],
    parametros: {
      monto,
      plazo_meses: plazo,
      tea: parametros.tea,
      factor_capacidad: Number(e.factor_capacidad),
      seguro_desgravamen_mensual: parametros.seguro_mensual,
      desembolso: e.fecha_desembolso ?? '2027-01-15',
      max_meses_oportunidad_nula: e.meses_sin_pago,
      max_meses_diferimiento: parametros.max_meses_diferimiento,
    },
    voluntad_pago: voluntad(e, refs),
    escenarios_stress: [0.1, 0.2, 0.3],
    alertas_proyeccion: (proy.alertas ?? []) as string[],
  };
}

/** Paso 7 · /agent/plan-comercial (PLN-PA-084): mismas piezas ya guardadas, tal cual. negocio() es genérico (sin nombres). */
export function peticionPlanComercial(e: Expediente, refs: Referencia[], proy: Proyeccion, crono: Cronograma,
  entrevista: Consolidado | null | undefined): PeticionPlanComercial {
  return {
    expediente_id: e.codigo,
    negocio: negocio(e, refs),
    proyeccion: proy as PeticionPlanComercial['proyeccion'],
    cronograma: crono as PeticionPlanComercial['cronograma'],
    entrevista: entrevista ?? null,
  };
}
