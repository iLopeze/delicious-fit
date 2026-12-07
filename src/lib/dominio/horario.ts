export const TZ = 'America/Mazatlan'

function partes(ahora: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(ahora)
      .map((x) => [x.type, x.value]),
  )
  return { fecha: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute) }
}

export function hoyLocal(ahora: Date): string {
  return partes(ahora).fecha
}

export function minutosAlCierre(ahora: Date, cierre: string): number {
  const [h, m] = cierre.split(':').map(Number)
  return h * 60 + m - partes(ahora).minutos
}

export function despuesDelCierre(ahora: Date, cierre: string): boolean {
  return minutosAlCierre(ahora, cierre) < 0
}

// Días pasados, o hoy después de la hora en que se da todo por entregado
export function diaTerminado(fecha: string, ahora: Date, hora: string): boolean {
  const hoy = hoyLocal(ahora)
  return fecha < hoy || (fecha === hoy && despuesDelCierre(ahora, hora))
}

export function sumarDias(fecha: string, n: number): string {
  const d = new Date(fecha + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function lunesDe(fecha: string): string {
  const dow = new Date(fecha + 'T12:00:00Z').getUTCDay()
  return sumarDias(fecha, dow === 0 ? -6 : 1 - dow)
}

export function diaSemana(fecha: string): string {
  return new Date(fecha + 'T12:00:00Z').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })
}
