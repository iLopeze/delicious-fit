import Link from 'next/link'
import { formatoPesos } from '@/lib/dominio/dinero'
import { saldo } from '@/lib/dominio/deuda'
import { diaSemana, hoyLocal, sumarDias } from '@/lib/dominio/horario'
import { rangoPeriodo, type Periodo } from '@/lib/dominio/periodo'
import { resumenDinero } from '@/lib/dominio/resumenDinero'
import { createClient } from '@/lib/supabase/server'

const PERIODOS: { v: Periodo; texto: string }[] = [
  { v: 'dia', texto: 'Día' },
  { v: 'semana', texto: 'Semana' },
  { v: 'mes', texto: 'Mes' },
]
const TIPO: Record<string, string> = { ingredientes: 'Ingredientes', desechables: 'Desechables', gasolina: 'Gasolina', otro: 'Otro', gas_luz_agua: 'Gas, luz y agua' }

export default async function Dinero({ searchParams }: PageProps<'/dinero'>) {
  const q = await searchParams
  const hoy = hoyLocal(new Date())
  const periodo: Periodo = q.periodo === 'semana' || q.periodo === 'mes' ? q.periodo : 'dia'
  const fecha = typeof q.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.fecha) ? q.fecha : hoy
  const { desde, hasta, dias } = rangoPeriodo(periodo, fecha)

  const db = await createClient()
  const [ventas, pedidosCobrados, planes, abonos, gastos, fijo, fiados, todosAbonos] = await Promise.all([
    db.from('pedidos').select('venta, plan_id').gte('fecha', desde).lte('fecha', hasta).neq('estado', 'cancelado'),
    db.from('pedidos').select('venta').gte('cobrado_el', desde).lte('cobrado_el', hasta).is('plan_id', null).neq('estado', 'cancelado'),
    db.from('planes').select('precio').gte('pagado_el', desde).lte('pagado_el', hasta),
    db.from('abonos').select('monto').gte('fecha', desde).lte('fecha', hasta),
    db.from('gastos').select('tipo, monto').gte('fecha', desde).lte('fecha', hasta),
    db.from('config').select('valor').eq('clave', 'gasto_fijo_mensual').maybeSingle(),
    db.from('pedidos').select('cliente_id, fecha, venta').eq('estado_pago', 'fiado').neq('estado', 'cancelado'),
    db.from('abonos').select('cliente_id, monto'),
  ])

  const r = resumenDinero({
    ventas: (ventas.data ?? []).map((p) => ({ venta: p.venta, esPlan: !!p.plan_id })),
    cobrados: [...(pedidosCobrados.data ?? []).map((p) => p.venta), ...(planes.data ?? []).map((p) => p.precio), ...(abonos.data ?? []).map((a) => a.monto)],
    gastos: gastos.data ?? [],
    gastoFijoMensual: Number(fijo.data?.valor ?? 75000),
    periodo,
    dias,
  })

  // Te deben: lo mismo que la pantalla de Deudas, de todas las fechas
  const porCliente = new Map<string, { cargos: { monto: number; fecha: string }[]; abonos: { monto: number }[] }>()
  for (const c of fiados.data ?? []) {
    const x = porCliente.get(c.cliente_id) ?? { cargos: [], abonos: [] }
    x.cargos.push({ monto: c.venta, fecha: c.fecha })
    porCliente.set(c.cliente_id, x)
  }
  for (const a of todosAbonos.data ?? []) porCliente.get(a.cliente_id)?.abonos.push(a)
  const teDeben = [...porCliente.values()].reduce((s, x) => s + saldo(x.cargos, x.abonos, hoy).restante, 0)

  const anterior = periodo === 'mes' ? sumarDias(desde, -1) : sumarDias(fecha, periodo === 'semana' ? -7 : -1)
  const siguiente = periodo === 'mes' ? sumarDias(hasta, 1) : sumarDias(fecha, periodo === 'semana' ? 7 : 1)
  const titulo = periodo === 'dia' ? diaSemana(fecha) : periodo === 'semana' ? `Semana del ${diaSemana(desde)}` : new Date(desde + 'T12:00:00Z').toLocaleDateString('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const url = (p: Periodo, f: string) => `/dinero?periodo=${p}&fecha=${f}`
  const tarjeta = 'tarjeta flex flex-col gap-1'

  return (
    <main className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {PERIODOS.map((p) => <Link key={p.v} href={url(p.v, fecha)} className="chip" aria-pressed={periodo === p.v}>{p.texto}</Link>)}
      </div>
      <div className="flex items-center justify-between">
        <Link href={url(periodo, anterior)} className="btn-sec flex items-center" aria-label="Anterior">←</Link>
        <h1 className="text-lg font-bold capitalize">{titulo}</h1>
        <Link href={url(periodo, siguiente)} className="btn-sec flex items-center" aria-label="Siguiente">→</Link>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
        <div className={tarjeta}><span className="text-xs text-gray-500">Ventas</span><b className="text-2xl">{formatoPesos(r.ventas)}</b>{r.ventasPlan > 0 && <span className="text-xs text-gray-500">de plan {formatoPesos(r.ventasPlan)}</span>}</div>
        <div className={tarjeta}><span className="text-xs text-gray-500">Cobrado</span><b className="text-2xl">{formatoPesos(r.cobrado)}</b></div>
        <div className={tarjeta}><span className="text-xs text-gray-500">Gastos</span><b className="text-2xl">{formatoPesos(r.gastos + r.gastoFijo)}</b></div>
        <div className={tarjeta}><span className="text-xs text-gray-500">Ganancia</span><b className={`text-2xl ${r.ganancia >= 0 ? 'text-verde' : 'text-rojo'}`}>{formatoPesos(r.ganancia)}</b></div>
        <Link href="/deudas" className={tarjeta}><span className="text-xs text-gray-500">Te deben</span><b className="text-2xl text-rojo">{formatoPesos(teDeben)}</b><span className="text-xs text-verde">Ver deudas →</span></Link>
      </div>

      <section className="tarjeta p-0">
        <h2 className="border-b border-gray-100 px-4 py-2 font-semibold">Gastos por tipo</h2>
        {r.porTipo.length ? (
          <ul className="divide-y divide-gray-100">
            {r.porTipo.map((t) => <li key={t.tipo} className="flex justify-between px-4 py-2"><span>{TIPO[t.tipo] ?? t.tipo}</span><b>{formatoPesos(t.monto)}</b></li>)}
          </ul>
        ) : <p className="px-4 py-2 text-gray-500">Sin gastos.</p>}
      </section>
      <Link href="/gastos" className="text-sm text-verde">Ver la lista de gastos →</Link>
    </main>
  )
}
