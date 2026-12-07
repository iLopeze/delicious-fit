# Plan 1 — Pedidos, clientes, planes y cobros

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** que Alma capture pedidos en segundos desde el iPhone, que la cocina vea el día en el monitor agrupado por zona, y que se controlen planes, cobros, fiados y abonos.

**Architecture:** Next.js (App Router, TypeScript) con server actions que leen y escriben en Supabase (Postgres + Auth + Realtime). Las reglas de dinero, envío, horario y planes viven como funciones puras en `src/lib/dominio/`, probadas con Vitest; las pantallas solo las llaman. El hospedaje es Netlify.

**Tech Stack:** Next.js 15, React, TypeScript, Tailwind CSS, `@supabase/supabase-js` + `@supabase/ssr`, Supabase CLI (migraciones), Vitest, Netlify.

**Spec:** `docs/superpowers/specs/2026-12-06-delicious-and-fit-app-design.md`

**Fuera de este plan:** gastos, lectura de tickets y pantalla de Dinero (Plan 2); recetas y costos (Plan 3).

## Global Constraints

- Todo el texto de la interfaz en español de México.
- Dinero guardado y calculado en **centavos enteros** (`15500` = $155.00). Se formatea como `$155` o `$186.30`.
- Zona horaria: `America/Mazatlan` (UTC−7, sin horario de verano). "Hoy" y el cierre se calculan en esa zona.
- Cierre de pedidos del día: **11:30**. Después se permite capturar con aviso.
- Comisión con tarjeta: **3.5%** sobre la venta, guardada aparte; no cuenta como venta.
- Porciones de proteína: 120 g base sin cargo; 150 g +$35; 180 g +$45; 220 g +$55. Para pesar se usa ese número de gramos.
- Tarifas de envío: hasta 2.5 km $15 · 5 km $25 · 7.5 km $35 · 10 km $45 · +10 km $55. Un lugar puede tener tarifa fija.
- Envío compartido: tarifa del lugar ÷ pedidos sueltos de ese lugar y día, redondeado **hacia arriba al peso**. Solo se recalcula en pedidos no pagados. Los de plan no cuentan.
- Plan: $150 por día con envío incluido; 3, 4, 5 o 6 días (6 = lunes a sábado).
- Estados de pago: `pagado`, `cobrar_al_entregar`, `fiado`. Formas de pago: `efectivo`, `transferencia`, `tarjeta`.
- Estados del pedido: `por_preparar`, `empacado`, `entregado`, `cancelado`.
- Colores de marca: verde `#2e9b3e`, rojo `#d93a4a`, naranja `#f29b30`. Botones grandes para el pulgar (mínimo 44 px de alto).
- Solo 2 usuarios (correo + contraseña en Supabase Auth), sin roles. Sin registro público.
- Las llaves secretas viven en `.env.local` (local) y en variables de Netlify; nunca en el repositorio.

## Review Focus

1. **Cancelar un pedido de un lugar compartido**: la parte de envío de los demás pedidos no pagados sube. → prueba en Task 2 y Task 7.
2. **Dos dispositivos abren el día a la vez**: los pedidos de plan no se duplican. → restricción única + prueba en Task 8.
3. **Captura después de las 11:30**: guarda y muestra aviso; no bloquea. → prueba en Task 2 y verificación en Task 7.
4. **Teléfono repetido al crear cliente**: avisa "Este número ya es de …" y no crea un duplicado. → Task 6.
5. **Sin señal al guardar**: el formulario conserva lo capturado y muestra "No se pudo guardar, revisa tu internet". → verificación manual en Task 7.

---

## Mapa de archivos

```
src/lib/dominio/dinero.ts        formato y cálculo del pedido
src/lib/dominio/envio.ts         tarifas y envío compartido
src/lib/dominio/horario.ts       hoy local, cierre, minutos al cierre
src/lib/dominio/plan.ts          fechas del plan
src/lib/dominio/cocina.ts        totales de proteína y agrupación por zona
src/lib/dominio/deuda.ts         saldo por cliente
src/lib/supabase/{server,client}.ts
supabase/migrations/0001_inicial.sql
supabase/seed.sql
src/app/login/page.tsx
src/app/(app)/layout.tsx         barra inferior: Nuevo · Hoy · Deudas · Más
src/app/(app)/pedido/nuevo/      captura (page, actions, componentes)
src/app/(app)/hoy/               lista por zona (iPhone / reparto)
src/app/(app)/tablero/           monitor de cocina
src/app/(app)/clientes/          clientes, lugares, planes
src/app/(app)/menu/              menú semanal
src/app/(app)/catalogo/          platillos, extras, tarifas, configuración
src/app/(app)/deudas/            fiados y abonos
tests/dominio/*.test.ts
```

