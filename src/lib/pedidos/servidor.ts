import type { RangoEnvio } from '@/lib/dominio/envio'
import { tarifaLugar } from '@/lib/dominio/envio'
import { repartirEnvio } from '@/lib/pedidos/recalcularEnvio'
import type { createClient } from '@/lib/supabase/server'

// Ayudantes de servidor (no son server actions)
export type Db = Awaited<ReturnType<typeof createClient>>

export async function leerConfig(db: Db) {
  const [{ data: config }, { data: tarifas }] = await Promise.all([db.from('config').select('clave, valor'), db.from('tarifas_envio').select('rango, precio')])
  const c = Object.fromEntries((config ?? []).map((x) => [x.clave, x.valor]))
  return {
    comisionPct: Number(c.comision_pct ?? 3.5),
    cierre: c.cierre ?? '11:30',
    entregaAuto: c.entrega_auto ?? '16:00',
    tarifas: Object.fromEntries((tarifas ?? []).map((t) => [t.rango, t.precio])) as Record<RangoEnvio, number>,
  }
}

// Reparte el envío entre los pedidos sueltos del lugar ese día y ajusta la venta de los no pagados
export async function recalcularEnvioLugar(db: Db, fecha: string, lugarId: string) {
  const [{ data: lugar }, { tarifas }] = await Promise.all([db.from('lugares').select('rango, tarifa_fija').eq('id', lugarId).single(), leerConfig(db)])
  if (!lugar) return
  const { data: pedidos } = await db
    .from('pedidos')
    .select('id, estado_pago, envio, venta')
    .eq('fecha', fecha).eq('lugar_id', lugarId).is('plan_id', null).neq('estado', 'cancelado')
  if (!pedidos?.length) return
  const tarifa = tarifaLugar({ rango: lugar.rango, tarifaFija: lugar.tarifa_fija }, tarifas)
  const cambios = repartirEnvio(tarifa, pedidos.map((p) => ({ id: p.id, pagado: p.estado_pago === 'pagado', envioActual: p.envio })))
  await Promise.all(
    cambios.map((c) => {
      const p = pedidos.find((x) => x.id === c.id)!
      return c.envio === p.envio ? null : db.from('pedidos').update({ envio: c.envio, venta: p.venta - p.envio + c.envio }).eq('id', c.id)
    }),
  )
}

