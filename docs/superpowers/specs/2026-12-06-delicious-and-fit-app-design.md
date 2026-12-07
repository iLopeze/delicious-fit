# Delicious and Fit — App de pedidos, cobros y costos

Fecha: 2026-12-06 · Estado: borrador para aprobar

## 1. Intención

Delicious and Fit es un negocio familiar de comida saludable en Culiacán. Cocinan en casa **un platillo distinto cada día**, de lunes a viernes, y lo entregan en el trabajo de cada cliente. Lo operan dos personas: **Alma** (cocina) y **el papá** (producción, empaque y administración). Entregas y compras las hacen entre los dos.

Hoy los pedidos llegan por **WhatsApp, llamada e Instagram** y se anotan en una libreta y en las notas del teléfono. Lo que más duele:

1. **Se pierden pedidos en el chat** y no hay una lista única del día.
2. **No saben cuánto ganan.** Venden unos $40,000 al mes, pero no conocen el costo por platillo ni el gasto real.
3. **Las recetas están en la cabeza de Alma.** Solo la proteína se mide; lo demás va "al ojo".

La app tiene que ser **limpia y muy rápida de capturar para Alma**, que maneja la tecnología a nivel básico. El papá aprende rápido y lleva la parte de números.

## 2. Metas, no metas y anti-metas

**Metas**
- Una sola lista de pedidos del día. Si no está en la app, no existe.
- Saber al instante cuántos platillos hay que hacer y de qué opción (por ejemplo, 12 de pollo y 7 de camarón).
- Saber quién pagó, cómo pagó y quién debe (fiados).
- Registrar gastos en segundos, desde el celular y en la tienda.
- Ver ventas, gastos y **ganancia real** por día, semana y mes.
- Con el tiempo, el **costo y la ganancia de cada platillo**.

**No metas (por ahora)**
- Página donde los clientes pidan solos (etapa futura).
- Cálculo automático de la ruta de reparto.
- Inventario o existencias de ingredientes.
- Facturación.
- Integración directa con WhatsApp, Instagram o Mercado Pago.

**Anti-metas (fracasaría aunque "funcione")**
- Que capturar un pedido tarde más que escribirlo en la libreta. Un pedido típico de un cliente conocido debe tomar **unos 10 segundos**.
- Que Alma tenga que llenar campos que no entiende o que casi nunca cambian.
- Que se pierdan datos si se apaga la computadora de la casa.

## 3. Restricciones

- **Usuarios:** solo 2 (Alma y el papá), cada uno con su usuario y contraseña. Sin roles distintos: los dos ven todo.
- **Dispositivos:** 2 iPhone y 1 computadora con 2 monitores grandes, siempre prendida y a la vista en la cocina.
- **Volumen:** 15 a 25 platillos diarios, de lunes a viernes.
- **Costo:** que quepa en planes gratuitos. Solo se pagaría el dominio (opcional, unos $200 a $400 MXN al año) y, más adelante, la lectura de tickets (unos $60 a $100 MXN al mes).
- **Idioma:** todo en español de México. Moneda MXN y hora de Culiacán (America/Mazatlan).

## 4. Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **A. Next.js + Supabase en Vercel** ✅ elegido | Diseño libre para que la captura sea tan simple como se necesite. Tiempo real para el tablero. SQL para sumar ventas, gastos y ganancias. Crecer a la página de clientes es natural. Cabe en planes gratis. | Es la opción que más trabajo lleva construir. |
| B. Glide o AppSheet sobre Google Sheets | Se arma rápido y los datos quedan en una hoja. | Diseño limitado, tiempo real lento, la página de clientes sería difícil y los planes de pago suben rápido. |
| C. Next.js + Firebase | Parecido a A. | Sumar y agrupar dinero por periodo es incómodo comparado con SQL. |
| D. Servidor en la compu de la casa | No depende de servicios externos. | Si se va la luz o el internet, la app cae también en los celulares durante el reparto. Hay que abrir la red de la casa y se arriesgan los datos. |

**Decisión del usuario: A**, con un ajuste: el hospedaje va en **Netlify** en lugar de Vercel. El plan gratis de Vercel (Hobby) es solo para uso personal no comercial, y esto es un negocio. Netlify permite uso comercial en su plan gratis y soporta Next.js. La app es web (TypeScript), se agrega a la pantalla de inicio del iPhone desde Safari y, en la computadora, queda abierta en el navegador a pantalla completa. Nota: el plan gratis de Supabase pausa proyectos sin uso por una semana, cosa que no aplica con uso diario.

