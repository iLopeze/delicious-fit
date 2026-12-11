import { afterEach, expect, test, vi } from 'vitest'
import { leerConGemini } from '@/lib/tickets/gemini'

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

test('el reintento comparte el mismo tope de tiempo que el primer intento', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'x')
  const señales: AbortSignal[] = []
  vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => {
    señales.push(init.signal!)
    return señales.length === 1 ? new Response('', { status: 503 })
      : Response.json({ candidates: [{ content: { parts: [{ text: '{"total":"10"}' }] } }] })
  }))
  const t = await leerConGemini({ base64: '', mime: 'image/jpeg' })
  expect(t.total).toBe(1000)
  expect(señales[1]).toBe(señales[0])
})
