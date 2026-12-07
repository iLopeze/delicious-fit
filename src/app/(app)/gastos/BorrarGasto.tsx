'use client'

import { useTransition } from 'react'
import { borrarGasto } from './actions'

export function BorrarGasto({ id }: { id: string }) {
  const [pendiente, iniciar] = useTransition()
  return (
    <button type="button" className="min-h-11 px-2 text-sm text-rojo" disabled={pendiente} onClick={() => confirm('¿Borrar este gasto?') && iniciar(() => borrarGasto(id))}>
      {pendiente ? 'Borrando…' : 'Borrar'}
    </button>
  )
}
