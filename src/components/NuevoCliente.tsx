'use client'

import { useEffect, useState } from 'react'
import { buscarLugares, crearCliente, type ClienteResumen, type LugarResumen } from '@/app/(app)/clientes/actions'
import type { RangoEnvio } from '@/lib/dominio/envio'
import { HoraComida } from './HoraComida'

const RANGOS: RangoEnvio[] = ['2.5km', '5km', '7.5km', '10km', '+10km']

export function NuevoCliente({ nombreInicial = '', alCrear, alCancelar }: { nombreInicial?: string; alCrear: (c: ClienteResumen) => void; alCancelar?: () => void }) {
  const [nombre, setNombre] = useState(nombreInicial)
  const [telefono, setTelefono] = useState('')
  const [hora, setHora] = useState('')
  const [referencia, setReferencia] = useState('')
  const [qLugar, setQLugar] = useState('')
  const [lugares, setLugares] = useState<LugarResumen[]>([])
  const [lugar, setLugar] = useState<LugarResumen | null>(null)
  const [nuevo, setNuevo] = useState<null | { zona: string; rango: RangoEnvio; tarifaFija: string; direccion: string; ubicacionUrl: string }>(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (lugar || nuevo || !qLugar.trim()) return
    const t = setTimeout(() => buscarLugares(qLugar).then(setLugares).catch(() => {}), 250)
    return () => clearTimeout(t)
  }, [qLugar, lugar, nuevo])

  async function guardar() {
    setGuardando(true)
    setError('')
    try {
      const r = await crearCliente({
        nombre, telefono, horaComida: hora, referencia,
        lugarId: lugar?.id,
        lugarNuevo: nuevo ? { nombre: qLugar, ...nuevo } : undefined,
      })
      if (r.ok) alCrear(r.cliente)
      else setError(r.error)
    } catch {
      setError('No se pudo guardar, revisa tu internet')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="tarjeta flex flex-col gap-3">
      <h2 className="font-semibold">Nuevo cliente</h2>
      <label><span className="etiqueta">Nombre *</span><input value={nombre} onChange={(e) => setNombre(e.target.value)} className="campo" /></label>
      <label><span className="etiqueta">Teléfono / WhatsApp *</span><input value={telefono} onChange={(e) => setTelefono(e.target.value)} inputMode="tel" className="campo" /></label>

      <div>
        <span className="etiqueta">Lugar (oficina, casa…) *</span>
        {lugar ? (
          <div className="campo flex items-center justify-between">
            <span>{lugar.nombre} · {lugar.zona}</span>
            <button type="button" className="text-sm text-verde" onClick={() => setLugar(null)}>Cambiar</button>
          </div>
        ) : (
          <>
            <input value={qLugar} onChange={(e) => setQLugar(e.target.value)} placeholder="Buscar o escribir uno nuevo" className="campo" />
            {!nuevo && (
              <ul className="mt-1 rounded-xl border border-gray-200 bg-white">
                {qLugar.trim() && lugares.map((l) => (
                  <li key={l.id}><button type="button" className="min-h-11 w-full px-3 text-left" onClick={() => setLugar(l)}>{l.nombre} · {l.zona}</button></li>
                ))}
                {qLugar.trim() && (
                  <li><button type="button" className="min-h-11 w-full px-3 text-left font-semibold text-verde" onClick={() => setNuevo({ zona: '', rango: '5km', tarifaFija: '', direccion: '', ubicacionUrl: '' })}>＋ Nuevo lugar “{qLugar}”</button></li>
                )}
              </ul>
            )}
          </>
        )}
      </div>

      {nuevo && !lugar && (
        <div className="flex flex-col gap-2 rounded-xl bg-gray-50 p-3">
          <label><span className="etiqueta">Colonia / zona *</span><input value={nuevo.zona} onChange={(e) => setNuevo({ ...nuevo, zona: e.target.value })} className="campo" /></label>
          <div>
            <span className="etiqueta">Distancia *</span>
            <div className="flex flex-wrap gap-2">
              {RANGOS.map((r) => <button key={r} type="button" className="chip" aria-pressed={nuevo.rango === r} onClick={() => setNuevo({ ...nuevo, rango: r })}>{r}</button>)}
            </div>
          </div>
          <label><span className="etiqueta">Tarifa fija especial (opcional)</span><input value={nuevo.tarifaFija} onChange={(e) => setNuevo({ ...nuevo, tarifaFija: e.target.value })} inputMode="decimal" placeholder="$" className="campo" /></label>
          <label><span className="etiqueta">Dirección (opcional)</span><input value={nuevo.direccion} onChange={(e) => setNuevo({ ...nuevo, direccion: e.target.value })} className="campo" /></label>
          <label><span className="etiqueta">Enlace de ubicación (opcional)</span><input value={nuevo.ubicacionUrl} onChange={(e) => setNuevo({ ...nuevo, ubicacionUrl: e.target.value })} placeholder="Pega el enlace de Maps o WhatsApp" className="campo" /></label>
          <button type="button" className="text-left text-sm text-gray-500" onClick={() => setNuevo(null)}>Cancelar lugar nuevo</button>
        </div>
      )}

      <div><span className="etiqueta">Hora de comida *</span><HoraComida valor={hora} alCambiar={setHora} /></div>
      <label><span className="etiqueta">Referencia (opcional)</span><input value={referencia} onChange={(e) => setReferencia(e.target.value)} placeholder="Piso 2, recepción…" className="campo" /></label>

      {error && <p className="text-sm text-rojo" role="alert">{error}</p>}
      <div className="flex gap-2">
        {alCancelar && <button type="button" className="btn-sec" onClick={alCancelar}>Cancelar</button>}
        <button type="button" className="btn flex-1" disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar cliente'}</button>
      </div>
    </div>
  )
}
