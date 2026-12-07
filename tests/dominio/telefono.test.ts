import { expect, test } from 'vitest'
import { normalizarTelefono } from '@/lib/dominio/telefono'

test('teléfono con espacios', () => {
  expect(normalizarTelefono('667 123 4567')).toBe('6671234567')
})

test('teléfono con lada internacional y guiones', () => {
  expect(normalizarTelefono('+52 1 667-123-4567')).toBe('6671234567')
})
