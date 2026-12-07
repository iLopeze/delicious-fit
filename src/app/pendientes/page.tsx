import { VistaDia } from '@/components/VistaDia'
import { diaSemana, hoyLocal } from '@/lib/dominio/horario'
import { obtenerDia } from '@/lib/pedidos/obtenerDia'

// Monitor de la cocina: solo lo que falta entregar, pantalla completa y letra grande
export default async function Pendientes() {
  const fecha = hoyLocal(new Date())
  const dia = await obtenerDia(fecha, true)
  return (
    <main className="min-h-screen p-4">
      <VistaDia dia={dia} fecha={fecha} titulo={diaSemana(fecha)} esHoy grande />
    </main>
  )
}
