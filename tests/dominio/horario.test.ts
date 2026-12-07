import { expect, test } from 'vitest'
import { despuesDelCierre, diaTerminado, hoyLocal, lunesDe, minutosAlCierre, sumarDias } from '@/lib/dominio/horario'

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

test('el día se da por entregado a las 4 pm de Culiacán, y los días pasados siempre', () => {
  expect(diaTerminado('2026-12-08', new Date('2026-12-08T22:59:00Z'), '16:00')).toBe(false) // 3:59 pm
  expect(diaTerminado('2026-12-08', new Date('2026-12-08T23:01:00Z'), '16:00')).toBe(true) // 4:01 pm
  expect(diaTerminado('2026-12-07', new Date('2026-12-08T15:00:00Z'), '16:00')).toBe(true)
  expect(diaTerminado('2026-12-09', new Date('2026-12-08T23:01:00Z'), '16:00')).toBe(false)
})