---

### Task 0: Cuentas (lo hace el usuario)

- [ ] Crear un correo del negocio (Gmail) para abrir todas las cuentas.
- [ ] GitHub, Supabase (proyecto `delicious-fit`, región East US), Netlify (con GitHub).
- [ ] Crear los 2 usuarios en Supabase → Authentication → Add user.
- [ ] Pegar en `.env.local` (archivo que deja la Task 1): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

Las Tasks 1 a 3 no necesitan cuentas; se pueden empezar ya.

---

### Task 1: Proyecto base y cálculo del pedido

**Files:**
- Create: proyecto Next.js en la raíz de `deli/` (`create-next-app` con TypeScript, Tailwind, App Router, `src/`), `vitest.config.ts`, `.env.example`, `.gitignore` (incluye `.env.local`, `.superpowers/`)
- Create: `src/lib/dominio/dinero.ts`
- Test: `tests/dominio/dinero.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type Porcion = 120 | 150 | 180 | 220
  export const EXTRA_PORCION: Record<Porcion, number> // {120:0,150:3500,180:4500,220:5500}
  export type FormaPago = 'efectivo' | 'transferencia' | 'tarjeta'
  export interface LineaPlatillo { precio: number; cantidad: number; porcion: Porcion; proteina: string | null; aderezo: string | null }
  export interface LineaExtra { extraId: string; precio: number; cantidad: number }
  export interface CalculoPedido { platillos: number; porciones: number; extras: number; envio: number; venta: number; comisionTarjeta: number; total: number }
  export function calcularPedido(p: { lineas: LineaPlatillo[]; extras: LineaExtra[]; envio: number; enPlan: boolean; formaPago: FormaPago | null; comisionPct: number }): CalculoPedido
  export function comision(venta: number, pct: number): number // Math.round(venta * pct / 100)
  export function formatoPesos(centavos: number): string // 15500 → "$155", 18630 → "$186.30"
  ```

- [ ] **Step 1: Crear el proyecto**

Run: `npx create-next-app@latest . --ts --tailwind --app --src-dir --eslint --import-alias "@/*" --use-npm` y `npm i -D vitest`. Agregar `"test": "vitest run"` a `package.json`. `git init`.
Expected: `npm run dev` abre la página de inicio en `http://localhost:3000`.

- [ ] **Step 2: Escribir las pruebas que fallan**

```ts
const L = (o = {}) => ({ precio: 15500, cantidad: 1, porcion: 120 as const, proteina: 'Pollo', aderezo: null, ...o })
test('suelto con envío y transferencia', () => {
  const r = calcularPedido({ lineas: [L()], extras: [], envio: 2500, enPlan: false, formaPago: 'transferencia', comisionPct: 3.5 })
  expect(r).toMatchObject({ venta: 18000, comisionTarjeta: 0, total: 18000 })
})
test('tarjeta suma 3.5% aparte', () => {
  const r = calcularPedido({ lineas: [L()], extras: [], envio: 2500, enPlan: false, formaPago: 'tarjeta', comisionPct: 3.5 })
  expect(r).toMatchObject({ venta: 18000, comisionTarjeta: 630, total: 18630 })
})
test('ejemplo del boceto: 2 platillos + jamaica + envío $20', () => {
  const r = calcularPedido({ lineas: [L(), L({ proteina: 'Camarón' })], extras: [{ extraId: 'j', precio: 2500, cantidad: 1 }], envio: 2000, enPlan: false, formaPago: 'transferencia', comisionPct: 3.5 })
  expect(r.total).toBe(35500)
})
test('plan: platillo y envío incluidos, porción grande y extras se cobran', () => {
  const r = calcularPedido({ lineas: [L({ porcion: 180 })], extras: [{ extraId: 'c', precio: 3000, cantidad: 1 }], envio: 0, enPlan: true, formaPago: null, comisionPct: 3.5 })
  expect(r).toMatchObject({ platillos: 0, porciones: 4500, extras: 3000, venta: 7500 })
})
test('formato', () => { expect(formatoPesos(15500)).toBe('$155'); expect(formatoPesos(18630)).toBe('$186.30') })
```

