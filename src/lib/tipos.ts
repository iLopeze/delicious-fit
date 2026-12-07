export interface Platillo { id: string; nombre: string; precio: number; proteinas: string[]; aderezos: string[]; activo: boolean }
export interface Extra { id: string; nombre: string; precio: number; activo: boolean }

// Patrón para inputs de dinero: "155" o "155.50"
export const PATRON_PESOS = '\\$?[\\d,]+(\\.\\d{1,2})?'

export function lista(texto: FormDataEntryValue | null): string[] {
  return String(texto ?? '').split(',').map((s) => s.trim()).filter(Boolean)
}
