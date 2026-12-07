import { expect, test } from 'vitest'
import { rangoPeriodo } from '@/lib/dominio/periodo'

test('semana del domingo 13 de dic: lunes 7 a domingo 13', () => {
  expect(rangoPeriodo('semana', '2026-12-13')).toEqual({ desde: '2026-12-07', hasta: '2026-12-13', dias: 7 })
})

test('mes de febrero 2027 tiene 28 días', () => {
  expect(rangoPeriodo('mes', '2027-02-10')).toEqual({ desde: '2027-02-01', hasta: '2027-02-28', dias: 28 })
})

test('un día es de él mismo a él mismo', () => {
  expect(rangoPeriodo('dia', '2026-12-08')).toEqual({ desde: '2026-12-08', hasta: '2026-12-08', dias: 1 })
})