## 5. El negocio en datos

**Menú**
- Repertorio fijo de **30 a 35 platillos** que rotan. Cada semana se publica un menú de lunes a viernes, uno por día.
- Algunos platillos tienen **opciones de proteína** (por ejemplo, "Ensalada Citrus: camarón o pollo") y **opciones de aderezo** a elegir.
- **Precio por platillo**: el normal es $155, pero algunos varían (por ejemplo, Tacos de Camarón $140, visto en un comprobante real). El precio vive en cada platillo.

**Colaciones y bebidas (extras)**
- Chips de plátano: $30
- Churros de amaranto: $25
- Bebida del día (jamaica o té de jazmín): $25; con estevia: $30

**Porción de proteína**
- El camarón cuesta igual que el pollo (precio único por platillo, por ahora).
- Porción base: **120 g**, incluida en el precio. Porciones mayores con cobro extra:

| Porción | Extra | Gramos usados para calcular |
|---|---|---|
| Normal | $0 | 120 g |
| 130–150 g | +$35 | 150 g |
| 160–180 g | +$45 | 180 g |
| 200–220 g | +$55 | 220 g |

- Para calcular cuánto pesar se usa el número alto de cada rango, para no quedarse corto. *(decisión mía)*

**Plan**
- **$150 por día**, con envío incluido: 3 días $450, 4 días $600, 5 días $750, 6 días $900 (**lunes a sábado**). Hoy hay 5 clientes fijos.
- Por eso el sábado también puede tener menú.
- Se paga por adelantado.
- Cada cliente de plan tiene una **proteína preferida** guardada, que se puede cambiar para un día concreto.
- *(Nota para el negocio: el volante dice "+ más envío", lo cual es incorrecto y conviene corregirlo.)*

**App actual**
- Hoy usan una app de punto de venta (parece Treinta) para el catálogo, el balance y las deudas. Les resulta mucho trabajo. **La app nueva la reemplaza por completo.**

**Envío (solo en pedidos sueltos)**
- Va por **distancia desde la casa**, a cualquier parte de Culiacán. Tarifas nuevas (ya con el aumento de $5 que decidió el negocio):

| Rango | Tarifa |
|---|---|
| Hasta 2.5 km | $15 |
| Hasta 5 km | $25 |
| Hasta 7.5 km | $35 |
| Hasta 10 km | $45 |
| Más de 10 km | $55 |

- **Lugares**: muchos clientes comen en el mismo sitio (una oficina, por ejemplo). Un lugar guarda nombre, dirección, ubicación y **rango de distancia**. Algunos lugares tienen **tarifa fija especial** (por ejemplo, $30 antes $25), que sustituye al rango.
- **Domicilio compartido**: cuando varios clientes sueltos reciben el mismo día en el **mismo lugar**, la tarifa del lugar **se divide entre ellos**. Ejemplo: $40 entre 4 = $10 cada uno. La app lo detecta sola por el lugar.
  - La división se **redondea hacia arriba al peso** (ejemplo: $45 / 4 = $11.25 → $12). *(decisión mía)*
  - Se **recalcula en vivo** cada vez que entra o se cancela un pedido de ese lugar. El tablero y el reparto muestran siempre el monto final de cada cliente. *(decisión mía)*
  - Si alguien ya pagó y después baja su parte, la diferencia no se devuelve: se registra como lo cobrado y se avisa en el pedido. *(decisión mía)*
  - Los clientes de plan no cuentan en la división, porque su envío ya va incluido. *(decisión mía)*
- **Semanal**: hoy registran un "servicio a domicilio semanal" ($125, compartido $50) solo para llevar control de qué parte del plan es envío. La app lo replica: en los reportes, el ingreso del plan se separa en **platillo** y **envío**, usando el envío semanal configurado (con el aumento: $130 y $55). El precio del plan no cambia por esto. *(decisión mía)*
- La agrupación del tablero sigue siendo por **colonia o zona**; la tarifa sale del lugar. *(decisión mía)*
- Todas las tarifas se editan en un solo lugar.

