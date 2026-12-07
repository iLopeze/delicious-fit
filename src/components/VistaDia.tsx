'use client'

import type { Dia } from '@/lib/pedidos/obtenerDia'
import { useTiempoReal } from '@/lib/pedidos/useTiempoReal'
import { ListaPorZona } from './ListaPorZona'
import { ResumenDia } from './ResumenDia'

export function VistaDia({ dia, fecha, titulo, esHoy, grande = false }: { dia: Dia; fecha: string; titulo: string; esHoy: boolean; grande?: boolean }) {
  useTiempoReal(fecha)
  return (
    <div className="flex flex-col gap-3">
      <ResumenDia dia={dia} titulo={titulo} esHoy={esHoy} grande={grande} />
      <ListaPorZona pedidos={dia.pedidos} grande={grande} />
    </div>
  )
}
