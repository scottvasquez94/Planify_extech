// RETIRADO (2026-12-03, PLN-PA-042/043): la web se adaptó a la API publicada. Los fixtures ahora se graban de la API real con scripts/grabar-fixtures.js.
// Se conserva solo como referencia del motor del prototipo (valores "ref. prototipo" de spec-pack/01). No lo uses para el modo demo.

// Genera las respuestas de ejemplo (fixtures) del caso dorado para el modo demo de la web.
// Fuente de los números: el motor del prototipo del MVP (JS), que es el oráculo del equipo (spec-pack/00 P-4).
// Uso: node scripts/generar-fixtures.js   → escribe en src/demo/fixtures/calzado/
// No llama a ninguna API ni usa dependencias.

const fs = require('fs');
const path = require('path');

const SALIDA = path.join(__dirname, '..', 'src', 'demo', 'fixtures', 'calzado');

// ---------- Datos sintéticos del caso dorado (spec-pack/01) ----------
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const VENTAS = [18310, 20000, 15910, 8720, 10180, 7350, 14840, 7140, 8330, 10530, 14290, 19590];
const COMPRAS = [11050, 11940, 9650, 4760, 5820, 3740, 8980, 3580, 4470, 6070, 8630, 11730];
const FIJOS = [
  { concepto: 'Alquiler del taller', monto: 600, dia: 5 },
  { concepto: 'Luz y agua', monto: 260, dia: 10 },
  { concepto: 'Pago al ayudante', monto: 1200, dia: 28 },
];
const TOTAL_FIJOS = FIJOS.reduce((s, f) => s + f.monto, 0); // 2060
const UN = VENTAS.map((v, m) => v - COMPRAS[m] - TOTAL_FIJOS); // [5200, 6000, …]

const PARAM = { tea: 0.30, factor_capacidad: 0.85, seguro_mensual: 0.0008, desembolso: '2027-01-15', dia_pago: 15 };
const STRESS = [0.10, 0.20, 0.30];

// ---------- Utilidades ----------
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const r4 = (x) => Math.round((x + Number.EPSILON) * 10000) / 10000;
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.toISOString().slice(0, 10);
const mesIso = (d) => d.toISOString().slice(0, 7);
// Mediana = valor central superior: posición floor(n/2) desde 0 (spec-pack/03 RN-043).
const mediana = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const fase = (cap, med) => (cap >= 1.25 * med ? 'cima' : cap <= 0.80 * med ? 'valle' : 'transicion');

function escribir(nombre, obj) {
  fs.mkdirSync(SALIDA, { recursive: true });
  fs.writeFileSync(path.join(SALIDA, nombre), JSON.stringify(obj, null, 2) + '\n');
  console.log('  ', nombre);
}

// ---------- Proyección (calzado: perfil del sector = índice del cliente, RN-040 / PA-005) ----------
function proyeccion(plazo) {
  const prom = UN.reduce((s, x) => s + x, 0) / 12;
  const cv = Math.sqrt(UN.reduce((s, x) => s + (x - prom) ** 2, 0) / 12) / prom;
  const periodos = [];
  for (let t = 1; t <= plazo; t++) {
    const d = new Date(Date.UTC(2027, t, 15));
    const m = d.getUTCMonth();
    periodos.push({ periodo: t, mes: mesIso(d), m });
  }
  const med = mediana(periodos.map((p) => UN[p.m]));
  const salida = periodos.map((p) => {
    const ingresos = VENTAS[p.m]; // UN ÷ margen del mismo mes = ventas del mes
    return {
      periodo: p.periodo, mes: p.mes,
      ingresos: r2(ingresos), costos: r2(ingresos - UN[p.m]), utilidad_neta: r2(UN[p.m]),
      otras_deudas: 0, capacidad_base: r2(UN[p.m]),
      indice_estacional: r2(UN[p.m] / prom), fase: fase(UN[p.m], med), confianza: 'alta',
    };
  });
  const cuenta = (f) => salida.filter((p) => p.fase === f).length;
  return {
    metodo: 'indice_cliente_75_sector_25',
    utilidad_promedio_historica: r2(prom),
    mediana_capacidad: r2(med),
    coeficiente_variacion: r2(cv),
    volatil: cv > 0.6,
    periodos: salida,
    resumen: { cimas: cuenta('cima'), valles: cuenta('valle'), transiciones: cuenta('transicion'), periodos_confianza_media: 0 },
  };
}