**Formas de pago**
- Efectivo, transferencia, **tarjeta vía Mercado Pago** y **fiado**.
- Con tarjeta se suma **3.5%** al total, que paga el cliente. Se guarda separado de la venta.

**Horarios**
- Los pedidos se hacen normalmente un día antes. Los del mismo día se aceptan **hasta las 11:30 am**.
- Cada cliente tiene una **hora de comida** (más o menos entre 12:30 y 3:00 pm) que determina el orden de entrega.

**Compras y gastos**
- Costco (mayoreo, semanal), Ley y fruterías locales (diario, según lo que falte). Costco y Ley dan ticket; las fruterías muchas veces no.
- Gastos del negocio: ingredientes, desechables, gasolina, y gas, luz y agua de la casa (compartidos con la familia). No pagan renta.
- La familia come de lo que se cocina.

## 6. Etapas

1. **Pedidos y clientes**: captura, clientes, plan, tablero por zona, vista de reparto, cobros, fiados y abonos.
2. **Gastos y dinero, con lectura de tickets por foto**: pantalla de ventas, gastos, ganancia y fiados. Ver sección 9.
3. **Recetas y costos**: catálogo de ingredientes con precio, recetas y ganancia por platillo. Los precios de ingredientes ya llegan actualizados desde los tickets.
4. *(Futuro, no diseñado)* Página donde los clientes pidan solos.

Las etapas 1 y 2 juntas forman la **primera versión utilizable**. La lectura de tickets va **desde el principio** (decisión del usuario).

## 7. Pantallas y comportamiento

Los bocetos aprobados están en `.superpowers/brainstorm/388-1796598613/content/`.

### 7.1 Captura de pedido (iPhone de Alma) — "todo en una pantalla" ✅

Todo en una sola pantalla, con botones para tocar (sin teclear salvo el nombre del cliente):

- **Cliente**: buscador por nombre. Al elegirlo se muestran su lugar, zona, envío y hora de comida guardados.
- **Hora de comida**: botones de 12:30 a 3:00 cada media hora, más "Otra". Viene precargada con la hora guardada del cliente y se puede cambiar solo para ese pedido.
- **Platillos**: contador con − y +. Empieza en 1.
- **Opción de proteína** (solo si el platillo del día la tiene): repartir la cantidad entre opciones, por ejemplo "Pollo ×1, Camarón ×1".
- **Porción**: por cada platillo, Normal 120 g (por defecto) · 150 g +$35 · 180 g +$45 · 220 g +$55.
- **Aderezo** (solo si el platillo del día lo tiene).
- **Extras**: botones de colaciones y bebidas, cada uno con su cantidad.
- **Pago**: Efectivo · Transferencia · Tarjeta · Fiado, más "¿ya pagó?" (pagado o paga al entregar).
- **Nota** opcional (por ejemplo "sin cebolla").
- **Total** calculado: platillos + extras + envío de la zona (+3.5% si es tarjeta).
- Botón **Guardar pedido**.

El pedido es **para el día hábil que se elija**. Por defecto es mañana; antes de las 11:30 se puede elegir hoy.

### 7.2 Cliente nuevo ✅

Desde el mismo buscador: si no existe, aparece **"＋ Nuevo cliente"**, se abre un formulario y, al guardar, regresa al pedido con el cliente ya puesto.

- **Obligatorios**: nombre, teléfono/WhatsApp, **lugar** y hora de comida.
- **Lugar**: se busca en una lista que crece sola (por ejemplo, "Oficina Coppel"). Si no existe, se crea con colonia, rango de distancia y, opcionalmente, dirección, referencia y enlace de ubicación. Con el lugar ya quedan colonia, envío y ubicación para todos los clientes de ese sitio.
- **Opcionales**: referencia personal (por ejemplo, "piso 2").
- Si el teléfono ya existe, se avisa: "este número ya es de …".

### 7.3 Pendientes (monitor de la cocina) — "lista por zona" ✅

Cambio del 7 de dic: se quitó el paso "empacado" para que nadie tenga que tocar nada en la cocina.

Siempre abierto y con actualización en tiempo real. Muestra **solo lo que falta entregar**: cuando un pedido se tacha en Entregas desaparece de aquí solo, y los kg y extras se recalculan.

