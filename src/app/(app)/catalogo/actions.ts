'use server'

import { revalidatePath } from 'next/cache'
import { pesosACentavos } from '@/lib/dominio/dinero'
import { createClient } from '@/lib/supabase/server'
import { lista } from '@/lib/tipos'

function precio(form: FormData, campo = 'precio') {
  const c = pesosACentavos(String(form.get(campo) ?? ''))
  if (Number.isNaN(c)) throw new Error('Precio inválido')
  return c
}

async function ok(r: { error: { message: string } | null }) {
  if (r.error) throw new Error(r.error.message)
  revalidatePath('/catalogo')
}

export async function guardarPlatillo(form: FormData) {
  const db = await createClient()
  const fila = {
    nombre: String(form.get('nombre')).trim(),
    precio: precio(form),
    proteinas: lista(form.get('proteinas')),
    aderezos: lista(form.get('aderezos')),
    activo: form.get('activo') === 'on',
  }
  const id = form.get('id')
  await ok(id ? await db.from('platillos').update(fila).eq('id', id) : await db.from('platillos').insert(fila))
}

export async function guardarExtra(form: FormData) {
  const db = await createClient()
  const fila = { nombre: String(form.get('nombre')).trim(), precio: precio(form), activo: form.get('activo') === 'on' }
  const id = form.get('id')
  await ok(id ? await db.from('extras').update(fila).eq('id', id) : await db.from('extras').insert(fila))
}

export async function guardarTarifa(form: FormData) {
  const db = await createClient()
  await ok(await db.from('tarifas_envio').update({ precio: precio(form) }).eq('rango', String(form.get('rango'))))
}

export async function guardarConfig(form: FormData) {
  const db = await createClient()
  const clave = String(form.get('clave'))
  const valor = clave.startsWith('envio_') || clave === 'gasto_fijo_mensual' ? String(precio(form, 'valor')) : String(form.get('valor')).trim()
  if (clave === 'comision_pct' && !(Number(valor) >= 0)) throw new Error('Porcentaje inválido')
  if (clave === 'cierre' && !/^\d{2}:\d{2}$/.test(valor)) throw new Error('Hora inválida')
  await ok(await db.from('config').update({ valor }).eq('clave', clave))
}
