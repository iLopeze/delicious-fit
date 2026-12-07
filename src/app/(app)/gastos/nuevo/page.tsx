import Link from 'next/link'
import { hoyLocal } from '@/lib/dominio/horario'
import { FormGasto } from './FormGasto'

export default function NuevoGasto() {
  return (
    <main className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Nuevo gasto</h1>
        <Link href="/gastos" className="text-sm text-verde">Ver gastos</Link>
      </div>
      <FormGasto hoy={hoyLocal(new Date())} />
    </main>
  )
}
