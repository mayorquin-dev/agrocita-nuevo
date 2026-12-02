import { useUsuario } from '@/shared/auth/AuthContext'
import { Card, CardHeader, Dato, PageHeader } from '@/shared/ui/layout'
import { CambiarContrasenaCard } from './CambiarContrasena'

const ROL: Record<string, string> = {
  SuperAdmin: 'Administrador de AgroCita',
  AdminEmpresa: 'Administrador de la organización',
  Tecnico: 'Técnico',
  Productor: 'Productor',
}

/** Mi cuenta: datos de la sesión y cambio de contraseña (administradores, técnicos y SuperAdmin). */
export function CuentaPage() {
  const usuario = useUsuario()

  return (
    <>
      <PageHeader seccion="Cuenta" titulo="Mi cuenta" descripcion="Tus datos de acceso y tu contraseña." />
      <div className="stagger grid gap-6 lg:grid-cols-2">
        <Card className="h-fit">
          <CardHeader titulo="Tus datos" numero="01" />
          <dl className="grid gap-5 px-5 py-5 sm:grid-cols-2 md:px-6">
            <Dato etiqueta="Nombre">{usuario.nombre}</Dato>
            <Dato etiqueta="Rol">{ROL[usuario.rol] ?? usuario.rol}</Dato>
            <div className="sm:col-span-2">
              <Dato etiqueta="Correo electrónico">{usuario.email}</Dato>
            </div>
            {usuario.empresaNombre && <Dato etiqueta="Organización">{usuario.empresaNombre}</Dato>}
            {usuario.plan && <Dato etiqueta="Plan">{usuario.plan}</Dato>}
          </dl>
        </Card>
        <CambiarContrasenaCard numero="02" />
      </div>
    </>
  )
}