- **Arriba**: fecha y platillo del día, cuenta regresiva al cierre, cuántos platillos faltan, proteína en kg a pesar y extras de lo que falta.
- **Abajo**: pedidos que faltan, **agrupados por zona** y ordenados por hora, con etiquetas **Plan** o **Fiado**.

### 7.4 Entregas (iPhone)

La lista del día por zona y hora, para ir tachando. Estados: *por entregar → entregado*.
- Un toque en la casilla lo marca **entregado** (y otro lo desmarca).
- Si es "cobrar al entregar", al tacharlo aparecen efectivo / transferencia / tarjeta (o "entregar sin cobrar").
- Tocar el resto de la fila abre ubicación, cobro y cancelar.
- **A las 4 pm** los pedidos pagados, de plan y fiados se marcan entregados solos; solo hay que tachar los de cobrar al entregar. Los días pasados también se cierran así.
- Arriba siguen el resumen del día (con lo cobrado) y el aviso de planes por renovar.

### 7.5 Plan semanal

- En la ficha del cliente se marca que está en plan, con el **periodo pagado** (semana) y cómo pagó.
- Cada día hábil del periodo, el cliente **aparece solo** en los pedidos del día, con 1 platillo, sin envío y ya pagado.
- Se puede **pausar un día** si el cliente avisa que no quiere ese día.
- La app avisa cuándo le toca **renovar**.

### 7.6 Dinero (otro monitor, para el papá) ✅

- Selector **Día / Semana / Mes**.
- Indicadores: **ventas, gastos, ganancia y "te deben"**.
- **Ganancia por platillo** (disponible cuando haya recetas).
- **Gastos por tipo**: ingredientes, desechables, gasolina, gas/luz/agua.
- **Fiados**: quién debe, cuánto y desde hace cuántos días. Botón **"Pagó"** para elegir cómo pagó y saldar.

### 7.7 Nuevo gasto (iPhone)

- **Dónde**: Costco · Ley · Frutería · Gasolina · Otro.
- **Monto** total.
- **Tipo**: ingredientes · desechables · gasolina · otro.
- Foto del ticket opcional, que se guarda solo como imagen en esta etapa.

### 7.8 Recetas (computadora)

- Catálogo de **ingredientes** con unidad y precio (por ejemplo, pechuga a $135/kg). El precio se cambia en un solo lugar.
- **Receta por platillo y por opción** (pollo o camarón):
  - **Por porción**: proteína (medida) y contenedor.
  - **Por tanda de N porciones**: todo lo que va "al ojo"; la app lo divide entre las porciones.
- Resultado: **costo y ganancia por platillo**, y su porcentaje.
- Se capturan poco a poco, conforme cada platillo toca en el menú.

### 7.9 Menú semanal (computadora)

El papá arma el menú de la semana eligiendo un platillo del repertorio para cada día. A partir de ahí se definen el platillo, las opciones y el precio de cada día.

### 7.10 Clientes y zonas (computadora)

- Lista de clientes para ver, corregir y completar, y para marcar plan semanal.
- Lista de **zonas con su tarifa** y de **colonias con su zona**.
- Antes del arranque, el papá captura aquí a los clientes que ya tienen.

## 8. Reglas de negocio

