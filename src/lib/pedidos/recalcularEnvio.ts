import { envioCompartido } from '@/lib/dominio/envio'

// Reparte la tarifa entre todos los pedidos sueltos del lugar; solo devuelve los no pagados (a los pagados no se les devuelve nada)
export function repartirEnvio(tarifa: number, pedidos: { id: string; pagado: boolean; envioActual: number }[]): { id: string; envio: number }[] {
  const parte = envioCompartido(tarifa, pedidos.length)
  return pedidos.filter((p) => !p.pagado).map((p) => ({ id: p.id, envio: parte }))
}

// Parte del envío para un pedido nuevo: cuenta los sueltos que ya hay en el lugar ese día más él
export function envioAlCapturar(tarifa: number, sueltosExistentes: number): number {
  return envioCompartido(tarifa, sueltosExistentes + 1)
}
