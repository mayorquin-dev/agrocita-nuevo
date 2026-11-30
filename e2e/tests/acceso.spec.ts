import { expect, test } from '@playwright/test'
import { cuentas, iniciarSesion } from './cuentas'

test('una ruta protegida sin sesión manda al login', async ({ page }) => {
  await page.goto('/fincas')
  await expect(page).toHaveURL(/\/login/)
})

test('el correo se valida mientras se escribe', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Correo electrónico').fill('correo-malo')
  await expect(page.getByText('El correo electrónico no tiene un formato válido.')).toBeVisible()
})

test('con una contraseña incorrecta muestra el error de la API', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Correo electrónico').fill(cuentas.admin.email)
  await page.getByLabel('Contraseña').fill('NoEsLaClave1*')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('Correo electrónico o contraseña incorrectos.')).toBeVisible()
  await expect(page).toHaveURL(/\/login/)
})

test('cada rol entra a su menú', async ({ page }) => {
  const casos = [
    { cuenta: cuentas.superAdmin, enlaces: ['Organizaciones', 'Planes'] },
    { cuenta: cuentas.admin, enlaces: ['Solicitudes', 'Agenda', 'Indicadores', 'Productores', 'Técnicos'] },
    { cuenta: cuentas.tecnico, enlaces: ['Mis visitas', 'Recetas'] },
    { cuenta: cuentas.productor, enlaces: ['Mis fincas', 'Solicitudes', 'Informes'] },
  ]

  for (const { cuenta, enlaces } of casos) {
    await page.context().clearCookies()
    await page.evaluate(() => localStorage.clear()).catch(() => {})
    await iniciarSesion(page, cuenta)
    const menu = page.getByRole('navigation')
    for (const enlace of enlaces) {
      await expect(menu.getByRole('link', { name: enlace, exact: true })).toBeVisible()
    }
  }
})

test('un productor no puede entrar a pantallas de administración', async ({ page }) => {
  await iniciarSesion(page, cuentas.productor)
  await page.goto('/productores')
  await expect(page).not.toHaveURL(/\/productores/)
  await page.goto('/indicadores')
  await expect(page).not.toHaveURL(/\/indicadores/)
})
