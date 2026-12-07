import Link from 'next/link'
import { VistaDia } from '@/components/VistaDia'
import { diaSemana, hoyLocal, sumarDias } from '@/lib/dominio/horario'
import { obtenerDia } from '@/lib/pedidos/obtenerDia'
import { planesPorRenovar } from '@/lib/pedidos/pedidosDePlan'
import { createClient } from '@/lib/supabase/server'

export default async function Hoy({ searchParams }: PageProps<'/hoy'>) {
  const q = await searchParams
  const hoy = hoyLocal(new Date())
  const fecha = typeof q.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.fecha) ? q.fecha : hoy
  const dia = await obtenerDia(fecha)

  // Último día de plan por cliente (si ya renovó, cuenta el plan nuevo)
  const db = await createClient()
  const { data: dias } = await db.from('plan_dias').select('fecha, plan:planes(cliente:clientes(id, nombre))').gte('fecha', hoy)
  const ultima = new Map<string, { nombre: string; fecha: string }>()
  for (const d of (dias ?? []) as unknown as { fecha: string; plan: { cliente: { id: string; nombre: string } } }[]) {
    const c = d.plan.cliente
    if (!ultima.has(c.id) || ultima.get(c.id)!.fecha < d.fecha) ultima.set(c.id, { nombre: c.nombre, fecha: d.fecha })
  }
  const renovar = planesPorRenovar([...ultima].map(([clienteId, u]) => ({ clienteId, ultimaFecha: u.fecha })), hoy)

  return (
    <main className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Link href={`/hoy?fecha=${sumarDias(fecha, -1)}`} className="btn-sec flex items-center" aria-label="Día anterior">←</Link>
        {fecha !== hoy && <Link href="/hoy" className="text-sm text-verde">Ir a hoy</Link>}
        <Link href={`/hoy?fecha=${sumarDias(fecha, 1)}`} className="btn-sec flex items-center" aria-label="Día siguiente">→</Link>
      </div>
      {fecha === hoy && renovar.length > 0 && (
        <div className="tarjeta border-l-4 border-naranja text-sm">
          <b>Les toca renovar plan:</b>{' '}
          {renovar.map((id, i) => <span key={id}>{i ? ', ' : ''}<Link href={`/clientes/${id}`} className="text-verde underline">{ultima.get(id)!.nombre}</Link></span>)}
        </div>
      )}
      <VistaDia key={fecha} dia={dia} fecha={fecha} titulo={fecha === hoy ? 'Hoy' : diaSemana(fecha)} esHoy={fecha === hoy} acciones />
    </main>
  )
}
