import { expect, test } from '@playwright/test'
import { cuentas, iniciarSesion } from './cuentas'

// AgroConsulta tiene el plan Empresarial y AgroServicios el Básico (datos de demostración).

test('el plan Básico muestra con candado lo que no incluye', async ({ page }) => {
  await iniciarSesion(page, cuentas.adminBasico)

  const menu = page.getByRole('navigation', { name: 'Principal' }).first()
  await expect(page.getByText('Plan Básico').first()).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Indicadores No incluido en su plan' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Inventario No incluido en su plan' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Agenda', exact: true })).toBeVisible()

  await page.goto('/indicadores')
  await expect(page.getByText('Indicadores: plan Profesional')).toBeVisible()

  await page.goto('/auditoria')
  await expect(page.getByText('Auditoría de cambios: plan Empresarial')).toBeVisible()

  await page.goto('/organizacion')
  await expect(page.getByText('Logo propio en los informes: plan Profesional')).toBeVisible()
})

test('el plan Empresarial trae todas las funciones', async ({ page }) => {
  await iniciarSesion(page, cuentas.admin)

  const menu = page.getByRole('navigation', { name: 'Principal' }).first()
  await expect(page.getByText('Plan Empresarial').first()).toBeVisible()
  for (const enlace of ['Indicadores', 'Recetas', 'Inventario', 'Trazabilidad', 'Auditoría']) {
    await expect(menu.getByRole('link', { name: enlace, exact: true })).toBeVisible()
  }

  await page.goto('/indicadores')
  await expect(page.getByRole('button', { name: 'Exportar a Excel' })).toBeVisible()
})

test('el SuperAdmin ve las funciones de cada plan', async ({ page }) => {
  await iniciarSesion(page, cuentas.superAdmin)
  await page.goto('/planes')

  await expect(page.getByRole('list', { name: 'Funciones del plan Básico' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Funciones del plan Empresarial' }).getByText('Auditoría de cambios')).toBeVisible()
})
