import { hoyLocal, sumarDias } from '@/lib/dominio/horario'
import { leerConfig } from '@/lib/pedidos/servidor'
import { createClient } from '@/lib/supabase/server'
import type { Extra, Platillo } from '@/lib/tipos'
import { FormPedido } from './FormPedido'

export default async function NuevoPedido() {
  const db = await createClient()
  const hoy = hoyLocal(new Date())
  const [menus, extras, config] = await Promise.all([
    db.from('menu').select('fecha, platillo:platillos(*)').gte('fecha', hoy).lte('fecha', sumarDias(hoy, 13)).order('fecha'),
    db.from('extras').select('*').eq('activo', true).order('nombre'),
    leerConfig(db),
  ])
  const menu = (menus.data ?? []).map((m) => ({ fecha: m.fecha as string, platillo: m.platillo as unknown as Platillo }))

  return (
    <main className="flex flex-col gap-3">
      <h1 className="text-xl font-bold">Nuevo pedido</h1>
      <FormPedido hoy={hoy} menu={menu} extras={(extras.data ?? []) as Extra[]} comisionPct={config.comisionPct} cierre={config.cierre} />
    </main>
  )
}
