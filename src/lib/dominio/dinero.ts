// Todo el dinero va en centavos enteros: 15500 = $155.00
export type Porcion = 120 | 150 | 180 | 220
export const EXTRA_PORCION: Record<Porcion, number> = { 120: 0, 150: 3500, 180: 4500, 220: 5500 }
export type FormaPago = 'efectivo' | 'transferencia' | 'tarjeta'

export interface LineaPlatillo { precio: number; cantidad: number; porcion: Porcion; proteina: string | null; aderezo: string | null }
export interface LineaExtra { extraId: string; precio: number; cantidad: number }
export interface CalculoPedido { platillos: number; porciones: number; extras: number; envio: number; venta: number; comisionTarjeta: number; total: number }

export function comision(venta: number, pct: number): number {
  return Math.round((venta * pct) / 100)
}

export function calcularPedido(p: {
  lineas: LineaPlatillo[]
  extras: LineaExtra[]
  envio: number
  enPlan: boolean
  formaPago: FormaPago | null
  comisionPct: number
}): CalculoPedido {
  const platillos = p.enPlan ? 0 : p.lineas.reduce((s, l) => s + l.precio * l.cantidad, 0)
  const porciones = p.lineas.reduce((s, l) => s + EXTRA_PORCION[l.porcion] * l.cantidad, 0)
  const extras = p.extras.reduce((s, e) => s + e.precio * e.cantidad, 0)
  const venta = platillos + porciones + extras + p.envio
  const comisionTarjeta = p.formaPago === 'tarjeta' ? comision(venta, p.comisionPct) : 0
  return { platillos, porciones, extras, envio: p.envio, venta, comisionTarjeta, total: venta + comisionTarjeta }
}

export function pesosACentavos(texto: string): number {
  const limpio = texto.replace(/[$,\s]/g, '')
  return /^\d+(\.\d{1,2})?$/.test(limpio) ? Math.round(Number(limpio) * 100) : NaN
}

export function formatoPesos(centavos: number): string {
  if (centavos < 0) return '-' + formatoPesos(-centavos)
  const pesos = centavos / 100
  return '$' + (centavos % 100 === 0 ? pesos.toLocaleString('es-MX') : pesos.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
}
