import { normalizarTicket, type LectorTicket } from './ticket'

const INSTRUCCION = `Lee este ticket de compra de una tienda en México. Devuelve la tienda, la fecha (AAAA-MM-DD), el total pagado en pesos y cada artículo con su descripción, cantidad y el precio total del renglón en pesos. Si algo no se lee, déjalo vacío; no inventes datos.`

const ESQUEMA = {
  type: 'OBJECT',
  properties: {
    tienda: { type: 'STRING', nullable: true },
    fecha: { type: 'STRING', nullable: true },
    total: { type: 'NUMBER', nullable: true },
    articulos: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { descripcion: { type: 'STRING' }, cantidad: { type: 'NUMBER' }, precio: { type: 'NUMBER' } }, required: ['descripcion', 'precio'] },
    },
  },
  required: ['articulos'],
}

// Solo corre en el servidor: la llave nunca llega al navegador
export const leerConGemini: LectorTicket = async ({ base64, mime }) => {
  const llave = process.env.GEMINI_API_KEY
  if (!llave) throw new Error('sin llave')
  const modelo = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite'
  const signal = AbortSignal.timeout(8_000) // Netlify gratis corta a los 10 s; el reintento usa lo que quede
  const pedir = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': llave },
    body: JSON.stringify({
      contents: [{ parts: [{ text: INSTRUCCION }, { inline_data: { mime_type: mime, data: base64 } }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: ESQUEMA, temperature: 0 },
    }),
    signal,
  })
  let r = await pedir()
  // El plan gratis a veces responde "ocupado"; un segundo intento suele bastar
  if (r.status === 503 || r.status === 429) r = await new Promise<Response>((ok) => setTimeout(() => ok(pedir()), 1000))
  if (!r.ok) throw new Error('lectura')
  const datos = await r.json()
  const texto = datos?.candidates?.[0]?.content?.parts?.[0]?.text
  try {
    return normalizarTicket(JSON.parse(texto))
  } catch {
    return normalizarTicket(null)
  }
}
