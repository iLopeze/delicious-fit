'use server'

import { revalidatePath } from 'next/cache'
import { comision, type FormaPago } from '@/lib/dominio/dinero'
import { hoyLocal } from '@/lib/dominio/horario'
import { leerConfig } from '@/lib/pedidos/servidor'
import { createClient } from '@/lib/supabase/server'

export async function registrarAbono(clienteId: string, monto: number, formaPago: FormaPago): Promise<void> {
  if (!Number.isInteger(monto) || monto <= 0) throw new Error('Monto inválido')
  if (!['efectivo', 'transferencia', 'tarjeta'].includes(formaPago)) throw new Error('Forma de pago inválida')
  const db = await createClient()
  const { comisionPct } = await leerConfig(db)
  const r = await db.from('abonos').insert({
    cliente_id: clienteId, fecha: hoyLocal(new Date()), monto, forma_pago: formaPago,
    comision_tarjeta: formaPago === 'tarjeta' ? comision(monto, comisionPct) : 0,
  })
  if (r.error) throw new Error('No se pudo registrar el abono')
  revalidatePath('/deudas')
}
