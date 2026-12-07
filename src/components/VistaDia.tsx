'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { cambiarEstado } from '@/app/(app)/hoy/actions'
import type { Dia, PedidoDia } from '@/lib/pedidos/obtenerDia'
import { useTiempoReal } from '@/lib/pedidos/useTiempoReal'
import { AccionesPedido } from './AccionesPedido'
import { ListaPorZona } from './ListaPorZona'
import { ResumenDia } from './ResumenDia'

export function VistaDia({ dia, fecha, titulo, esHoy, grande = false, acciones = false }: { dia: Dia; fecha: string; titulo: string; esHoy: boolean; grande?: boolean; acciones?: boolean }) {
  useTiempoReal(fecha)
  const router = useRouter()
  const [abierto, setAbierto] = useState<PedidoDia | null>(null)
  const [, iniciar] = useTransition()
  const [error, setError] = useState('')

  // Tachar: si hay que cobrar, primero pregunta cómo pagó; si ya estaba tachado, lo desmarca
  function marcar(p: PedidoDia) {
    if (p.estado !== 'entregado' && p.estadoPago === 'cobrar_al_entregar') return setAbierto(p)
    iniciar(async () => {
      setError('')
      try { await cambiarEstado(p.id, p.estado === 'entregado' ? 'por_preparar' : 'entregado'); router.refresh() } catch { setError('No se pudo guardar, revisa tu internet') }
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <ResumenDia dia={dia} titulo={titulo} esHoy={esHoy} grande={grande} />
      {error && <p className="tarjeta text-sm text-rojo" role="alert">{error}</p>}
      <ListaPorZona pedidos={dia.pedidos} grande={grande} alTocar={acciones ? setAbierto : undefined} alMarcar={acciones ? marcar : undefined} />
      {abierto && <AccionesPedido pedido={abierto} comisionPct={dia.comisionPct} alCerrar={() => setAbierto(null)} />}
    </div>
  )
}