| Regla | Detalle |
|---|---|
| Cierre | 11:30 am, hora de Culiacán. Después de esa hora la app permite capturar para hoy con un aviso, porque no pueden darse el lujo de rechazar pedidos. *(decisión mía)* |
| Tarjeta | Venta + 3.5%. Se guardan aparte `venta` y `comision_tarjeta`. La comisión **no cuenta como venta**. El porcentaje es configurable en un solo lugar. |
| Envío | Lo cobra la zona del cliente en pedidos sueltos. Plan: $0. Cuenta como ingreso. |
| Estado de pago | Cada pedido queda en uno de tres estados: **pagado**, **cobrar al entregar** o **fiado**. La forma de pago (efectivo, transferencia o tarjeta) se registra **al momento de cobrar**, ya sea al capturar, al entregar o al saldar el fiado. La comisión de tarjeta se calcula en ese momento. *(decisión mía)* |
| Fiado | El pedido queda en "te deben" con su fecha. Se aceptan **abonos parciales**, cada uno con su fecha y forma de pago, como hacen hoy en su app actual; se muestra el total abonado y el restante por pagar. |
| Porción grande en plan | El extra de porción se cobra **aparte cada día**, aunque el cliente esté en plan. |
| Ventas contra cobrado | **Ventas** se cuentan el día de entrega del pedido. **Cobrado** se cuenta el día en que entra el dinero. Son dos números distintos en los reportes. *(decisión mía)* |
| Plan | $750 por 5 días = $150 de venta por cada día entregado. Lo cobrado cuenta el día del pago. Los extras que pida un cliente de plan se cobran aparte, como en un pedido suelto. *(decisión mía)* |
| Pedidos a futuro | Se puede capturar para cualquier día hábil que ya tenga menú publicado. *(decisión mía)* |
| Consumo propio | Se registra solo como **número de porciones** (informativo). No se suma como gasto, porque su costo ya está en las compras de ingredientes. *(decisión mía)* |
| Sin señal | La app requiere internet. Si no hay señal, avisa con claridad y no pierde lo capturado en pantalla. No hay modo sin conexión. *(decisión mía)* |
| Gas, luz y agua | Monto fijo mensual que define el papá (por ejemplo $750), prorrateado en los reportes. *(decisión mía)* |
| Cancelación | Un pedido se puede cancelar; no cuenta en ventas ni en el tablero. |
| Ganancia | Ventas (platillos + extras + envíos) − gastos registrados − gasto fijo prorrateado. |

## 9. Lectura de tickets con foto (primera versión)

- En *Nuevo gasto*, la foto se envía a un modelo de IA con visión para extraer tienda, fecha, total y artículos (descripción, cantidad, precio).
- **Proveedor: Google Gemini, plan gratuito** (decisión del usuario). La lectura va detrás de una interfaz propia para poder cambiar a Claude (`claude-opus-5-5`) sin tocar el resto de la app si Gemini lee mal. En el plan gratis, Google puede usar los datos enviados; se aceptó porque son tickets de súper.
- Se muestra para **revisión y confirmación**. Cada artículo se empareja con un ingrediente del catálogo; el emparejamiento se **recuerda** por texto de artículo y tienda.
- Los artículos que no son del negocio se marcan y se excluyen del gasto.
- Al confirmar se guardan el gasto y los **precios nuevos de los ingredientes**.
- Costo: $0 con el plan gratis de Gemini. Si se cambia a Claude, unos $0.03 a $0.05 USD por ticket. La cuenta la abren ellos. La llave de la API vive solo en el servidor.

## 10. Decisiones que tomé yo (para revisar)

- Captura después de las 11:30 permitida con aviso.
- Ventas contadas el día de entrega; lo cobrado, el día que entra el dinero.
- Tres estados de pago (pagado, cobrar al entregar, fiado); la forma de pago se registra al cobrar.
- Consumo propio solo como conteo de porciones, sin costo extra.
- Sin modo sin conexión.
- Pedidos a futuro permitidos para días con menú publicado.
- Gas, luz y agua como monto fijo mensual.
- Botones de hora de comida de 12:30 a 3:00 cada 30 minutos, más "Otra".
- Sin roles: Alma y el papá ven y pueden hacer todo.
- Envío compartido: redondeo hacia arriba al peso, recálculo en vivo, sin devoluciones si alguien ya pagó, y los clientes de plan no cuentan.
- Ingreso del plan separado en platillo y envío usando la tarifa semanal configurada.
- El tablero agrupa por colonia o zona; la tarifa sale del lugar.

## 11. Lo que queda al criterio de quien construye

- Estructura exacta de tablas y nombres de columnas (Postgres en Supabase), siempre que soporte lo de arriba.
- Librería de componentes y estilos, respetando los colores de la marca (verde #2e9b3e, rojo #d93a4a, naranja #f29b30) y botones grandes, aptos para el pulgar.
- Cómo se implementa el tiempo real (Supabase Realtime u otro).
- Dónde se guardan las fotos de tickets (Supabase Storage u otro).
- Cómo se marca el estado de cada pedido en el tablero de la computadora (con clic o solo desde el iPhone).
- PWA (ícono, pantalla completa en iPhone).
- Pruebas: como mínimo, el cálculo de totales (envío, extras, comisión de tarjeta), los días del plan y el resumen de ganancias.
