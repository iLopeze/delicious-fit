'use client'

import { agruparPorZona } from '@/lib/dominio/cocina'
import { formatoPesos } from '@/lib/dominio/dinero'
import type { PedidoDia } from '@/lib/pedidos/obtenerDia'

const ESTADO: Record<string, { texto: string; clase: string }> = {
  por_preparar: { texto: 'Por preparar', clase: 'bg-gray-100' },
  empacado: { texto: 'Empacado', clase: 'bg-orange-100' },
  entregado: { texto: 'Entregado', clase: 'bg-green-100' },
}

export function horaBonita(h: string) {
  const [a, m] = h.split(':').map(Number)
  return `${a > 12 ? a - 12 : a}:${String(m).padStart(2, '0')}`
}

export function ListaPorZona({ pedidos, grande = false, alTocar }: { pedidos: PedidoDia[]; grande?: boolean; alTocar?: (p: PedidoDia) => void }) {
  if (!pedidos.length) return <p className="tarjeta text-gray-500">Todavía no hay pedidos.</p>
  return (
    <div className={`grid gap-3 ${grande ? 'grid-cols-2 xl:grid-cols-3' : ''}`}>
      {agruparPorZona(pedidos).map((z) => (
        <section key={z.zona} className="tarjeta p-0">
          <h3 className={`border-b border-gray-100 px-4 py-2 font-semibold ${grande ? 'text-xl' : ''}`}>📍 {z.zona} ({z.pedidos.reduce((s, p) => s + p.cantidad, 0)})</h3>
          <ul className="divide-y divide-gray-100">
            {z.pedidos.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={!alTocar}
                  onClick={() => alTocar?.(p)}
                  className={`flex w-full items-start justify-between gap-2 px-4 py-2 text-left ${grande ? 'text-lg' : ''} ${p.estado === 'entregado' ? 'opacity-50' : ''}`}
                >
                  <span>
                    <b className="mr-2 text-rojo">{horaBonita(p.horaComida)}</b>
                    <b>{p.cliente}</b>{p.cantidad > 1 && ` ×${p.cantidad}`}
                    {p.esPlan && <span className="ml-1 rounded bg-gray-200 px-1 text-xs">Plan</span>}
                    {p.estadoPago === 'fiado' && <span className="ml-1 rounded bg-red-100 px-1 text-xs text-rojo">Fiado</span>}
                    {p.estadoPago === 'cobrar_al_entregar' && <span className="ml-1 rounded bg-yellow-100 px-1 text-xs">Cobrar {formatoPesos(p.total)}</span>}
                    <span className="block text-sm text-gray-600">{p.lugar}{p.detalle && ` · ${p.detalle}`}</span>
                    {p.nota && <span className="block text-sm text-orange-700">📝 {p.nota}</span>}
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${ESTADO[p.estado]?.clase}`}>{ESTADO[p.estado]?.texto}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
