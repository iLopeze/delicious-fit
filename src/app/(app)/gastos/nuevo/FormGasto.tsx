'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { formatoPesos, pesosACentavos } from '@/lib/dominio/dinero'
import { lugarDeTienda, montoGasto, type ArticuloLeido } from '@/lib/tickets/ticket'
import { PATRON_PESOS } from '@/lib/tipos'
import { guardarGasto, leerTicketFoto, type Lugar, type Tipo } from '../actions'

const LUGARES: { v: Lugar; texto: string }[] = [
  { v: 'costco', texto: 'Costco' },
  { v: 'ley', texto: 'Ley' },
  { v: 'fruteria', texto: 'Frutería' },
  { v: 'gasolina', texto: 'Gasolina' },
  { v: 'otro', texto: 'Otro' },
]
const TIPOS: { v: Tipo; texto: string }[] = [
  { v: 'ingredientes', texto: 'Ingredientes' },
  { v: 'desechables', texto: 'Desechables' },
  { v: 'gasolina', texto: 'Gasolina' },
  { v: 'otro', texto: 'Otro' },
]
type Articulo = ArticuloLeido & { excluido: boolean }

// Reduce la foto del iPhone a 1600 px de lado en JPEG antes de subirla
async function reducir(archivo: File): Promise<Blob> {
  const img = await createImageBitmap(archivo)
  const escala = Math.min(1, 1600 / Math.max(img.width, img.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(img.width * escala)
  lienzo.height = Math.round(img.height * escala)
  lienzo.getContext('2d')!.drawImage(img, 0, 0, lienzo.width, lienzo.height)
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('foto'))), 'image/jpeg', 0.8))
}

const aPesos = (c: number) => (c / 100).toFixed(2)

export function FormGasto({ hoy }: { hoy: string }) {
  const router = useRouter()
  const [lugar, setLugar] = useState<Lugar | null>(null)
  const [tipo, setTipo] = useState<Tipo>('ingredientes')
  const [monto, setMonto] = useState('')
  const [fecha, setFecha] = useState(hoy)
  const [fotoPath, setFotoPath] = useState<string | null>(null)
  const [total, setTotal] = useState<number | null>(null)
  const [articulos, setArticulos] = useState<Articulo[]>([])
  const [leyendo, setLeyendo] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error' | 'aviso'; texto: string } | null>(null)

  function elegirLugar(l: Lugar) {
    setLugar(l)
    if (l === 'gasolina') setTipo('gasolina')
  }

  async function foto(archivo: File | undefined) {
    if (!archivo) return
    setLeyendo(true)
    setMensaje(null)
    try {
      const form = new FormData()
      form.append('foto', await reducir(archivo), 'ticket.jpg')
      const r = await leerTicketFoto(form)
      if (r.fotoPath) setFotoPath(r.fotoPath)
      if (!r.ok) return setMensaje({ tipo: 'aviso', texto: r.error })
      const arts = r.ticket.articulos.map((a) => ({ ...a, excluido: false }))
      setArticulos(arts)
      setTotal(r.ticket.total)
      setMonto(aPesos(montoGasto(r.ticket.total, arts)))
      if (r.ticket.fecha && r.ticket.fecha <= hoy) setFecha(r.ticket.fecha)
      if (!lugar) setLugar(lugarDeTienda(r.ticket.tienda))
      setMensaje({ tipo: 'ok', texto: 'Ticket leído. Revisa el monto y marca lo que no es del negocio.' })
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo leer la foto, revisa tu internet o captúralo a mano' })
    } finally {
      setLeyendo(false)
    }
  }

  function excluir(i: number) {
    const arts = articulos.map((a, j) => (j === i ? { ...a, excluido: !a.excluido } : a))
    setArticulos(arts)
    setMonto(aPesos(montoGasto(total, arts)))
  }

  async function guardar() {
    const centavos = pesosACentavos(monto)
    if (!lugar) return setMensaje({ tipo: 'error', texto: 'Elige dónde compraste' })
    if (!(centavos > 0)) return setMensaje({ tipo: 'error', texto: 'Escribe el monto' })
    setGuardando(true)
    setMensaje(null)
    try {
      const r = await guardarGasto({ fecha, lugar, tipo, monto: centavos, fotoPath, articulos })
      if (!r.ok) return setMensaje({ tipo: 'error', texto: r.error })
      setLugar(null); setTipo('ingredientes'); setMonto(''); setFecha(hoy); setFotoPath(null); setTotal(null); setArticulos([])
      setMensaje({ tipo: 'ok', texto: `Gasto de ${formatoPesos(centavos)} guardado ✓` })
      router.refresh()
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo guardar, revisa tu internet' })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {mensaje && (
        <p role="status" className={`tarjeta text-sm ${mensaje.tipo === 'error' ? 'text-rojo' : mensaje.tipo === 'aviso' ? 'text-orange-700' : 'text-verde'}`}>{mensaje.texto}</p>
      )}

      <label className="btn-sec flex cursor-pointer items-center justify-center gap-2 text-lg">
        {leyendo ? 'Leyendo ticket…' : fotoPath ? '📷 Cambiar foto' : '📷 Foto del ticket'}
        <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={leyendo} onChange={(e) => { foto(e.target.files?.[0]); e.target.value = '' }} />
      </label>

      <div>
        <span className="etiqueta">Dónde</span>
        <div className="flex flex-wrap gap-2">
          {LUGARES.map((l) => <button key={l.v} type="button" className="chip" aria-pressed={lugar === l.v} onClick={() => elegirLugar(l.v)}>{l.texto}</button>)}
        </div>
      </div>

      <div>
        <span className="etiqueta">Tipo</span>
        <div className="flex flex-wrap gap-2">
          {TIPOS.map((t) => <button key={t.v} type="button" className="chip" aria-pressed={tipo === t.v} onClick={() => setTipo(t.v)}>{t.texto}</button>)}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label>
          <span className="etiqueta">Monto ($)</span>
          <input className="campo text-lg" inputMode="decimal" pattern={PATRON_PESOS} value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0.00" />
        </label>
        <label>
          <span className="etiqueta">Fecha</span>
          <input className="campo" type="date" max={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
      </div>

      {articulos.length > 0 && (
        <div className="tarjeta p-0">
          <div className="border-b border-gray-100 px-4 py-2 text-sm text-gray-600">
            Artículos del ticket{total !== null && ` · total ${formatoPesos(total)}`}. Toca los que <b>no son del negocio</b>.
          </div>
          <ul className="divide-y divide-gray-100">
            {articulos.map((a, i) => (
              <li key={i}>
                <button type="button" onClick={() => excluir(i)} aria-pressed={a.excluido} className={`flex min-h-11 w-full items-center justify-between gap-2 px-4 py-2 text-left text-sm ${a.excluido ? 'text-gray-400 line-through' : ''}`}>
                  <span>{a.cantidad !== 1 && `${a.cantidad} × `}{a.descripcion}</span>
                  <span className="shrink-0">{a.excluido ? 'No es del negocio' : formatoPesos(a.precio)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button type="button" className="btn text-lg" disabled={guardando || leyendo} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar gasto'}</button>
    </div>
  )
}