- [ ] **Step 3: Correr y ver que fallan** — Run: `npm test` · Expected: FAIL, módulo no encontrado.
- [ ] **Step 4: Implementar `dinero.ts`** con las firmas de arriba. `venta = platillos + porciones + extras + envio`; `platillos = 0` si `enPlan`; `comisionTarjeta` solo si `formaPago === 'tarjeta'`.
- [ ] **Step 5: Correr** — Run: `npm test` · Expected: PASS.
- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat: proyecto base y cálculo del pedido"`

---

### Task 2: Envío y horario

**Files:**
- Create: `src/lib/dominio/envio.ts`, `src/lib/dominio/horario.ts`
- Test: `tests/dominio/envio.test.ts`, `tests/dominio/horario.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // envio.ts
  export type RangoEnvio = '2.5km' | '5km' | '7.5km' | '10km' | '+10km'
  export function tarifaLugar(lugar: { rango: RangoEnvio; tarifaFija: number | null }, tarifas: Record<RangoEnvio, number>): number
  export function envioCompartido(tarifa: number, pedidosSueltos: number): number // ceil al peso; n<=1 → tarifa
  // horario.ts
  export const TZ = 'America/Mazatlan'
  export function hoyLocal(ahora: Date): string // 'YYYY-MM-DD'
  export function despuesDelCierre(ahora: Date, cierre: string): boolean // cierre 'HH:MM'
  export function minutosAlCierre(ahora: Date, cierre: string): number // negativo si ya pasó
  ```

- [ ] **Step 1: Pruebas**

```ts
const T = { '2.5km': 1500, '5km': 2500, '7.5km': 3500, '10km': 4500, '+10km': 5500 }
test('tarifa por rango y fija', () => {
  expect(tarifaLugar({ rango: '10km', tarifaFija: null }, T)).toBe(4500)
  expect(tarifaLugar({ rango: '5km', tarifaFija: 3000 }, T)).toBe(3000)
})
test('compartido', () => {
  expect(envioCompartido(4000, 4)).toBe(1000)
  expect(envioCompartido(4500, 4)).toBe(1200)
  expect(envioCompartido(4500, 1)).toBe(4500)
  expect(envioCompartido(4500, 3)).toBe(1500) // al cancelar 1 de 4, sube de 1200 a 1500
})
test('cierre 11:30 en Culiacán', () => {
  expect(despuesDelCierre(new Date('2026-12-08T18:29:00Z'), '11:30')).toBe(false)
  expect(despuesDelCierre(new Date('2026-12-08T18:31:00Z'), '11:30')).toBe(true)
  expect(minutosAlCierre(new Date('2026-12-08T17:48:00Z'), '11:30')).toBe(42)
  expect(hoyLocal(new Date('2026-12-09T05:00:00Z'))).toBe('2026-12-08') // 22:00 local del día 8
})
```

- [ ] **Step 2: Correr** — `npm test` · FAIL.
- [ ] **Step 3: Implementar** con `Intl.DateTimeFormat('en-CA', { timeZone: TZ, ... })` para obtener fecha y hora locales; sin librerías nuevas.
- [ ] **Step 4: Correr** — `npm test` · PASS.
- [ ] **Step 5: Commit** — `git commit -am "feat: envío y horario"`

---

### Task 3: Plan y cocina

**Files:**
- Create: `src/lib/dominio/plan.ts`, `src/lib/dominio/cocina.ts`
- Test: `tests/dominio/plan.test.ts`, `tests/dominio/cocina.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // plan.ts
  export type DiasPlan = 3 | 4 | 5 | 6
  export const PRECIO_DIA_PLAN = 15000
  export function fechasPlan(inicio: string, dias: DiasPlan): string[] // días hábiles consecutivos; domingo nunca; sábado solo si dias === 6
  // cocina.ts
  export function totalesProteina(lineas: { proteina: string | null; porcion: Porcion; cantidad: number }[]): { proteina: string; platillos: number; gramos: number }[]
  export function agruparPorZona<T extends { zona: string; horaComida: string }>(pedidos: T[]): { zona: string; pedidos: T[] }[] // dentro de la zona por hora; zonas por su hora más temprana
  ```

