import { expect, test } from 'vitest'
import { calcularPedido, formatoPesos, pesosACentavos } from '@/lib/dominio/dinero'

const L = (o = {}) => ({ precio: 15500, cantidad: 1, porcion: 120 as const, proteina: 'Pollo', aderezo: null, ...o })

test('suelto con envío y transferencia', () => {
  const r = calcularPedido({ lineas: [L()], extras: [], envio: 2500, enPlan: false, formaPago: 'transferencia', comisionPct: 3.5 })
  expect(r).toMatchObject({ venta: 18000, comisionTarjeta: 0, total: 18000 })
})

test('tarjeta suma 3.5% aparte', () => {
  const r = calcularPedido({ lineas: [L()], extras: [], envio: 2500, enPlan: false, formaPago: 'tarjeta', comisionPct: 3.5 })
  expect(r).toMatchObject({ venta: 18000, comisionTarjeta: 630, total: 18630 })
})

test('ejemplo del boceto: 2 platillos + jamaica + envío $20', () => {
  const r = calcularPedido({ lineas: [L(), L({ proteina: 'Camarón' })], extras: [{ extraId: 'j', precio: 2500, cantidad: 1 }], envio: 2000, enPlan: false, formaPago: 'transferencia', comisionPct: 3.5 })
  expect(r.total).toBe(35500)
})

test('plan: platillo y envío incluidos, porción grande y extras se cobran', () => {
  const r = calcularPedido({ lineas: [L({ porcion: 180 })], extras: [{ extraId: 'c', precio: 3000, cantidad: 1 }], envio: 0, enPlan: true, formaPago: null, comisionPct: 3.5 })
  expect(r).toMatchObject({ platillos: 0, porciones: 4500, extras: 3000, venta: 7500 })
})

test('formato', () => {
  expect(formatoPesos(15500)).toBe('$155')
  expect(formatoPesos(18630)).toBe('$186.30')
})

test('pesos escritos a centavos', () => {
  expect(pesosACentavos('155')).toBe(15500)
  expect(pesosACentavos('$1,186.30')).toBe(118630)
  expect(pesosACentavos('abc')).toBeNaN()
})

test('pérdida se muestra con el signo antes del $', () => {
  expect(formatoPesos(-46340)).toBe('-$463.40')
})
