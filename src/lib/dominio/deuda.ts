// Los abonos cubren primero los cargos más viejos; el atraso cuenta desde el cargo más viejo sin cubrir
export function saldo(cargos: { monto: number; fecha: string }[], abonos: { monto: number }[], hoy: string): { debe: number; abonado: number; restante: number; diasAtraso: number } {
  const debe = cargos.reduce((s, c) => s + c.monto, 0)
  const abonado = abonos.reduce((s, a) => s + a.monto, 0)
  let cubierto = abonado
  let pendienteDesde: string | null = null
  for (const c of [...cargos].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    if (cubierto >= c.monto) cubierto -= c.monto
    else { pendienteDesde = c.fecha; break }
  }
  const diasAtraso = pendienteDesde ? Math.max(0, Math.round((Date.parse(hoy) - Date.parse(pendienteDesde)) / 86_400_000)) : 0
  return { debe, abonado, restante: Math.max(0, debe - abonado), diasAtraso }
}
