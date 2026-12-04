// PLN-T-058 · Recorrido del caso dorado de punta a punta (HU-015) y guion del S/ 30,000 (HU-010, HU-014 CA-3).
// Cada prueba abre un navegador nuevo: entra sola con una sesión anónima nueva (PLN-PA-080).
// OJO (PLN-PA-082): la bandeja es compartida y dev es la web del equipo. Estas pruebas crean y cambian expedientes
// que el equipo verá; no correrlas contra dev mientras el equipo prueba.
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const EXCEL = path.join(process.cwd(), 'public', 'plantillas', 'caso-dorado.xlsx');

async function verComo(page: Page, rol: 'asesor' | 'riesgos' | 'comite') {
  await page.getByLabel('Ver como').selectOption(rol);
  await expect(page).toHaveURL(/\/expedientes$/);
}

function tarjeta(page: Page, titulo: string) {
  return page.locator('section', { has: page.getByRole('heading', { name: titulo, exact: true }) });
}

test('caso dorado: registro → validación → entrevista → proyección → cronograma → reporte → Riesgos → Comité', async ({ page }) => {
  await page.goto('/expedientes');
  await expect(page.getByRole('heading', { name: 'Expedientes' })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('cell', { name: 'S/ 30,000' })).toBeVisible(); // expediente de demo (HU-001 CA-1)

  // 1 · Registro con el caso de demo y voluntad de pago (HU-002, HU-018)
  await page.getByRole('link', { name: 'Nuevo expediente' }).click();
  await page.locator('#caso').selectOption('calzado');
  await page.getByRole('button', { name: 'Prellenar' }).click();
  await page.getByRole('button', { name: 'Crear expediente' }).click();
  await expect(page).toHaveURL(/\/registro$/);
  const id = page.url().split('/').at(-2)!;
  await expect(page.getByText('2 de 2 referencias mínimas')).toBeVisible();
  await expect(page.locator('#cliente_documento')).toHaveValue('4•••••21');
  await page.getByRole('button', { name: 'Guardar evaluación' }).click();
  await expect(page.getByText('Voluntad positiva.')).toBeVisible();

  // 2 · Datos del negocio: Excel con 3 errores sembrados (HU-003, HU-004)
  await page.goto(`/expedientes/${id}/datos`);
  await page.locator('input[type=file]').setInputFiles(EXCEL);
  await page.getByRole('button', { name: 'Importar 13 meses' }).click();
  await expect(page.getByText('13 meses importados · 3 requieren revisión')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'S/ 3,800.00' }).first()).toBeVisible(); // saldo disponible de ene, tal cual

  // 3 · Validación: 1 corrección, 1 confirmación, 1 exclusión (HU-006)
  await page.getByRole('button', { name: /Revisar 3 pendientes/ }).click();
  await expect(page.getByText('Quedan 3 meses por revisar')).toBeVisible();
  const feb = tarjeta(page, 'feb 2026');
  await expect(feb.getByText('No cuadra: ventas − costo − gastos = S/ 186,000.00 y el archivo dice S/ 6,000.00')).toBeVisible();
  await feb.getByLabel('Ventas (S/)', { exact: true }).fill('20000');
  await feb.getByRole('button', { name: 'Guardar corrección' }).click();
  await expect(feb).toHaveCount(0);
  await tarjeta(page, 'jun 2026').getByRole('button', { name: 'Confirmar' }).click();
  await expect(tarjeta(page, 'jun 2026')).toHaveCount(0);
  await tarjeta(page, 'dic 2025').getByRole('button', { name: 'Excluir' }).click();
  await expect(page.getByText('Datos validados')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page).toHaveURL(/\/entrevista$/);

  // 4 · Entrevista guiada (HU-007)
  await page.getByRole('button', { name: 'Iniciar entrevista' }).click();
  const consolidado = page.getByRole('heading', { name: 'Consolidado de la entrevista' });
  for (let i = 0; i < 6 && !(await consolidado.isVisible()); i++) {
    const caja = page.getByLabel('Respuesta del cliente');
    await expect(caja.or(consolidado).first()).toBeVisible();
    if (await consolidado.isVisible()) break;
    await caja.fill('Respuesta del caso de demo');
    await page.getByRole('button', { name: 'Responder' }).click();
    await expect(caja.and(page.locator('textarea:placeholder-shown')).or(consolidado).first()).toBeVisible();
  }
  await expect(consolidado).toBeVisible();
  await page.getByRole('button', { name: 'Ir a la proyección →' }).click();

  // 5 · Proyección con el factor sugerido de la matriz (HU-008)
  await expect(page.getByText(/Sugerido 0\.85 · F-2026-01/)).toBeVisible();
  await page.getByRole('button', { name: 'Proyectar', exact: true }).click();
  await expect(page.getByRole('main').getByText('S/ 2,837', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/¿Por qué esta proyección\?/)).toBeVisible();
  await page.getByRole('button', { name: 'Ir al cronograma →' }).click();

  // 6 · Cronograma (HU-009)
  await page.getByRole('button', { name: 'Generar cronograma' }).click();
  await expect(page.getByText('Plan adaptado viable')).toBeVisible();
  await expect(page.getByRole('main').getByText('S/ 1,446', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('main').getByText('1 → 0', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: '¿Y si caen las ventas?' }).click();
  await expect(page.getByText('fija 5')).toBeVisible();
  await expect(page.getByText('adaptada 0')).toBeVisible();
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar cronograma (Excel)' }).click();
  expect((await descarga).suggestedFilename()).toMatch(/^cronograma-EXP-2027-\d{4}-v1\.xlsx$/);

  // 7 · Reporte y envío (HU-011)
  await page.getByRole('button', { name: 'Generar reporte →' }).click();
  await page.getByRole('button', { name: 'Generar reporte', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Resumen ejecutivo' })).toBeVisible();
  await page.getByRole('button', { name: 'Enviar a Riesgos' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Enviar a Riesgos' }).click();
  await expect(page).toHaveURL(/\/expedientes$/);

  // 8 · Riesgos da conformidad (HU-012) y el Comité aprueba (HU-013)
  await verComo(page, 'riesgos');
  await expect(page.getByRole('link', { name: 'Nuevo expediente' })).toHaveCount(0);
  await page.goto(`/expedientes/${id}/reporte`);
  await page.getByRole('button', { name: 'Conforme' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Conforme' }).click();
  await expect(page.getByText('En Comité').first()).toBeVisible();
  await verComo(page, 'comite');
  await page.goto(`/expedientes/${id}/reporte`);
  await page.getByRole('button', { name: 'Aprueba' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Aprueba' }).click();
  await expect(page.getByText('Aprobado').first()).toBeVisible();
});

test('S/ 30,000 a 12: no viable → aplicar S/ 29,300 (al límite) → 18 meses (HU-010)', async ({ page }) => {
  await page.goto('/expedientes');
  await page.getByRole('cell', { name: 'S/ 30,000' }).click();
  await expect(page).toHaveURL(/\/cronograma$/);
  await page.getByRole('button', { name: 'Generar cronograma' }).click();
  await expect(page.getByText('Alerta de inviabilidad')).toBeVisible();
  await expect(page.getByText('Monto máximo viable a 12 meses:')).toBeVisible();
  await page.getByRole('button', { name: 'Aplicar S/ 29,300' }).click();
  await expect(page.getByText('Plan viable pero al límite', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: '18 meses' }).click();
  await expect(page.getByText('Solicitado: S/ 30,000 · 12 meses → Propuesto: S/ 30,000 · 18 meses')).toBeVisible();
  await expect(page.getByText('Plan adaptado viable')).toBeVisible();
});

test('otra sesión ve los expedientes del equipo (PLN-PA-082)', async ({ browser }) => {
  const otra = await browser.newPage();
  await otra.goto('/expedientes');
  await expect(otra.getByRole('heading', { name: 'Expedientes' })).toBeVisible({ timeout: 60_000 });
  await expect(otra.getByRole('cell', { name: 'S/ 30,000' }).first()).toBeVisible(); // la plantilla compartida
  await otra.close();
});
