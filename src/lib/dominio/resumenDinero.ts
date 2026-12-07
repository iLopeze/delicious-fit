import type { Periodo } from './periodo'

// Ganancia = ventas − gastos registrados − gas/luz/agua prorrateado (el mes completo lleva el fijo entero)
export function resumenDinero(d: {
  ventas: { venta: number; esPlan: boolean }[]
  cobrados: number[]
  gastos: { tipo: string; monto: number }[]
  gastoFijoMensual: number
  periodo: Periodo
  dias: number
}) {
  const suma = (xs: number[]) => xs.reduce((s, x) => s + x, 0)
  const ventas = suma(d.ventas.map((v) => v.venta))
  const gastos = suma(d.gastos.map((g) => g.monto))
  const gastoFijo = d.periodo === 'mes' ? d.gastoFijoMensual : Math.round((d.gastoFijoMensual * d.dias) / 30)
  const tipos = new Map<string, number>()
  for (const g of d.gastos) tipos.set(g.tipo, (tipos.get(g.tipo) ?? 0) + g.monto)
  return {
    ventas,
    ventasPlan: suma(d.ventas.filter((v) => v.esPlan).map((v) => v.venta)),
    cobrado: suma(d.cobrados),
    gastos,
    gastoFijo,
    ganancia: ventas - gastos - gastoFijo,
    porTipo: [...[...tipos].map(([tipo, monto]) => ({ tipo, monto })), ...(gastoFijo ? [{ tipo: 'gas_luz_agua', monto: gastoFijo }] : [])],
  }
}
