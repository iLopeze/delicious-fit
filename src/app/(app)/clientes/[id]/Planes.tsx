'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { formatoPesos, type FormaPago } from '@/lib/dominio/dinero'
import { diaSemana } from '@/lib/dominio/horario'
import { PRECIO_DIA_PLAN, type DiasPlan } from '@/lib/dominio/plan'
import { pausarDia, proteinaDelDia, registrarPlan } from './actions'

export interface PlanVista { id: string; dias: number; precio: number; pagadoEl: string; formaPago: string; fechas: { fecha: string; pausado: boolean; proteina: string | null }[] }

export function Planes({ clienteId, planes, hoy, proteinas }: { clienteId: string; planes: PlanVista[]; hoy: string; proteinas: string[] }) {
  const router = useRouter()
  const [pendiente, iniciar] = useTransition()
  const [dias, setDias] = useState<DiasPlan>(5)
  const [inicio, setInicio] = useState(hoy)
  const [forma, setForma] = useState<FormaPago>('transferencia')
  const [error, setError] = useState('')

  const correr = (f: () => Promise<void>) =>
    iniciar(async () => {
      setError('')
      try { await f(); router.refresh() } catch { setError('No se pudo guardar, revisa tu internet') }
    })

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-bold">Plan</h2>
      {planes.filter((p) => p.fechas.some((f) => f.fecha >= hoy)).map((p) => (
        <div key={p.id} className="tarjeta flex flex-col gap-2">
          <div className="font-medium">Plan {p.dias} días · {formatoPesos(p.precio)} · {p.formaPago}</div>
          {p.fechas.map((f) => (
            <div key={f.fecha} className="flex flex-wrap items-center gap-2">
              <span className={`w-36 capitalize ${f.pausado ? 'text-gray-400 line-through' : ''}`}>{diaSemana(f.fecha)}</span>
              {!!proteinas.length && (
                <select defaultValue={f.proteina ?? ''} disabled={f.pausado || pendiente} onChange={(e) => correr(() => proteinaDelDia(p.id, f.fecha, e.target.value))} className="campo w-36" aria-label="Proteína del día">
                  <option value="">Preferida</option>
                  {proteinas.map((x) => <option key={x}>{x}</option>)}
                </select>
              )}
              {f.fecha >= hoy && (
                <button className="chip" disabled={pendiente} onClick={() => correr(() => pausarDia(p.id, f.fecha, !f.pausado))}>{f.pausado ? 'Reactivar' : 'No quiere este día'}</button>
              )}
            </div>
          ))}
        </div>
      ))}

      <div className="tarjeta flex flex-col gap-3">
        <h3 className="font-semibold">Registrar plan pagado</h3>
        <div className="flex flex-wrap gap-2">
          {([3, 4, 5, 6] as DiasPlan[]).map((d) => (
            <button key={d} className="chip" aria-pressed={dias === d} onClick={() => setDias(d)}>{d} días · {formatoPesos(d * PRECIO_DIA_PLAN)}</button>
          ))}
        </div>
        <label><span className="etiqueta">Empieza</span><input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className="campo" /></label>
        <div className="flex flex-wrap gap-2">
          {(['efectivo', 'transferencia', 'tarjeta'] as FormaPago[]).map((f) => <button key={f} className="chip capitalize" aria-pressed={forma === f} onClick={() => setForma(f)}>{f}</button>)}
        </div>
        {error && <p className="text-sm text-rojo" role="alert">{error}</p>}
        <button className="btn" disabled={pendiente} onClick={() => correr(() => registrarPlan(clienteId, dias, inicio, forma))}>Registrar plan</button>
      </div>
    </section>
  )
}
