import { KeyRound } from 'lucide-react'
import { useFormMutation } from '@/shared/forms/mutations'
import { useZodForm } from '@/shared/forms/zod'
import { Button } from '@/shared/ui/Button'
import { FormError, Input } from '@/shared/ui/Field'
import { Card, CardHeader } from '@/shared/ui/layout'
import { authApi } from './api'
import { cambiarContrasenaSchema } from './schemas'

const VACIO = { passwordActual: '', passwordNueva: '', confirmacion: '' }

/** Tarjeta para que cualquier usuario cambie su propia contraseña. */
export function CambiarContrasenaCard({ numero }: { numero?: string }) {
  const form = useZodForm(cambiarContrasenaSchema, VACIO)

  const { enviar, errorGeneral, cargando } = useFormMutation(form, {
    mutationFn: authApi.cambiarContrasena,
    mensaje: 'Contraseña actualizada. Úsala la próxima vez que entres.',
    alExito: () => form.reset(VACIO),
  })

  const {
    register,
    formState: { errors, isValid },
  } = form

  return (
    <Card className="h-fit">
      <CardHeader titulo="Cambiar contraseña" numero={numero} descripcion="Escribe la actual y luego la nueva dos veces." />
      <form onSubmit={enviar} noValidate className="flex flex-col gap-4 px-5 py-5 md:px-6">
        <FormError mensaje={errorGeneral} />
        <Input
          etiqueta="Contraseña actual"
          type="password"
          autoComplete="current-password"
          error={errors.passwordActual?.message}
          {...register('passwordActual')}
        />
        <Input
          etiqueta="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          ayuda="Mínimo 8 caracteres, con una mayúscula y un número."
          error={errors.passwordNueva?.message}
          {...register('passwordNueva', { deps: ['confirmacion'] })}
        />
        <Input
          etiqueta="Repite la contraseña nueva"
          type="password"
          autoComplete="new-password"
          error={errors.confirmacion?.message}
          {...register('confirmacion')}
        />
        <div className="mt-1 flex justify-end">
          <Button type="submit" icono={<KeyRound className="size-4" />} cargando={cargando} disabled={!isValid}>
            Cambiar contraseña
          </Button>
        </div>
      </form>
    </Card>
  )
}
