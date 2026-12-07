'use client'

import { useMemo, useState } from 'react'
import type { ClienteResumen } from '@/app/(app)/clientes/actions'
import { BuscadorCliente } from '@/components/BuscadorCliente'
import { HoraComida } from '@/components/HoraComida'
import { calcularPedido, formatoPesos, type FormaPago, type Porcion } from '@/lib/dominio/dinero'
import { despuesDelCierre, diaSemana } from '@/lib/dominio/horario'
import type { Extra, Platillo } from '@/lib/tipos'
import { envioDelDia, guardarPedido, type EstadoPago } from './actions'

interface Linea { proteina: string | null; aderezo: string | null; porcion: Porcion }

const PORCIONES: { g: Porcion; texto: string }[] = [
  { g: 120, texto: 'Normal' },
  { g: 150, texto: '150 g +$35' },
  { g: 180, texto: '180 g +$45' },
  { g: 220, texto: '220 g +$55' },
]
const PAGOS: { v: EstadoPago; texto: string }[] = [
  { v: 'pagado', texto: 'Ya pagó' },
  { v: 'cobrar_al_entregar', texto: 'Al entregar' },
  { v: 'fiado', texto: 'Fiado' },
]
const FORMAS: { v: FormaPago; texto: string }[] = [
  { v: 'efectivo', texto: 'Efectivo' },
  { v: 'transferencia', texto: 'Transferencia' },
  { v: 'tarjeta', texto: 'Tarjeta' },
]

