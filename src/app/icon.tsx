import { ImageResponse } from 'next/og'

// shortcut: ícono generado con las iniciales; cambiar por el logo real cuando tengan el archivo
export function generateImageMetadata() {
  return [192, 512].map((s) => ({ id: String(s), size: { width: s, height: s }, contentType: 'image/png' }))
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const s = Number(await id)
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#2e9b3e', color: 'white', fontSize: s * 0.34, fontWeight: 800 }}>
        D&amp;F
      </div>
    ),
    { width: s, height: s },
  )
}