// ---------- Motor del prototipo (cuota fija, plan adaptado por holgura α, stress, TCEA) ----------
function motor(monto, n) {
  const { tea, factor_capacidad: f, seguro_mensual: seg } = PARAM;
  const d0 = Date.UTC(2027, 0, 15);
  const fechas = [], dias = [];
  for (let t = 1; t <= n; t++) fechas.push(new Date(Date.UTC(2027, t, 15)));
  fechas.forEach((d, t) => dias.push(Math.round((d - (t ? fechas[t - 1] : d0)) / 864e5)));
  const un = fechas.map((d) => UN[d.getUTCMonth()]);
  const cap = un.map((u) => u * f);

  const correr = (fn) => {
    let s = monto; const r = [];
    for (let t = 0; t < n; t++) {
      const i = s * (Math.pow(1 + tea, dias[t] / 360) - 1), g = s * seg;
      let k = fn(t, i, g);
      k = t < n - 1 ? Math.min(Math.max(k, 0), s) : s;
      r.push({ i, g, k, c: i + g + k, s0: s, sinCobertura: cap[t] < i + g });
      s -= k;
    }
    return r;
  };

  // Cuota fija por búsqueda binaria
  let lo = 0, hi = monto * 2, cf;
  for (let it = 0; it < 80; it++) {
    cf = (lo + hi) / 2;
    const r = correr((t, i, g) => cf - i - g), L = r[n - 1];
    L.k > cf - L.i - L.g ? (lo = cf) : (hi = cf);
  }
  const fija = correr((t, i, g) => cf - i - g);

  // Plan adaptado: el menor α que cancela en plazo
  const adapt = (a) => correr((t, i, g) => a * (cap[t] - i - g));
  const residuo = (a) => { const r = adapt(a), L = r[n - 1]; return L.k - Math.max(0, a * (cap[n - 1] - L.i - L.g)); };
  let a = 1;
  const viableCancelacion = residuo(1) <= 1e-6;
  if (viableCancelacion) { lo = 0; hi = 1; for (let it = 0; it < 80; it++) { a = (lo + hi) / 2; residuo(a) > 0 ? (lo = a) : (hi = a); } a = hi; }
  const ad = adapt(a);
  const sinCobertura = ad.map((q, t) => (q.sinCobertura ? t : -1)).filter((t) => t >= 0);
  const viable = viableCancelacion && sinCobertura.length === 0;

  const sobre = (r, s) => r.filter((q, t) => q.c > cap[t] * (1 - s) + 0.5).length;
  const suma = (r, k) => r.reduce((x, y) => x + y[k], 0);
  const maxRatio = (r) => Math.max(...r.map((x, t) => x.c / un[t]));
  const tcea = (r) => { // tasa anual base 360 que iguala el VP de las cuotas al monto (RN-008)
    let acum = 0; const D = dias.map((d) => (acum += d));
    let lo2 = 0, hi2 = 2;
    for (let it = 0; it < 200; it++) {
      const x = (lo2 + hi2) / 2;
      const vp = r.reduce((s, q, t) => s + q.c / Math.pow(1 + x, D[t] / 360), 0);
      vp > monto ? (lo2 = x) : (hi2 = x);
    }
    return (lo2 + hi2) / 2;
  };

  return { n, fechas, dias, un, cap, cf, fija, ad, a, viable, viableCancelacion, sinCobertura, residuo: residuo(1), sobre, suma, maxRatio, tcea };
}

