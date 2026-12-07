'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

// Recarga la vista cuando cambia cualquier pedido de esa fecha (desde otro celular o la compu)
export function useTiempoReal(fecha: string) {
  const router = useRouter()
  useEffect(() => {
    const db = createClient()
    let t: ReturnType<typeof setTimeout>
    let activo = true
    let canal: ReturnType<typeof db.channel> | null = null
    // Sin el token del usuario, RLS no deja pasar ningún cambio
    db.auth.getSession().then(async ({ data }) => {
      if (!activo) return
      await db.realtime.setAuth(data.session?.access_token ?? null)
      canal = db
        .channel('pedidos-' + fecha)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: `fecha=eq.${fecha}` }, () => {
          clearTimeout(t)
          t = setTimeout(() => router.refresh(), 400)
        })
        .subscribe()
    })
    // Respaldo por si se cae la conexión en tiempo real
    const intervalo = setInterval(() => router.refresh(), 60_000)
    return () => {
      activo = false
      clearTimeout(t)
      clearInterval(intervalo)
      if (canal) db.removeChannel(canal)
    }
  }, [fecha, router])
}
