export interface ArticuloLeido { descripcion: string; cantidad: number; precio: number }
export interface TicketLeido { tienda: string | null; fecha: string | null; total: number | null; articulos: ArticuloLeido[] }
export type LectorTicket = (imagen: { base64: string; mime: string }) => Promise<TicketLeido>

// Pesos del modelo (número o texto tipo "$1,234.50") a centavos; null si no es un monto válido
function centavos(x: unknown): number | null {
  const n = typeof x === 'number' ? x : typeof x === 'string' ? Number(x.replace(/[$,\s]/g, '')) : NaN
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null
}

// La respuesta del modelo es entrada no confiable: se valida campo por campo y nunca lanza
export function normalizarTicket(crudo: unknown): TicketLeido {
  const o = (crudo && typeof crudo === 'object' ? crudo : {}) as Record<string, unknown>
  const texto = (x: unknown) => (typeof x === 'string' && x.trim() ? x.trim() : null)
  const fecha = texto(o.fecha)
  const articulos = (Array.isArray(o.articulos) ? o.articulos : []).flatMap((a) => {
    const r = (a && typeof a === 'object' ? a : {}) as Record<string, unknown>
    const descripcion = texto(r.descripcion)
    const precio = centavos(r.precio)
    const cantidad = Number(typeof r.cantidad === 'string' ? r.cantidad.replace(',', '.') : r.cantidad)
    return descripcion && precio !== null ? [{ descripcion, cantidad: Number.isFinite(cantidad) && cantidad > 0 ? cantidad : 1, precio }] : []
  })
  return { tienda: texto(o.tienda), fecha: fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : null, total: centavos(o.total), articulos }
}

export function montoGasto(total: number | null, articulos: (ArticuloLeido & { excluido: boolean })[]): number {
  const suma = (xs: typeof articulos) => xs.reduce((s, a) => s + a.precio, 0)
  return Math.max(0, (total ?? suma(articulos)) - suma(articulos.filter((a) => a.excluido)))
}

export function lugarDeTienda(tienda: string | null): 'costco' | 'ley' | 'otro' {
  const t = (tienda ?? '').toLowerCase()
  if (t.includes('costco')) return 'costco'
  if (/\bley\b/.test(t)) return 'ley'
  return 'otro'
}
