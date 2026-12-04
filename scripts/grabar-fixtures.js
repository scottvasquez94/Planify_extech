// Graba las respuestas REALES de la API publicada para el caso dorado (calzado) y las deja como fixtures del modo demo.
// Fuente de los números: la API del Dev API (spec-pack/07 §3, PLN-PA-042 y PLN-PA-043). Este script no calcula nada:
// solo envía el caso dorado, guarda lo que responde la API y revisa los invariantes de E-1 y E-2 (spec-pack/01).
//
// Uso (lo corre Scott, con la llave en su terminal; nunca en un archivo del repo ni en el chat):
//   PowerShell:  $env:PLANIFY_API_KEY = "<llave>"; node scripts/grabar-fixtures.js
//   Bash:        PLANIFY_API_KEY="<llave>" node scripts/grabar-fixtures.js
// Opcional: PLANIFY_API_URL (por defecto la URL publicada).
// Sin dependencias (Node 18+). Datos 100% sintéticos; nunca envía nombres ni documentos del cliente (PLN-RN-052).

const fs = require('fs');
const path = require('path');

const API = (process.env.PLANIFY_API_URL || 'https://planify-caja-trujillo.fastapicloud.dev').replace(/\/$/, '');
const LLAVE = process.env.PLANIFY_API_KEY || '';
const SALIDA = path.join(__dirname, '..', 'src', 'demo', 'fixtures', 'calzado');

// ---------- Caso dorado (spec-pack/01): datos sintéticos ----------
const VENTAS = [18310, 20000, 15910, 8720, 10180, 7350, 14840, 7140, 8330, 10530, 14290, 19590];
const COMPRAS = [11050, 11940, 9650, 4760, 5820, 3740, 8980, 3580, 4470, 6070, 8630, 11730];
const FIJOS = 2060;
const HISTORICO = VENTAS.map((v, i) => ({
  mes: `2026-${String(i + 1).padStart(2, '0')}`, ventas: v, compras: COMPRAS[i], fijos: FIJOS, un: v - COMPRAS[i] - FIJOS, confianza: 1,
}));
// Lo mismo que hace la vista v_historico_mensual: el script no la tiene, así que arma la serie del caso dorado de `01`.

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

// Respuestas del caso dorado por tema (también son las "respuestas sugeridas" del modo demo)
const RESPUESTAS = {
  meses_altos: 'Diciembre, enero y febrero por la campaña escolar, y julio por Fiestas Patrias',
  meses_bajos: 'Abril, junio y agosto son flojos',
  meses_compra_fuerte: 'Compro fuerte en noviembre, diciembre y enero para la campaña',
  campanas: 'La campaña escolar, Fiestas Patrias y Navidad',
  gastos_fijos: 'Pago 600 de alquiler, unos 260 de luz y agua, y 1,200 al ayudante',
  otras_deudas: 'No tengo otros préstamos',
};
const ORDEN_TEMAS = Object.keys(RESPUESTAS);

// max_meses_oportunidad_nula = meses sin pago que elige el asesor (0–2, RN-018; caso dorado 0); max_meses_diferimiento = 2 (RN-016)
const PARAMETROS = {
  tea: 0.30, factor_capacidad: 0.85, seguro_desgravamen_mensual: 0.0008, desembolso: '2027-01-15',
  max_meses_oportunidad_nula: 0, max_meses_diferimiento: 2,
};
const STRESS = [0.10, 0.20, 0.30];
const ESCENARIOS = [
  { id: '15000-12', monto: 15000, plazo: 12, esperado: true },
  { id: '30000-12', monto: 30000, plazo: 12, esperado: false },
  { id: '30000-18', monto: 30000, plazo: 18, esperado: true },
  { id: '30000-24', monto: 30000, plazo: 24, esperado: true },
];

// ---------- Utilidades ----------
const escritos = [];
function escribir(nombre, datos) {
  fs.writeFileSync(path.join(SALIDA, nombre), JSON.stringify(datos, null, 2) + '\n');
  escritos.push(nombre);
}

