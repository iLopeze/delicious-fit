'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { cambiarEstado, cobrar } from '@/app/(app)/hoy/actions'
import { cancelarPedido } from '@/app/(app)/pedido/nuevo/actions'
import { comision, formatoPesos, type FormaPago } from '@/lib/dominio/dinero'
import type { PedidoDia } from '@/lib/pedidos/obtenerDia'

export function AccionesPedido({ pedido, comisionPct, alCerrar }: { pedido: PedidoDia; comisionPct: number; alCerrar: () => void }) {
  const router = useRouter()
  const [pendiente, iniciar] = useTransition()
  const [error, setError] = useState('')

  const correr = (f: () => Promise<void>) =>
    iniciar(async () => {
      setError('')
      try { await f(); router.refresh(); alCerrar() } catch { setError('No se pudo guardar, revisa tu internet') }
    })

  const conTarjeta = pedido.venta + comision(pedido.venta, comisionPct)

  return (
    <div className="fixed inset-0 z-20 flex items-end bg-black/40" onClick={alCerrar}>
      <div className="w-full rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Pedido de ${pedido.cliente}`}>
        <div className="mb-3">
          <b className="text-lg">{pedido.cliente}</b>
          <div className="text-sm text-gray-600">{pedido.lugar} · {pedido.detalle}</div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-sec" disabled={pendiente || pedido.estado === 'empacado'} onClick={() => correr(() => cambiarEstado(pedido.id, 'empacado'))}>Empacado</button>
          <button className="btn-sec" disabled={pendiente || pedido.estado === 'entregado'} onClick={() => correr(() => cambiarEstado(pedido.id, 'entregado'))}>Entregado</button>
        </div>

        {pedido.estadoPago === 'cobrar_al_entregar' && (
          <div className="mt-3">
            <span className="etiqueta">Cobrar {formatoPesos(pedido.venta)}</span>
            <div className="grid grid-cols-3 gap-2">
              {(['efectivo', 'transferencia', 'tarjeta'] as FormaPago[]).map((f) => (
                <button key={f} className="btn-sec capitalize" disabled={pendiente} onClick={() => correr(() => cobrar(pedido.id, f))}>
                  {f}{f === 'tarjeta' && <span className="block text-xs">{formatoPesos(conTarjeta)}</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {/^https?:\/\//i.test(pedido.ubicacionUrl ?? '') && (
          <a href={pedido.ubicacionUrl!} target="_blank" rel="noreferrer" className="btn-sec mt-3 flex items-center justify-center">📍 Abrir ubicación</a>
        )}

        {error && <p className="mt-2 text-sm text-rojo" role="alert">{error}</p>}
        <div className="mt-3 flex gap-2">
          {!pedido.esPlan && (
            <button className="min-h-11 px-2 text-sm text-rojo" disabled={pendiente} onClick={() => confirm('¿Cancelar este pedido?') && correr(() => cancelarPedido(pedido.id))}>Cancelar pedido</button>
          )}
          <button className="btn flex-1" onClick={alCerrar}>Cerrar</button>
        </div>
      </div>
    </div>
  )
}
