import Link from 'next/link'
import { formatoPesos } from '@/lib/dominio/dinero'
import { diaSemana, hoyLocal, sumarDias } from '@/lib/dominio/horario'
import { createClient } from '@/lib/supabase/server'
import { BorrarGasto } from './BorrarGasto'

const NOMBRE: Record<string, string> = { costco: 'Costco', ley: 'Ley', fruteria: 'Frutería', gasolina: 'Gasolina', otro: 'Otro' }

export default async function Gastos() {
  const db = await createClient()
  const desde = sumarDias(hoyLocal(new Date()), -30)
  const { data } = await db.from('gastos').select('id, fecha, lugar, tipo, monto, foto_path').gte('fecha', desde).order('fecha', { ascending: false }).order('creado_en', { ascending: false })
  const gastos = data ?? []
  return (
    <main className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Gastos (30 días) · {formatoPesos(gastos.reduce((s, g) => s + g.monto, 0))}</h1>
        <Link href="/gastos/nuevo" className="btn-sec flex items-center">＋ Nuevo</Link>
      </div>
      {!gastos.length && <p className="tarjeta text-gray-500">Todavía no hay gastos.</p>}
      <ul className="tarjeta divide-y divide-gray-100 p-0">
        {gastos.map((g) => (
          <li key={g.id} className="flex items-center justify-between gap-2 px-4 py-2">
            <span>
              <b>{NOMBRE[g.lugar]}</b> <span className="text-sm text-gray-600">· {g.tipo}{g.foto_path && ' · 📷'}</span>
              <span className="block text-xs capitalize text-gray-500">{diaSemana(g.fecha)}</span>
            </span>
            <span className="flex items-center gap-1"><b>{formatoPesos(g.monto)}</b><BorrarGasto id={g.id} /></span>
          </li>
        ))}
      </ul>
    </main>
  )
}
