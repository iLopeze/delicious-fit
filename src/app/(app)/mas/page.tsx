import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const enlaces = [
  { href: '/pendientes', texto: 'Pendientes (monitor de cocina)' },
  { href: '/dinero', texto: 'Dinero: ventas, gastos y ganancia' },
  { href: '/gastos', texto: 'Gastos' },
  { href: '/clientes', texto: 'Clientes y lugares' },
  { href: '/menu', texto: 'Menú semanal' },
  { href: '/catalogo', texto: 'Platillos, extras y tarifas' },
]

async function salir() {
  'use server'
  await (await createClient()).auth.signOut()
  redirect('/login')
}

export default function Mas() {
  return (
    <main className="flex flex-col gap-3">
      <h1 className="text-xl font-bold">Más</h1>
      {enlaces.map((e) => (
        <Link key={e.href} href={e.href} className="tarjeta min-h-12 font-medium">{e.texto}</Link>
      ))}
      <form action={salir}>
        <button className="btn-sec w-full">Cerrar sesión</button>
      </form>
    </main>
  )
}