export function FormPedido({ hoy, menu, extras, comisionPct, cierre }: { hoy: string; menu: { fecha: string; platillo: Platillo }[]; extras: Extra[]; comisionPct: number; cierre: string }) {
  // Por defecto el siguiente día con menú; hoy solo si aún no cierra
  const fechaInicial = menu.find((m) => m.fecha > hoy)?.fecha ?? menu[0]?.fecha ?? ''
  const [fecha, setFecha] = useState(fechaInicial)
  const platillo = menu.find((m) => m.fecha === fecha)?.platillo ?? null
  const nuevaLinea = (p: Platillo | null): Linea => ({ proteina: p?.proteinas[0] ?? null, aderezo: p?.aderezos[0] ?? null, porcion: 120 })

  const [cliente, setCliente] = useState<ClienteResumen | null>(null)
  const [hora, setHora] = useState('')
  const [lineas, setLineas] = useState<Linea[]>([nuevaLinea(platillo)])
  const [cantExtras, setCantExtras] = useState<Record<string, number>>({})
  const [estadoPago, setEstadoPago] = useState<EstadoPago>('cobrar_al_entregar')
  const [formaPago, setFormaPago] = useState<FormaPago | null>(null)
  const [nota, setNota] = useState('')
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error' | 'aviso'; texto: string } | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [envio, setEnvio] = useState(0)
  const actualizarEnvio = (f: string, c: ClienteResumen | null) => {
    setEnvio(c?.envio ?? 0)
    if (c && f) envioDelDia(f, c.lugar.id).then(setEnvio).catch(() => {})
  }

  function elegirFecha(f: string) {
    setFecha(f)
    const p = menu.find((m) => m.fecha === f)?.platillo ?? null
    setLineas((ls) => ls.map(() => nuevaLinea(p)))
    actualizarEnvio(f, cliente)
  }

  function elegirCliente(c: ClienteResumen | null) {
    setCliente(c)
    actualizarEnvio(fecha, c)
    if (c) {
      setHora(c.horaComida)
      if (c.proteinaPreferida && platillo?.proteinas.includes(c.proteinaPreferida)) setLineas((ls) => ls.map((l) => ({ ...l, proteina: c.proteinaPreferida })))
    }
  }

  const cambiarLinea = (i: number, cambio: Partial<Linea>) => setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, ...cambio } : l)))

  const calculo = useMemo(
    () =>
      calcularPedido({
        lineas: lineas.map((l) => ({ ...l, precio: platillo?.precio ?? 0, cantidad: 1 })),
        extras: extras.filter((e) => cantExtras[e.id]).map((e) => ({ extraId: e.id, precio: e.precio, cantidad: cantExtras[e.id] })),
        envio: cliente ? envio : 0,
        enPlan: false,
        formaPago: estadoPago === 'pagado' ? formaPago : null,
        comisionPct,
      }),
    [lineas, platillo, extras, cantExtras, cliente, envio, estadoPago, formaPago, comisionPct],
  )

  async function guardar() {
    if (!cliente) return setMensaje({ tipo: 'error', texto: 'Elige al cliente' })
    setGuardando(true)
    setMensaje(null)
    try {
      const r = await guardarPedido({
        fecha, clienteId: cliente.id, horaComida: hora,
        lineas: lineas.map((l) => ({ ...l, cantidad: 1 })),
        extras: Object.entries(cantExtras).map(([extraId, cantidad]) => ({ extraId, cantidad })),
        estadoPago, formaPago: estadoPago === 'pagado' ? formaPago : null, nota,
      })
      if (!r.ok) return setMensaje({ tipo: 'error', texto: r.error })
      setMensaje(r.aviso ? { tipo: 'aviso', texto: `Guardado. ${r.aviso}` } : { tipo: 'ok', texto: `Pedido de ${cliente.nombre} guardado ✓` })
      setCliente(null); setHora(''); setLineas([nuevaLinea(platillo)]); setCantExtras({}); setEstadoPago('cobrar_al_entregar'); setFormaPago(null); setNota('')
      window.scrollTo({ top: 0 })
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo guardar, revisa tu internet' })
    } finally {
      setGuardando(false)
    }
  }

  if (!menu.length) return <p className="tarjeta text-sm">No hay menú en los próximos días. Agrégalo en Más → Menú semanal.</p>

  const tarde = fecha === hoy && despuesDelCierre(new Date(), cierre)

  return (
    <div className="flex flex-col gap-4">
      {mensaje && (
        <p role="alert" className={`rounded-xl p-3 text-sm ${mensaje.tipo === 'error' ? 'bg-red-50 text-rojo' : mensaje.tipo === 'aviso' ? 'bg-orange-50 text-orange-700' : 'bg-green-50 text-verde'}`}>{mensaje.texto}</p>
      )}

      <section>
        <span className="etiqueta">Día</span>
        <div className="flex flex-wrap gap-2">
          {menu.slice(0, 6).map((m) => (
            <button key={m.fecha} type="button" className="chip capitalize" aria-pressed={fecha === m.fecha} onClick={() => elegirFecha(m.fecha)}>
              {m.fecha === hoy ? 'Hoy' : diaSemana(m.fecha).split(',')[0]}
            </button>
          ))}
        </div>
        <p className="mt-1 text-sm text-gray-600">{platillo?.nombre} · {formatoPesos(platillo?.precio ?? 0)}</p>
        {tarde && <p className="mt-1 text-sm text-orange-700">Ya pasó el cierre de las {cierre}. Se puede guardar igual.</p>}
      </section>

      <section><span className="etiqueta">Cliente</span><BuscadorCliente cliente={cliente} alElegir={elegirCliente} /></section>

      <section><span className="etiqueta">Hora de comida</span><HoraComida valor={hora} alCambiar={setHora} /></section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-4">
          <span className="etiqueta mb-0">Platillos</span>
          <button type="button" className="chip w-11 text-xl" aria-label="Quitar platillo" disabled={lineas.length <= 1} onClick={() => setLineas((ls) => ls.slice(0, -1))}>−</button>
          <b className="text-2xl">{lineas.length}</b>
          <button type="button" className="chip w-11 text-xl" aria-label="Agregar platillo" onClick={() => setLineas((ls) => [...ls, nuevaLinea(platillo)])}>+</button>
        </div>
        {lineas.map((l, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-xl bg-white p-3">
            {lineas.length > 1 && <span className="text-xs text-gray-500">Platillo {i + 1}</span>}
            {!!platillo?.proteinas.length && (
              <div className="flex flex-wrap gap-2">
                {platillo.proteinas.map((p) => <button key={p} type="button" className="chip" aria-pressed={l.proteina === p} onClick={() => cambiarLinea(i, { proteina: p })}>{p}</button>)}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {PORCIONES.map((p) => <button key={p.g} type="button" className="chip" aria-pressed={l.porcion === p.g} onClick={() => cambiarLinea(i, { porcion: p.g })}>{p.texto}</button>)}
            </div>
            {!!platillo?.aderezos.length && (
              <div className="flex flex-wrap gap-2">
                {platillo.aderezos.map((a) => <button key={a} type="button" className="chip" aria-pressed={l.aderezo === a} onClick={() => cambiarLinea(i, { aderezo: a })}>{a}</button>)}
              </div>
            )}
          </div>
        ))}
      </section>

      {!!extras.length && (
        <section>
          <span className="etiqueta">Extras</span>
          <div className="flex flex-col gap-2">
            {extras.map((e) => {
              const n = cantExtras[e.id] ?? 0
              return (
                <div key={e.id} className="flex items-center justify-between rounded-xl bg-white px-3 py-1">
                  <span>{e.nombre} <span className="text-sm text-gray-500">{formatoPesos(e.precio)}</span></span>
                  <span className="flex items-center gap-3">
                    <button type="button" className="chip w-11" aria-label={`Quitar ${e.nombre}`} disabled={!n} onClick={() => setCantExtras({ ...cantExtras, [e.id]: n - 1 })}>−</button>
                    <b className="w-4 text-center">{n}</b>
                    <button type="button" className="chip w-11" aria-label={`Agregar ${e.nombre}`} onClick={() => setCantExtras({ ...cantExtras, [e.id]: n + 1 })}>+</button>
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section>
        <span className="etiqueta">Pago</span>
        <div className="flex flex-wrap gap-2">
          {PAGOS.map((p) => <button key={p.v} type="button" className="chip" aria-pressed={estadoPago === p.v} onClick={() => setEstadoPago(p.v)}>{p.texto}</button>)}
        </div>
        {estadoPago === 'pagado' && (
          <div className="mt-2 flex flex-wrap gap-2">
            {FORMAS.map((f) => <button key={f.v} type="button" className="chip" aria-pressed={formaPago === f.v} onClick={() => setFormaPago(f.v)}>{f.texto}</button>)}
          </div>
        )}
      </section>

      <label><span className="etiqueta">Nota (opcional)</span><input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Sin cebolla, dejar en recepción…" className="campo" /></label>

      <div className="tarjeta flex items-center justify-between text-lg font-semibold">
        <span>Total</span>
        <span>{formatoPesos(calculo.total)}{calculo.comisionTarjeta > 0 && <span className="block text-xs font-normal text-gray-500">incluye {formatoPesos(calculo.comisionTarjeta)} de tarjeta</span>}</span>
      </div>
      <p className="-mt-2 text-xs text-gray-500">Si van varios al mismo lugar, el envío se divide solo.</p>

      <button type="button" className="btn" disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar pedido'}</button>
    </div>
  )
}
