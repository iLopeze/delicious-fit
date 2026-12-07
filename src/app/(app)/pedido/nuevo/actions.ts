'use server'

import { revalidatePath } from 'next/cache'
import { calcularPedido, EXTRA_PORCION, type FormaPago, type Porcion } from '@/lib/dominio/dinero'
import { tarifaLugar, type RangoEnvio } from '@/lib/dominio/envio'
import { despuesDelCierre, hoyLocal } from '@/lib/dominio/horario'
import { envioAlCapturar } from '@/lib/pedidos/recalcularEnvio'
import { leerConfig, recalcularEnvioLugar, type Db } from '@/lib/pedidos/servidor'
import { createClient } from '@/lib/supabase/server'
import type { Platillo } from '@/lib/tipos'

export type EstadoPago = 'pagado' | 'cobrar_al_entregar' | 'fiado'

export interface PedidoInput {
  fecha: string
  clienteId: string
  horaComida: string
  lineas: { proteina: string | null; aderezo: string | null; porcion: Porcion; cantidad: number }[]
  extras: { extraId: string; cantidad: number }[]
  estadoPago: EstadoPago
  formaPago: FormaPago | null
  nota: string
}

export async function guardarPedido(input: PedidoInput): Promise<{ ok: true; id: string; aviso?: string } | { ok: false; error: string }> {
  const db = await createClient()
  const lineas = input.lineas.filter((l) => l.cantidad > 0)
  if (!lineas.length) return { ok: false, error: 'Agrega al menos un platillo' }
  if (!/^\d{2}:\d{2}$/.test(input.horaComida)) return { ok: false, error: 'Falta la hora de comida' }
  if (input.estadoPago === 'pagado' && !input.formaPago) return { ok: false, error: 'Elige cómo pagó' }
  if (lineas.some((l) => !(l.porcion in EXTRA_PORCION))) return { ok: false, error: 'Porción inválida' }

  const [{ data: cliente }, { data: menu }, config] = await Promise.all([
    db.from('clientes').select('id, lugar:lugares(id, rango, tarifa_fija)').eq('id', input.clienteId).single(),
    db.from('menu').select('platillo:platillos(*)').eq('fecha', input.fecha).maybeSingle(),
    leerConfig(db),
  ])
  if (!cliente) return { ok: false, error: 'Cliente no encontrado' }
  const platillo = menu?.platillo as unknown as Platillo | undefined
  if (!platillo) return { ok: false, error: 'No hay menú para ese día. Agrégalo en Más → Menú semanal' }
  if (platillo.proteinas.length && lineas.some((l) => !l.proteina || !platillo.proteinas.includes(l.proteina))) return { ok: false, error: 'Elige la proteína de cada platillo' }

  const extrasIds = input.extras.filter((e) => e.cantidad > 0).map((e) => e.extraId)
  const { data: precios } = extrasIds.length ? await db.from('extras').select('id, precio').in('id', extrasIds) : { data: [] }
  const extras = input.extras.filter((e) => e.cantidad > 0).map((e) => ({ extraId: e.extraId, cantidad: e.cantidad, precio: precios?.find((p) => p.id === e.extraId)?.precio ?? NaN }))
  if (extras.some((e) => Number.isNaN(e.precio))) return { ok: false, error: 'Un extra ya no existe' }

  const lugar = cliente.lugar as unknown as { id: string; rango: RangoEnvio; tarifa_fija: number | null }
  const envio = envioAlCapturar(tarifaLugar({ rango: lugar.rango, tarifaFija: lugar.tarifa_fija }, config.tarifas), await contarSueltos(db, input.fecha, lugar.id))
  const calc = calcularPedido({
    lineas: lineas.map((l) => ({ ...l, precio: platillo.precio })),
    extras, envio, enPlan: false,
    formaPago: input.estadoPago === 'pagado' ? input.formaPago : null,
    comisionPct: config.comisionPct,
  })

  const { data: pedido, error } = await db
    .from('pedidos')
    .insert({
      fecha: input.fecha, cliente_id: cliente.id, lugar_id: lugar.id, hora_comida: input.horaComida,
      estado_pago: input.estadoPago, forma_pago: input.estadoPago === 'pagado' ? input.formaPago : null,
      envio, venta: calc.venta, comision_tarjeta: calc.comisionTarjeta, nota: input.nota.trim() || null,
      cobrado_el: input.estadoPago === 'pagado' ? hoyLocal(new Date()) : null,
    })
    .select('id')
    .single()
  if (error || !pedido) return { ok: false, error: 'No se pudo guardar el pedido' }

  const [r1, r2] = await Promise.all([
    db.from('pedido_lineas').insert(lineas.map((l) => ({ pedido_id: pedido.id, proteina: l.proteina, aderezo: l.aderezo, porcion: l.porcion, cantidad: l.cantidad, precio: platillo.precio }))),
    extras.length ? db.from('pedido_extras').insert(extras.map((e) => ({ pedido_id: pedido.id, extra_id: e.extraId, cantidad: e.cantidad, precio: e.precio }))) : { error: null },
  ])
  if (r1.error || r2.error) {
    await db.from('pedidos').delete().eq('id', pedido.id)
    return { ok: false, error: 'No se pudo guardar el pedido' }
  }

  await recalcularEnvioLugar(db, input.fecha, lugar.id)
  revalidatePath('/hoy')
  const ahora = new Date()
  const tarde = input.fecha === hoyLocal(ahora) && despuesDelCierre(ahora, config.cierre)
  return { ok: true, id: pedido.id, aviso: tarde ? `Pedido después del cierre (${config.cierre})` : undefined }
}

export async function cancelarPedido(id: string): Promise<void> {
  const db = await createClient()
  const { data: p, error } = await db.from('pedidos').update({ estado: 'cancelado' }).eq('id', id).select('fecha, lugar_id, plan_id').single()
  if (error || !p) throw new Error('No se pudo cancelar')
  if (!p.plan_id) await recalcularEnvioLugar(db, p.fecha, p.lugar_id)
  revalidatePath('/hoy')
}

function contarSueltos(db: Db, fecha: string, lugarId: string): Promise<number> {
  return Promise.resolve(db.from('pedidos').select('id', { count: 'exact', head: true }).eq('fecha', fecha).eq('lugar_id', lugarId).is('plan_id', null).neq('estado', 'cancelado')).then((r) => r.count ?? 0)
}

// Lo que pagaría de envío un pedido nuevo de ese lugar ese día (para mostrarlo en el formulario)
export async function envioDelDia(fecha: string, lugarId: string): Promise<number> {
  const db = await createClient()
  const [{ data: lugar }, config, n] = await Promise.all([db.from('lugares').select('rango, tarifa_fija').eq('id', lugarId).single(), leerConfig(db), contarSueltos(db, fecha, lugarId)])
  if (!lugar) return 0
  return envioAlCapturar(tarifaLugar({ rango: lugar.rango, tarifaFija: lugar.tarifa_fija }, config.tarifas), n)
}