function cronograma(monto, plazo) {
  const m = motor(monto, plazo);
  const proy = proyeccion(plazo);
  const fases = proy.periodos.map((p) => p.fase);
  const mesTxt = (t) => `${MESES[m.fechas[t].getUTCMonth()]} ${m.fechas[t].getUTCFullYear()}`;

  const restricciones = [];
  m.sinCobertura.forEach((t) => restricciones.push({
    restriccion: 'capacidad_periodo', periodo: t + 1,
    detalle: `En ${mesTxt(t)} la capacidad (S/ ${r2(m.cap[t]).toFixed(2)}) no cubre seguro + interés`,
  }));
  if (!m.viableCancelacion) restricciones.push({
    restriccion: 'cancelacion_en_plazo', periodo: plazo,
    detalle: `La capacidad acumulada no alcanza: quedarían S/ ${r2(m.residuo).toFixed(2)} por pagar en la cuota ${plazo} (${mesTxt(plazo - 1)})`,
  });

  let sugerencias = null;
  if (!m.viable) {
    let max = Math.floor(monto / 100) * 100;
    while (max > 0 && !motor(max, plazo).viable) max -= 100;
    sugerencias = {
      monto_maximo_viable: max,
      plazos_viables: [6, 9, 12, 18, 24].filter((p) => p > plazo && motor(monto, p).viable),
    };
  }

  const filaBase = (q, t) => ({
    n: t + 1, fecha: iso(m.fechas[t]), dias: m.dias[t],
    cuota: r2(q.c), seguro: r2(q.g), interes: r2(q.i), capital: r2(q.k), saldo_final: r2(q.s0 - q.k),
  });
  const cAd = m.ad.map((q) => q.c);

  return {
    viable: m.viable,
    uso_holgura: r4(m.a),
    restricciones_incumplidas: restricciones,
    sugerencias,
    cronograma_adaptado: m.ad.map((q, t) => ({
      ...filaBase(q, t), capacidad: r2(m.cap[t]), fase: fases[t], supera_capacidad: q.c > m.cap[t] + 0.5,
    })),
    cronograma_fijo: m.fija.map((q, t) => ({ ...filaBase(q, t), supera_capacidad: q.c > m.cap[t] + 0.5 })),
    comparacion: {
      cuota_fija: r2(m.cf),
      cuota_adaptada_min: r2(Math.min(...cAd)), cuota_adaptada_max: r2(Math.max(...cAd)),
      meses_sobre_capacidad: { fija: m.sobre(m.fija, 0), adaptada: m.sobre(m.ad, 0) },
      max_cuota_sobre_utilidad: { fija: r4(m.maxRatio(m.fija)), adaptada: r4(m.maxRatio(m.ad)) },
      intereses: { fija: r2(m.suma(m.fija, 'i')), adaptada: r2(m.suma(m.ad, 'i')) },
      seguros: { fija: r2(m.suma(m.fija, 'g')), adaptada: r2(m.suma(m.ad, 'g')) },
      tcea: { fija: r4(m.tcea(m.fija)), adaptada: r4(m.tcea(m.ad)) },
    },
    stress_test: STRESS.map((s) => ({
      caida_utilidad: s, meses_sobre_capacidad_fija: m.sobre(m.fija, s), meses_sobre_capacidad_adaptada: m.sobre(m.ad, s),
    })),
  };
}

// ---------- Movimientos del OCR: 61 (24 de libretas + 37 recibos), con 3 errores a propósito ----------
function movimientosOcr() {
  const docs = { 'DOC-1': [], 'DOC-2': [], 'DOC-3': [], 'DOC-4': [], 'DOC-5': [] };
  const conf = (k) => r2(0.88 + ((k * 37) % 11) / 100); // 0.88–0.98, determinista
  let k = 0;
  for (let m = 0; m < 12; m++) {
    const doc = `DOC-${Math.floor(m / 3) + 1}`; // una libreta por trimestre (ventas y compras)
    const fecha = `2026-${pad(m + 1)}-28`;
    docs[doc].push({ fecha, tipo: 'venta', concepto: `Ventas de ${MESES[m]} (libreta)`, monto: VENTAS[m], confianza: conf(k++) });
    docs[doc].push({ fecha, tipo: 'compra', concepto: `Compra de cuero e insumos de ${MESES[m]} (libreta)`, monto: COMPRAS[m], confianza: conf(k++) });
  }
  docs['DOC-5'].push({ fecha: '2025-12-10', tipo: 'gasto_fijo', concepto: 'Luz y agua (recibo de dic 2025)', monto: 260, confianza: 0.95 });
  for (let m = 0; m < 12; m++) for (const f of FIJOS) {
    docs['DOC-5'].push({ fecha: `2026-${pad(m + 1)}-${pad(f.dia)}`, tipo: 'gasto_fijo', concepto: f.concepto, monto: f.monto, confianza: conf(k++) });
  }
  for (const id in docs) docs[id] = docs[id].map((mv, j) => ({ mov_ref: `${id}-${pad(j + 1)}`, ...mv }));
  // Errores sembrados (spec-pack/01): venta de feb leída 200,000; compra de jul con baja confianza.
  const feb = docs['DOC-1'].find((x) => x.tipo === 'venta' && x.fecha.startsWith('2026-02'));
  feb.monto = 200000; feb.confianza = 0.91;
  const jul = docs['DOC-3'].find((x) => x.tipo === 'compra' && x.fecha.startsWith('2026-07'));
  jul.confianza = 0.62;
  return docs;
}

