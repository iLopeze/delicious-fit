import { expect, test } from 'vitest'
import { resumenDinero } from '@/lib/dominio/resumenDinero'

test('ganancia = ventas − gastos − fijo; la semana lleva 7/30 del fijo', () => {
  const r = resumenDinero({ ventas: [{ venta: 20000, esPlan: false }, { venta: 15000, esPlan: true }], cobrados: [20000, 75000], gastos: [{ tipo: 'ingredientes', monto: 12000 }], gastoFijoMensual: 75000, periodo: 'semana', dias: 7 })
  expect(r).toMatchObject({ ventas: 35000, ventasPlan: 15000, cobrado: 95000, gastos: 12000, gastoFijo: 17500, ganancia: 5500 })
  expect(r.porTipo).toEqual([{ tipo: 'ingredientes', monto: 12000 }, { tipo: 'gas_luz_agua', monto: 17500 }])
})

test('el mes usa el gasto fijo completo', () => {
  expect(resumenDinero({ ventas: [], cobrados: [], gastos: [], gastoFijoMensual: 75000, periodo: 'mes', dias: 31 }).gastoFijo).toBe(75000)
})
