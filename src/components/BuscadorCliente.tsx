'use client'

import { useEffect, useState } from 'react'
import { buscarClientes, type ClienteResumen } from '@/app/(app)/clientes/actions'
import { formatoPesos } from '@/lib/dominio/dinero'
import { NuevoCliente } from './NuevoCliente'

export function BuscadorCliente({ cliente, alElegir }: { cliente: ClienteResumen | null; alElegir: (c: ClienteResumen | null) => void }) {
  const [q, setQ] = useState('')
  const [resultados, setResultados] = useState<ClienteResumen[]>([])
  const [creando, setCreando] = useState(false)

  useEffect(() => {
    if (cliente || !q.trim()) return setResultados([])
    const t = setTimeout(() => buscarClientes(q).then(setResultados).catch(() => {}), 250)
    return () => clearTimeout(t)
  }, [q, cliente])

  if (creando) return <NuevoCliente nombreInicial={q} alCrear={(c) => { setCreando(false); alElegir(c) }} alCancelar={() => setCreando(false)} />

  if (cliente)
    return (
      <div className="campo flex items-center justify-between py-2">
        <div>
          <div className="font-semibold">{cliente.nombre}</div>
          <div className="text-xs text-gray-500">{cliente.lugar.nombre} · {cliente.lugar.zona} · envío {formatoPesos(cliente.envio)}</div>
        </div>
        <button type="button" className="text-sm text-verde" onClick={() => { alElegir(null); setQ('') }}>Cambiar</button>
      </div>
    )

  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 Nombre o teléfono" className="campo" autoComplete="off" />
      {q.trim() && (
        <ul className="mt-1 rounded-xl border border-gray-200 bg-white">
          {resultados.map((c) => (
            <li key={c.id}>
              <button type="button" className="min-h-11 w-full px-3 py-1 text-left" onClick={() => alElegir(c)}>
                {c.nombre} <span className="text-xs text-gray-500">· {c.lugar.nombre}</span>
              </button>
            </li>
          ))}
          <li><button type="button" className="min-h-11 w-full px-3 text-left font-semibold text-verde" onClick={() => setCreando(true)}>＋ Nuevo cliente “{q}”</button></li>
        </ul>
      )}
    </div>
  )
}
