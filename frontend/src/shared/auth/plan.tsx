import { Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '@/shared/auth/AuthContext'
import { EmptyState } from '@/shared/ui/feedback'

export type Funcion =
  | 'Recetas'
  | 'Indicadores'
  | 'Trazabilidad'
  | 'ExportarExcel'
  | 'LogoPropio'
  | 'Inventario'
  | 'Auditoria'

export const FUNCIONES: { clave: Funcion; texto: string; desde: 'Profesional' | 'Empresarial' }[] = [
  { clave: 'Recetas', texto: 'Recetas y seguimiento', desde: 'Profesional' },
  { clave: 'Indicadores', texto: 'Indicadores', desde: 'Profesional' },
  { clave: 'Trazabilidad', texto: 'Trazabilidad por cultivo', desde: 'Profesional' },
  { clave: 'ExportarExcel', texto: 'Exportar a Excel', desde: 'Profesional' },
  { clave: 'LogoPropio', texto: 'Logo propio en los informes', desde: 'Profesional' },
  { clave: 'Inventario', texto: 'Inventario de insumos y entregas', desde: 'Empresarial' },
  { clave: 'Auditoria', texto: 'Auditoría de cambios', desde: 'Empresarial' },
]

export function datosFuncion(funcion: Funcion) {
  return FUNCIONES.find((f) => f.clave === funcion)!
}

/** Funciones que incluye el plan de la organización del usuario. */
export function usePlan() {
  const { usuario } = useAuth()
  const funciones = usuario?.funciones

  return {
    plan: usuario?.plan ?? null,
    // Una sesión guardada antes de esta versión no trae funciones: se actualiza con /auth/me
    // y, mientras tanto, la API sigue siendo la que bloquea.
    tiene: (funcion: Funcion) => funciones == null || funciones.includes(funcion),
  }
}

export function Funcionalidad({ funcion, children }: { funcion: Funcion; children: ReactNode }) {
  const { tiene } = usePlan()

  return tiene(funcion) ? <>{children}</> : null
}

export function FuncionBloqueada({ funcion, compacto = false }: { funcion: Funcion; compacto?: boolean }) {
  const { plan } = usePlan()
  const { usuario } = useAuth()
  const datos = datosFuncion(funcion)
  const esAdmin = usuario?.rol === 'AdminEmpresa'

  return (
    <EmptyState
      compacto={compacto}
      icono={<Lock className="size-5" aria-hidden />}
      titulo={`${datos.texto}: plan ${datos.desde}`}
      descripcion={
        `Su organización tiene el plan ${plan ?? 'actual'}, que no incluye esta función. ` +
        (esAdmin
          ? `Para activarla, solicite a AgroCita el cambio al plan ${datos.desde}.`
          : 'Consulte con el administrador de su organización.')
      }
    />
  )
}

export function RequireFuncion({ funcion }: { funcion: Funcion }) {
  const { tiene } = usePlan()

  return tiene(funcion) ? <Outlet /> : <FuncionBloqueada funcion={funcion} />
}
