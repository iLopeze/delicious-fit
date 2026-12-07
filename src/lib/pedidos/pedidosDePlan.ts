import { sumarDias } from '@/lib/dominio/horario'
import { PRECIO_DIA_PLAN } from '@/lib/dominio/plan'
import type { Db } from './servidor'

function siguienteHabil(fecha: string): string {
  let f = sumarDias(fecha, 1)
  while ([0, 6].includes(new Date(f + 'T12:00:00Z').getUTCDay())) f = sumarDias(f, 1)
  return f
}

// Clientes cuyo plan termina a más tardar el siguiente día hábil (lunes a viernes)
export function planesPorRenovar(planes: { clienteId: string; ultimaFecha: string }[], hoy: string): string[] {
  const limite = siguienteHabil(hoy)
  return planes.filter((p) => p.ultimaFecha >= hoy && p.ultimaFecha <= limite).map((p) => p.clienteId)
}

// Crea los pedidos de plan que falten para la fecha. Seguro aunque dos dispositivos lo llamen a la vez (único por plan y fecha).
export async function asegurarPedidosDePlan(db: Db, fecha: string): Promise<number> {
  const [{ data: dias }, { data: menu }] = await Promise.all([
    db.from('plan_dias').select('plan_id, proteina, plan:planes(cliente:clientes(id, lugar_id, hora_comida, proteina_preferida))').eq('fecha', fecha).eq('pausado', false),
    db.from('menu').select('platillo:platillos(precio, proteinas)').eq('fecha', fecha).maybeSingle(),
  ])
  if (!dias?.length) return 0
  const platillo = menu?.platillo as unknown as { precio: number; proteinas: string[] } | undefined

  type Dia = { plan_id: string; proteina: string | null; plan: { cliente: { id: string; lugar_id: string; hora_comida: string; proteina_preferida: string | null } } }
  const filas = dias as unknown as Dia[]
  const { data: creados } = await db
    .from('pedidos')
    .upsert(
      filas.map((d) => ({
        fecha, plan_id: d.plan_id, cliente_id: d.plan.cliente.id, lugar_id: d.plan.cliente.lugar_id, hora_comida: d.plan.cliente.hora_comida,
        estado_pago: 'pagado', envio: 0, venta: PRECIO_DIA_PLAN,
      })),
      { onConflict: 'plan_id,fecha', ignoreDuplicates: true },
    )
    .select('id, plan_id')

  // Rellena líneas faltantes (insert fallido) y proteínas sin elegir (menú publicado después)
  const { data: pedidos } = await db.from('pedidos').select('id, plan_id, lineas:pedido_lineas(id, proteina)').eq('fecha', fecha).not('plan_id', 'is', null).neq('estado', 'cancelado')
  const { insertar, actualizar } = lineasPlanPendientes(
    (pedidos ?? []).map((p) => {
      const d = filas.find((x) => x.plan_id === p.plan_id)
      return { id: p.id, preferida: d ? (d.proteina ?? d.plan.cliente.proteina_preferida) : null, lineas: p.lineas }
    }),
    platillo?.proteinas ?? [],
  )
  if (insertar.length) {
    const { error } = await db.from('pedido_lineas').insert(insertar.map((l) => ({ ...l, porcion: 120, cantidad: 1, precio: 0 })))
    if (error) throw new Error('No se pudieron crear los platillos del plan')
  }
  await Promise.all(actualizar.map((l) => db.from('pedido_lineas').update({ proteina: l.proteina }).eq('id', l.id)))
  return creados?.length ?? 0
}

function elegirProteina(preferida: string | null, proteinas: string[]): string | null {
  if (!proteinas.length) return null
  return preferida && proteinas.includes(preferida) ? preferida : proteinas[0]
}

// Qué líneas de pedidos de plan faltan o tienen una proteína que no está en el menú del día
export function lineasPlanPendientes(
  pedidos: { id: string; preferida: string | null; lineas: { id: string; proteina: string | null }[] }[],
  proteinas: string[],
): { insertar: { pedido_id: string; proteina: string | null }[]; actualizar: { id: string; proteina: string }[] } {
  const insertar = pedidos.filter((p) => !p.lineas.length).map((p) => ({ pedido_id: p.id, proteina: elegirProteina(p.preferida, proteinas) }))
  const actualizar = proteinas.length
    ? pedidos.flatMap((p) => p.lineas.filter((l) => !l.proteina || !proteinas.includes(l.proteina)).map((l) => ({ id: l.id, proteina: elegirProteina(p.preferida, proteinas)! })))
    : []
  return { insertar, actualizar }
}
