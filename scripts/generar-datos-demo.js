// Genera los datos sintéticos de la demo (no calcula nada financiero: los números del plan vienen de la API):
//   1. supabase/seed.sql: plantilla del expediente de S/ 30,000 a 12 meses en `proyectado` (PLN-PA-076, PLN-PA-080),
//      con la respuesta de /agent/proyeccion tal cual la grabó scripts/grabar-fixtures.js.
//   2. public/plantillas/plantilla-datos-negocio.xlsx: el formato vacío de PLN-RN-020 con una fila de ejemplo.
//   3. public/plantillas/caso-dorado.xlsx: los 12 meses del caso dorado + 3 errores sembrados (PLN-T-005):
//      feb con ventas 200,000 (no cuadra), jun "Estimado por entrevista" y la fila 2025-12 (fuera del periodo).
// Uso: node scripts/generar-datos-demo.js   (después de grabar los fixtures)

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { VENTAS, COMPRAS, FIJOS, GASTO_FAMILIAR, HISTORICO, NEGOCIO, ENTREVISTA, EXPEDIENTE, REFERENCIAS, PARAMETROS, VOLUNTAD } = require('./caso-dorado');

const RAIZ = path.join(__dirname, '..');
const FIX = path.join(RAIZ, 'src', 'demo', 'fixtures', 'calzado');
const leer = (n) => JSON.parse(fs.readFileSync(path.join(FIX, n), 'utf8'));

// ---------- 1. seed.sql ----------
const meses = HISTORICO.map((h) => ({
  mes: h.mes, ventas: h.ventas, costo_ventas: h.compras, gastos_negocio: h.fijos, un_archivo: h.un,
  saldo_disponible: h.un - GASTO_FAMILIAR, fuente: 'Registro de ventas y compras', observacion: null,
}));
const plantilla = {
  expediente: {
    ...EXPEDIENTE, monto: 30000, plazo_meses: 12, cliente_documento: '4•••••21',
    provincia: 'Trujillo', fecha_desembolso: PARAMETROS.desembolso, periodo_desde: '2026-01', periodo_hasta: '2026-12',
    meses_sin_pago: 0, factor_capacidad: 0.85, factor_sugerido: 0.85, factor_version: 'F-2026-01',
    voluntad_pago: 'positiva', voluntad_comentario: VOLUNTAD.resumen_referencias,
  },
  referencias: REFERENCIAS,
  meses,
  entrevista: { origen: 'ia', consolidado: ENTREVISTA },
  proyeccion: {
    entrada: {
      negocio: NEGOCIO, historico_mensual: HISTORICO, entrevista: ENTREVISTA, plazo_meses: 12,
      desembolso: PARAMETROS.desembolso, factor_capacidad: 0.85, aplicar_ajuste_climatico: false, aplicar_consulta_externa: false,
    },
    salida: leer('proyeccion__12.res.json'),
  },
};
const json = JSON.stringify(plantilla).replace(/'/g, "''");
fs.writeFileSync(path.join(RAIZ, 'supabase', 'seed.sql'),
`-- Generado con: node scripts/generar-datos-demo.js (no editar a mano).
-- Plantilla del expediente de S/ 30,000 a 12 meses de la demo (PLN-PA-076, PLN-PA-080). Datos sintéticos.
-- rpc_preparar_demo la copia a cada sesión nueva. Se puede volver a correr: reemplaza la plantilla.
insert into public.plantillas_demo (clave, datos)
values ('calzado-30000-12', '${json}'::jsonb)
on conflict (clave) do update set datos = excluded.datos;
`);

// ---------- 2 y 3. Excel ----------
const COLUMNAS = ['Mes', 'Ventas (S/)', 'Costo de ventas (S/)', 'Margen bruto %', 'Gastos del negocio (S/)',
  'Utilidad neta operativa (S/)', 'Saldo disponible (S/)', 'Fuente del dato', 'Observación del asesor'];
const fila = (mes, v, c, g, un, saldo, fuente, obs) =>
  [mes, v, c, Math.round(((v - c) / v) * 1000) / 10, g, un, saldo, fuente, obs || ''];

const OUT = path.join(RAIZ, 'public', 'plantillas');
fs.mkdirSync(OUT, { recursive: true });

function guardar(nombre, filas) {
  const ws = XLSX.utils.aoa_to_sheet([COLUMNAS, ...filas]);
  ws['!cols'] = COLUMNAS.map((c) => ({ wch: Math.max(14, c.length + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Datos del negocio');
  XLSX.writeFile(wb, path.join(OUT, nombre));
}

guardar('plantilla-datos-negocio.xlsx', [
  fila('2026-01', 18310, 11050, 2060, 5200, 3800, 'Registro de ventas y compras', 'Fila de ejemplo: bórrala y escribe tus meses'),
]);

const filas = [fila('2025-12', 18610, 11140, 2060, 5410, 4010, 'Registro de ventas y compras', 'Mes del año anterior')];
VENTAS.forEach((v, i) => {
  const mes = `2026-${String(i + 1).padStart(2, '0')}`;
  const un = v - COMPRAS[i] - FIJOS;
  if (i === 1) filas.push(fila(mes, 200000, COMPRAS[i], FIJOS, un, un - GASTO_FAMILIAR, 'Registro de ventas y compras', 'Campaña escolar'));
  else if (i === 5) filas.push(fila(mes, v, COMPRAS[i], FIJOS, un, un - GASTO_FAMILIAR, 'Estimado por entrevista', 'No guardó las boletas de junio'));
  else filas.push(fila(mes, v, COMPRAS[i], FIJOS, un, un - GASTO_FAMILIAR, 'Registro de ventas y compras'));
});
const sum = (k) => HISTORICO.reduce((a, h) => a + h[k], 0);
filas.push([], ['Total 12 meses', sum('ventas'), sum('compras'), '', FIJOS * 12, sum('un'), '', '', '']);
filas.push(['Promedio mensual', Math.round(sum('ventas') / 12), Math.round(sum('compras') / 12), '', FIJOS, Math.round(sum('un') / 12), '', '', '']);
guardar('caso-dorado.xlsx', filas);

console.log('Listo: supabase/seed.sql, public/plantillas/plantilla-datos-negocio.xlsx y public/plantillas/caso-dorado.xlsx');