- [ ] **Step 1: Pruebas**

```ts
test('fechas del plan', () => {
  expect(fechasPlan('2026-12-07', 5)).toEqual(['2026-12-07','2026-12-08','2026-12-09','2026-12-10','2026-12-11'])
  expect(fechasPlan('2026-12-07', 6).at(-1)).toBe('2026-12-12')
  expect(fechasPlan('2026-12-10', 3)).toEqual(['2026-12-10','2026-12-11','2026-12-14'])
})
test('proteína', () => {
  const r = totalesProteina([{ proteina: 'Pollo', porcion: 120, cantidad: 9 }, { proteina: 'Pollo', porcion: 150, cantidad: 2 }, { proteina: 'Pollo', porcion: 220, cantidad: 1 }])
  expect(r).toEqual([{ proteina: 'Pollo', platillos: 12, gramos: 1600 }])
})
test('agrupación', () => {
  const g = agruparPorZona([{ zona: 'Centro', horaComida: '13:30' }, { zona: 'Tres Ríos', horaComida: '12:30' }, { zona: 'Centro', horaComida: '13:00' }])
  expect(g.map(z => z.zona)).toEqual(['Tres Ríos', 'Centro'])
  expect(g[1].pedidos.map(p => p.horaComida)).toEqual(['13:00', '13:30'])
})
```

- [ ] **Step 2–4:** correr (FAIL), implementar, correr (PASS).
- [ ] **Step 5: Commit** — `git commit -am "feat: fechas de plan y totales de cocina"`

---

### Task 4: Base de datos, acceso e inicio de sesión

Requiere la Task 0.

**Files:**
- Create: `supabase/migrations/0001_inicial.sql`, `supabase/seed.sql`, `src/lib/supabase/server.ts`, `src/lib/supabase/client.ts`, `src/middleware.ts`, `src/app/login/page.tsx`, `src/app/(app)/layout.tsx`

**Interfaces:**
- Produces: tablas (todas con `id uuid default gen_random_uuid()` salvo donde se indica; dinero en `int` centavos):
  - `config(clave text pk, valor text)` — semilla: `comision_pct=3.5`, `cierre=11:30`, `envio_semanal=13000`, `envio_semanal_compartido=5500`
  - `tarifas_envio(rango text pk, precio int)` — semilla con los 5 rangos
  - `lugares(nombre, zona, direccion, ubicacion_url, rango text references tarifas_envio, tarifa_fija int null)`
  - `clientes(nombre, telefono text unique, lugar_id, hora_comida time, referencia, proteina_preferida text null)`
  - `platillos(nombre, precio int, proteinas text[] default '{}', aderezos text[] default '{}', activo bool)`
  - `extras(nombre, precio int, activo bool)` — semilla: Chips de plátano 3000, Churros de amaranto 2500, Bebida del día 2500, Bebida con estevia 3000
  - `menu(fecha date pk, platillo_id)`
  - `planes(cliente_id, dias int check (dias in (3,4,5,6)), precio int, pagado_el date, forma_pago text)`
  - `plan_dias(plan_id, fecha date, pausado bool default false, primary key (plan_id, fecha))`
  - `pedidos(fecha date, cliente_id, lugar_id, plan_id null, hora_comida time, estado text, estado_pago text, forma_pago text null, envio int, venta int, comision_tarjeta int, nota text, creado_en timestamptz default now(), unique (plan_id, fecha))`
  - `pedido_lineas(pedido_id on delete cascade, proteina text null, aderezo text null, porcion int, cantidad int, precio int)`
  - `pedido_extras(pedido_id on delete cascade, extra_id, cantidad int, precio int)`
  - `abonos(cliente_id, fecha date, monto int, forma_pago text, comision_tarjeta int)`
  - RLS activado en todas, con una política `authenticated` de acceso total. `pedidos` agregada a la publicación `supabase_realtime`.
  - `createClient()` en `server.ts` (cookies vía `@supabase/ssr`) y en `client.ts` (navegador).

