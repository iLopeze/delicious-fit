# Plan 2: Gastos, lectura de tickets y Dinero — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Registrar gastos desde el iPhone (con foto del ticket leída por Gemini) y ver ventas, cobrado, gastos y ganancia por día, semana y mes.

**Architecture:** Dos tablas nuevas (`gastos`, `gasto_articulos`), una columna `cobrado_el` en `pedidos` para contar el dinero el día que entra, y un bucket privado de Supabase Storage para las fotos. La lectura del ticket va detrás de una interfaz `LectorTicket` con una implementación Gemini por REST (sin SDK), para cambiar a Claude sin tocar el resto. El cálculo del resumen de dinero es una función pura con pruebas; la página solo consulta y muestra.

**Tech Stack:** Next.js 16.5 (App Router, server actions), Supabase (Postgres, Storage, RLS), Vitest, Gemini API (REST `generateContent` con salida JSON).

**Spec:** `docs/superpowers/specs/2026-12-06-delicious-and-fit-app-design.md` (secciones 7.6, 7.7, 8 y 9)

## Global Constraints

- Dinero en centavos enteros. Zona horaria `America/Mazatlan`; fechas como `YYYY-MM-DD` con los ayudantes de `src/lib/dominio/horario.ts`.
- Todo en español de México. Botones grandes (`min-h-11`), clases de la casa: `.chip`, `.campo`, `.btn`, `.btn-sec`, `.etiqueta`, `.tarjeta`.
- La llave `GEMINI_API_KEY` vive solo en el servidor (`.env.local` y variables de Netlify). Nunca en el cliente ni en el chat. Modelo por `GEMINI_MODEL`, por defecto `gemini-2.5-flash`.
- La comisión de tarjeta **no cuenta como venta** ni como cobrado (spec 8).
- Ganancia = ventas − gastos registrados − gasto fijo prorrateado (spec 8).
- Lugares de gasto: Costco · Ley · Frutería · Gasolina · Otro. Tipos: ingredientes · desechables · gasolina · otro (spec 7.7).
- Gas, luz y agua: monto fijo mensual en `config` (`gasto_fijo_mensual`, $750 por defecto), prorrateado (spec 8).
- Cambios a la base de datos remota y publicar (push a GitHub) solo con OK del usuario.

## Review Focus

1. **Gemini devuelve algo raro** (texto que no es JSON, campos faltantes, precios con coma o "$", cantidades en texto, 429 por límite gratis): el usuario ve "No se pudo leer el ticket, captúralo a mano" y el formulario sigue usable. Prueba en Task 3 (`normalizarTicket`).
2. **Foto enorme del iPhone** (4–8 MB): se reduce en el navegador a ≤1600 px JPEG antes de subir; el servidor rechaza más de 4 MB con mensaje claro. Prueba manual en Task 4.
3. **Total del ticket distinto a la suma de artículos** o artículos excluidos: el monto del gasto = total leído − artículos excluidos, editable a mano. Prueba en Task 3 (`montoGasto`).
4. **Límites de periodo**: un pedido del domingo cuenta en su semana (lunes a domingo) y no en la siguiente; el mes completo usa el gasto fijo entero. Prueba en Task 2.
5. **Cobrado contra ventas**: un fiado vendido el lunes y abonado el miércoles cuenta en ventas el lunes y en cobrado el miércoles; un plan cuenta en cobrado el día de su pago. Prueba en Task 2.

---

### Task 1: Base de datos para gastos y cobrado

**Files:**
- Create: `supabase/migrations/20261207000002_gastos.sql`
- Modify: `src/app/(app)/pedido/nuevo/actions.ts` (insert de `guardarPedido`), `src/app/(app)/hoy/actions.ts` (`cobrar`), `src/app/(app)/catalogo/actions.ts:47` (`guardarConfig`), `src/app/(app)/catalogo/page.tsx` (`NOMBRES_CONFIG` y formato en pesos)

