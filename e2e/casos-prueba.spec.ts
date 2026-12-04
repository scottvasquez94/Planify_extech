// Casos de prueba por rubro (pedido 2026-12-04): prellenar crea el expediente con su CIIU y la pantalla de datos
// ofrece el Excel del caso. No llama a la API de cálculo.
import { expect, test } from '@playwright/test';
import path from 'node:path';

test('prellenar restaurante → expediente con CIIU 5610 y Excel del caso', async ({ page }) => {
  await page.goto('/expedientes/nuevo');
  await page.locator('#caso').selectOption('restaurante');
  await page.getByRole('button', { name: 'Prellenar' }).click();
  await expect(page.locator('#ciiu')).toHaveValue('5610');
  await page.getByRole('button', { name: 'Crear expediente' }).click();
  await expect(page).toHaveURL(/\/registro$/);
  const id = page.url().split('/').at(-2)!;
  await page.goto(`/expedientes/${id}/datos`);
  await expect(page.getByRole('link', { name: /Restaurante · Trujillo/ })).toHaveAttribute('href', '/plantillas/casos/restaurante.xlsx');
  await page.locator('input[type=file]').setInputFiles(path.join(process.cwd(), 'public', 'plantillas', 'casos', 'restaurante.xlsx'));
  await page.getByRole('button', { name: 'Importar 12 meses' }).click();
  await expect(page.getByText('12 meses importados · 0 requieren revisión')).toBeVisible();
});
