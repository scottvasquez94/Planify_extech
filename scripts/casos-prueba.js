// Casos de prueba para el equipo (pedido de Scott, 2026-12-04): un Excel limpio de 12 meses de 2026 por rubro,
// en el formato de PLN-RN-020, en public/plantillas/casos/<clave>.xlsx. Datos 100% sintéticos.
// Las ventas siguen el ciclo típico de cada rubro; la utilidad del archivo es ventas − costo − gastos (dato de prueba,
// no un cálculo de la web). Los datos del cliente para "Prellenar" están en src/demo/casos.ts (misma clave).
// Uso: node scripts/casos-prueba.js

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

// estacionalidad: multiplicador de ventas de ene a dic
const CASOS = [
  { clave: 'agro', base: 14000, costo: 0.55, fijos: 1500, familiar: 1800,
    est: [0.6, 0.6, 0.7, 0.9, 1.2, 1.5, 1.6, 1.4, 1.1, 0.9, 0.8, 0.7],
    estimado: { mes: 3, obs: 'Vendió en chacra sin boleta: monto según el cliente' } },
  { clave: 'ropa', base: 11000, costo: 0.62, fijos: 1700, familiar: 1500,
    est: [0.8, 0.7, 0.9, 0.8, 1.1, 0.9, 1.5, 0.8, 0.8, 0.9, 1.0, 1.9] },
  { clave: 'restaurante', base: 22000, costo: 0.45, fijos: 5200, familiar: 2200,
    est: [1.3, 1.4, 1.0, 0.8, 0.9, 0.8, 1.2, 0.9, 0.8, 0.9, 1.0, 1.3] },
  { clave: 'bodega', base: 15000, costo: 0.78, fijos: 900, familiar: 1300,
    est: [1.0, 0.95, 1.0, 0.95, 1.0, 0.95, 1.1, 1.0, 0.95, 1.0, 1.05, 1.3] },
  { clave: 'panaderia', base: 12000, costo: 0.52, fijos: 2100, familiar: 1400,
    est: [0.9, 0.9, 0.9, 1.0, 0.9, 0.9, 1.2, 0.9, 0.9, 1.0, 1.1, 1.9] },
  { clave: 'ferreteria', base: 25000, costo: 0.72, fijos: 2600, familiar: 2000,
    est: [0.6, 0.6, 0.7, 0.9, 1.1, 1.2, 1.3, 1.3, 1.2, 1.1, 1.0, 0.8] },
  { clave: 'confeccion', base: 16000, costo: 0.58, fijos: 2400, familiar: 1600,
    est: [1.8, 2.0, 1.4, 0.6, 0.6, 0.7, 1.1, 0.6, 0.6, 0.7, 0.8, 1.1] },
  { clave: 'mototaxi', base: 4500, costo: 0.35, fijos: 450, familiar: 1100,
    est: [1.3, 1.4, 1.2, 0.9, 0.9, 0.85, 1.0, 0.9, 0.9, 0.95, 0.95, 1.1] },
];

const COLUMNAS = ['Mes', 'Ventas (S/)', 'Costo de ventas (S/)', 'Margen bruto %', 'Gastos del negocio (S/)',
  'Utilidad neta operativa (S/)', 'Saldo disponible (S/)', 'Fuente del dato', 'Observación del asesor'];
const r10 = (x) => Math.round(x / 10) * 10;

const OUT = path.join(__dirname, '..', 'public', 'plantillas', 'casos');
fs.mkdirSync(OUT, { recursive: true });

for (const c of CASOS) {
  const filas = c.est.map((m, i) => {
    const v = r10(c.base * m);
    const costo = r10(v * c.costo);
    const un = v - costo - c.fijos;
    const est = c.estimado && c.estimado.mes === i;
    return [`2026-${String(i + 1).padStart(2, '0')}`, v, costo, Math.round(((v - costo) / v) * 1000) / 10, c.fijos, un,
      un - c.familiar, est ? 'Estimado por entrevista' : 'Registro de ventas y compras', est ? c.estimado.obs : ''];
  });
  const ws = XLSX.utils.aoa_to_sheet([COLUMNAS, ...filas]);
  ws['!cols'] = COLUMNAS.map((t) => ({ wch: Math.max(14, t.length + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Datos del negocio');
  XLSX.writeFile(wb, path.join(OUT, `${c.clave}.xlsx`));
  const prom = Math.round(filas.reduce((a, f) => a + f[5], 0) / 12);
  console.log(`${c.clave}.xlsx · utilidad promedio S/ ${prom}`);
}
