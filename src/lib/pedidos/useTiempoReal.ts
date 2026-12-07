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
    const canal = db
      .channel('pedidos-' + fecha)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: `fecha=eq.${fecha}` }, () => {
        clearTimeout(t)
        t = setTimeout(() => router.refresh(), 400)
      })
      .subscribe()
    // Respaldo por si se cae la conexión en tiempo real
    const intervalo = setInterval(() => router.refresh(), 60_000)
    return () => { clearTimeout(t); clearInterval(intervalo); db.removeChannel(canal) }
  }, [fecha, router])
}