async function llamar(metodo, ruta, cuerpo) {
  const headers = { Accept: 'application/json' };
  if (ruta.startsWith('/agent/')) headers['X-API-Key'] = LLAVE;
  let body;
  if (cuerpo instanceof FormData) body = cuerpo;
  else if (cuerpo !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(cuerpo); }
  const t0 = Date.now();
  const r = await fetch(API + ruta, { method: metodo, headers, body });
  const texto = await r.text();
  let json; try { json = JSON.parse(texto); } catch { json = { texto }; }
  console.log(`  ${metodo} ${ruta} → ${r.status} (${Date.now() - t0} ms)`);
  if (!r.ok || json.status === 'error') {
    const detalle = json.detail || json.error || json.title || texto.slice(0, 300);
    throw new Error(`${ruta} respondió ${r.status}: ${typeof detalle === 'string' ? detalle : JSON.stringify(detalle)}`);
  }
  return json;
}

const fallos = [];
function revisar(condicion, mensaje) {
  console.log(`  ${condicion ? 'OK   ' : 'FALLA'} ${mensaje}`);
  if (!condicion) fallos.push(mensaje);
}

// ---------- Recorrido ----------
async function main() {
  if (!LLAVE) {
    console.error('Falta PLANIFY_API_KEY en el entorno de esta terminal. No se grabó nada.');
    process.exit(1);
  }
  fs.mkdirSync(SALIDA, { recursive: true });
  console.log(`API: ${API}`);

  console.log('\n1 · Salud');
  escribir('salud__base.res.json', await llamar('GET', '/health'));

  console.log('\n2 · Entrevista');
  let turno = await llamar('POST', '/agent/entrevista', { negocio: NEGOCIO, turno: 0, historico_mensual: HISTORICO });
  escribir('entrevista__turno-0.res.json', turno);
  const realizadas = [];
  for (let n = 1; n <= 6 && !turno.completa && turno.siguiente_pregunta_id; n++) {
    const id = turno.siguiente_pregunta_id;
    const tema = RESPUESTAS[id] ? id : ORDEN_TEMAS[n - 1];
    realizadas.push(id);
    const req = {
      negocio: NEGOCIO, turno: n, pregunta_id: id, pregunta: turno.siguiente_pregunta, respuesta_texto: RESPUESTAS[tema],
      entrevista_acumulada: turno.entrevista_actualizada || {}, preguntas_realizadas: [...realizadas], historico_mensual: HISTORICO,
    };
    turno = await llamar('POST', '/agent/entrevista', req);
    escribir(`entrevista__turno-${n}.res.json`, { ...turno, _respuesta_demo: RESPUESTAS[tema] });
  }
  revisar(turno.completa === true, 'la entrevista termina (completa = true) en 6 turnos o menos');

  console.log('\n3 · Proyección');
  const proy = {};
  for (const plazo of [12, 18, 24]) {
    proy[plazo] = await llamar('POST', '/agent/proyeccion', {
      negocio: NEGOCIO, historico_mensual: HISTORICO, entrevista: ENTREVISTA,
      plazo_meses: plazo, desembolso: PARAMETROS.desembolso, factor_capacidad: PARAMETROS.factor_capacidad,
      aplicar_ajuste_climatico: false, aplicar_consulta_externa: false, // PLN-PA-045, PLN-PA-070
    });
    escribir(`proyeccion__${plazo}.res.json`, proy[plazo]);
    revisar((proy[plazo].periodos || []).length === plazo, `proyección a ${plazo} meses trae ${plazo} periodos`);
  }

  console.log('\n4 · Cronograma');
  const crono = {};
  for (const e of ESCENARIOS) {
    const p = proy[e.plazo];
    crono[e.id] = await llamar('POST', '/agent/cronograma', {
      proyeccion_id: p.proyeccion_id || 'PRY-STATELESS', periodos: p.periodos,
      parametros: { ...PARAMETROS, monto: e.monto, plazo_meses: e.plazo }, voluntad_pago: VOLUNTAD,
      escenarios_stress: STRESS, alertas_proyeccion: p.alertas || [],
    });
    escribir(`cronograma__${e.id}.res.json`, crono[e.id]);
  }
  // Escenario "Aplicar monto máximo": el monto lo decide la API (sugerencias), no este script
  const maximo = crono['30000-12'].sugerencias?.monto_maximo_viable;
  if (maximo > 0) {
    const id = `${Math.round(maximo)}-12`;
    crono[id] = await llamar('POST', '/agent/cronograma', {
      proyeccion_id: proy[12].proyeccion_id || 'PRY-STATELESS', periodos: proy[12].periodos,
      parametros: { ...PARAMETROS, monto: maximo, plazo_meses: 12 }, voluntad_pago: VOLUNTAD,
      escenarios_stress: STRESS, alertas_proyeccion: proy[12].alertas || [],
    });
    escribir(`cronograma__${id}.res.json`, crono[id]);
    crono.maximo = crono[id];
  }
  // Meses sin pago ("huecos", RN-018): 15,000 a 12 con 1 y 2 meses de cuota S/ 0
  for (const h of [1, 2]) {
    const r = await llamar('POST', '/agent/cronograma', {
      proyeccion_id: proy[12].proyeccion_id || 'PRY-STATELESS', periodos: proy[12].periodos,
      parametros: { ...PARAMETROS, monto: 15000, plazo_meses: 12, max_meses_oportunidad_nula: h }, voluntad_pago: VOLUNTAD,
      escenarios_stress: STRESS, alertas_proyeccion: proy[12].alertas || [],
    });
    escribir(`cronograma__15000-12-h${h}.res.json`, r);
    const ceros = (r.cronograma_adaptado || []).filter((x) => Number(x.cuota) === 0).length;
    revisar(ceros <= h, `con ${h} mes(es) sin pago, el plan tiene ${ceros} cuota(s) en 0 (máximo ${h})`);
  }
  // Factor editable (RN-017, RN-019): el asesor lo baja a 0.80 o lo sube a 0.95. Proyección y cronograma con el mismo factor.
  // En modo demo solo se pueden probar 0.80, 0.85 y 0.95 (los grabados aquí).
  for (const factor of [0.80, 0.95]) {
    const tag = 'f' + String(Math.round(factor * 100)).padStart(3, '0'); // f080, f095
    const p = await llamar('POST', '/agent/proyeccion', {
      negocio: NEGOCIO, historico_mensual: HISTORICO, entrevista: ENTREVISTA,
      plazo_meses: 12, desembolso: PARAMETROS.desembolso, factor_capacidad: factor,
      aplicar_ajuste_climatico: false, aplicar_consulta_externa: false,
    });
    escribir(`proyeccion__12-${tag}.res.json`, p);
    revisar(Number(p.factor_aplicado) === factor, `proyección con factor ${factor}: la API usa ese factor (factor_aplicado: ${p.factor_aplicado})`);
    revisar(p.cuota_limite_base != null, `proyección con factor ${factor}: trae cuota_limite_base (${p.cuota_limite_base})`);
    escribir(`cronograma__15000-12-${tag}.res.json`, await llamar('POST', '/agent/cronograma', {
      proyeccion_id: p.proyeccion_id || 'PRY-STATELESS', periodos: p.periodos,
      parametros: { ...PARAMETROS, factor_capacidad: factor, monto: 15000, plazo_meses: 12 }, voluntad_pago: VOLUNTAD,
      escenarios_stress: STRESS, alertas_proyeccion: p.alertas || [],
    }));
  }

  console.log('\n5 · Reporte');
  for (const id of ['15000-12', '30000-12']) {
    const plazo = Number(id.split('-')[1]);
    escribir(`reporte__${id}.res.json`, await llamar('POST', '/agent/reporte', {
      expediente_id: 'EXP-2027-0001', negocio: NEGOCIO, proyeccion: proy[plazo], cronograma: crono[id],
    }));
  }

  // ---------- Invariantes (spec-pack/01 E-1, E-2; 03 RN-004, RN-010, RN-011) ----------
  console.log('\nInvariantes');
  // Proyección: lo que la web dibuja y muestra sin calcular (RN-019, PA-074)
  const p12 = proy[12];
  revisar(Number(p12.factor_aplicado) === 0.85, `proyección a 12: factor_aplicado 0.85 (API: ${p12.factor_aplicado})`);
  revisar(p12.utilidad_promedio_historica != null && p12.cuota_limite_base != null,
    `proyección a 12: trae utilidad neta estimada y cuota límite (${p12.utilidad_promedio_historica} · ${p12.cuota_limite_base})`);
  revisar((p12.extract_by || []).length > 0 && !!p12.posicion_actual_macrociclo?.diagnostico,
    `proyección a 12: trae el sustento (${(p12.extract_by || []).length} pasos y diagnóstico)`);
  const c = crono['15000-12'];
  const filas = c.cronograma_adaptado || [];
  revisar(c.viable === true, '15,000 a 12: viable');
  revisar(Math.abs((c.comparacion?.cuota_fija ?? 0) - 1445.69) <= 0.05, `15,000 a 12: cuota fija 1,445.69 (API: ${c.comparacion?.cuota_fija})`);
  revisar(filas.length === 12, '15,000 a 12: 12 cuotas');
  revisar(filas.every((f) => f.cuota <= f.capacidad + 0.5), '15,000 a 12: ninguna cuota adaptada supera su capacidad (tolerancia S/ 0.50)');
  revisar(Math.abs(filas.at(-1)?.saldo_final ?? 1) <= 0.01, '15,000 a 12: saldo final 0.00');
  // Conteos con la proyección de la API (75% histórico + 25% sector): fija 1 y 5, no 2 y 6 (PLN-PA-053)
  revisar(c.comparacion?.meses_sobre_capacidad?.fija === 1 && c.comparacion?.meses_sobre_capacidad?.adaptada === 0,
    `15,000 a 12: meses sobre capacidad fija 1 → adaptada 0 (API: ${JSON.stringify(c.comparacion?.meses_sobre_capacidad)})`);
  revisar(c.sugerencias == null, '15,000 a 12: sugerencias es null');
  const prom = (fase) => { const xs = filas.filter((f) => f.fase === fase).map((f) => f.capital); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN; };
  revisar(prom('cima') > prom('valle'), '15,000 a 12: más capital en las cimas que en los valles');
  const s30 = (c.stress_test || []).find((s) => Math.abs(s.caida_utilidad - 0.30) < 1e-9);
  revisar(s30?.meses_sobre_capacidad_fija === 5 && s30?.meses_sobre_capacidad_adaptada === 0,
    `15,000 a 12: stress −30% fija 5 → adaptada 0 (API: ${s30?.meses_sobre_capacidad_fija} → ${s30?.meses_sobre_capacidad_adaptada})`);
  const c30 = crono['30000-12'];
  revisar(c30.viable === false, '30,000 a 12: no viable');
  revisar((c30.restricciones_incumplidas || []).length > 0, `30,000 a 12: trae restricciones incumplidas (${JSON.stringify(c30.restricciones_incumplidas)})`);
  revisar(c30.sugerencias?.monto_maximo_viable === 29400, `30,000 a 12: monto máximo viable 29,400 (API: ${c30.sugerencias?.monto_maximo_viable})`);
  revisar(JSON.stringify(c30.sugerencias?.plazos_viables) === '[18,24]', `30,000 a 12: plazos viables [18, 24] (API: ${JSON.stringify(c30.sugerencias?.plazos_viables)})`);
  revisar(crono.maximo?.viable === true, 'monto máximo a 12: viable');
  revisar(crono['30000-18'].viable === true, '30,000 a 18: viable');
  revisar(crono['30000-24'].viable === true, '30,000 a 24: viable');

  // Cierre del guion de la demo (PLN-PA-052): el plazo más seguro es el que no supera la capacidad con −10%
  console.log('\nCierre de la demo (meses del plan adaptado sobre capacidad con −10%)');
  for (const id of ['30000-18', '30000-24']) {
    const s10 = (crono[id].stress_test || []).find((x) => Math.abs(x.caida_utilidad - 0.10) < 1e-9);
    console.log(`  ${id}: ${s10?.meses_sobre_capacidad_adaptada ?? 'sin dato'}${s10?.meses_sobre_capacidad_adaptada === 0 ? '  ← sirve para el cierre' : ''}`);
  }

  // ---------- Limpieza de los fixtures del generador anterior (motor del prototipo) ----------
  const viejos = fs.readdirSync(SALIDA).filter((f) => f.endsWith('.json') && !escritos.includes(f));
  for (const f of viejos) fs.unlinkSync(path.join(SALIDA, f));
  if (viejos.length) console.log(`\nSe quitaron ${viejos.length} fixtures del formato anterior: ${viejos.join(', ')}`);

  console.log(`\n${escritos.length} fixtures grabados en src/demo/fixtures/calzado/.`);
  if (fallos.length) {
    console.log(`\n${fallos.length} invariantes fallan. Los fixtures se grabaron igual; conversar con el Dev API antes de usarlos en la demo:`);
    for (const f of fallos) console.log(`  - ${f}`);
    process.exit(2);
  }
  console.log('\nInvariantes OK.');
}

main().catch((e) => {
  console.error(`\nError: ${e.message}\nNo se quitaron los fixtures anteriores.`);
  process.exit(1);
});
