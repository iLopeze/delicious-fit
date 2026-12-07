import type { Porcion } from './dinero'

export function totalesProteina(lineas: { proteina: string | null; porcion: Porcion; cantidad: number }[]): { proteina: string; platillos: number; gramos: number }[] {
  const t = new Map<string, { proteina: string; platillos: number; gramos: number }>()
  for (const l of lineas) {
    if (!l.proteina) continue
    const x = t.get(l.proteina) ?? { proteina: l.proteina, platillos: 0, gramos: 0 }
    x.platillos += l.cantidad
    x.gramos += l.porcion * l.cantidad
    t.set(l.proteina, x)
  }
  return [...t.values()]
}

// Dentro de cada zona por hora; las zonas por su hora más temprana
export function agruparPorZona<T extends { zona: string; horaComida: string }>(pedidos: T[]): { zona: string; pedidos: T[] }[] {
  const zonas = new Map<string, T[]>()
  for (const p of [...pedidos].sort((a, b) => a.horaComida.localeCompare(b.horaComida))) {
    zonas.set(p.zona, [...(zonas.get(p.zona) ?? []), p])
  }
  return [...zonas].map(([zona, pedidos]) => ({ zona, pedidos }))
}
