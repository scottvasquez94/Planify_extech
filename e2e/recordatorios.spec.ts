// Demo de recordatorios (2026-12-04): el botón abre la ventana y envía; el envío real se simula aquí.
import { expect, test } from '@playwright/test';

test('recordatorios de pago: abre la ventana y envía a través del proxy', async ({ page }) => {
  const enviados: string[] = [];
  await page.route('**/api/planify/whatsapp/recordatorios', async (r) => {
    const cuerpo = r.request().postDataJSON() as { mensaje: string; phone_numbers?: unknown };
    expect(cuerpo.phone_numbers).toBeUndefined(); // el navegador nunca manda números
    enviados.push(cuerpo.mensaje);
    await r.fulfill({ json: { status: 'success', total: 1, sent: 1, failed: 0, results: [] } });
  });
  await page.goto('/expedientes');
  await page.getByRole('button', { name: 'Recordatorios de pago' }).click();
  const ventana = page.getByRole('dialog');
  await expect(ventana.getByText('Cada día, Planify avisa por WhatsApp')).toBeVisible();
  const enviar = ventana.getByRole('button', { name: 'Enviar ahora' });
  if (await ventana.getByText('Aún no hay créditos con cronograma').isVisible()) return;
  await expect(enviar).toBeEnabled();
  await enviar.click();
  await expect(ventana.getByText('Recordatorios enviados.')).toBeVisible({ timeout: 30_000 });
  expect(enviados.length).toBeGreaterThan(0);
  expect(enviados[0]).toContain('Detalle del pago');
  console.log('MENSAJE 1:\n' + enviados[0]);
});
