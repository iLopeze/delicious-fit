import { expect, test } from 'vitest'
import { agruparPorZona, totalesProteina } from '@/lib/dominio/cocina'

test('totales de proteína en gramos', () => {
  const r = totalesProteina([
    { proteina: 'Pollo', porcion: 120, cantidad: 9 },
    { proteina: 'Pollo', porcion: 150, cantidad: 2 },
    { proteina: 'Pollo', porcion: 220, cantidad: 1 },
  ])
  expect(r).toEqual([{ proteina: 'Pollo', platillos: 12, gramos: 1600 }])
})

test('agrupación por zona ordenada por hora', () => {
  const g = agruparPorZona([
    { zona: 'Centro', horaComida: '13:30' },
    { zona: 'Tres Ríos', horaComida: '12:30' },
    { zona: 'Centro', horaComida: '13:00' },
  ])
  expect(g.map((z) => z.zona)).toEqual(['Tres Ríos', 'Centro'])
  expect(g[1].pedidos.map((p) => p.horaComida)).toEqual(['13:00', '13:30'])
})
