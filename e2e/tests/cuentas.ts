import { expect, type Page } from '@playwright/test'

export const cuentas = {
  admin: { email: 'admin@agroconsulta.hn', password: 'Admin123*' },
  adminBasico: { email: 'admin@agroservicios.hn', password: 'Admin123*' },
  tecnico: { email: 'tecnico@agroconsulta.hn', password: 'Tecnico123*' },
  productor: { email: 'productor@agroconsulta.hn', password: 'Productor123*' },
  superAdmin: { email: 'superadmin@agrocita.hn', password: 'SuperAdmin123*' },
}

export async function iniciarSesion(page: Page, cuenta: { email: string; password: string }) {
  await page.goto('/login')
  await page.getByLabel('Correo electrónico').fill(cuenta.email)
  await page.getByLabel('Contraseña').fill(cuenta.password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}
