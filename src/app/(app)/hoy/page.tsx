import Link from 'next/link'
import { VistaDia } from '@/components/VistaDia'
import { diaSemana, hoyLocal, sumarDias } from '@/lib/dominio/horario'
import { obtenerDia } from '@/lib/pedidos/obtenerDia'

export default async function Hoy({ searchParams }: PageProps<'/hoy'>) {
  const q = await searchParams
  const hoy = hoyLocal(new Date())
  const fecha = typeof q.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.fecha) ? q.fecha : hoy
  const dia = await obtenerDia(fecha)

  return (
    <main className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Link href={`/hoy?fecha=${sumarDias(fecha, -1)}`} className="btn-sec flex items-center" aria-label="Día anterior">←</Link>
        {fecha !== hoy && <Link href="/hoy" className="text-sm text-verde">Ir a hoy</Link>}
        <Link href={`/hoy?fecha=${sumarDias(fecha, 1)}`} className="btn-sec flex items-center" aria-label="Día siguiente">→</Link>
      </div>
      <VistaDia key={fecha} dia={dia} fecha={fecha} titulo={fecha === hoy ? 'Hoy' : diaSemana(fecha)} esHoy={fecha === hoy} acciones />
    </main>
  )
}