- [ ] **Step 1:** escribir la migración y la semilla; `npx supabase link` y `npx supabase db push`. · Expected: las tablas aparecen en el panel de Supabase.
- [ ] **Step 2:** el middleware redirige a `/login` sin sesión; el login usa `signInWithPassword`; el layout muestra la barra inferior (Nuevo · Hoy · Deudas · Más).
- [ ] **Step 3: Verificar** — `npm run dev`: sin sesión, `/hoy` lleva a `/login`; con uno de los 2 usuarios entra; con contraseña mala dice "Correo o contraseña incorrectos".
- [ ] **Step 4: Commit** — `git commit -am "feat: base de datos y acceso"`

---

### Task 5: Catálogo y menú semanal

**Files:**
- Create: `src/app/(app)/catalogo/page.tsx` + `actions.ts`, `src/app/(app)/menu/page.tsx` + `actions.ts`

**Interfaces:**
- Consumes: tablas `platillos`, `extras`, `tarifas_envio`, `config`, `menu`.
- Produces: `obtenerMenuDelDia(fecha: string): Promise<{ platillo: Platillo } | null>` en `src/app/(app)/menu/actions.ts`.

- [ ] **Step 1:** catálogo: listas editables de platillos (nombre, precio, proteínas, aderezos, activo), extras, tarifas de envío, comisión, hora de cierre y envío semanal.
- [ ] **Step 2:** menú: una semana a la vista (lunes a sábado) con flechas para cambiar de semana; cada día tiene un selector de platillo activo.
- [ ] **Step 3: Verificar** — capturar "Ensalada Citrus" ($155, proteínas Pollo y Camarón) y asignarla al martes 8; recargar y sigue ahí.
- [ ] **Step 4: Commit**

---

### Task 6: Lugares y clientes

**Files:**
- Create: `src/app/(app)/clientes/page.tsx`, `src/app/(app)/clientes/actions.ts`, `src/components/BuscadorCliente.tsx`, `src/components/NuevoCliente.tsx`
- Test: `tests/dominio/telefono.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function normalizarTelefono(t: string): string // solo dígitos, últimos 10
  export async function buscarClientes(q: string): Promise<ClienteResumen[]> // por nombre o teléfono, máximo 8
  export async function crearCliente(d: NuevoClienteInput): Promise<{ ok: true; cliente: ClienteResumen } | { ok: false; error: string }>
  export interface ClienteResumen { id: string; nombre: string; lugar: { id: string; nombre: string; zona: string }; envio: number; horaComida: string; proteinaPreferida: string | null }
  ```
  `BuscadorCliente` y `NuevoCliente` se usan en la captura (Task 7).

- [ ] **Step 1: Pruebas** — `normalizarTelefono('667 123 4567') === '6671234567'`, `normalizarTelefono('+52 1 667-123-4567') === '6671234567'`.
- [ ] **Step 2:** implementar. `crearCliente` normaliza el teléfono; si ya existe responde `{ ok: false, error: 'Este número ya es de Laura Méndez' }`. Obligatorios: nombre, teléfono, lugar y hora. El lugar se busca o se crea en el mismo formulario (nombre, zona, rango y, opcionalmente, tarifa fija, dirección y enlace).
- [ ] **Step 3: Verificar** — crear a Laura; intentar crear otro cliente con el mismo número muestra el aviso y no lo crea.
- [ ] **Step 4: Commit**

---

### Task 7: Captura de pedido

**Files:**
- Create: `src/app/(app)/pedido/nuevo/page.tsx`, `src/app/(app)/pedido/nuevo/actions.ts`, `src/app/(app)/pedido/nuevo/FormPedido.tsx`, `src/lib/pedidos/recalcularEnvio.ts`
- Test: `tests/pedidos/recalcularEnvio.test.ts`

**Interfaces:**
- Consumes: `calcularPedido`, `tarifaLugar`, `envioCompartido`, `despuesDelCierre`, `hoyLocal`, `BuscadorCliente`, `obtenerMenuDelDia`.
- Produces:
  ```ts
  export async function guardarPedido(input: PedidoInput): Promise<{ ok: true; id: string; aviso?: string } | { ok: false; error: string }>
  export async function cancelarPedido(id: string): Promise<void>
  // recalcularEnvio.ts — pura, la usan guardar y cancelar
  export function repartirEnvio(tarifa: number, pedidos: { id: string; pagado: boolean; envioActual: number }[]): { id: string; envio: number }[] // solo devuelve no pagados
  ```

