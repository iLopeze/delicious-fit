import { notFound } from 'next/navigation'
import { hoyLocal } from '@/lib/dominio/horario'
import { createClient } from '@/lib/supabase/server'
import { guardarCliente } from './actions'
import { Planes, type PlanVista } from './Planes'

export default async function Cliente({ params }: PageProps<'/clientes/[id]'>) {
  const { id } = await params
  const db = await createClient()
  const [{ data: c }, { data: lugares }, { data: planes }, { data: platillos }] = await Promise.all([
    db.from('clientes').select('*').eq('id', id).maybeSingle(),
    db.from('lugares').select('id, nombre, zona').order('nombre'),
    db.from('planes').select('id, dias, precio, pagado_el, forma_pago, plan_dias(fecha, pausado, proteina)').eq('cliente_id', id).order('pagado_el', { ascending: false }).limit(6),
    db.from('platillos').select('proteinas').eq('activo', true),
  ])
  if (!c) notFound()
  const proteinas = [...new Set((platillos ?? []).flatMap((p) => p.proteinas as string[]))]
  const vista: PlanVista[] = (planes ?? []).map((p) => ({
    id: p.id, dias: p.dias, precio: p.precio, pagadoEl: p.pagado_el, formaPago: p.forma_pago,
    fechas: [...(p.plan_dias as { fecha: string; pausado: boolean; proteina: string | null }[])].sort((a, b) => a.fecha.localeCompare(b.fecha)),
  }))

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{c.nombre}</h1>
      <form action={guardarCliente} className="tarjeta flex flex-col gap-3">
        <input type="hidden" name="id" value={c.id} />
        <label><span className="etiqueta">Nombre</span><input name="nombre" defaultValue={c.nombre} required className="campo" /></label>
        <label><span className="etiqueta">Teléfono</span><input name="telefono" defaultValue={c.telefono} required inputMode="tel" className="campo" /></label>
        <label><span className="etiqueta">Lugar</span>
          <select name="lugar_id" defaultValue={c.lugar_id} className="campo">
            {lugares?.map((l) => <option key={l.id} value={l.id}>{l.nombre} · {l.zona}</option>)}
          </select>
        </label>
        <label><span className="etiqueta">Hora de comida</span><input type="time" name="hora_comida" defaultValue={c.hora_comida.slice(0, 5)} required className="campo" /></label>
        <label><span className="etiqueta">Proteína preferida</span>
          <select name="proteina_preferida" defaultValue={c.proteina_preferida ?? ''} className="campo">
            <option value="">Sin preferencia</option>
            {proteinas.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label><span className="etiqueta">Referencia</span><input name="referencia" defaultValue={c.referencia ?? ''} className="campo" /></label>
        <button className="btn-sec">Guardar cambios</button>
      </form>
      <Planes clienteId={c.id} planes={vista} hoy={hoyLocal(new Date())} proteinas={proteinas} />
    </main>
  )
}
