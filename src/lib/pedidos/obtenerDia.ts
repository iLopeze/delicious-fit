import { totalesProteina } from '@/lib/dominio/cocina'
import type { Porcion } from '@/lib/dominio/dinero'
import { diaTerminado } from '@/lib/dominio/horario'
import { createClient } from '@/lib/supabase/server'
import type { Platillo } from '@/lib/tipos'
import { asegurarPedidosDePlan } from './pedidosDePlan'
import { leerConfig } from './servidor'

export type EstadoPedido = 'por_preparar' | 'entregado' | 'cancelado'
export type EstadoPago = 'pagado' | 'cobrar_al_entregar' | 'fiado'

export interface PedidoDia {
  id: string; cliente: string; zona: string; lugar: string; horaComida: string; cantidad: number; detalle: string; nota: string | null
  estado: EstadoPedido; estadoPago: EstadoPago; esPlan: boolean; venta: number; total: number; ubicacionUrl: string | null
}

export interface Dia {
  menu: Platillo | null
  pedidos: PedidoDia[]
  cierre: string
  comisionPct: number
  resumen: {
    platillos: number; dePlan: number; sueltos: number
    proteinas: ReturnType<typeof totalesProteina>
    extras: { nombre: string; cantidad: number }[]
    cobrado: number; pendiente: number; fiado: number
  }
}

type Fila = {
  id: string; hora_comida: string; estado: EstadoPedido; estado_pago: EstadoPago; plan_id: string | null; venta: number; comision_tarjeta: number; nota: string | null
  cliente: { nombre: string }
  lugar: { nombre: string; zona: string; ubicacion_url: string | null }
  lineas: { proteina: string | null; porcion: Porcion; cantidad: number; aderezo: string | null }[]
  extras: { cantidad: number; extra: { nombre: string } }[]
}

// soloPendientes: lo que falta entregar (monitor de la cocina)
export async function obtenerDia(fecha: string, soloPendientes = false): Promise<Dia> {
  const db = await createClient()
  await asegurarPedidosDePlan(db, fecha)
  // A las 4 pm se dan por entregados los que no hay que cobrar (pagados, de plan y fiados); solo quedan los de cobrar al entregar
  const config = await leerConfig(db)
  if (diaTerminado(fecha, new Date(), config.entregaAuto)) {
    await db.from('pedidos').update({ estado: 'entregado' }).eq('fecha', fecha).eq('estado', 'por_preparar').neq('estado_pago', 'cobrar_al_entregar')
  }
  let consulta = db
    .from('pedidos')
    .select('id, hora_comida, estado, estado_pago, plan_id, venta, comision_tarjeta, nota, cliente:clientes(nombre), lugar:lugares(nombre, zona, ubicacion_url), lineas:pedido_lineas(proteina, porcion, cantidad, aderezo), extras:pedido_extras(cantidad, extra:extras(nombre))')
    .eq('fecha', fecha)
    .neq('estado', 'cancelado')
  if (soloPendientes) consulta = consulta.neq('estado', 'entregado')
  const [{ data: menu }, { data }] = await Promise.all([
    db.from('menu').select('platillo:platillos(*)').eq('fecha', fecha).maybeSingle(),
    consulta.order('hora_comida'),
  ])
  const filas = (data ?? []) as unknown as Fila[]

  const pedidos: PedidoDia[] = filas.map((p) => ({
    id: p.id,
    cliente: p.cliente.nombre,
    zona: p.lugar.zona,
    lugar: p.lugar.nombre,
    horaComida: p.hora_comida.slice(0, 5),
    cantidad: p.lineas.reduce((s, l) => s + l.cantidad, 0),
    detalle: [
      ...p.lineas.map((l) => [l.proteina, l.porcion !== 120 ? `${l.porcion} g` : null, l.aderezo].filter(Boolean).join(' ')).filter(Boolean),
      ...p.extras.map((e) => `${e.extra.nombre} ×${e.cantidad}`),
    ].join(' · '),
    nota: p.nota,
    estado: p.estado,
    estadoPago: p.estado_pago,
    esPlan: !!p.plan_id,
    venta: p.venta,
    total: p.venta + p.comision_tarjeta,
    ubicacionUrl: p.lugar.ubicacion_url,
  }))

  const extras = new Map<string, number>()
  for (const p of filas) for (const e of p.extras) extras.set(e.extra.nombre, (extras.get(e.extra.nombre) ?? 0) + e.cantidad)
  const suma = (f: (p: PedidoDia) => boolean) => pedidos.filter(f).reduce((s, p) => s + p.total, 0)
  const dePlan = pedidos.filter((p) => p.esPlan).reduce((s, p) => s + p.cantidad, 0)
  const total = pedidos.reduce((s, p) => s + p.cantidad, 0)

  return {
    menu: (menu?.platillo as unknown as Platillo) ?? null,
    pedidos,
    cierre: config.cierre,
    comisionPct: config.comisionPct,
    resumen: {
      platillos: total,
      dePlan,
      sueltos: total - dePlan,
      proteinas: totalesProteina(filas.flatMap((p) => p.lineas)),
      extras: [...extras].map(([nombre, cantidad]) => ({ nombre, cantidad })),
      cobrado: suma((p) => !p.esPlan && p.estadoPago === 'pagado'),
      pendiente: suma((p) => p.estadoPago === 'cobrar_al_entregar'),
      fiado: suma((p) => p.estadoPago === 'fiado'),
    },
  }
}
