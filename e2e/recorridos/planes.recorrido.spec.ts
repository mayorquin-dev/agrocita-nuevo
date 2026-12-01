/**
 * Recorrido completo de AgroCita en cada plan, hecho en el navegador como lo haría un usuario.
 *
 * Por cada organización (una por plan):
 *  1. El administrador configura los catálogos, crea un técnico y comparte el código de invitación.
 *     En el plan Empresarial también da de alta un insumo en el inventario.
 *  2. Un productor nuevo se registra con el código, registra su finca y su cultivo y pide asistencia.
 *  3. El administrador programa la visita.
 *  4. El técnico la atiende: foto, inspección, recomendación de fertilización, receta (si el plan la
 *     incluye), informe y cierre con la firma del productor.
 *  5. El productor ve el informe, descarga el PDF y confirma la receta.
 *  6. El administrador revisa lo que trae su plan y lo que no.
 *
 * Cada paso deja una captura en RECORRIDO_SALIDA/<plan>/ y un registro en RECORRIDO_SALIDA/registro.json.
 * No corre en la CI: crea datos reales. Uso:
 *   BASE_URL=https://agrocita-nuevo.vercel.app npx playwright test -c playwright.recorrido.config.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'

type NombrePlan = 'Básico' | 'Profesional' | 'Empresarial'

interface Organizacion {
  plan: NombrePlan
  carpeta: string
  empresa: string
  admin: { email: string; password: string }
  tecnico: { nombre: string; apellido: string; especialidad: string; telefono: string }
  productor: { nombre: string; apellido: string; telefono: string }
  cultivo: { tipo: string; nombre: string; variedad: string; parametro: { nombre: string; unidad: string; min: string; max: string; valor: string } }
  fertilizante: { nombre: string; tipo: string; unidad: string; composicion: string; dosis: string }
  finca: { nombre: string; departamento: string; municipio: string; area: string }
  receta: { producto: string; tipo: string; dosis: string; unidad: string }
  motivo: string
  diagnostico: string
}

const corrida = process.env.CORRIDA ?? new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')
const salida = process.env.RECORRIDO_SALIDA ?? path.join(import.meta.dirname, '..', 'recorrido-salida')
const foto = path.join(import.meta.dirname, '..', 'fixtures', 'foto-cultivo.jpg')
const logo = path.join(import.meta.dirname, '..', 'fixtures', 'logo-prueba.png')

const organizaciones: Organizacion[] = [
  {
    plan: 'Básico',
    carpeta: 'basico',
    empresa: 'Asociación de Frijoleros de Olancho',
    admin: { email: 'admin@frijolerosolancho.hn', password: 'Basico2026*' },
    tecnico: { nombre: 'Rogelio', apellido: 'Banegas', especialidad: 'Granos básicos', telefono: '98761001' },
    productor: { nombre: 'Santos', apellido: 'Funes', telefono: '97651001' },
    cultivo: {
      tipo: 'Frijol',
      nombre: 'Frijol rojo lote 1',
      variedad: 'Amadeus 77',
      parametro: { nombre: 'Vainas por planta', unidad: 'unidades', min: '5', max: '40', valor: '18' },
    },
    fertilizante: { nombre: 'Fórmula 18-46-0', tipo: 'Fosfatado', unidad: 'qq', composicion: '18-46-0', dosis: '2' },
    finca: { nombre: 'Finca Los Encinos', departamento: 'Olancho', municipio: 'Juticalpa', area: '6' },
    receta: { producto: 'Fórmula 18-46-0', tipo: 'Fertilizante', dosis: '2', unidad: 'qq/mz' },
    motivo: 'Hojas amarillas y plantas pequeñas en el frijol de primera.',
    diagnostico: 'Deficiencia de fósforo en la etapa de prefloración.',
  },
  {
    plan: 'Profesional',
    carpeta: 'profesional',
    empresa: 'Cooperativa Cafetalera de Marcala',
    admin: { email: 'admin@cafemarcala.hn', password: 'Profesional2026*' },
    tecnico: { nombre: 'Elsa', apellido: 'Rodríguez', especialidad: 'Caficultura', telefono: '98761002' },
    productor: { nombre: 'Héctor', apellido: 'Vásquez', telefono: '97651002' },
    cultivo: {
      tipo: 'Café',
      nombre: 'Café Parainema lote 2',
      variedad: 'Parainema',
      parametro: { nombre: 'Humedad del grano', unidad: '%', min: '10', max: '12.5', valor: '11.8' },
    },
    fertilizante: { nombre: 'Urea 46%', tipo: 'Nitrogenado', unidad: 'lb', composicion: '46-0-0', dosis: '150' },
    finca: { nombre: 'Finca La Montañita', departamento: 'La Paz', municipio: 'Marcala', area: '4' },
    receta: { producto: 'Oxicloruro de cobre 50 WP', tipo: 'Fungicida', dosis: '2.5', unidad: 'kg/mz' },
    motivo: 'Manchas anaranjadas en las hojas bajeras del lote 2.',
    diagnostico: 'Roya del cafeto con incidencia moderada.',
  },
  {
    plan: 'Empresarial',
    carpeta: 'empresarial',
    empresa: 'Agroexportadora del Valle de Comayagua',
    admin: { email: 'admin@agrovallecomayagua.hn', password: 'Empresarial2026*' },
    tecnico: { nombre: 'Óscar', apellido: 'Matamoros', especialidad: 'Hortalizas', telefono: '98761003' },
    productor: { nombre: 'Ana', apellido: 'Discua', telefono: '97651003' },
    cultivo: {
      tipo: 'Chile dulce',
      nombre: 'Chile dulce invernadero 1',
      variedad: 'Nathalie',
      parametro: { nombre: 'Peso promedio del fruto', unidad: 'g', min: '120', max: '250', valor: '185' },
    },
    fertilizante: { nombre: 'Nitrato de potasio', tipo: 'Potásico', unidad: 'kg', composicion: '13-0-46', dosis: '25' },
    finca: { nombre: 'Finca El Rosario', departamento: 'Comayagua', municipio: 'Comayagua', area: '8' },
    receta: { producto: 'Abamectina 1.8 EC', tipo: 'Insecticida', dosis: '0.5', unidad: 'L/mz' },
    motivo: 'Hojas enrolladas y puntos plateados en el chile del invernadero 1.',
    diagnostico: 'Ataque de ácaros con daño leve en el tercio superior.',
  },
]

const filtro = process.env.PLANES?.split(',')
const aRecorrer = organizaciones.filter((o) => !filtro || filtro.includes(o.carpeta))

// Registro de lo que se hizo, para el informe.
const registroPath = path.join(salida, 'registro.json')
function anotar(org: Organizacion, paso: string, detalle: string, captura?: string) {
  fs.mkdirSync(salida, { recursive: true })
  const registro = fs.existsSync(registroPath) ? JSON.parse(fs.readFileSync(registroPath, 'utf8')) : []
  registro.push({ plan: org.plan, empresa: org.empresa, paso, detalle, captura, hora: new Date().toISOString() })
  fs.writeFileSync(registroPath, JSON.stringify(registro, null, 2))
}

let contador = 0
async function captura(page: Page, org: Organizacion, nombre: string, paso: string, detalle: string) {
  await page.waitForLoadState('networkidle').catch(() => undefined)
  await page.waitForTimeout(400)
  const archivo = `${String(++contador).padStart(2, '0')}-${nombre}.png`
  fs.mkdirSync(path.join(salida, org.carpeta), { recursive: true })
  await page.screenshot({ path: path.join(salida, org.carpeta, archivo) })
  anotar(org, paso, detalle, `${org.carpeta}/${archivo}`)
}

async function entrar(page: Page, cuenta: { email: string; password: string }) {
  await page.goto('/login')
  await page.getByLabel('Correo electrónico').fill(cuenta.email)
  await page.getByLabel('Contraseña').fill(cuenta.password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).not.toHaveURL(/\/login/, { timeout: 90_000 })
}

// Fechas en la hora de Honduras, igual que el navegador del recorrido.
function fechaLocal(dias: number) {
  const fecha = new Date(Date.now() + dias * 86_400_000)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tegucigalpa' }).format(fecha)
}

async function dibujarFirma(page: Page) {
  const lienzo = page.getByRole('dialog').locator('canvas')
  const caja = (await lienzo.boundingBox())!
  await page.mouse.move(caja.x + 20, caja.y + caja.height / 2)
  await page.mouse.down()
  for (let i = 1; i <= 14; i++) {
    await page.mouse.move(caja.x + 20 + i * ((caja.width - 40) / 14), caja.y + caja.height / 2 + (i % 2 ? -22 : 22), { steps: 4 })
  }
  await page.mouse.up()
}

async function existe(page: Page, texto: string, rol?: 'button') {
  await page.waitForLoadState('networkidle').catch(() => undefined)
  await page.waitForTimeout(2500)
  const locator = rol ? page.getByRole(rol, { name: texto, exact: true }) : page.getByText(texto, { exact: true })
  return locator.first().isVisible()
}

async function guardarModal(page: Page, boton: string | RegExp) {
  const modal = page.getByRole('dialog')
  await modal.getByRole('button', { name: boton, exact: typeof boton === 'string' }).click({ timeout: 20_000 })
  await expect(modal).toBeHidden({ timeout: 30_000 })
}

// Para lo que puede existir de una corrida anterior (catálogos, insumos): si la API responde
// "Ya existe…", se cancela el formulario y se sigue con lo que ya estaba.
async function guardarSiNoExiste(page: Page, boton: string) {
  const modal = page.getByRole('dialog')
  await modal.getByRole('button', { name: boton, exact: true }).click({ timeout: 20_000 })
  const yaExiste = modal.getByRole('alert').filter({ hasText: /Ya existe/ })
  await expect(modal.or(yaExiste).first()).toBeVisible().catch(() => undefined)
  await Promise.race([
    modal.waitFor({ state: 'hidden', timeout: 30_000 }),
    yaExiste.waitFor({ state: 'visible', timeout: 30_000 }),
  ])
  if (await yaExiste.isVisible().catch(() => false)) {
    await modal.getByRole('button', { name: 'Cancelar' }).click()
    await expect(modal).toBeHidden()
  }
}

for (const org of aRecorrer) {
  test.describe.serial(`Plan ${org.plan} · ${org.empresa}`, () => {
    const sufijo = `${org.carpeta.slice(0, 3)}${corrida.slice(-6)}`
    const tecnico = { ...org.tecnico, email: `tecnico.${sufijo}@prueba.agrocita.hn`, password: 'Tecnico2026*' }
    const productor = {
      ...org.productor,
      email: `productor.${sufijo}@prueba.agrocita.hn`,
      password: 'Productor2026*',
      dni: `0801${corrida.slice(-6)}${String(aRecorrer.indexOf(org) + 1).padStart(3, '0')}`,
    }
    let codigo = ''
    let visitaUrl = ''
    let solicitudUrl = ''
    const incluyeRecetas = org.plan !== 'Básico'
    const incluyeInventario = org.plan === 'Empresarial'

    test.beforeAll(() => {
      contador = 0
      fs.rmSync(path.join(salida, org.carpeta), { recursive: true, force: true })
    })

    test('1. El administrador prepara su organización', async ({ page }) => {
      await entrar(page, org.admin)
      await captura(page, org, 'admin-inicio', 'Administrador inicia sesión', `${org.admin.email} entra; el menú muestra el plan ${org.plan}.`)

      // Catálogos: tipo de cultivo y su parámetro
      await page.goto('/catalogos')
      const tipoBoton = page.getByRole('button', { name: org.cultivo.tipo, exact: true })
      if (!(await existe(page, org.cultivo.tipo, 'button'))) {
        await page.getByRole('button', { name: /^(Tipo|Crear el primero)$/ }).first().click()
        await page.getByRole('dialog').getByLabel('Nombre').fill(org.cultivo.tipo)
        await guardarSiNoExiste(page, 'Agregar')
      }
      await tipoBoton.click()
      if (!(await existe(page, org.cultivo.parametro.nombre))) {
        await page.getByRole('button', { name: /^(Parámetro|Agregar parámetro)$/ }).first().click()
        const modal = page.getByRole('dialog')
        await modal.getByLabel('Nombre').fill(org.cultivo.parametro.nombre)
        await modal.getByLabel('Unidad').fill(org.cultivo.parametro.unidad)
        await modal.getByLabel('Valor mínimo').fill(org.cultivo.parametro.min)
        await modal.getByLabel('Valor máximo').fill(org.cultivo.parametro.max)
        await guardarSiNoExiste(page, 'Agregar')
      }
      await expect(page.getByText(org.cultivo.parametro.nombre, { exact: true })).toBeVisible()
      await captura(page, org, 'catalogo-cultivos', 'Catálogo de cultivos', `Tipo de cultivo "${org.cultivo.tipo}" con el parámetro "${org.cultivo.parametro.nombre}".`)

      await page.getByRole('tab', { name: 'Categorías de calidad' }).click()
      if (!(await existe(page, 'Primera calidad'))) {
        await page.getByRole('button', { name: /^(Categoría|Crear categoría)$/ }).first().click()
        const modal = page.getByRole('dialog')
        await modal.getByLabel('Nombre').fill('Primera calidad')
        await modal.getByLabel('Descripción').fill('Producto sano y uniforme, apto para venta.')
        await guardarSiNoExiste(page, 'Agregar')
      }

      await page.getByRole('tab', { name: 'Fertilizantes' }).click()
      if (!(await existe(page, org.fertilizante.nombre))) {
        await page.getByRole('button', { name: /^(Fertilizante|Agregar fertilizante)$/ }).first().click()
        const modal = page.getByRole('dialog')
        await modal.getByLabel('Nombre').fill(org.fertilizante.nombre)
        await modal.getByLabel('Tipo').fill(org.fertilizante.tipo)
        await modal.getByLabel('Unidad de medida').fill(org.fertilizante.unidad)
        await modal.getByLabel('Composición').fill(org.fertilizante.composicion)
        await guardarSiNoExiste(page, 'Agregar')
      }
      await expect(page.getByText(org.fertilizante.nombre, { exact: true })).toBeVisible()
      await captura(page, org, 'catalogo-fertilizantes', 'Catálogos de calidad y fertilizantes', `Categoría "Primera calidad" y fertilizante "${org.fertilizante.nombre}".`)

      // Técnico
      await page.goto('/tecnicos')
      await page.getByRole('button', { name: /^(Nuevo técnico|Agregar técnico)$/ }).first().click()
      let modal = page.getByRole('dialog')
      await modal.getByLabel('Nombre').fill(tecnico.nombre)
      await modal.getByLabel('Apellido').fill(tecnico.apellido)
      await modal.getByLabel('Correo electrónico').fill(tecnico.email)
      await modal.getByLabel('Teléfono').fill(tecnico.telefono)
      await modal.getByLabel('Especialidad').fill(tecnico.especialidad)
      await modal.getByLabel('Contraseña temporal').fill(tecnico.password)
      await guardarModal(page, 'Crear cuenta')
      await expect(page.getByText(tecnico.email)).toBeVisible()
      await captura(page, org, 'tecnico-creado', 'Alta del técnico', `${tecnico.nombre} ${tecnico.apellido} (${tecnico.email}).`)

      // Inventario (solo Empresarial)
      if (incluyeInventario) {
        await page.goto('/inventario')
        if (!(await existe(page, org.receta.producto))) {
          await page.getByRole('button', { name: /^(Nuevo insumo|Crear el primer insumo)$/ }).first().click()
          modal = page.getByRole('dialog')
          await modal.getByLabel('Nombre').fill(org.receta.producto)
          await modal.getByLabel('Tipo').selectOption(org.receta.tipo)
          await modal.getByLabel('Unidad').fill('L')
          await modal.getByLabel('Presentación').fill('Frasco 1 L')
          await modal.getByLabel('Stock mínimo').fill('2')
          await guardarSiNoExiste(page, 'Guardar')
        }
        const fila = page.getByRole('listitem').filter({ hasText: org.receta.producto }).first()
        await fila.getByRole('button', { name: 'Entrada' }).click()
        modal = page.getByRole('dialog')
        await modal.getByLabel('Cantidad').fill('20')
        await modal.getByLabel('Nota').fill('Compra inicial a proveedor')
        await guardarModal(page, /Registrar entrada/)
        await expect(page.getByText(org.receta.producto).first()).toBeVisible()
        await captura(page, org, 'inventario-entrada', 'Inventario: alta de insumo', `Insumo "${org.receta.producto}" con entrada de 20 L.`)
      }

      // Código de invitación para el productor (y el logo, en los planes que lo incluyen)
      await page.goto('/organizacion')
      if (org.plan !== 'Básico') {
        await page.locator('input[type=file][accept*="image/png"]').setInputFiles(logo)
        await expect(page.getByAltText('Logo de la organización')).toBeVisible()
        anotar(org, 'Logo propio', 'El administrador sube el logo; sale en el encabezado de los informes PDF.')
      }
      codigo = (await page.locator('p.font-mono.tracking-\\[0\\.22em\\]').first().innerText()).trim()
      expect(codigo).toMatch(/^[A-Z0-9]{6,}$/)
      await captura(page, org, 'organizacion', 'Organización y código de invitación', `Código ${codigo}; la tarjeta de suscripción muestra las funciones del plan.`)
    })

    test('2. El productor se registra y pide asistencia', async ({ page }) => {
      await page.goto('/registro')
      await page.getByLabel('Código de invitación').fill(codigo)
      await page.getByLabel('Nombre', { exact: true }).fill(productor.nombre)
      await page.getByLabel('Apellido').fill(productor.apellido)
      await page.getByLabel('DNI').fill(productor.dni)
      await page.getByLabel('Teléfono').fill(productor.telefono)
      await page.getByLabel('Correo electrónico').fill(productor.email)
      await page.getByLabel('Contraseña').fill(productor.password)
      await captura(page, org, 'registro-productor', 'Registro del productor', `${productor.nombre} ${productor.apellido} se registra con el código ${codigo}.`)
      await page.getByRole('button', { name: 'Crear cuenta' }).click()
      await expect(page).not.toHaveURL(/\/registro/, { timeout: 60_000 })

      await page.goto('/fincas')
      await page.getByRole('button', { name: 'Registrar finca' }).first().click()
      let modal = page.getByRole('dialog')
      await modal.getByLabel('Nombre de la finca').fill(org.finca.nombre)
      await modal.getByLabel('Departamento').selectOption(org.finca.departamento).catch(async () => {
        await modal.getByLabel('Departamento').fill(org.finca.departamento)
      })
      await modal.getByLabel('Municipio').fill(org.finca.municipio)
      await modal.getByLabel('Dirección').fill(`Aldea cercana a ${org.finca.municipio}, desvío a mano derecha`)
      await modal.getByLabel('Área (manzanas)').fill(org.finca.area)
      await guardarModal(page, 'Registrar finca')

      await page.getByText(org.finca.nombre).first().click()
      await expect(page).toHaveURL(/\/fincas\/\d+/)
      await page.getByRole('button', { name: 'Agregar' }).first().click()
      modal = page.getByRole('dialog')
      await modal.getByLabel('Nombre o lote').fill(org.cultivo.nombre)
      await modal.getByLabel('Tipo de cultivo').selectOption({ label: org.cultivo.tipo })
      await modal.getByLabel('Variedad').fill(org.cultivo.variedad)
      await modal.getByLabel('Área sembrada (mz)').fill('2')
      await modal.getByLabel('Fecha de siembra').fill(fechaLocal(-60))
      await guardarModal(page, 'Registrar cultivo')
      await expect(page.getByText(org.cultivo.nombre).first()).toBeVisible()
      await captura(page, org, 'finca-cultivo', 'Finca y cultivo', `${org.finca.nombre} (${org.finca.municipio}) con "${org.cultivo.nombre}".`)

      await page.goto('/solicitudes')
      await page.getByRole('button', { name: 'Nueva solicitud' }).click()
      modal = page.getByRole('dialog')
      await modal.getByLabel('Finca').selectOption({ label: org.finca.nombre })
      await modal.getByRole('checkbox', { name: org.cultivo.nombre }).click()
      await modal.getByLabel('Fecha deseada').fill(fechaLocal(3))
      await modal.getByLabel('Motivo').fill(org.motivo)
      await guardarModal(page, 'Enviar solicitud')
      await expect(page.getByText(org.motivo)).toBeVisible()
      await captura(page, org, 'solicitud', 'Solicitud de asistencia', org.motivo)
    })

    test('3. El administrador programa la visita', async ({ page }) => {
      await entrar(page, org.admin)
      await page.goto('/solicitudes')
      await page.getByRole('row').filter({ hasText: org.motivo }).first().click()
      await expect(page).toHaveURL(/\/solicitudes\/\d+/)
      solicitudUrl = new URL(page.url()).pathname
      await page.getByRole('button', { name: 'Programar visita' }).click()
      const modal = page.getByRole('dialog')
      // Si hubiera dos técnicos con el mismo nombre, el recién creado es el último.
      const opciones = modal.getByLabel('Técnico').locator('option', { hasText: `${tecnico.nombre} ${tecnico.apellido}` })
      await expect(opciones.first()).toBeAttached()
      await modal.getByLabel('Técnico').selectOption((await opciones.last().getAttribute('value'))!)
      const hora = String(7 + (Number(corrida.slice(-2)) % 9)).padStart(2, '0')
      await modal.getByLabel('Fecha y hora').fill(`${fechaLocal(1 + aRecorrer.indexOf(org))}T${hora}:00`)
      await guardarModal(page, 'Programar')
      const visita = page.locator('a[href^="/visitas/"]').first()
      await expect(visita).toBeVisible()
      visitaUrl = (await visita.getAttribute('href'))!
      await captura(page, org, 'visita-programada', 'Visita programada', `Asignada a ${tecnico.nombre} ${tecnico.apellido}.`)
    })

    test('4. El técnico atiende la visita y la cierra con firma', async ({ page }) => {
      await entrar(page, tecnico)
      await captura(page, org, 'tecnico-inicio', 'Técnico inicia sesión', 'Ve la visita asignada en su inicio.')
      await page.goto(visitaUrl)
      await page.getByRole('button', { name: 'Confirmar' }).click()
      await page.getByRole('button', { name: 'Iniciar visita' }).click()
      await expect(page.getByRole('button', { name: 'Inspección' })).toBeVisible()

      await page.locator('input[type=file]').first().setInputFiles(foto)
      let modal = page.getByRole('dialog')
      await expect(modal.getByLabel('Cultivo o lote')).toHaveValue(/\d+/)
      await modal.getByLabel('Qué muestra la foto').fill(`Estado de ${org.cultivo.nombre} al llegar`)
      await guardarModal(page, 'Guardar evidencia')

      await page.getByRole('button', { name: 'Inspección' }).click()
      modal = page.getByRole('dialog')
      await modal.getByLabel('Cultivo inspeccionado').selectOption({ label: org.cultivo.nombre })
      await modal.getByLabel('Categoría de calidad').selectOption({ label: 'Primera calidad' })
      await modal.getByLabel(new RegExp(`^${org.cultivo.parametro.nombre}`)).fill(org.cultivo.parametro.valor)
      await modal.getByLabel('Observaciones').fill('Inspección de rutina del lote completo.')
      await guardarModal(page, 'Guardar inspección')

      await page.getByRole('button', { name: 'Recomendación' }).click()
      modal = page.getByRole('dialog')
      await modal.getByLabel('Cultivo').selectOption({ label: org.cultivo.nombre })
      await modal.getByLabel('Fertilizante').selectOption({ label: new RegExp(org.fertilizante.nombre) as unknown as string }).catch(async () => {
        const opcion = modal.getByLabel('Fertilizante').locator('option', { hasText: org.fertilizante.nombre })
        await modal.getByLabel('Fertilizante').selectOption((await opcion.getAttribute('value'))!)
      })
      await modal.getByLabel(/^Dosis/).fill(org.fertilizante.dosis)
      await modal.getByLabel('Frecuencia').fill('Cada 30 días')
      await modal.getByLabel('Indicaciones').fill('Aplicar al pie de la planta con el suelo húmedo.')
      await guardarModal(page, 'Guardar recomendación')
      await captura(page, org, 'visita-en-proceso', 'Visita en proceso', 'Foto con GPS, inspección y recomendación de fertilización registradas.')

      if (incluyeRecetas) {
        await page.getByRole('button', { name: /^(Emitir receta|Emitir la primera receta)$/ }).first().click()
        modal = page.getByRole('dialog')
        if (incluyeInventario) {
          const opcion = modal.getByLabel('Del inventario de la organización').locator('option', { hasText: org.receta.producto })
          await modal.getByLabel('Del inventario de la organización').selectOption((await opcion.getAttribute('value'))!)
        } else {
          await expect(modal.getByLabel('Del inventario de la organización')).toHaveCount(0)
          await modal.getByLabel('Producto').fill(org.receta.producto)
          await modal.getByLabel('Tipo').selectOption(org.receta.tipo)
        }
        await modal.getByLabel('Cultivo o lote').selectOption({ label: org.cultivo.nombre }).catch(() => undefined)
        await modal.getByLabel('Dosis').fill(org.receta.dosis)
        await modal.getByLabel('Unidad').fill(org.receta.unidad)
        await modal.getByLabel('Aplicar el').fill(fechaLocal(0))
        await modal.getByLabel('Método').fill('Aspersión foliar')
        await modal.getByLabel('Indicaciones').fill('Cubrir bien el envés de las hojas.')
        await guardarModal(page, 'Emitir receta')
        await expect(page.getByText(org.receta.producto).first()).toBeVisible()
        await captura(page, org, 'receta', 'Receta emitida', `${org.receta.producto}, ${org.receta.dosis} ${org.receta.unidad}${incluyeInventario ? ' (del inventario)' : ''}.`)
      } else {
        await expect(page.getByRole('button', { name: /Emitir/ })).toHaveCount(0)
        anotar(org, 'Receta', 'El plan Básico no incluye recetas: la visita no muestra la sección de recetas.')
      }

      await page.getByRole('button', { name: 'Elaborar informe' }).click()
      modal = page.getByRole('dialog')
      await modal.getByLabel('Observaciones').fill(`Se recorrió ${org.cultivo.nombre} completo con el productor.`)
      await modal.getByLabel('Diagnóstico').fill(org.diagnostico)
      await modal.getByLabel('Recomendaciones').fill(`Aplicar ${org.fertilizante.nombre} según la recomendación y volver a revisar en 30 días.`)
      await guardarModal(page, 'Entregar informe')

      await page.getByRole('button', { name: 'Cerrar con firma' }).click()
      await dibujarFirma(page)
      await page.getByRole('dialog').getByLabel('Nombre de quien firma').fill(`${productor.nombre} ${productor.apellido}`)
      await guardarModal(page, 'Firmar y cerrar visita')
      await expect(page.getByText('Completada', { exact: true }).first()).toBeVisible()
      await captura(page, org, 'visita-completada', 'Visita cerrada con firma', `Firmada por ${productor.nombre} ${productor.apellido}.`)
    })

    test('5. El productor revisa su informe', async ({ page }) => {
      await entrar(page, productor)
      await captura(page, org, 'productor-inicio', 'Productor inicia sesión', 'Su inicio muestra la visita atendida.')
      await page.goto(visitaUrl)
      await expect(page.getByText(org.diagnostico)).toBeVisible()
      const descarga = page.waitForEvent('download')
      await page.getByRole('button', { name: 'PDF' }).click()
      const pdf = await descarga
      await pdf.saveAs(path.join(salida, org.carpeta, `informe-${org.carpeta}.pdf`))
      await captura(page, org, 'productor-informe', 'Informe y PDF', `Descarga ${pdf.suggestedFilename()}.`)

      await page.goto('/solicitudes')
      await expect(page.getByText(org.motivo).first()).toBeVisible()
      await expect(page.locator('tr, li, a').filter({ hasText: org.motivo }).first().getByText(/^atendida$/i)).toBeVisible()
      await captura(page, org, 'productor-solicitudes', 'La solicitud quedó atendida', 'Al cerrarse la visita con firma, la solicitud pasa sola a "Atendida".')

      if (incluyeRecetas) {
        await page.goto('/recetas')
        await page.getByRole('button', { name: '¿Se aplicó?' }).first().click()
        const modal = page.getByRole('dialog')
        await modal.getByRole('radio', { name: 'Sí, se aplicó' }).click()
        await modal.getByLabel('Fecha en que se aplicó').fill(fechaLocal(0))
        await modal.getByLabel('Comentario').fill('Se aplicó con bomba de mochila temprano en la mañana.')
        await guardarModal(page, 'Guardar')
        await captura(page, org, 'productor-receta', 'El productor confirma la receta', 'Marca la receta como aplicada.')

        await page.goto('/trazabilidad')
        const finca = page.getByLabel('Finca').locator('option', { hasText: org.finca.nombre })
        await page.getByLabel('Finca').selectOption((await finca.first().getAttribute('value'))!)
        await page.getByText(org.cultivo.nombre).first().click()
        await expect(page).toHaveURL(/\/trazabilidad\/\d+/)
        await captura(page, org, 'productor-trazabilidad', 'Trazabilidad del lote', 'Historial de visitas, inspecciones y recetas del cultivo.')
      } else {
        await expect(page.getByRole('navigation', { name: 'Principal' }).first().getByRole('link', { name: /Recetas/ })).toHaveCount(0)
        anotar(org, 'Recetas y trazabilidad', 'El productor del plan Básico no ve Recetas ni Trazabilidad en su menú.')
      }
    })

    test('6. El administrador revisa lo que trae su plan', async ({ page }) => {
      await entrar(page, org.admin)
      await page.goto(visitaUrl)
      await captura(page, org, 'admin-visita', 'Visita completada vista por el administrador', 'Evidencias, inspección, recomendación, informe y firma.')

      if (org.plan === 'Básico') {
        for (const [ruta, aviso, nombre] of [
          ['/indicadores', 'Indicadores: plan Profesional', 'bloqueo-indicadores'],
          ['/recetas', 'Recetas y seguimiento: plan Profesional', 'bloqueo-recetas'],
          ['/inventario', 'Inventario de insumos y entregas: plan Empresarial', 'bloqueo-inventario'],
        ] as const) {
          await page.goto(ruta)
          await expect(page.getByText(aviso)).toBeVisible()
          await captura(page, org, nombre, `Función bloqueada: ${ruta}`, `Muestra "${aviso}".`)
        }
      } else {
        await page.goto('/indicadores')
        await expect(page.getByRole('button', { name: 'Exportar a Excel' })).toBeVisible()
        const excel = page.waitForEvent('download')
        await page.getByRole('button', { name: 'Exportar a Excel' }).click()
        await (await excel).saveAs(path.join(salida, org.carpeta, `indicadores-${org.carpeta}.xlsx`))
        await captura(page, org, 'indicadores', 'Indicadores y Excel', 'Indicadores del período y descarga a Excel.')

        await page.goto('/recetas')
        await captura(page, org, 'plan-de-manejo', 'Plan de manejo', 'Recetas de la organización con su seguimiento.')

        if (incluyeInventario) {
          // Entrega el insumo de la receta de esta misma visita.
          await page.goto(visitaUrl)
          await page.getByRole('button', { name: 'Entregar insumo' }).first().click()
          const modal = page.getByRole('dialog')
          await modal.getByLabel('Cantidad').fill('1')
          await modal.getByLabel('Nota').fill('Entrega para la receta de la visita')
          await guardarModal(page, /Registrar entrega/)
          await page.goto('/inventario')
          await captura(page, org, 'inventario', 'Inventario tras la entrega', 'El stock baja y la entrega queda ligada a la receta.')

          await page.goto('/auditoria')
          await expect(page.getByRole('button', { name: 'Exportar a Excel' })).toBeVisible()
          await captura(page, org, 'auditoria', 'Auditoría de cambios', 'Cada alta y cambio con su autor y fecha.')
        } else {
          for (const [ruta, aviso, nombre] of [
            ['/inventario', 'Inventario de insumos y entregas: plan Empresarial', 'bloqueo-inventario'],
            ['/auditoria', 'Auditoría de cambios: plan Empresarial', 'bloqueo-auditoria'],
          ] as const) {
            await page.goto(ruta)
            await expect(page.getByText(aviso)).toBeVisible()
            await captura(page, org, nombre, `Función bloqueada: ${ruta}`, `Muestra "${aviso}".`)
          }
        }
      }
      void solicitudUrl
    })

    test('7. El productor ve los insumos que recibió', async ({ page }) => {
      test.skip(!incluyeInventario, 'Solo el plan Empresarial incluye inventario.')
      await entrar(page, productor)
      await page.goto('/recetas')
      await expect(page.getByText('Insumos recibidos')).toBeVisible()
      await expect(page.getByText(org.receta.producto).last()).toBeVisible()
      await captura(page, org, 'productor-insumos', 'Insumos recibidos', `El productor ve la entrega de ${org.receta.producto} ligada a su receta.`)
    })
  })
}
