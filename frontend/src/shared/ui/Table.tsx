import clsx from 'clsx'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'

export interface Columna<T> {
  clave: string
  titulo: string
  celda: (fila: T) => ReactNode
  clase?: string
  derecha?: boolean
  /**
   * Lugar de la columna cuando la tabla se muestra como tarjetas en el celular:
   * 'titulo' (arriba, destacado; por defecto la primera columna), 'esquina' (arriba a la derecha,
   * para estados) o 'pie' (abajo, a todo el ancho, para botones). El resto va como etiqueta y valor.
   */
  tarjeta?: 'titulo' | 'esquina' | 'pie'
  /** En la tarjeta ocupa todo el ancho (textos largos como el motivo). */
  anchoCompleto?: boolean
}

const PANTALLA_ANCHA = '(min-width: 768px)'

function suscribir(avisar: () => void) {
  const consulta = window.matchMedia(PANTALLA_ANCHA)
  consulta.addEventListener('change', avisar)
  return () => consulta.removeEventListener('change', avisar)
}

/** true en tableta y computadora; en el celular las tablas se muestran como tarjetas. */
function usePantallaAncha() {
  return useSyncExternalStore(suscribir, () => window.matchMedia(PANTALLA_ANCHA).matches, () => true)
}

interface DataTableProps<T> {
  columnas: Columna<T>[]
  filas: T[]
  idDe: (fila: T) => string | number
  alClic?: (fila: T) => void
}

export function DataTable<T>(props: DataTableProps<T>) {
  return usePantallaAncha() ? <Tabla {...props} /> : <Tarjetas {...props} />
}

function Tarjetas<T>({ columnas, filas, idDe, alClic }: DataTableProps<T>) {
  const titulo = columnas.find((c) => c.tarjeta === 'titulo') ?? columnas.find((c) => !c.tarjeta) ?? columnas[0]
  const esquina = columnas.filter((c) => c.tarjeta === 'esquina')
  const pie = columnas.filter((c) => c.tarjeta === 'pie')
  // Los campos cortos van de dos en dos; los de ancho completo (como el motivo) al final.
  const datos = columnas
    .filter((c) => c !== titulo && !esquina.includes(c) && !pie.includes(c))
    .sort((a, b) => Number(Boolean(a.anchoCompleto)) - Number(Boolean(b.anchoCompleto)))

  return (
    <ul className="divide-y divide-line-soft" aria-label="Lista">
      {filas.map((fila) => (
        <li
          key={idDe(fila)}
          onClick={alClic ? () => alClic(fila) : undefined}
          onKeyDown={
            alClic
              ? (evento) => {
                  if (evento.key === 'Enter') alClic(fila)
                }
              : undefined
          }
          tabIndex={alClic ? 0 : undefined}
          className={clsx(
            'flex flex-col gap-3 px-5 py-4 transition-colors duration-200',
            alClic && 'cursor-pointer active:bg-ochre-soft/50 focus-visible:bg-ochre-soft/50',
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 text-[15.5px] font-semibold">{titulo.celda(fila)}</div>
            {esquina.length > 0 && (
              <div className="flex shrink-0 items-center gap-2">
                {esquina.map((columna) => (
                  <span key={columna.clave}>{columna.celda(fila)}</span>
                ))}
              </div>
            )}
          </div>
          {datos.length > 0 && (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[14px]">
              {datos.map((columna) => (
                <div key={columna.clave} className={clsx('min-w-0', columna.anchoCompleto && 'col-span-2')}>
                  <dt className="eyebrow text-[10px]">{columna.titulo}</dt>
                  <dd className="mt-0.5 break-words">{columna.celda(fila)}</dd>
                </div>
              ))}
            </dl>
          )}
          {pie.map((columna) => (
            <div key={columna.clave} className="flex flex-wrap justify-end gap-2">
              {columna.celda(fila)}
            </div>
          ))}
        </li>
      ))}
    </ul>
  )
}

function Tabla<T>({ columnas, filas, idDe, alClic }: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-left text-[14.5px]">
        <thead>
          <tr className="border-b border-line bg-paper/60">
            {columnas.map((columna) => (
              <th
                key={columna.clave}
                scope="col"
                className={clsx('eyebrow px-5 py-3.5 md:px-6', columna.derecha && 'text-right')}
              >
                {columna.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr
              key={idDe(fila)}
              onClick={alClic ? () => alClic(fila) : undefined}
              onKeyDown={
                alClic
                  ? (evento) => {
                      if (evento.key === 'Enter') alClic(fila)
                    }
                  : undefined
              }
              tabIndex={alClic ? 0 : undefined}
              className={clsx(
                'border-b border-line-soft transition-colors duration-200 last:border-0',
                alClic && 'cursor-pointer hover:bg-ochre-soft/50 focus-visible:bg-ochre-soft/50',
              )}
            >
              {columnas.map((columna) => (
                <td
                  key={columna.clave}
                  className={clsx('px-5 py-3.5 align-middle md:px-6', columna.derecha && 'text-right', columna.clase)}
                >
                  {columna.celda(fila)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface PaginationProps {
  pagina: number
  tamano: number
  total: number
  alCambiar: (pagina: number) => void
}

export function Pagination({ pagina, tamano, total, alCambiar }: PaginationProps) {
  const paginas = Math.max(1, Math.ceil(total / tamano))
  const desde = total === 0 ? 0 : (pagina - 1) * tamano + 1
  const hasta = Math.min(total, pagina * tamano)

  const boton =
    'grid size-8 cursor-pointer place-items-center rounded-lg border border-line bg-card text-ink-soft transition hover:border-ink-faint hover:text-ink disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="flex items-center justify-between gap-4 border-t border-line-soft px-5 py-3 md:px-6">
      <p className="font-mono text-xs text-ink-faint">
        {desde}–{hasta} de {total}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className={boton} disabled={pagina <= 1} onClick={() => alCambiar(pagina - 1)} aria-label="Página anterior">
          <ChevronLeft className="size-4" />
        </button>
        <span className="font-mono text-xs text-ink-soft">
          {pagina} / {paginas}
        </span>
        <button type="button" className={boton} disabled={pagina >= paginas} onClick={() => alCambiar(pagina + 1)} aria-label="Página siguiente">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  )
}
