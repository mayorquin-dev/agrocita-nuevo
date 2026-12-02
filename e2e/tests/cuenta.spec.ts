import { expect, test, type Page } from '@playwright/test'
import { cuentas, iniciarSesion } from './cuentas'

async function cambiar(page: Page, actual: string, nueva: string) {
  await page.getByLabel('Contraseña actual', { exact: true }).fill(actual)
  await page.getByLabel('Contraseña nueva', { exact: true }).fill(nueva)
  await page.getByLabel('Repite la contraseña nueva').fill(nueva)
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click()
  await expect(page.getByText('Contraseña actualizada')).toBeVisible()
}

test('el administrador cambia su contraseña desde Mi cuenta y entra con la nueva', async ({ page }) => {
  const nueva = 'CambioE2E2026'
  await iniciarSesion(page, cuentas.admin)

  await page.getByRole('link', { name: /^Mi cuenta/ }).first().click()
  await expect(page).toHaveURL(/\/cuenta$/)

  // La actual equivocada se rechaza y la contraseña no cambia.
  await page.getByLabel('Contraseña actual', { exact: true }).fill('NoEsLaActual1')
  await page.getByLabel('Contraseña nueva', { exact: true }).fill(nueva)
  await page.getByLabel('Repite la contraseña nueva').fill(nueva)
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click()
  await expect(page.getByText('La contraseña actual no es correcta.')).toBeVisible()

  await page.getByLabel('Contraseña actual', { exact: true }).fill(cuentas.admin.password)
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click()
  await expect(page.getByText('Contraseña actualizada')).toBeVisible()

  await page.getByRole('button', { name: 'Cerrar sesión' }).first().click()
  await iniciarSesion(page, { email: cuentas.admin.email, password: nueva })

  // Se deja como estaba para las demás pruebas.
  await page.goto('/cuenta')
  await cambiar(page, nueva, cuentas.admin.password)
})

test('el productor tiene el cambio de contraseña en Mi perfil', async ({ page }) => {
  await iniciarSesion(page, cuentas.productor)
  await page.goto('/perfil')
  await expect(page.getByRole('heading', { name: 'Cambiar contraseña' })).toBeVisible()
  await expect(page.getByLabel('Contraseña actual', { exact: true })).toBeVisible()
})
