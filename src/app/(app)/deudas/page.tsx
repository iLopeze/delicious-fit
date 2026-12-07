import { formatoPesos } from '@/lib/dominio/dinero'
import { saldo } from '@/lib/dominio/deuda'
import { diaSemana, hoyLocal } from '@/lib/dominio/horario'
import { leerConfig } from '@/lib/pedidos/servidor'
import { createClient } from '@/lib/supabase/server'
import { Abonar } from './Abonar'

export default async function Deudas() {
  const db = await createClient()
  const hoy = hoyLocal(new Date())
  const [{ data: cargos }, { data: abonos }, config] = await Promise.all([
    db.from('pedidos').select('cliente_id, fecha, venta, cliente:clientes(nombre, telefono)').eq('estado_pago', 'fiado').neq('estado', 'cancelado'),
    db.from('abonos').select('cliente_id, fecha, monto, forma_pago'),
    leerConfig(db),
  ])

  const porCliente = new Map<string, { nombre: string; telefono: string; cargos: { monto: number; fecha: string }[]; abonos: { monto: number; fecha: string; forma_pago: string }[] }>()
  for (const c of cargos ?? []) {
    const cli = c.cliente as unknown as { nombre: string; telefono: string }
    const x = porCliente.get(c.cliente_id) ?? { nombre: cli.nombre, telefono: cli.telefono, cargos: [], abonos: [] }
    x.cargos.push({ monto: c.venta, fecha: c.fecha })
    porCliente.set(c.cliente_id, x)
  }
  for (const a of abonos ?? []) porCliente.get(a.cliente_id)?.abonos.push(a)

  const deudores = [...porCliente]
    .map(([id, x]) => ({ id, ...x, ...saldo(x.cargos, x.abonos, hoy) }))
    .filter((d) => d.restante > 0)
    .sort((a, b) => b.diasAtraso - a.diasAtraso)
  const total = deudores.reduce((s, d) => s + d.restante, 0)

  return (
    <main className="flex flex-col gap-3">
      <h1 className="text-xl font-bold">Te deben {formatoPesos(total)}</h1>
      {!deudores.length && <p className="tarjeta text-gray-500">Nadie debe nada 🎉</p>}
      {deudores.map((d) => (
        <details key={d.id} className="tarjeta">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between">
            <span><b>{d.nombre}</b><span className="block text-xs text-gray-500">{d.diasAtraso ? `hace ${d.diasAtraso} días` : 'de hoy'}</span></span>
            <b className="text-rojo">{formatoPesos(d.restante)}</b>
          </summary>
          <ul className="my-2 text-sm text-gray-600">
            {[...d.cargos].sort((a, b) => a.fecha.localeCompare(b.fecha)).map((c, i) => <li key={'c' + i} className="capitalize">{diaSemana(c.fecha)}: pedido {formatoPesos(c.monto)}</li>)}
            {d.abonos.map((a, i) => <li key={'a' + i} className="capitalize text-verde">{diaSemana(a.fecha)}: abono {formatoPesos(a.monto)} ({a.forma_pago})</li>)}
          </ul>
          <Abonar clienteId={d.id} restante={d.restante} comisionPct={config.comisionPct} />
        </details>
      ))}
    </main>
  )
}
