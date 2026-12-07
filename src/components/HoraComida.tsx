'use client'

const HORAS = ['12:30', '13:00', '13:30', '14:00', '14:30', '15:00']
const texto = (h: string) => { const [a, m] = h.split(':').map(Number); return `${a > 12 ? a - 12 : a}:${String(m).padStart(2, '0')}` }

export function HoraComida({ valor, alCambiar }: { valor: string; alCambiar: (h: string) => void }) {
  const otra = valor !== '' && !HORAS.includes(valor)
  return (
    <div className="flex flex-wrap gap-2">
      {HORAS.map((h) => (
        <button key={h} type="button" className="chip" aria-pressed={valor === h} onClick={() => alCambiar(h)}>{texto(h)}</button>
      ))}
      <label className="chip flex items-center gap-1" aria-pressed={otra}>
        Otra
        <input type="time" value={otra ? valor : ''} onChange={(e) => alCambiar(e.target.value)} className="bg-transparent" aria-label="Otra hora" />
      </label>
    </div>
  )
}
