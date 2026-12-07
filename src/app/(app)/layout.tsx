import Link from 'next/link'

const pestanas = [
  { href: '/pedido/nuevo', texto: 'Nuevo', icono: '＋' },
  { href: '/hoy', texto: 'Entregas', icono: '✅' },
  { href: '/gastos/nuevo', texto: 'Gasto', icono: '🧾' },
  { href: '/deudas', texto: 'Deudas', icono: '💵' },
  { href: '/mas', texto: 'Más', icono: '☰' },
]

export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex flex-1 flex-col pb-20">
      <div className="mx-auto w-full max-w-3xl flex-1 p-4">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex max-w-3xl">
          {pestanas.map((p) => (
            <li key={p.href} className="flex-1">
              <Link href={p.href} className="flex min-h-14 flex-col items-center justify-center text-xs text-gray-700">
                <span className="text-lg" aria-hidden>{p.icono}</span>
                {p.texto}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
