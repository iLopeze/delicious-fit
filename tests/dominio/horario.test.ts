import { expect, test } from 'vitest'
import { despuesDelCierre, hoyLocal, lunesDe, minutosAlCierre, sumarDias } from '@/lib/dominio/horario'

test('cierre 11:30 en Culiacán', () => {
  expect(despuesDelCierre(new Date('2026-12-08T18:29:00Z'), '11:30')).toBe(false)
  expect(despuesDelCierre(new Date('2026-12-08T18:31:00Z'), '11:30')).toBe(true)
  expect(minutosAlCierre(new Date('2026-12-08T17:48:00Z'), '11:30')).toBe(42)
})

test('hoy en hora local', () => {
  expect(hoyLocal(new Date('2026-12-09T05:00:00Z'))).toBe('2026-12-08') // 22:00 local del día 8
})

test('lunes de la semana y sumar días', () => {
  expect(lunesDe('2026-12-10')).toBe('2026-12-07')
  expect(lunesDe('2026-12-13')).toBe('2026-12-07') // domingo pertenece a la semana que termina
  expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
})
