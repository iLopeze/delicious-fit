'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Platillo } from '@/lib/tipos'

export async function guardarMenu(form: FormData) {
  const db = await createClient()
  const fecha = String(form.get('fecha'))
  const platilloId = String(form.get('platillo_id') ?? '')
  const r = platilloId
    ? await db.from('menu').upsert({ fecha, platillo_id: platilloId })
    : await db.from('menu').delete().eq('fecha', fecha)
  if (r.error) throw new Error(r.error.message)
  revalidatePath('/menu')
}

export async function obtenerMenuDelDia(fecha: string): Promise<{ platillo: Platillo } | null> {
  const db = await createClient()
  const { data } = await db.from('menu').select('platillo:platillos(*)').eq('fecha', fecha).maybeSingle()
  return data?.platillo ? { platillo: data.platillo as unknown as Platillo } : null
}
