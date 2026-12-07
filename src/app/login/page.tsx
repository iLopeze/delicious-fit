'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function Login() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(form: FormData) {
    setEnviando(true)
    setError('')
    const { error } = await createClient().auth.signInWithPassword({
      email: String(form.get('email')),
      password: String(form.get('password')),
    })
    setEnviando(false)
    if (error) return setError(error.message.includes('fetch') ? 'Sin conexión, revisa tu internet' : 'Correo o contraseña incorrectos')
    router.replace('/hoy')
    router.refresh()
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-center text-3xl font-bold text-verde">Delicious&amp;Fit</h1>
      <form action={entrar} className="tarjeta flex flex-col gap-3">
        <label>
          <span className="etiqueta">Correo</span>
          <input name="email" type="email" autoComplete="email" required className="campo" />
        </label>
        <label>
          <span className="etiqueta">Contraseña</span>
          <input name="password" type="password" autoComplete="current-password" required className="campo" />
        </label>
        {error && <p className="text-sm text-rojo" role="alert">{error}</p>}
        <button className="btn" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  )
}
