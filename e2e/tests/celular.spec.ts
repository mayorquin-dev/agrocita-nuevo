import { expect, test } from '@playwright/test'
import { cuentas, iniciarSesion } from './cuentas'

// En el celular las tablas se muestran como tarjetas y nada se sale de la pantalla.
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

test('en el celular las tablas se ven como tarjetas', async ({ page }) => {
  await iniciarSesion(page, cuentas.admin)

  for (const ruta of ['/solicitudes', '/productores', '/indicadores']) {
    await page.goto(ruta)
    await expect(page.getByRole('list', { name: 'Lista' }).first()).toBeVisible()
    await expect(page.locator('table')).toHaveCount(0)
    const { ancho, vista } = await page.evaluate(() => ({ ancho: document.documentElement.scrollWidth, vista: window.innerWidth }))
    expect(ancho, `${ruta} no debe desbordarse a los lados`).toBeLessThanOrEqual(vista + 1)
  }
})

test('en la computadora siguen siendo tablas', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 860 })
  await iniciarSesion(page, cuentas.admin)
  await page.goto('/solicitudes')
  await expect(page.locator('table')).toBeVisible()
})
