'use server'

import { revalidatePath } from 'next/cache'
import { pesosACentavos } from '@/lib/dominio/dinero'
import { tarifaLugar, type RangoEnvio } from '@/lib/dominio/envio'
import { normalizarTelefono } from '@/lib/dominio/telefono'
import { createClient } from '@/lib/supabase/server'

export interface LugarResumen { id: string; nombre: string; zona: string; rango: RangoEnvio; tarifaFija: number | null; ubicacionUrl: string | null }
export interface ClienteResumen { id: string; nombre: string; lugar: { id: string; nombre: string; zona: string }; envio: number; horaComida: string; proteinaPreferida: string | null }
export interface NuevoClienteInput {
  nombre: string
  telefono: string
  horaComida: string
  referencia?: string
  lugarId?: string
  lugarNuevo?: { nombre: string; zona: string; rango: RangoEnvio; tarifaFija?: string; direccion?: string; ubicacionUrl?: string }
}

const SELECT_CLIENTE = 'id, nombre, hora_comida, proteina_preferida, lugar:lugares(id, nombre, zona, rango, tarifa_fija)'

type FilaCliente = { id: string; nombre: string; hora_comida: string; proteina_preferida: string | null; lugar: { id: string; nombre: string; zona: string; rango: RangoEnvio; tarifa_fija: number | null } }

async function tarifas() {
  const db = await createClient()
  const { data } = await db.from('tarifas_envio').select('rango, precio')
  return Object.fromEntries((data ?? []).map((t) => [t.rango, t.precio])) as Record<RangoEnvio, number>
}

function aResumen(c: FilaCliente, t: Record<RangoEnvio, number>): ClienteResumen {
  return {
    id: c.id,
    nombre: c.nombre,
    lugar: { id: c.lugar.id, nombre: c.lugar.nombre, zona: c.lugar.zona },
    envio: tarifaLugar({ rango: c.lugar.rango, tarifaFija: c.lugar.tarifa_fija }, t),
    horaComida: c.hora_comida.slice(0, 5),
    proteinaPreferida: c.proteina_preferida,
  }
}

export async function buscarClientes(q: string): Promise<ClienteResumen[]> {
  const texto = q.replace(/[,()%*\\]/g, ' ').trim() // no romper el filtro de PostgREST
  if (!texto) return []
  const db = await createClient()
  const tel = normalizarTelefono(texto)
  const filtro = tel.length >= 4 ? `nombre.ilike.%${texto}%,telefono.ilike.%${tel}%` : `nombre.ilike.%${texto}%`
  const [{ data }, t] = await Promise.all([db.from('clientes').select(SELECT_CLIENTE).or(filtro).order('nombre').limit(8), tarifas()])
  return ((data ?? []) as unknown as FilaCliente[]).map((c) => aResumen(c, t))
}

export async function buscarLugares(q: string): Promise<LugarResumen[]> {
  const db = await createClient()
  const { data } = await db.from('lugares').select('id, nombre, zona, rango, tarifa_fija, ubicacion_url').ilike('nombre', `%${q.trim()}%`).order('nombre').limit(8)
  return (data ?? []).map((l) => ({ id: l.id, nombre: l.nombre, zona: l.zona, rango: l.rango, tarifaFija: l.tarifa_fija, ubicacionUrl: l.ubicacion_url }))
}

export async function crearCliente(d: NuevoClienteInput): Promise<{ ok: true; cliente: ClienteResumen } | { ok: false; error: string }> {
  const nombre = d.nombre.trim()
  const telefono = normalizarTelefono(d.telefono)
  if (!nombre) return { ok: false, error: 'Falta el nombre' }
  if (telefono.length !== 10) return { ok: false, error: 'El teléfono debe tener 10 dígitos' }
  if (!/^\d{2}:\d{2}$/.test(d.horaComida)) return { ok: false, error: 'Falta la hora de comida' }

  const db = await createClient()
  const { data: existe } = await db.from('clientes').select('nombre').eq('telefono', telefono).maybeSingle()
  if (existe) return { ok: false, error: `Este número ya es de ${existe.nombre}` }

  let lugarId = d.lugarId
  if (!lugarId && d.lugarNuevo) {
    const l = d.lugarNuevo
    if (!l.nombre.trim() || !l.zona.trim()) return { ok: false, error: 'Falta el nombre o la colonia del lugar' }
    const tarifaFija = l.tarifaFija?.trim() ? pesosACentavos(l.tarifaFija) : null
    if (Number.isNaN(tarifaFija)) return { ok: false, error: 'Tarifa fija inválida' }
    const r = await db
      .from('lugares')
      .insert({ nombre: l.nombre.trim(), zona: l.zona.trim(), rango: l.rango, tarifa_fija: tarifaFija, direccion: l.direccion?.trim() || null, ubicacion_url: l.ubicacionUrl?.trim() || null })
      .select('id')
      .single()
    if (r.error) return { ok: false, error: 'No se pudo guardar el lugar' }
    lugarId = r.data.id
  }
  if (!lugarId) return { ok: false, error: 'Falta el lugar' }

  const r = await db
    .from('clientes')
    .insert({ nombre, telefono, lugar_id: lugarId, hora_comida: d.horaComida, referencia: d.referencia?.trim() || null })
    .select(SELECT_CLIENTE)
    .single()
  if (r.error) return { ok: false, error: r.error.code === '23505' ? 'Ese número ya está registrado' : 'No se pudo guardar el cliente' }
  revalidatePath('/clientes')
  return { ok: true, cliente: aResumen(r.data as unknown as FilaCliente, await tarifas()) }
}

export async function guardarLugar(form: FormData) {
  const db = await createClient()
  const fija = String(form.get('tarifa_fija') ?? '').trim()
  const tarifaFija = fija ? pesosACentavos(fija) : null
  if (Number.isNaN(tarifaFija)) throw new Error('Tarifa fija inválida')
  const r = await db
    .from('lugares')
    .update({ nombre: String(form.get('nombre')).trim(), zona: String(form.get('zona')).trim(), rango: String(form.get('rango')), tarifa_fija: tarifaFija, ubicacion_url: String(form.get('ubicacion_url') ?? '').trim() || null })
    .eq('id', String(form.get('id')))
  if (r.error) throw new Error(r.error.message)
  revalidatePath('/clientes')
}
