'use server'

import { revalidatePath } from 'next/cache'
import { hoyLocal } from '@/lib/dominio/horario'
import { createClient } from '@/lib/supabase/server'
import { leerTicket } from '@/lib/tickets/lector'
import type { ArticuloLeido, TicketLeido } from '@/lib/tickets/ticket'

export type Lugar = 'costco' | 'ley' | 'fruteria' | 'gasolina' | 'otro'
export type Tipo = 'ingredientes' | 'desechables' | 'gasolina' | 'otro'
const LUGARES: Lugar[] = ['costco', 'ley', 'fruteria', 'gasolina', 'otro']
const TIPOS: Tipo[] = ['ingredientes', 'desechables', 'gasolina', 'otro']
const NO_SE_LEYO = 'No se pudo leer el ticket, captúralo a mano'

// Guarda la foto y la manda a leer; si la lectura falla, la foto queda guardada para el gasto
export async function leerTicketFoto(form: FormData): Promise<{ ok: true; fotoPath: string; ticket: TicketLeido } | { ok: false; error: string; fotoPath?: string }> {
  const foto = form.get('foto')
  if (!(foto instanceof File) || !foto.type.startsWith('image/')) return { ok: false, error: 'Elige una foto' }
  if (foto.size > 4 * 1024 * 1024) return { ok: false, error: 'La foto es muy grande' }
  const db = await createClient()
  const fotoPath = `${hoyLocal(new Date()).slice(0, 7)}/${crypto.randomUUID()}.jpg`
  const bytes = Buffer.from(await foto.arrayBuffer())
  const subida = await db.storage.from('tickets').upload(fotoPath, bytes, { contentType: foto.type })
  if (subida.error) return { ok: false, error: 'No se pudo subir la foto, revisa tu internet' }
  try {
    const ticket = await leerTicket({ base64: bytes.toString('base64'), mime: foto.type })
    if (!ticket.total && !ticket.articulos.length) return { ok: false, error: NO_SE_LEYO, fotoPath }
    return { ok: true, fotoPath, ticket }
  } catch {
    return { ok: false, error: NO_SE_LEYO, fotoPath }
  }
}

export async function guardarGasto(input: { fecha: string; lugar: Lugar; tipo: Tipo; monto: number; fotoPath: string | null; articulos: (ArticuloLeido & { excluido: boolean })[] }): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!LUGARES.includes(input.lugar)) return { ok: false, error: 'Elige dónde compraste' }
  if (!TIPOS.includes(input.tipo)) return { ok: false, error: 'Elige el tipo de gasto' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.fecha)) return { ok: false, error: 'Fecha inválida' }
  if (!Number.isInteger(input.monto) || input.monto <= 0) return { ok: false, error: 'Escribe el monto' }
  const db = await createClient()
  const { data: gasto, error } = await db
    .from('gastos')
    .insert({ fecha: input.fecha, lugar: input.lugar, tipo: input.tipo, monto: input.monto, foto_path: input.fotoPath })
    .select('id')
    .single()
  if (error || !gasto) return { ok: false, error: 'No se pudo guardar el gasto' }
  const articulos = input.articulos.filter((a) => a.descripcion && Number.isInteger(a.precio) && a.precio >= 0)
  if (articulos.length) {
    const r = await db.from('gasto_articulos').insert(articulos.map((a) => ({ gasto_id: gasto.id, descripcion: a.descripcion.slice(0, 200), cantidad: a.cantidad, precio: a.precio, excluido: a.excluido })))
    if (r.error) {
      await db.from('gastos').delete().eq('id', gasto.id)
      return { ok: false, error: 'No se pudo guardar el gasto' }
    }
  }
  revalidatePath('/gastos')
  return { ok: true }
}

export async function borrarGasto(id: string): Promise<void> {
  const db = await createClient()
  const { data, error } = await db.from('gastos').delete().eq('id', id).select('foto_path').single()
  if (error) throw new Error('No se pudo borrar')
  if (data?.foto_path) await db.storage.from('tickets').remove([data.foto_path])
  revalidatePath('/gastos')
}
