// Caso dorado (spec-pack/01): datos 100% sintéticos, compartidos por los scripts que graban fixtures,
// arman el seed de la demo y generan el Excel de ejemplo. Nunca datos de clientes reales.

const VENTAS = [18310, 20000, 15910, 8720, 10180, 7350, 14840, 7140, 8330, 10530, 14290, 19590];
const COMPRAS = [11050, 11940, 9650, 4760, 5820, 3740, 8980, 3580, 4470, 6070, 8630, 11730];
const FIJOS = 2060;
// Gasto familiar sintético que da el saldo disponible del ejemplo de HU-004 (ene: 5,200 − 1,400 = 3,800)
const GASTO_FAMILIAR = 1400;

// Serie mensual con los nombres de la API (lo mismo que devuelve la vista v_historico_mensual)
const HISTORICO = VENTAS.map((v, i) => ({
  mes: `2026-${String(i + 1).padStart(2, '0')}`, ventas: v, compras: COMPRAS[i], fijos: FIJOS, un: v - COMPRAS[i] - FIJOS, confianza: 1,
}));

// Voluntad de pago del caso dorado (PLN-RN-073): sin nombres, DNI ni teléfonos
const VOLUNTAD = {
  estado: 'favorable', referencias_verificadas: 2, fuente_referencias: 'proveedor, vecino',
  resumen_referencias: 'Paga puntual a su proveedor de cuero; los vecinos confirman el taller hace 6 años.',
};

const NEGOCIO = { // nombre genérico (PLN-PA-049): nunca el nombre comercial ni el del cliente
  nombre: 'Negocio de calzado', actividad: 'Fabricación de calzado', ciiu: '1520', distrito: 'El Porvenir',
  provincia: 'Trujillo', antiguedad_anios: 6, regimen: 'RUS', trabajadores: 2,
  destino_credito: 'Cuero y suelas para campaña escolar', producto: 'Capital de trabajo MYPE',
  voluntad_pago: VOLUNTAD,
};

const ENTREVISTA = { // consolidado del caso dorado: entrada fija de la proyección, para que los fixtures sean reproducibles
  meses_altos: [12, 1, 2, 7], meses_bajos: [4, 6, 8], meses_compra_fuerte: [11, 12, 1],
  campanas: ['Campaña escolar', 'Fiestas Patrias', 'Navidad'],
  gastos_fijos: { items: [600, 260, 1200], total_mensual: FIJOS },
  otras_deudas: { tiene: false, cuota_mensual: 0, detalle: 'No tiene otros préstamos' },
  carga_familiar_mensual: 0,
};

// Datos del expediente en la web (registro). El nombre del cliente y el documento se quedan en Supabase.
const EXPEDIENTE = {
  cliente_nombres: 'Cliente sintético de calzado', cliente_documento: '45879621', cliente_edad: 42, estado_civil: 'casado',
  negocio_nombre: 'Calzados El Porvenir (demo)', actividad: 'Fabricación de calzado', ciiu: '1520', distrito: 'El Porvenir',
  antiguedad_anios: 6, tiempo_sector_anios: 10, regimen: 'RUS', trabajadores: 2,
  tipo_operacion: 'admision', producto: 'Capital de trabajo MYPE', monto: 15000, plazo_meses: 12,
  destino: 'Cuero y suelas para campaña escolar', caso_demo: 'calzado',
};
const REFERENCIAS = [
  { fuente: 'proveedor', resultado: 'positiva', comentario: 'Proveedor de cuero: compra cada mes y paga puntual.' },
  { fuente: 'vecino', resultado: 'positiva', comentario: 'Vecinos confirman el taller hace 6 años.' },
];

const PARAMETROS = {
  tea: 0.30, factor_capacidad: 0.85, seguro_desgravamen_mensual: 0.0008, desembolso: '2027-01-15',
  max_meses_oportunidad_nula: 0, max_meses_diferimiento: 2,
};

module.exports = { VENTAS, COMPRAS, FIJOS, GASTO_FAMILIAR, HISTORICO, VOLUNTAD, NEGOCIO, ENTREVISTA, EXPEDIENTE, REFERENCIAS, PARAMETROS };
