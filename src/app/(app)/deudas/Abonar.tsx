'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { comision, formatoPesos, pesosACentavos, type FormaPago } from '@/lib/dominio/dinero'
import { registrarAbono } from './actions'

export function Abonar({ clienteId, restante, comisionPct }: { clienteId: string; restante: number; comisionPct: number }) {
  const router = useRouter()
  const [monto, setMonto] = useState(formatoPesos(restante).slice(1).replace(',', ''))
  const [forma, setForma] = useState<FormaPago>('efectivo')
  const [error, setError] = useState('')
  const [pendiente, iniciar] = useTransition()
  const centavos = pesosACentavos(monto)

  function guardar() {
    if (Number.isNaN(centavos) || centavos <= 0) return setError('Escribe un monto válido')
    iniciar(async () => {
      setError('')
      try { await registrarAbono(clienteId, centavos, forma); router.refresh() } catch { setError('No se pudo guardar, revisa tu internet') }
    })
  }

  return (
    <div className="flex flex-col gap-2 border-t border-gray-100 pt-3">
      <label><span className="etiqueta">Abono</span><input value={monto} onChange={(e) => setMonto(e.target.value)} inputMode="decimal" className="campo" /></label>
      <div className="flex flex-wrap gap-2">
        {(['efectivo', 'transferencia', 'tarjeta'] as FormaPago[]).map((f) => <button key={f} type="button" className="chip capitalize" aria-pressed={forma === f} onClick={() => setForma(f)}>{f}</button>)}
      </div>
      {forma === 'tarjeta' && !Number.isNaN(centavos) && <p className="text-sm text-gray-600">Cobrar {formatoPesos(centavos + comision(centavos, comisionPct))} con tarjeta</p>}
      {error && <p className="text-sm text-rojo" role="alert">{error}</p>}
      <button className="btn" disabled={pendiente} onClick={guardar}>Registrar abono</button>
    </div>
  )
}
