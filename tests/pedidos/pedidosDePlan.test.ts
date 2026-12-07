import { expect, test } from 'vitest'
import { lineasPlanPendientes, planesPorRenovar } from '@/lib/pedidos/pedidosDePlan'

test('avisa renovar el día antes de que termine el plan', () => {
  expect(planesPorRenovar([{ clienteId: 'a', ultimaFecha: '2026-12-11' }], '2026-12-10')).toEqual(['a'])
})

test('no avisa a mitad del plan', () => {
  expect(planesPorRenovar([{ clienteId: 'a', ultimaFecha: '2026-12-11' }], '2026-12-08')).toEqual([])
})

test('viernes avisa a quien termina el lunes', () => {
  expect(planesPorRenovar([{ clienteId: 'b', ultimaFecha: '2026-12-14' }], '2026-12-11')).toEqual(['b'])
})

test('pedido de plan sin líneas recibe su línea con la proteína preferida', () => {
  const r = lineasPlanPendientes([{ id: 'p1', preferida: 'camarón', lineas: [] }], ['pollo', 'camarón'])
  expect(r).toEqual({ insertar: [{ pedido_id: 'p1', proteina: 'camarón' }], actualizar: [] })
})

test('al publicar el menú después, las líneas sin proteína toman la preferida o la primera', () => {
  const r = lineasPlanPendientes(
    [
      { id: 'p1', preferida: 'res', lineas: [{ id: 'l1', proteina: null }] },
      { id: 'p2', preferida: 'camarón', lineas: [{ id: 'l2', proteina: null }] },
      { id: 'p3', preferida: null, lineas: [{ id: 'l3', proteina: 'pollo' }] },
    ],
    ['pollo', 'camarón'],
  )
  expect(r).toEqual({ insertar: [], actualizar: [{ id: 'l1', proteina: 'pollo' }, { id: 'l2', proteina: 'camarón' }] })
})

test('sin menú no cambia proteínas', () => {
  expect(lineasPlanPendientes([{ id: 'p1', preferida: 'res', lineas: [{ id: 'l1', proteina: null }] }], [])).toEqual({ insertar: [], actualizar: [] })
})
