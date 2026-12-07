'use server'

import { revalidatePath } from 'next/cache'
import { comision, type FormaPago } from '@/lib/dominio/dinero'
import { hoyLocal } from '@/lib/dominio/horario'
import { normalizarTelefono } from '@/lib/dominio/telefono'
import { fechasPlan, PRECIO_DIA_PLAN, type DiasPlan } from '@/lib/dominio/plan'
import { leerConfig } from '@/lib/pedidos/servidor'
import { createClient } from '@/lib/supabase/server'

const FORMAS: FormaPago[] = ['efectivo', 'transferencia', 'tarjeta']

export async function registrarPlan(clienteId: string, dias: DiasPlan, inicio: string, formaPago: FormaPago): Promise<void> {
  if (![3, 4, 5, 6].includes(dias) || !FORMAS.includes(formaPago) || !/^\d{4}-\d{2}-\d{2}$/.test(inicio)) throw new Error('Datos del plan inválidos')
  const db = await createClient()
  const precio = dias * PRECIO_DIA_PLAN
  const { comisionPct } = await leerConfig(db)
  const { data: plan, error } = await db
    .from('planes')
    .insert({ cliente_id: clienteId, dias, precio, pagado_el: hoyLocal(new Date()), forma_pago: formaPago, comision_tarjeta: formaPago === 'tarjeta' ? comision(precio, comisionPct) : 0 })
    .select('id')
    .single()
  if (error || !plan) throw new Error('No se pudo registrar el plan')
  const r = await db.from('plan_dias').insert(fechasPlan(inicio, dias).map((fecha) => ({ plan_id: plan.id, fecha })))
  if (r.error) {
    await db.from('planes').delete().eq('id', plan.id)
    throw new Error('No se pudo registrar el plan')
  }
  revalidatePath(`/clientes/${clienteId}`)
}

export async function pausarDia(planId: string, fecha: string, pausado: boolean): Promise<void> {
  const db = await createClient()
  const r = await db.from('plan_dias').update({ pausado }).eq('plan_id', planId).eq('fecha', fecha)
  if (r.error) throw new Error('No se pudo cambiar el día')
  // Si ya existía el pedido de ese día, se cancela o se restaura
  await db.from('pedidos').update({ estado: pausado ? 'cancelado' : 'por_preparar' }).eq('plan_id', planId).eq('fecha', fecha)
  revalidatePath('/clientes')
  revalidatePath('/hoy')
}

export async function proteinaDelDia(planId: string, fecha: string, proteina: string): Promise<void> {
  const db = await createClient()
  await db.from('plan_dias').update({ proteina: proteina || null }).eq('plan_id', planId).eq('fecha', fecha)
  const { data: pedido } = await db.from('pedidos').select('id').eq('plan_id', planId).eq('fecha', fecha).maybeSingle()
  if (pedido && proteina) await db.from('pedido_lineas').update({ proteina }).eq('pedido_id', pedido.id)
  revalidatePath('/clientes')
  revalidatePath('/hoy')
}

export async function guardarCliente(form: FormData) {
  const db = await createClient()
  const telefono = normalizarTelefono(String(form.get('telefono')))
  if (telefono.length !== 10) throw new Error('El teléfono debe tener 10 dígitos')
  const r = await db
    .from('clientes')
    .update({
      nombre: String(form.get('nombre')).trim(),
      telefono,
      lugar_id: String(form.get('lugar_id')),
      hora_comida: String(form.get('hora_comida')),
      proteina_preferida: String(form.get('proteina_preferida') ?? '').trim() || null,
      referencia: String(form.get('referencia') ?? '').trim() || null,
    })
    .eq('id', String(form.get('id')))
  if (r.error) throw new Error(r.error.code === '23505' ? 'Ese teléfono ya es de otro cliente' : r.error.message)
  revalidatePath('/clientes')
}
