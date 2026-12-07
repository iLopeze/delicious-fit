import { VistaDia } from '@/components/VistaDia'
import { diaSemana, hoyLocal } from '@/lib/dominio/horario'
import { obtenerDia } from '@/lib/pedidos/obtenerDia'

// Monitor de la cocina: pantalla completa, letra grande, sin barra inferior
export default async function Tablero() {
  const fecha = hoyLocal(new Date())
  const dia = await obtenerDia(fecha)
  return (
    <main className="min-h-screen p-4">
      <VistaDia dia={dia} fecha={fecha} titulo={diaSemana(fecha)} esHoy grande />
    </main>
  )
}
