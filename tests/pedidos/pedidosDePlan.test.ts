import { expect, test } from 'vitest'
import { planesPorRenovar } from '@/lib/pedidos/pedidosDePlan'

test('avisa renovar el día antes de que termine el plan', () => {
  expect(planesPorRenovar([{ clienteId: 'a', ultimaFecha: '2026-12-11' }], '2026-12-10')).toEqual(['a'])
})

test('no avisa a mitad del plan', () => {
  expect(planesPorRenovar([{ clienteId: 'a', ultimaFecha: '2026-12-11' }], '2026-12-08')).toEqual([])
})

test('viernes avisa a quien termina el lunes', () => {
  expect(planesPorRenovar([{ clienteId: 'b', ultimaFecha: '2026-12-14' }], '2026-12-11')).toEqual(['b'])
})
