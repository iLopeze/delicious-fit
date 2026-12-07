import { expect, test } from 'vitest'
import { fechasPlan } from '@/lib/dominio/plan'

test('plan de 5 días: lunes a viernes', () => {
  expect(fechasPlan('2026-12-07', 5)).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'])
})

test('plan de 6 días incluye el sábado', () => {
  expect(fechasPlan('2026-12-07', 6).at(-1)).toBe('2026-12-12')
})

test('plan de 3 días desde jueves salta el fin de semana', () => {
  expect(fechasPlan('2026-12-10', 3)).toEqual(['2026-12-10', '2026-12-11', '2026-12-14'])
})
