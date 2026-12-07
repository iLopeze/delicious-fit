import { expect, test } from 'vitest'
import { repartirEnvio } from '@/lib/pedidos/recalcularEnvio'

test('4 pedidos al mismo lugar: los no pagados quedan en $12', () => {
  const r = repartirEnvio(4500, [
    { id: 'a', pagado: true, envioActual: 1200 },
    { id: 'b', pagado: false, envioActual: 4500 },
    { id: 'c', pagado: false, envioActual: 2300 },
    { id: 'd', pagado: false, envioActual: 0 },
  ])
  expect(r).toEqual([{ id: 'b', envio: 1200 }, { id: 'c', envio: 1200 }, { id: 'd', envio: 1200 }])
})

test('al cancelar uno, los no pagados suben a $15 y el pagado no se toca', () => {
  const r = repartirEnvio(4500, [
    { id: 'a', pagado: true, envioActual: 1200 },
    { id: 'b', pagado: false, envioActual: 1200 },
    { id: 'c', pagado: false, envioActual: 1200 },
  ])
  expect(r).toEqual([{ id: 'b', envio: 1500 }, { id: 'c', envio: 1500 }])
})
