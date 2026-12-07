export type DiasPlan = 3 | 4 | 5 | 6
export const PRECIO_DIA_PLAN = 15000

// Días hábiles consecutivos desde `inicio`; domingo nunca, sábado solo en el plan de 6 días
export function fechasPlan(inicio: string, dias: DiasPlan): string[] {
  const fechas: string[] = []
  const d = new Date(inicio + 'T12:00:00Z')
  while (fechas.length < dias) {
    const dow = d.getUTCDay()
    if (dow !== 0 && (dow !== 6 || dias === 6)) fechas.push(d.toISOString().slice(0, 10))
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return fechas
}