**Interfaces:**
- Produces: tablas `gastos(id uuid pk, fecha date, lugar text, tipo text, monto int, foto_path text null, creado_en timestamptz)`, `gasto_articulos(id uuid pk, gasto_id uuid fk on delete cascade, descripcion text, cantidad numeric, precio int, excluido bool)`; columna `pedidos.cobrado_el date null`; fila `config('gasto_fijo_mensual','75000')`; bucket privado `tickets`.

- [ ] **Step 1: Escribir la migración**
  - `lugar` con check `in ('costco','ley','fruteria','gasolina','otro')`; `tipo` con check `in ('ingredientes','desechables','gasolina','otro')`; `monto >= 0`.
  - RLS activado con la misma política "con sesion" (`to authenticated using (true) with check (true)`) en las dos tablas; los grants ya los da la migración `20261207000001_permisos.sql` por defecto.
  - `alter table pedidos add column cobrado_el date;` y rellenar `update pedidos set cobrado_el = fecha where estado_pago = 'pagado' and plan_id is null and cobrado_el is null;`
  - `insert into storage.buckets (id, name, public) values ('tickets','tickets', false) on conflict do nothing;` y políticas en `storage.objects` para `authenticated` con `bucket_id = 'tickets'` (select, insert, delete).
- [ ] **Step 2: `cobrado_el` al cobrar** — `guardarPedido` pone `cobrado_el: hoyLocal(new Date())` cuando `estadoPago === 'pagado'`; `cobrar` lo pone en su update.
- [ ] **Step 3: Gasto fijo en Ajustes** — `guardarConfig` trata `gasto_fijo_mensual` como pesos (igual que `envio_*`); la página lo muestra como "Gas, luz y agua al mes ($)".
- [ ] **Step 4: Verificar en seco** — Run: `npx supabase db push --remote --dry-run` · Expected: lista solo `20261207000002_gastos.sql`. Pedir OK al usuario y aplicar con `--yes`.
- [ ] **Step 5: Commit** — `feat: tablas de gastos, cobrado_el y bucket de tickets`

### Task 2: Resumen de dinero (puro)

**Files:**
- Create: `src/lib/dominio/periodo.ts`, `src/lib/dominio/resumenDinero.ts`
- Test: `tests/dominio/periodo.test.ts`, `tests/dominio/resumenDinero.test.ts`

**Interfaces:**
- Consumes: `lunesDe`, `sumarDias` de `horario.ts`.
- Produces:
  - `type Periodo = 'dia' | 'semana' | 'mes'`
  - `rangoPeriodo(periodo: Periodo, fecha: string): { desde: string; hasta: string; dias: number }` (semana lunes–domingo; mes del 1 al último día)
  - `resumenDinero(d: { ventas: { venta: number; esPlan: boolean }[]; cobrados: number[]; gastos: { tipo: string; monto: number }[]; gastoFijoMensual: number; periodo: Periodo; dias: number }): { ventas: number; ventasPlan: number; cobrado: number; gastos: number; gastoFijo: number; ganancia: number; porTipo: { tipo: string; monto: number }[] }`
  - Gasto fijo: `mes` → el mensual completo; `dia`/`semana` → `Math.round(mensual * dias / 30)`. Aparece en `porTipo` como `gas_luz_agua`.

- [ ] **Step 1: Pruebas que fallan**

