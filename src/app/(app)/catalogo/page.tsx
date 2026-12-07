import { formatoPesos } from '@/lib/dominio/dinero'
import { createClient } from '@/lib/supabase/server'
import { PATRON_PESOS, type Extra, type Platillo } from '@/lib/tipos'
import { guardarConfig, guardarExtra, guardarPlatillo, guardarTarifa } from './actions'

const pesos = (c: number) => formatoPesos(c).slice(1).replace(',', '')

const NOMBRES_CONFIG: Record<string, string> = {
  comision_pct: 'Comisión con tarjeta (%)',
  cierre: 'Cierre de pedidos (HH:MM)',
  envio_semanal: 'Envío semanal del plan ($)',
  envio_semanal_compartido: 'Envío semanal compartido ($)',
  gasto_fijo_mensual: 'Gas, luz y agua al mes ($)',
}

function FormPlatillo({ p }: { p?: Platillo }) {
  return (
    <form action={guardarPlatillo} className="grid grid-cols-2 gap-2 border-b border-gray-100 py-3 sm:grid-cols-6">
      {p && <input type="hidden" name="id" value={p.id} />}
      <input name="nombre" defaultValue={p?.nombre} placeholder="Nombre" required className="campo col-span-2" />
      <input name="precio" defaultValue={p ? pesos(p.precio) : '155'} pattern={PATRON_PESOS} required className="campo" aria-label="Precio" />
      <input name="proteinas" defaultValue={p?.proteinas.join(', ')} placeholder="Pollo, Camarón" className="campo" aria-label="Proteínas" />
      <input name="aderezos" defaultValue={p?.aderezos.join(', ')} placeholder="Aderezos" className="campo" aria-label="Aderezos" />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="activo" defaultChecked={p?.activo ?? true} className="size-5" /> Activo
      </label>
      <button className="btn-sec col-span-2 sm:col-span-6">{p ? 'Guardar' : 'Agregar platillo'}</button>
    </form>
  )
}

export default async function Catalogo() {
  const db = await createClient()
  const [platillos, extras, tarifas, config] = await Promise.all([
    db.from('platillos').select('*').order('nombre'),
    db.from('extras').select('*').order('nombre'),
    db.from('tarifas_envio').select('*').order('precio'),
    db.from('config').select('*'),
  ])

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Platillos, extras y tarifas</h1>

      <section className="tarjeta">
        <h2 className="font-semibold">Platillos</h2>
        <p className="text-xs text-gray-500">Proteínas y aderezos separados por coma. Déjalos vacíos si el platillo no tiene opciones.</p>
        {(platillos.data as Platillo[] | null)?.map((p) => <FormPlatillo key={p.id} p={p} />)}
        <FormPlatillo />
      </section>

      <section className="tarjeta">
        <h2 className="font-semibold">Colaciones y bebidas</h2>
        {[...((extras.data as Extra[] | null) ?? []), undefined].map((e, i) => (
          <form key={e?.id ?? 'nuevo' + i} action={guardarExtra} className="grid grid-cols-4 gap-2 border-b border-gray-100 py-3">
            {e && <input type="hidden" name="id" value={e.id} />}
            <input name="nombre" defaultValue={e?.nombre} placeholder="Nombre" required className="campo col-span-2" />
            <input name="precio" defaultValue={e ? pesos(e.precio) : ''} pattern={PATRON_PESOS} required className="campo" aria-label="Precio" />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="activo" defaultChecked={e?.activo ?? true} className="size-5" /> Activo
            </label>
            <button className="btn-sec col-span-4">{e ? 'Guardar' : 'Agregar extra'}</button>
          </form>
        ))}
      </section>

      <section className="tarjeta">
        <h2 className="font-semibold">Tarifas de envío</h2>
        {tarifas.data?.map((t: { rango: string; precio: number }) => (
          <form key={t.rango} action={guardarTarifa} className="flex items-center gap-2 py-2">
            <input type="hidden" name="rango" value={t.rango} />
            <span className="w-24">Hasta {t.rango.replace('+', 'más de ')}</span>
            <input name="precio" defaultValue={pesos(t.precio)} pattern={PATRON_PESOS} required className="campo w-28" aria-label={`Tarifa ${t.rango}`} />
            <button className="btn-sec">Guardar</button>
          </form>
        ))}
      </section>

      <section className="tarjeta">
        <h2 className="font-semibold">Ajustes</h2>
        {config.data?.map((c: { clave: string; valor: string }) => (
          <form key={c.clave} action={guardarConfig} className="flex flex-wrap items-center gap-2 py-2">
            <input type="hidden" name="clave" value={c.clave} />
            <span className="w-56">{NOMBRES_CONFIG[c.clave] ?? c.clave}</span>
            <input name="valor" defaultValue={c.clave.startsWith('envio_') || c.clave === 'gasto_fijo_mensual' ? pesos(Number(c.valor)) : c.valor} required className="campo w-28" aria-label={NOMBRES_CONFIG[c.clave]} />
            <button className="btn-sec">Guardar</button>
          </form>
        ))}
      </section>
    </main>
  )
}
