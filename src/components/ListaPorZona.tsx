'use client'

import { agruparPorZona } from '@/lib/dominio/cocina'
import { formatoPesos } from '@/lib/dominio/dinero'
import type { PedidoDia } from '@/lib/pedidos/obtenerDia'

export function horaBonita(h: string) {
  const [a, m] = h.split(':').map(Number)
  return `${a > 12 ? a - 12 : a}:${String(m).padStart(2, '0')}`
}

// Con alMarcar cada fila lleva una casilla para tachar la entrega; alTocar abre el detalle
export function ListaPorZona({ pedidos, grande = false, alTocar, alMarcar }: { pedidos: PedidoDia[]; grande?: boolean; alTocar?: (p: PedidoDia) => void; alMarcar?: (p: PedidoDia) => void }) {
  if (!pedidos.length) return <p className="tarjeta text-gray-500">{grande ? 'No falta nada por entregar 🎉' : 'Todavía no hay pedidos.'}</p>
  return (
    <div className={`grid gap-3 ${grande ? 'grid-cols-2 xl:grid-cols-3' : ''}`}>
      {agruparPorZona(pedidos).map((z) => (
        <section key={z.zona} className="tarjeta p-0">
          <h3 className={`border-b border-gray-100 px-4 py-2 font-semibold ${grande ? 'text-xl' : ''}`}>📍 {z.zona} ({z.pedidos.reduce((s, p) => s + p.cantidad, 0)})</h3>
          <ul className="divide-y divide-gray-100">
            {z.pedidos.map((p) => {
              const entregado = p.estado === 'entregado'
              return (
                <li key={p.id} className="flex items-stretch">
                  {alMarcar && (
                    <button
                      type="button"
                      onClick={() => alMarcar(p)}
                      aria-pressed={entregado}
                      aria-label={entregado ? `Desmarcar entrega de ${p.cliente}` : `Marcar entregado ${p.cliente}`}
                      className="flex min-h-11 w-14 shrink-0 items-center justify-center"
                    >
                      <span className={`flex size-7 items-center justify-center rounded-md border-2 text-white ${entregado ? 'border-verde bg-verde' : 'border-gray-300'}`}>{entregado && '✓'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!alTocar}
                    onClick={() => alTocar?.(p)}
                    className={`flex w-full items-start justify-between gap-2 py-2 pr-4 text-left ${alMarcar ? '' : 'pl-4'} ${grande ? 'text-lg' : ''} ${entregado ? 'opacity-50' : ''}`}
                  >
                    <span className={entregado ? 'line-through' : ''}>
                      <b className="mr-2 text-rojo">{horaBonita(p.horaComida)}</b>
                      <b>{p.cliente}</b>{p.cantidad > 1 && ` ×${p.cantidad}`}
                      {p.esPlan && <span className="ml-1 rounded bg-gray-200 px-1 text-xs">Plan</span>}
                      {p.estadoPago === 'fiado' && <span className="ml-1 rounded bg-red-100 px-1 text-xs text-rojo">Fiado</span>}
                      {p.estadoPago === 'cobrar_al_entregar' && <span className="ml-1 rounded bg-yellow-100 px-1 text-xs">Cobrar {formatoPesos(p.total)}</span>}
                      <span className="block text-sm text-gray-600">{p.lugar}{p.detalle && ` · ${p.detalle}`}</span>
                      {p.nota && <span className="block text-sm text-orange-700">📝 {p.nota}</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