function revisar(todos) {
  const medPorTipo = {};
  for (const t of ['venta', 'compra', 'gasto_fijo']) medPorTipo[t] = mediana(todos.filter((x) => x.tipo === t).map((x) => x.monto));
  const res = [];
  for (const mv of todos) {
    const med = medPorTipo[mv.tipo];
    if (mv.fecha < '2026-01-01' || mv.fecha > '2026-12-31') {
      res.push({ mov_ref: mv.mov_ref, alerta: 'fecha_fuera_de_rango', motivo: 'Fecha fuera del periodo evaluado (2026)', monto_sugerido: null, accion_sugerida: 'excluir' });
    } else if (mv.monto > 5 * med) {
      const s = mv.monto / 10, ok = s >= 0.5 * med && s <= 2 * med;
      res.push({ mov_ref: mv.mov_ref, alerta: 'atipico',
        motivo: `Monto ${Math.round(mv.monto / med)} veces mayor que la mediana de su tipo (S/ ${med.toLocaleString('en-US')})${ok ? ': posible cero de más' : ''}`,
        monto_sugerido: ok ? r2(s) : null, accion_sugerida: ok ? 'usar_sugerido' : 'confirmar' });
    } else if (mv.confianza < 0.85) {
      res.push({ mov_ref: mv.mov_ref, alerta: 'baja_confianza', motivo: `Confianza ${Math.round(mv.confianza * 100)}%, menor que 85%`, monto_sugerido: null, accion_sugerida: 'confirmar' });
    }
  }
  return { movimientos: res, requieren_revision: res.length };
}

// ---------- Generación ----------
console.log('Escribiendo en', SALIDA);

escribir('salud__base.res.json', { estado: 'ok', version_contrato: 'v1', ia_disponible: true });

const docs = movimientosOcr();
let latencia = 1980;
for (const id in docs) {
  escribir(`ocr-extraer__${id}.res.json`, { documento_id: id, movimientos: docs[id], prompt_version: id === 'DOC-5' ? 'ocr-recibos-v1' : 'ocr-libreta-v1', latencia_ms: (latencia += 160) });
}
const todos = Object.values(docs).flat();
escribir('movimientos-revisar__base.res.json', revisar(todos));

// Movimientos ya validados (para la carga manual / importar JSON, HU-005)
const validados = todos
  .filter((x) => x.fecha >= '2026-01-01')
  .map((x) => ({ fecha: x.fecha, tipo: x.tipo, concepto: x.concepto, monto: x.monto === 200000 ? 20000 : x.monto }));
escribir('carga-manual__validados.json', { movimientos: validados });

const preguntas = [
  ['meses_altos', '¿En qué meses vende más?'],
  ['meses_bajos', '¿Y en qué meses vende menos?'],
  ['meses_compra_fuerte', '¿En qué meses compra más mercadería o insumos?'],
  ['campanas', '¿Qué campañas, ferias o temporadas influyen en su negocio?'],
  ['gastos_fijos', '¿Qué gastos fijos tiene al mes y de cuánto son?'],
  ['otras_deudas', '¿Tiene otros préstamos u otros ingresos?'],
];
escribir('entrevista-preguntas__base.res.json', { preguntas: preguntas.map(([id, texto], i) => ({ pregunta_id: id, orden: i + 1, texto })) });

// Respuestas del caso dorado (también sirven como "respuestas sugeridas" en modo demo)
const turnos = {
  meses_altos: ['Diciembre, enero y febrero por la campaña escolar, y julio por Fiestas Patrias', { meses: [12, 1, 2, 7] }],
  meses_bajos: ['Abril, junio y agosto son flojos', { meses: [4, 6, 8] }],
  meses_compra_fuerte: ['Compro fuerte en noviembre, diciembre y enero para la campaña', { meses: [11, 12, 1] }],
  campanas: ['La campaña escolar, Fiestas Patrias y Navidad', { campanas: ['Campaña escolar', 'Fiestas Patrias', 'Navidad'] }],
  gastos_fijos: ['Pago 600 de alquiler, unos 260 de luz y agua, y 1,200 al ayudante', { items: FIJOS.map(({ concepto, monto }) => ({ concepto, monto })), total_mensual: TOTAL_FIJOS }],
  otras_deudas: ['No tengo otros préstamos', { tiene: false, cuota_mensual: null, detalle: 'No tiene otros préstamos' }],
};
for (const id in turnos) {
  escribir(`entrevista-turno__${id}.res.json`, { pregunta_id: id, respuesta_texto: turnos[id][0], dato_extraido: turnos[id][1], prompt_version: 'entrevista-v1' });
}
escribir('entrevista-contrastar__base.res.json', { alertas: [] });
escribir('entrevista-contrastar__contradiccion.res.json', { alertas: [
  { tipo: 'discrepancia', mes: 3, detalle: 'Declara marzo como mes bajo, pero los documentos no lo ubican entre los 6 de menor utilidad' },
] });