- [ ] **Step 1: Prueba de `repartirEnvio`** — con tarifa 4500 y 4 pedidos (uno pagado con 1200) devuelve 3 pedidos con 1200; con 3 pedidos tras cancelar uno, los no pagados quedan en 1500 y el pagado no se toca.
- [ ] **Step 2:** implementar `repartirEnvio`.
- [ ] **Step 3:** formulario de una pantalla, igual al boceto aprobado (`.superpowers/brainstorm/388-1796598613/content/captura-alma-v2.html`): fecha (por defecto mañana; hoy si es antes del cierre), cliente, hora (12:30–3:00 cada 30 min + Otra), contador de platillos, proteína por platillo, porción (Normal · 150 +$35 · 180 +$45 · 220 +$55), aderezo, extras, estado de pago (Pagado · Al entregar · Fiado) y forma (si está pagado), nota, total en vivo y botón Guardar.
- [ ] **Step 4:** `guardarPedido` recalcula precios en el servidor con los valores de la base (no confía en el total del navegador), guarda pedido, líneas y extras, y aplica `repartirEnvio` a los pedidos sueltos del lugar ese día. Si `despuesDelCierre` y la fecha es hoy, responde con `aviso: 'Pedido después del cierre (11:30)'`.
- [ ] **Step 5: Verificar** — capturar el ejemplo del boceto da $355. Dos pedidos sueltos al mismo lugar de $45 dejan cada uno en $23; cancelar uno deja al otro en $45. A las 11:40 se guarda y aparece el aviso. Con el internet del teléfono apagado, Guardar muestra "No se pudo guardar, revisa tu internet" y el formulario conserva lo capturado.
- [ ] **Step 6: Commit**

---

### Task 8: Planes

**Files:**
- Create: `src/app/(app)/clientes/[id]/page.tsx`, `src/app/(app)/clientes/[id]/actions.ts`, `src/lib/pedidos/pedidosDePlan.ts`

**Interfaces:**
- Consumes: `fechasPlan`, `PRECIO_DIA_PLAN`, `calcularPedido`.
- Produces:
  ```ts
  export async function registrarPlan(clienteId: string, dias: DiasPlan, inicio: string, formaPago: FormaPago): Promise<void> // crea planes + plan_dias
  export async function pausarDia(planId: string, fecha: string, pausado: boolean): Promise<void> // si ya hay pedido de plan ese día, lo cancela o lo restaura
  export async function asegurarPedidosDePlan(fecha: string): Promise<number> // inserta los que faltan con upsert por (plan_id, fecha), ignore duplicates; devuelve cuántos creó
  export function planesPorRenovar(planes: { clienteId: string; ultimaFecha: string }[], hoy: string): string[] // última fecha ≤ hoy + 1 día hábil
  ```

- [ ] **Step 1: Prueba** — `planesPorRenovar([{ clienteId: 'a', ultimaFecha: '2026-12-11' }], '2026-12-10')` → `['a']`; con hoy `'2026-12-08'` → `[]`.
- [ ] **Step 2:** implementar. Los pedidos de plan se crean con `estado_pago='pagado'`, `envio=0`, 1 platillo con la proteína preferida (o la primera del menú) y porción 120.
- [ ] **Step 3: Verificar** — registrar un plan de 5 días desde el lunes 7; abrir `/hoy` del 8 en dos pestañas a la vez deja **un solo** pedido de ese cliente. Pausar el día 9 hace que no aparezca. En la ficha del cliente se puede cambiar la proteína de un día concreto.
- [ ] **Step 4: Commit**

---

### Task 9: Hoy y tablero de cocina

**Files:**
- Create: `src/app/(app)/hoy/page.tsx`, `src/app/(app)/tablero/page.tsx`, `src/components/ListaPorZona.tsx`, `src/components/ResumenDia.tsx`, `src/lib/pedidos/obtenerDia.ts`, `src/lib/pedidos/useTiempoReal.ts`

