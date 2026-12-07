export type RangoEnvio = '2.5km' | '5km' | '7.5km' | '10km' | '+10km'

export function tarifaLugar(lugar: { rango: RangoEnvio; tarifaFija: number | null }, tarifas: Record<RangoEnvio, number>): number {
  return lugar.tarifaFija ?? tarifas[lugar.rango]
}

// Tarifa del lugar dividida entre los pedidos sueltos del día, redondeada hacia arriba al peso
export function envioCompartido(tarifa: number, pedidosSueltos: number): number {
  if (pedidosSueltos <= 1) return tarifa
  return Math.ceil(tarifa / pedidosSueltos / 100) * 100
}
