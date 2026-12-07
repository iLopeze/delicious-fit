import { lunesDe, sumarDias } from './horario'

export type Periodo = 'dia' | 'semana' | 'mes'

export function rangoPeriodo(periodo: Periodo, fecha: string): { desde: string; hasta: string; dias: number } {
  if (periodo === 'dia') return { desde: fecha, hasta: fecha, dias: 1 }
  if (periodo === 'semana') {
    const desde = lunesDe(fecha)
    return { desde, hasta: sumarDias(desde, 6), dias: 7 }
  }
  const [a, m] = fecha.split('-').map(Number)
  const dias = new Date(Date.UTC(a, m, 0)).getUTCDate()
  const mm = String(m).padStart(2, '0')
  return { desde: `${a}-${mm}-01`, hasta: `${a}-${mm}-${String(dias).padStart(2, '0')}`, dias }
}