```ts
test('semana del domingo 13 de dic: lunes 7 a domingo 13', () => {
  expect(rangoPeriodo('semana', '2026-12-13')).toEqual({ desde: '2026-12-07', hasta: '2026-12-13', dias: 7 })
})
test('mes de febrero 2027 tiene 28 días', () => {
  expect(rangoPeriodo('mes', '2027-02-10')).toEqual({ desde: '2027-02-01', hasta: '2027-02-28', dias: 28 })
})
test('ganancia = ventas − gastos − fijo; la semana lleva 7/30 del fijo', () => {
  const r = resumenDinero({ ventas: [{ venta: 20000, esPlan: false }, { venta: 15000, esPlan: true }], cobrados: [20000, 75000], gastos: [{ tipo: 'ingredientes', monto: 12000 }], gastoFijoMensual: 75000, periodo: 'semana', dias: 7 })
  expect(r).toMatchObject({ ventas: 35000, ventasPlan: 15000, cobrado: 95000, gastos: 12000, gastoFijo: 17500, ganancia: 5500 })
  expect(r.porTipo).toEqual([{ tipo: 'ingredientes', monto: 12000 }, { tipo: 'gas_luz_agua', monto: 17500 }])
})
test('el mes usa el gasto fijo completo', () => {
  expect(resumenDinero({ ventas: [], cobrados: [], gastos: [], gastoFijoMensual: 75000, periodo: 'mes', dias: 31 }).gastoFijo).toBe(75000)
})
```

- [ ] **Step 2: Correr y ver que fallan** — Run: `npx vitest run tests/dominio/periodo.test.ts tests/dominio/resumenDinero.test.ts` · Expected: FAIL (no existen las funciones).
- [ ] **Step 3: Implementar** las dos funciones.
- [ ] **Step 4: Correr** — Expected: PASS; luego `npx vitest run` todo verde.
- [ ] **Step 5: Commit** — `feat: rango de periodo y resumen de dinero`

### Task 3: Lector de tickets (Gemini detrás de una interfaz)

**Files:**
- Create: `src/lib/tickets/ticket.ts` (tipos + `normalizarTicket` + `montoGasto` + `lugarDeTienda`), `src/lib/tickets/gemini.ts` (implementación), `src/lib/tickets/lector.ts` (elige implementación)
- Test: `tests/tickets/ticket.test.ts`
- Modify: `.env.example` (agregar `GEMINI_API_KEY=` y `GEMINI_MODEL=gemini-2.5-flash`)

**Interfaces:**
- Produces:
  - `interface ArticuloLeido { descripcion: string; cantidad: number; precio: number }` (precio = total de la línea en centavos)
  - `interface TicketLeido { tienda: string | null; fecha: string | null; total: number | null; articulos: ArticuloLeido[] }`
  - `type LectorTicket = (imagen: { base64: string; mime: string }) => Promise<TicketLeido>`
  - `normalizarTicket(crudo: unknown): TicketLeido` — acepta números o textos tipo `"$1,234.50"`; descarta artículos sin descripción o precio inválido; fecha solo si es `YYYY-MM-DD`; nunca lanza.
  - `montoGasto(total: number | null, articulos: (ArticuloLeido & { excluido: boolean })[]): number` — `(total ?? suma de todos) − suma de excluidos`, mínimo 0.
  - `lugarDeTienda(tienda: string | null): 'costco' | 'ley' | 'otro'` — por texto, sin distinguir mayúsculas.
  - `leerTicket: LectorTicket` exportado desde `lector.ts` (hoy apunta a Gemini).

- [ ] **Step 1: Pruebas que fallan**

