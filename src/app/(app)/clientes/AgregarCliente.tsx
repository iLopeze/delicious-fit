'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { NuevoCliente } from '@/components/NuevoCliente'

export function AgregarCliente() {
  const [abierto, setAbierto] = useState(false)
  const router = useRouter()
  if (!abierto) return <button className="btn" onClick={() => setAbierto(true)}>＋ Nuevo cliente</button>
  return <NuevoCliente alCancelar={() => setAbierto(false)} alCrear={() => { setAbierto(false); router.refresh() }} />
}
