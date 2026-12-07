import Link from 'next/link'
import { formatoPesos } from '@/lib/dominio/dinero'
import { createClient } from '@/lib/supabase/server'
import { PATRON_PESOS } from '@/lib/tipos'
import { guardarLugar } from './actions'
import { AgregarCliente } from './AgregarCliente'

const RANGOS = ['2.5km', '5km', '7.5km', '10km', '+10km']

export default async function Clientes() {
  const db = await createClient()
  const [clientes, lugares] = await Promise.all([
    db.from('clientes').select('id, nombre, telefono, hora_comida, lugar:lugares(nombre, zona)').order('nombre'),
    db.from('lugares').select('*').order('nombre'),
  ])

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Clientes</h1>
      <AgregarCliente />
      <ul className="tarjeta divide-y divide-gray-100 p-0">
        {clientes.data?.map((c) => {
          const lugar = c.lugar as unknown as { nombre: string; zona: string }
          return (
            <li key={c.id}>
              <Link href={`/clientes/${c.id}`} className="flex min-h-12 items-center justify-between px-4 py-2">
                <span>
                  <span className="font-medium">{c.nombre}</span>
                  <span className="block text-xs text-gray-500">{lugar.nombre} · {lugar.zona} · come {c.hora_comida.slice(0, 5)}</span>
                </span>
                <span className="text-gray-400">›</span>
              </Link>
            </li>
          )
        })}
        {!clientes.data?.length && <li className="p-4 text-sm text-gray-500">Todavía no hay clientes.</li>}
      </ul>

      <h2 className="text-lg font-bold">Lugares</h2>
      {lugares.data?.map((l) => (
        <form key={l.id} action={guardarLugar} className="tarjeta grid grid-cols-2 gap-2 sm:grid-cols-6">
          <input type="hidden" name="id" value={l.id} />
          <input name="nombre" defaultValue={l.nombre} required className="campo col-span-2" aria-label="Nombre del lugar" />
          <input name="zona" defaultValue={l.zona} required className="campo" aria-label="Colonia o zona" />
          <select name="rango" defaultValue={l.rango} className="campo" aria-label="Distancia">
            {RANGOS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <input name="tarifa_fija" defaultValue={l.tarifa_fija != null ? formatoPesos(l.tarifa_fija).slice(1) : ''} pattern={PATRON_PESOS} placeholder="Tarifa fija" className="campo" aria-label="Tarifa fija" />
          <input name="ubicacion_url" defaultValue={l.ubicacion_url ?? ''} placeholder="Enlace de ubicación" className="campo" aria-label="Enlace de ubicación" />
          <button className="btn-sec col-span-2 sm:col-span-6">Guardar lugar</button>
        </form>
      ))}
    </main>
  )
}
