'use server'

import { revalidatePath } from 'next/cache'
import { comision, type FormaPago } from '@/lib/dominio/dinero'
import { hoyLocal } from '@/lib/dominio/horario'
import { leerConfig } from '@/lib/pedidos/servidor'
import { createClient } from '@/lib/supabase/server'

const ESTADOS = ['por_preparar', 'entregado'] as const

export async function cambiarEstado(id: string, estado: (typeof ESTADOS)[number]): Promise<void> {
  if (!ESTADOS.includes(estado)) throw new Error('Estado inválido')
  const db = await createClient()
  const r = await db.from('pedidos').update({ estado }).eq('id', id).neq('estado', 'cancelado')
  if (r.error) throw new Error('No se pudo cambiar el estado')
  revalidatePath('/hoy')
}

// Pasa a pagado; con tarjeta guarda la comisión aparte
export async function cobrar(id: string, formaPago: FormaPago): Promise<void> {
  if (!['efectivo', 'transferencia', 'tarjeta'].includes(formaPago)) throw new Error('Forma de pago inválida')
  const db = await createClient()
  const [{ data: p }, { comisionPct }] = await Promise.all([db.from('pedidos').select('venta, estado_pago').eq('id', id).single(), leerConfig(db)])
  if (!p) throw new Error('Pedido no encontrado')
  if (p.estado_pago !== 'cobrar_al_entregar') throw new Error('Este pedido no está pendiente de cobro')
  const r = await db
    .from('pedidos')
    .update({ estado_pago: 'pagado', cobrado_el: hoyLocal(new Date()), forma_pago: formaPago, comision_tarjeta: formaPago === 'tarjeta' ? comision(p.venta, comisionPct) : 0 })
    .eq('id', id)
  if (r.error) throw new Error('No se pudo cobrar')
  revalidatePath('/hoy')
}
