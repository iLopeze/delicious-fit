import { expect, test } from 'vitest'
import { lugarDeTienda, montoGasto, normalizarTicket } from '@/lib/tickets/ticket'

test('convierte precios en texto con $ y comas a centavos', () => {
  const t = normalizarTicket({ tienda: 'COSTCO', fecha: '2026-12-07', total: '$1,234.50', articulos: [{ descripcion: 'Pechuga', cantidad: '2', precio: '$540.00' }] })
  expect(t).toEqual({ tienda: 'COSTCO', fecha: '2026-12-07', total: 123450, articulos: [{ descripcion: 'Pechuga', cantidad: 2, precio: 54000 }] })
})

test('basura del modelo da un ticket vacío sin lanzar', () => {
  expect(normalizarTicket('no es json')).toEqual({ tienda: null, fecha: null, total: null, articulos: [] })
  expect(normalizarTicket({ fecha: 'ayer', articulos: [{ precio: 'gratis' }] })).toEqual({ tienda: null, fecha: null, total: null, articulos: [] })
})

test('el monto resta lo excluido del total', () => {
  expect(montoGasto(100000, [{ descripcion: 'Shampoo', cantidad: 1, precio: 8000, excluido: true }, { descripcion: 'Pollo', cantidad: 1, precio: 92000, excluido: false }])).toBe(92000)
  expect(montoGasto(null, [{ descripcion: 'Pollo', cantidad: 1, precio: 92000, excluido: false }])).toBe(92000)
})

test('reconoce la tienda', () => {
  expect(lugarDeTienda('COSTCO WHOLESALE')).toBe('costco')
  expect(lugarDeTienda('Tiendas Ley Culiacán')).toBe('ley')
  expect(lugarDeTienda(null)).toBe('otro')
})
