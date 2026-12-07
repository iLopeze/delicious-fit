'use client'

import { useEffect, useState } from 'react'
import { formatoPesos } from '@/lib/dominio/dinero'
import { minutosAlCierre } from '@/lib/dominio/horario'
import type { Dia } from '@/lib/pedidos/obtenerDia'

function Cierre({ cierre }: { cierre: string }) {
  const [ahora, setAhora] = useState<Date | null>(null)
  useEffect(() => {
    const tic = () => setAhora(new Date())
    const t0 = setTimeout(tic, 0)
    const t = setInterval(tic, 30_000)
    return () => { clearTimeout(t0); clearInterval(t) }
  }, [])
  if (!ahora) return null
  const m = minutosAlCierre(ahora, cierre)
  return (
    <span className={`rounded-lg px-3 py-1 font-semibold ${m > 0 ? 'bg-rojo text-white' : 'bg-gray-200 text-gray-600'}`}>
      {m > 0 ? `Cierre en ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : `Cerrado (${cierre})`}
    </span>
  )
}

export function ResumenDia({ dia, titulo, esHoy, grande = false }: { dia: Dia; titulo: string; esHoy: boolean; grande?: boolean }) {
  const r = dia.resumen
  const kpi = `rounded-xl bg-white p-3 ${grande ? 'text-lg' : 'text-sm'}`
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-verde p-3 text-white">
        <b className={grande ? 'text-2xl capitalize' : 'text-lg capitalize'}>{titulo} · {dia.menu?.nombre ?? 'Sin menú'}</b>
        {esHoy && <Cierre cierre={dia.cierre} />}
      </div>
      <div className={`grid gap-2 ${grande ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <div className={kpi}><div className="text-xs text-gray-500">{grande ? 'Faltan' : 'Platillos'}</div><b className="text-2xl">{r.platillos}</b> <span className="text-xs text-gray-500">{r.dePlan} plan + {r.sueltos} sueltos</span></div>
        <div className={kpi}>
          <div className="text-xs text-gray-500">Proteína a pesar</div>
          {r.proteinas.length ? r.proteinas.map((p) => <div key={p.proteina}><b>{p.proteina}</b> {p.platillos} → {(p.gramos / 1000).toFixed(2)} kg</div>) : <span>—</span>}
        </div>
        <div className={kpi}><div className="text-xs text-gray-500">Extras</div>{r.extras.length ? r.extras.map((e) => <div key={e.nombre}>{e.nombre} ×{e.cantidad}</div>) : '—'}</div>
        {!grande && <div className={kpi}>
          <div className="text-xs text-gray-500">Cobrado / pendiente</div>
          <b>{formatoPesos(r.cobrado)}</b> / {formatoPesos(r.pendiente)}
          {r.fiado > 0 && <div className="text-rojo">Fiado {formatoPesos(r.fiado)}</div>}
        </div>}
      </div>
    </div>
  )
}