```ts
test('convierte precios en texto con $ y comas a centavos', () => {
  const t = normalizarTicket({ tienda: 'COSTCO', fecha: '2026-12-07', total: '$1,234.50', articulos: [{ descripcion: 'Pechuga', cantidad: '2', precio: '$540.00' }] })
  expect(t).toEqual({ tienda: 'COSTCO', fecha: '2026-12-07', total: 123450, articulos: [{ descripcion: 'Pechuga', cantidad: 2, precio: 54000 }] })
})
test('basura del modelo da un ticket vacío sin lanzar', () => {
  expect(normalizarTicket('no es json')).toEqual({ tienda: null, fecha: null, total: null, articulos: [] })
  expect(normalizarTicket({ fecha: 'ayer', articulos: [{ precio: 'gratis' }] })).toEqual({ tienda: null, fecha: null, total: null, articulos: [] })
})
test('el monto resta lo excluido del total', () => {
  expect(montoGasto(100000, [{ descripcion: 'Shampoo', cantidad: 1, precio: 8000, excluido: true }, { descripcion: 'Pollo', cantidad: 1, precio: 92000, excluido: false }])).toBe(92000)
  expect(montoGasto(null, [{ descripcion: 'Pollo', cantidad: 1, precio: 92000, excluido: false }])).toBe(92000)
})
test('reconoce la tienda', () => {
  expect(lugarDeTienda('COSTCO WHOLESALE')).toBe('costco')
  expect(lugarDeTienda('Tiendas Ley Culiacán')).toBe('ley')
  expect(lugarDeTienda(null)).toBe('otro')
})
```

- [ ] **Step 2: Correr y ver que fallan** — Run: `npx vitest run tests/tickets` · Expected: FAIL.
- [ ] **Step 3: Implementar `ticket.ts`.**
- [ ] **Step 4: Implementar `gemini.ts`** — `POST https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent` con header `x-goog-api-key`, `contents` = instrucción en español + `inlineData` de la imagen, `generationConfig: { responseMimeType: 'application/json', responseSchema }` con los campos de `TicketLeido` (precios en pesos). Respuesta no 200 → lanza `Error('lectura')`. Texto → `JSON.parse` → `normalizarTicket`. Sin llave → lanza `Error('sin llave')`.
- [ ] **Step 5: Correr** `npx vitest run` — Expected: todo verde. **Commit** — `feat: lector de tickets con Gemini detrás de una interfaz`

### Task 4: Nuevo gasto con foto (iPhone) y lista de gastos

**Files:**
- Create: `src/app/(app)/gastos/page.tsx` (lista de los últimos 30 días con total y "Borrar"), `src/app/(app)/gastos/nuevo/page.tsx`, `src/app/(app)/gastos/nuevo/FormGasto.tsx`, `src/app/(app)/gastos/actions.ts`
- Modify: `src/app/(app)/layout.tsx` (pestaña "Gasto" → `/gastos/nuevo`, entre Entregas y Deudas), `src/app/(app)/mas/page.tsx` (enlaces "Gastos" y "Dinero")

**Interfaces:**
- Consumes: `leerTicket`, `normalizarTicket`, `montoGasto`, `lugarDeTienda` (Task 3); tablas de Task 1.
- Produces (server actions en `gastos/actions.ts`):
  - `leerTicketFoto(form: FormData): Promise<{ ok: true; fotoPath: string; ticket: TicketLeido } | { ok: false; error: string; fotoPath?: string }>` — campo `foto` (File, ≤4 MB, `image/*`); sube a `tickets/AAAA-MM/uuid.jpg`; si la lectura falla devuelve `ok:false` con la foto ya guardada y "No se pudo leer el ticket, captúralo a mano".
  - `guardarGasto(input: { fecha: string; lugar: Lugar; tipo: Tipo; monto: number; fotoPath: string | null; articulos: (ArticuloLeido & { excluido: boolean })[] }): Promise<{ ok: true } | { ok: false; error: string }>` — valida lugar, tipo, fecha y `monto > 0` en el servidor.
  - `borrarGasto(id: string): Promise<void>` — borra el gasto (cascada de artículos) y su foto del bucket.