escribir('proyeccion__12.res.json', proyeccion(12));
escribir('proyeccion__18.res.json', proyeccion(18));

const escenarios = [[15000, 12], [30000, 12], [29300, 12], [30000, 18]];
const crons = {};
for (const [monto, plazo] of escenarios) {
  crons[`${monto}-${plazo}`] = cronograma(monto, plazo);
  escribir(`cronograma__${monto}-${plazo}.res.json`, crons[`${monto}-${plazo}`]);
}

// Narrativa: solo cifras que vienen en la entrada (RN-050)
const c = crons['15000-12'].comparacion, st = crons['15000-12'].stress_test[2];
const p12 = proyeccion(12);
const fmt = (x) => Math.round(x).toLocaleString('en-US');
escribir('reporte-narrativa__15000-12.res.json', {
  resumen_ejecutivo:
    `El negocio (fabricación de calzado, El Porvenir) genera una utilidad neta promedio de S/ ${fmt(p12.utilidad_promedio_historica)} al mes, ` +
    `con 3 meses de cima (feb, dic y ene) y 6 de valle (abr, may, jun, ago, sep y oct). ` +
    `Una cuota fija de S/ ${fmt(c.cuota_fija)} superaría la capacidad de pago en ${c.meses_sobre_capacidad.fija} meses y llegaría al ${Math.round(c.max_cuota_sobre_utilidad.fija * 100)}% de la utilidad. ` +
    `El plan adaptado, con cuotas entre S/ ${fmt(c.cuota_adaptada_min)} y S/ ${fmt(c.cuota_adaptada_max)}, no supera la capacidad en ningún mes y su cuota máxima es el ${Math.round(c.max_cuota_sobre_utilidad.adaptada * 100)}% de la utilidad. ` +
    `Con una caída de ${Math.round(st.caida_utilidad * 100)}% en la utilidad, la cuota fija superaría la capacidad en ${st.meses_sobre_capacidad_fija} meses y el plan adaptado en ${st.meses_sobre_capacidad_adaptada}. ` +
    `Ambos planes tienen la misma TCEA (${(c.tcea.fija * 100).toFixed(2)}%); cambia el reparto, no el precio.`,
  origen: 'ia', cifras_verificadas: true, prompt_version: 'reporte-v1',
});
const inv = crons['30000-12'];
escribir('reporte-narrativa__30000-12.res.json', {
  resumen_ejecutivo:
    `Con S/ 30,000 a 12 meses el plan no es viable: ${inv.restricciones_incumplidas[0].detalle.charAt(0).toLowerCase() + inv.restricciones_incumplidas[0].detalle.slice(1)}. ` +
    `El monto máximo viable a 12 meses es S/ ${fmt(inv.sugerencias.monto_maximo_viable)}` +
    (inv.sugerencias.plazos_viables.length ? `, y el monto solicitado es viable a ${inv.sugerencias.plazos_viables.join(' o ')} meses.` : '.'),
  origen: 'plantilla', cifras_verificadas: true, prompt_version: 'reporte-plantilla-v1',
});

// Resumen para revisar contra spec-pack/01
const g = crons['15000-12'];
console.log('\nCaso dorado:', JSON.stringify({ viable: g.viable, alfa: g.uso_holgura, ...g.comparacion, stress: g.stress_test.map((s) => [s.meses_sobre_capacidad_fija, s.meses_sobre_capacidad_adaptada]) }));
for (const k of ['30000-12', '29300-12', '30000-18']) {
  const x = crons[k];
  console.log(k, JSON.stringify({ viable: x.viable, alfa: x.uso_holgura, restricciones: x.restricciones_incumplidas, sugerencias: x.sugerencias, ultima_cuota: x.cronograma_adaptado.at(-1).cuota }));
}
console.log('Proyección 12:', JSON.stringify({ ...p12.resumen, mediana: p12.mediana_capacidad, promedio: p12.utilidad_promedio_historica, cv: p12.coeficiente_variacion, fases: p12.periodos.map((p) => p.fase[0]).join('') }));
console.log('Revisión:', JSON.stringify(revisar(todos)), 'movimientos:', todos.length);
