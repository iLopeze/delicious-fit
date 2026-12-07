import { expect, test } from 'vitest'
import { envioCompartido, tarifaLugar } from '@/lib/dominio/envio'

const T = { '2.5km': 1500, '5km': 2500, '7.5km': 3500, '10km': 4500, '+10km': 5500 }

test('tarifa por rango y fija', () => {
  expect(tarifaLugar({ rango: '10km', tarifaFija: null }, T)).toBe(4500)
  expect(tarifaLugar({ rango: '5km', tarifaFija: 3000 }, T)).toBe(3000)
})

test('compartido redondea hacia arriba al peso', () => {
  expect(envioCompartido(4000, 4)).toBe(1000)
  expect(envioCompartido(4500, 4)).toBe(1200)
  expect(envioCompartido(4500, 1)).toBe(4500)
  expect(envioCompartido(4500, 3)).toBe(1500) // al cancelar 1 de 4, sube de 1200 a 1500
})