**Interfaces:**
- Consumes: `asegurarPedidosDePlan`, `agruparPorZona`, `totalesProteina`, `minutosAlCierre`.
- Produces:
  ```ts
  export async function obtenerDia(fecha: string): Promise<{ menu: Platillo | null; pedidos: PedidoDia[]; resumen: { platillos: number; dePlan: number; sueltos: number; proteinas: ReturnType<typeof totalesProteina>; extras: { nombre: string; cantidad: number }[]; cobrado: number; pendiente: number; fiado: number } }>
  export interface PedidoDia { id: string; cliente: string; zona: string; lugar: string; horaComida: string; cantidad: number; detalle: string; estado: EstadoPedido; estadoPago: EstadoPago; esPlan: boolean; total: number; ubicacionUrl: string | null }
  export function useTiempoReal(fecha: string, alCambiar: () => void): void // suscripción a cambios de `pedidos`
  ```

- [ ] **Step 1:** `ResumenDia`: platillo del día, cuenta regresiva al cierre, total (plan + sueltos), proteínas con kg, extras, y cobrado/pendiente/fiado. `ListaPorZona` sigue el boceto aprobado `tablero.html` (opción B): hora en rojo, etiquetas Plan y Fiado, y estado.
- [ ] **Step 2:** `/tablero` es a pantalla completa con letra grande y sin barra inferior; `/hoy` es la misma información para el iPhone.
- [ ] **Step 3: Verificar** — con el tablero abierto en la compu, guardar un pedido desde otro dispositivo hace que aparezca en menos de 3 segundos sin recargar.
- [ ] **Step 4: Commit**

---

### Task 10: Reparto y cobro

**Files:**
- Modify: `src/components/ListaPorZona.tsx`
- Create: `src/app/(app)/hoy/actions.ts`

**Interfaces:**
- Produces:
  ```ts
  export async function cambiarEstado(id: string, estado: 'por_preparar' | 'empacado' | 'entregado'): Promise<void>
  export async function cobrar(id: string, formaPago: FormaPago): Promise<void> // pasa a 'pagado' y guarda la comisión si es tarjeta
  ```

- [ ] **Step 1:** en `/hoy`, tocar un pedido abre acciones: Empacado · Entregado · Cobrar (si está "al entregar") con efectivo, transferencia o tarjeta (muestra el total con 3.5%) · Abrir ubicación (`ubicacionUrl` en una pestaña nueva).
- [ ] **Step 2: Verificar** — cobrar con tarjeta un pedido de $180 muestra $186.30 y el resumen sube lo cobrado en $180.
- [ ] **Step 3: Commit**

---

### Task 11: Deudas y abonos

**Files:**
- Create: `src/lib/dominio/deuda.ts`, `src/app/(app)/deudas/page.tsx`, `src/app/(app)/deudas/actions.ts`
- Test: `tests/dominio/deuda.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function saldo(cargos: { monto: number; fecha: string }[], abonos: { monto: number }[], hoy: string): { debe: number; abonado: number; restante: number; diasAtraso: number } // días desde el cargo más viejo no cubierto
  export async function registrarAbono(clienteId: string, monto: number, formaPago: FormaPago): Promise<void>
  ```

- [ ] **Step 1: Prueba** — cargos 19500 (4 dic) y 15500 (8 dic), abono 19500, hoy 10 dic → `{ debe: 35000, abonado: 19500, restante: 15500, diasAtraso: 2 }`.
- [ ] **Step 2:** implementar. La lista muestra cliente, restante y días; ordena por días de atraso. "Abonar" pide monto (por defecto el restante) y forma de pago.
- [ ] **Step 3: Commit**

---

### Task 12: App en el iPhone y publicación

**Files:**
- Create: `src/app/manifest.ts`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`, `netlify.toml`

- [ ] **Step 1:** el manifiesto usa el nombre "Delicious&Fit", `display: 'standalone'` y color `#2e9b3e`. Los íconos salen del logo.
- [ ] **Step 2:** conectar el repositorio de GitHub a Netlify; cargar las variables de Supabase; publicar.
- [ ] **Step 3: Verificar** — en el iPhone: Safari → Compartir → Agregar a pantalla de inicio abre la app sin barra de Safari. Iniciar sesión y capturar un pedido funciona con datos móviles.
- [ ] **Step 4: Commit**
