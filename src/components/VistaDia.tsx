'use client'

import { useState } from 'react'
import type { Dia, PedidoDia } from '@/lib/pedidos/obtenerDia'
import { useTiempoReal } from '@/lib/pedidos/useTiempoReal'
import { AccionesPedido } from './AccionesPedido'
import { ListaPorZona } from './ListaPorZona'
import { ResumenDia } from './ResumenDia'

export function VistaDia({ dia, fecha, titulo, esHoy, grande = false, acciones = false }: { dia: Dia; fecha: string; titulo: string; esHoy: boolean; grande?: boolean; acciones?: boolean }) {
  useTiempoReal(fecha)
  const [abierto, setAbierto] = useState<PedidoDia | null>(null)
  return (
    <div className="flex flex-col gap-3">
      <ResumenDia dia={dia} titulo={titulo} esHoy={esHoy} grande={grande} />
      <ListaPorZona pedidos={dia.pedidos} grande={grande} alTocar={acciones ? setAbierto : undefined} />
      {abierto && <AccionesPedido pedido={abierto} comisionPct={dia.comisionPct} alCerrar={() => setAbierto(null)} />}
    </div>
  )
}