- [ ] **Step 1: Formulario** — chips de Dónde y Tipo (Gasolina en Dónde preselecciona tipo gasolina), monto en pesos (`PATRON_PESOS`), fecha (hoy por defecto), botón grande "📷 Foto del ticket" (`<input type="file" accept="image/*" capture="environment">`).
- [ ] **Step 2: Reducir la foto en el navegador** — `createImageBitmap` + `canvas` a máximo 1600 px de lado, `toBlob('image/jpeg', 0.8)`; mientras lee, "Leyendo ticket…".
- [ ] **Step 3: Revisión** — al leer: llena monto con `montoGasto`, Dónde con `lugarDeTienda`, fecha si vino; muestra los artículos con un interruptor "No es del negocio" por renglón que recalcula el monto (el monto sigue editable a mano). Error de lectura: aviso y formulario a mano. Error de red al guardar: "No se pudo guardar, revisa tu internet" sin perder lo capturado.
- [ ] **Step 4: Verificar** — `npx tsc --noEmit`, `npx eslint src`, `npx vitest run` limpios; en el navegador: gasto a mano sin foto, y foto de un ticket real (lo trae el usuario) → revisión → guardar → aparece en `/gastos`; "Borrar" lo quita.
- [ ] **Step 5: Commit** — `feat: nuevo gasto con foto del ticket y lista de gastos`

### Task 5: Pantalla de Dinero

**Files:**
- Create: `src/app/(app)/dinero/page.tsx`
- Modify: `src/lib/pedidos/obtenerDia.ts` no se toca; la consulta vive en la página.

**Interfaces:**
- Consumes: `rangoPeriodo`, `resumenDinero` (Task 2), `saldo` de `deuda.ts`, `leerConfig`-style lectura de `gasto_fijo_mensual`.
- Datos por rango `[desde, hasta]`:
  - ventas: `pedidos` no cancelados con `fecha` en rango (`venta`, `plan_id`).
  - cobrados: `pedidos.venta` con `cobrado_el` en rango y `plan_id is null`; `planes.precio` con `pagado_el` en rango; `abonos.monto` con `fecha` en rango.
  - gastos: `gastos` con `fecha` en rango.
  - te deben: total de `saldo(...)` igual que `/deudas` (todas las fechas), con enlace a `/deudas`.

- [ ] **Step 1: Página** — `?periodo=dia|semana|mes&fecha=` con chips Día/Semana/Mes y flechas ← → (`sumarDias` por 1, 7 o al mes anterior/siguiente). Tarjetas grandes: Ventas (con "de plan $X"), Cobrado, Gastos (incluye gas/luz/agua), **Ganancia** (verde si ≥0, roja si <0), Te deben. Lista "Gastos por tipo" con nombres en español.
- [ ] **Step 2: Verificar** — tsc, eslint y vitest limpios; en el navegador con datos de prueba marcados PRUEBA (pedido $200, gasto $120 hoy): Día muestra ventas $200, gastos $120 + $25 de fijo, ganancia $55. Borrar los datos de prueba con OK del usuario.
- [ ] **Step 3: Commit** — `feat: pantalla de Dinero por día, semana y mes`

### Task 6: Publicar

- [ ] **Step 1:** El usuario crea su llave en `aistudio.google.com/apikey` y la pega en `.env.local` como `GEMINI_API_KEY=` (nunca en el chat).
- [ ] **Step 2:** Copiar `GEMINI_API_KEY` a Netlify con el script de variables (lee `.env.local`, no imprime) — solo esa variable.
- [ ] **Step 3:** Con OK del usuario: `git push origin main`; Netlify publica solo. Revisar que `/gastos/nuevo` y `/dinero` carguen en `delicious-and-fit-cln.netlify.app`.

## Decisiones de este plan (para revisar)

- **Emparejar artículos con ingredientes** (spec 9) queda para el Plan 3, que crea el catálogo de ingredientes. Aquí los artículos se guardan tal cual (`gasto_articulos`) para emparejarlos después sin volver a leer fotos.
- **Fiados en Dinero**: se muestra el total "Te deben" con enlace a la pantalla Deudas, que ya tiene el botón de abono, en lugar de duplicar la lista.
- **Separar el ingreso del plan en platillo y envío** (spec 5, envío semanal): se deja para después; Dinero muestra cuánto de las ventas es de plan.
- **Gasto fijo de la semana o el día**: mensual × días / 30.
