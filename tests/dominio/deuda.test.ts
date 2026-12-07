import { expect, test } from 'vitest'
import { saldo } from '@/lib/dominio/deuda'

test('abono cubre el cargo más viejo; atraso cuenta desde el siguiente', () => {
  const r = saldo([{ monto: 19500, fecha: '2026-12-04' }, { monto: 15500, fecha: '2026-12-08' }], [{ monto: 19500 }], '2026-12-10')
  expect(r).toEqual({ debe: 35000, abonado: 19500, restante: 15500, diasAtraso: 2 })
})

test('abono parcial deja el cargo viejo pendiente', () => {
  const r = saldo([{ monto: 19500, fecha: '2026-12-04' }], [{ monto: 5000 }], '2026-12-10')
  expect(r).toEqual({ debe: 19500, abonado: 5000, restante: 14500, diasAtraso: 6 })
})

test('sin deuda', () => {
  expect(saldo([{ monto: 15500, fecha: '2026-12-04' }], [{ monto: 15500 }], '2026-12-10')).toEqual({ debe: 15500, abonado: 15500, restante: 0, diasAtraso: 0 })
})

test('fiado de un día que aún no llega no tiene atraso negativo', () => {
  expect(saldo([{ monto: 17800, fecha: '2026-12-08' }], [], '2026-12-07').diasAtraso).toBe(0)
})
