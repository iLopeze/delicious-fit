import Link from 'next/link'
import { diaSemana, hoyLocal, lunesDe, sumarDias } from '@/lib/dominio/horario'
import { createClient } from '@/lib/supabase/server'
import { guardarMenu } from './actions'

export default async function Menu({ searchParams }: PageProps<'/menu'>) {
  const q = await searchParams
  const lunes = lunesDe(typeof q.semana === 'string' ? q.semana : hoyLocal(new Date()))
  const dias = [0, 1, 2, 3, 4, 5].map((n) => sumarDias(lunes, n))
  const db = await createClient()
  const [platillos, menu] = await Promise.all([
    db.from('platillos').select('id, nombre').eq('activo', true).order('nombre'),
    db.from('menu').select('fecha, platillo_id').gte('fecha', dias[0]).lte('fecha', dias[5]),
  ])
  const elegido = new Map(menu.data?.map((m) => [m.fecha, m.platillo_id]))

  return (
    <main className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Link href={`/menu?semana=${sumarDias(lunes, -7)}`} className="btn-sec flex items-center">←</Link>
        <h1 className="text-lg font-bold">Semana del {diaSemana(lunes)}</h1>
        <Link href={`/menu?semana=${sumarDias(lunes, 7)}`} className="btn-sec flex items-center">→</Link>
      </div>
      {!platillos.data?.length && <p className="text-sm text-gray-500">Primero agrega platillos en Más → Platillos, extras y tarifas.</p>}
      {dias.map((fecha) => (
        <form key={fecha} action={guardarMenu} className="tarjeta flex flex-wrap items-center gap-2">
          <input type="hidden" name="fecha" value={fecha} />
          <span className="w-40 font-medium capitalize">{diaSemana(fecha)}</span>
          <select name="platillo_id" defaultValue={elegido.get(fecha) ?? ''} className="campo flex-1">
            <option value="">— Sin menú —</option>
            {platillos.data?.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
          <button className="btn-sec">Guardar</button>
        </form>
      ))}
    </main>
  )
}
