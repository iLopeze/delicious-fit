// Solo dígitos, últimos 10 (quita +52, el 1 de celular, espacios y guiones)
export function normalizarTelefono(t: string): string {
  return t.replace(/\D/g, '').slice(-10)
}
