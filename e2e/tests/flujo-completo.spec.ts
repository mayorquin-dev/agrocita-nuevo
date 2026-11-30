import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { cuentas, iniciarSesion } from './cuentas'

const corrida = Date.now()
const motivo = `Prueba E2E ${corrida}: hojas con manchas anaranjadas en el lote 1.`
const diasHastaVisita = 10 + (Math.floor(corrida / 1000) % 300)
const horaVisita = String(7 + (Math.floor(corrida / 60_000) % 10)).padStart(2, '0')
let visitaUrl = ''

function fechaLocal(diasDesdeHoy: number) {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + diasDesdeHoy)
  const dos = (n: number) => String(n).padStart(2, '0')
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`
}

async function dibujarFirma(page: Page) {
  const lienzo = page.getByRole('dialog').locator('canvas')
  const caja = (await lienzo.boundingBox())!
  await page.mouse.move(caja.x + 20, caja.y + caja.height / 2)
  await page.mouse.down()
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(caja.x + 20 + i * ((caja.width - 40) / 12), caja.y + caja.height / 2 + (i % 2 ? -25 : 25), { steps: 4 })
  }
  await page.mouse.up()
}

test.describe.serial('flujo completo entre roles', () => {
  test('el productor solicita asistencia técnica', async ({ page }) => {
    await iniciarSesion(page, cuentas.productor)
    await page.goto('/solicitudes')
    await page.getByRole('button', { name: 'Nueva solicitud' }).click()

    const modal = page.getByRole('dialog')
    await modal.getByLabel('Finca').selectOption({ label: 'Finca El Paraíso' })
    await modal.getByRole('checkbox', { name: 'Café Lempira lote 1' }).click()
    await modal.getByLabel('Fecha deseada').fill(fechaLocal(5))
    await modal.getByLabel('Motivo').fill(motivo)
    await modal.getByRole('button', { name: 'Enviar solicitud' }).click()

    await expect(modal).toBeHidden()
    await expect(page.getByText(motivo)).toBeVisible()
  })

  test('el administrador programa la visita con un técnico', async ({ page }) => {
    await iniciarSesion(page, cuentas.admin)
    await page.goto('/solicitudes')
    await page.getByRole('row').filter({ hasText: motivo }).click()
    await expect(page).toHaveURL(/\/solicitudes\/\d+/)

    await page.getByRole('button', { name: 'Programar visita' }).click()
    const modal = page.getByRole('dialog')
    await modal.getByLabel('Técnico').selectOption({ label: 'Carlos Mejía · Caficultura' })
    await modal.getByLabel('Fecha y hora').fill(`${fechaLocal(diasHastaVisita)}T${horaVisita}:00`)
    await modal.getByRole('button', { name: 'Programar', exact: true }).click()
    await expect(modal).toBeHidden()

    const visita = page.locator('a[href^="/visitas/"]').first()
    await expect(visita).toBeVisible()
    visitaUrl = (await visita.getAttribute('href'))!
  })

  test('el técnico atiende la visita y la cierra con firma', async ({ page }) => {
    await iniciarSesion(page, cuentas.tecnico)
    await page.goto(visitaUrl)

    await page.getByRole('button', { name: 'Confirmar' }).click()
    await page.getByRole('button', { name: 'Iniciar visita' }).click()
    await expect(page.getByRole('button', { name: 'Inspección' })).toBeVisible()

    await page.locator('input[type=file]').setInputFiles(path.join(import.meta.dirname, '..', 'fixtures', 'foto-cultivo.jpg'))
    let modal = page.getByRole('dialog')
    await expect(modal.getByLabel('Cultivo o lote')).toHaveValue(/\d+/)
    await modal.getByLabel('Qué muestra la foto').fill('Pústulas de roya en hojas bajeras')
    await modal.getByRole('button', { name: 'Guardar evidencia' }).click()
    await expect(modal).toBeHidden()
    await expect(page.getByRole('button', { name: /Ver evidencia: Pústulas de roya/ })).toContainText('Café Lempira lote 1')

    await page.getByRole('button', { name: 'Inspección' }).click()
    modal = page.getByRole('dialog')
    await modal.getByLabel('Cultivo inspeccionado').selectOption({ label: 'Café Lempira lote 1' })
    await modal.getByLabel('Categoría de calidad').selectOption({ label: 'Grado A' })
    await modal.getByLabel('Humedad del grano (%)').fill('11.5')
    await modal.getByLabel('Incidencia de roya (%)').fill('12')
    await modal.getByRole('button', { name: 'Guardar inspección' }).click()
    await expect(modal).toBeHidden()

    await page.getByRole('button', { name: 'Elaborar informe' }).click()
    modal = page.getByRole('dialog')
    await modal.getByLabel('Observaciones').fill('Se recorrió el lote 1 completo.')
    await modal.getByLabel('Diagnóstico').fill('Roya del cafeto con incidencia baja.')
    await modal.getByLabel('Recomendaciones').fill('Aplicar fungicida cúprico y regular la sombra.')
    await modal.getByRole('button', { name: 'Entregar informe' }).click()
    await expect(modal).toBeHidden()

    await page.getByRole('button', { name: 'Cerrar con firma' }).click()
    modal = page.getByRole('dialog')
    await dibujarFirma(page)
    await modal.getByLabel('Nombre de quien firma').fill('María López')
    await modal.getByRole('button', { name: 'Firmar y cerrar visita' }).click()
    await expect(modal).toBeHidden()

    await expect(page.getByText('Completada', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Conformidad del productor')).toBeVisible()
  })

  test('el productor ve el informe de su visita', async ({ page }) => {
    await iniciarSesion(page, cuentas.productor)
    await page.goto(visitaUrl)
    await expect(page.getByText('Roya del cafeto con incidencia baja.')).toBeVisible()
    await expect(page.getByText('María López').first()).toBeVisible()

    const descarga = page.waitForEvent('download')
    await page.getByRole('button', { name: 'PDF' }).click()
    expect((await descarga).suggestedFilename()).toMatch(/^informe-visita-V\d+\.pdf$/)
  })
})
