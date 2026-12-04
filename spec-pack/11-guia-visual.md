---
name: Caja Trujillo — Sistema de Originación de Créditos
version: 2.0.0
description: Sistema de diseño para la plataforma interna de evaluación y asignación de créditos de Caja Trujillo. Minimalismo nítido estilo Vercel, tipografía Geist y el rojo institucional reservado para la acción. Optimizado para formularios largos, carga documental, procesamiento de datos y paneles de cartera.
colors:
  # Marca / acción
  primary: "#E30613"
  primary-hover: "#C70511"
  primary-active: "#A8040E"
  primary-subtle: "#FDECEE"
  primary-subtle-text: "#A8040E"
  primary-foreground: "#FFFFFF"
  # Neutros
  ink: "#0A0A0A"
  ink-secondary: "#525252"
  ink-tertiary: "#737373"      # antes #8F8F8F (3.2:1, no cumplía AA)
  ink-disabled: "#A3A3A3"      # solo para texto deshabilitado, nunca para información
  surface: "#FFFFFF"
  canvas: "#FAFAFA"
  surface-muted: "#F4F4F5"
  surface-readonly: "#F9F9FA"
  border: "#EBEBEB"
  border-strong: "#D4D4D4"
  border-input: "#D4D4D4"      # inputs necesitan más contraste que tarjetas
  overlay: "rgba(10,10,10,0.40)"
  # Semánticos (texto = versión oscura, fondo = subtle)
  success: "#15803D"
  success-solid: "#16A34A"
  success-subtle: "#EAF7EE"
  danger: "#B91C1C"            # separado del rojo de marca (#DC2626 y #E30613 eran indistinguibles: 1.01:1)
  danger-solid: "#B91C1C"
  danger-subtle: "#FDECEC"
  warning: "#B45309"
  warning-solid: "#F59E0B"     # solo para íconos/bordes, nunca texto (2.1:1)
  warning-subtle: "#FEF6E7"
  info: "#1D4ED8"
  info-subtle: "#EAF1FD"
  review: "#6D28D9"
  review-subtle: "#F3EEFE"
  disbursed: "#0E7490"
  disbursed-subtle: "#E6F6F8"
  # Visualización de datos (independiente del rojo de acción)
  chart-cat-1: "#0A0A0A"
  chart-cat-2: "#E30613"
  chart-cat-3: "#737373"
  chart-cat-4: "#F97380"
  chart-cat-5: "#D4D4D4"
  chart-seq-1: "#FDECEE"
  chart-seq-2: "#F9B4BB"
  chart-seq-3: "#F06470"
  chart-seq-4: "#E30613"
  chart-seq-5: "#8C0410"
  chart-positive: "#16A34A"
  chart-negative: "#B91C1C"
  chart-grid: "#EBEBEB"
  chart-axis: "#737373"
  # Calificación SBS del cliente
  sbs-normal: "#15803D"
  sbs-cpp: "#B45309"
  sbs-deficiente: "#C2410C"
  sbs-dudoso: "#B91C1C"
  sbs-perdida: "#0A0A0A"
typography:
  display:
    fontFamily: Geist
    fontSize: 2.5rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.04em
  h1:
    fontFamily: Geist
    fontSize: 1.75rem
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.03em
  h2:
    fontFamily: Geist
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.02em
  h3:
    fontFamily: Geist
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: -0.01em
  section-label:
    fontFamily: Geist
    fontSize: 0.6875rem
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.04em
    textTransform: uppercase
  metric-lg:
    fontFamily: Geist
    fontSize: 2rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.04em
    fontFeature: "tnum"
  metric-md:
    fontFamily: Geist
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.03em
    fontFeature: "tnum"
  body-md:
    fontFamily: Geist
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Geist
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Geist
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: -0.01em
  label-sm:
    fontFamily: Geist
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1.25
  caption:
    fontFamily: Geist
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.4
  numeric:
    fontFamily: Geist
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  mono:
    fontFamily: Geist Mono
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.5
rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  4xl: 64px
elevation:
  none: "none"
  card: "0 1px 2px rgba(0,0,0,0.04)"
  raised: "0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.05)"
  popover: "0 0 0 1px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.08)"
  modal: "0 0 0 1px rgba(0,0,0,0.06), 0 24px 48px rgba(0,0,0,0.16)"
  focus-ring: "0 0 0 3px rgba(227,6,19,0.20)"
  focus-ring-danger: "0 0 0 3px rgba(185,28,28,0.20)"
motion:
  duration-fast: 120ms
  duration-base: 180ms
  duration-slow: 280ms
  easing-standard: "cubic-bezier(0.2, 0, 0, 1)"
  easing-exit: "cubic-bezier(0.4, 0, 1, 1)"
  reduced-motion: "respetar prefers-reduced-motion: sin desplazamientos, solo opacidad"
z-index:
  base: 0
  sticky: 10
  sidebar: 20
  topbar: 30
  dropdown: 40
  drawer: 50
  modal: 60
  toast: 70
  tooltip: 80
breakpoints:
  sm: 640px     # celular del asesor en campo
  md: 768px     # tablet vertical
  lg: 1024px    # tablet horizontal / laptop pequeña
  xl: 1280px
  2xl: 1536px
density:
  comfortable:
    table-row: 52px
    control: 36px
  compact:
    table-row: 40px
    control: 32px
  touch:
    table-row: 56px
    control: 44px
layout:
  sidebar-width: 248px
  sidebar-collapsed: 64px
  topbar-height: 56px
  content-max-width: 1440px
  form-max-width: 880px
  grid-columns: 12
  grid-gutter: 16px
  drawer-width: 480px
  summary-rail-width: 320px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 36px
    padding: "0 14px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
  button-primary-disabled:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink-disabled}"
  button-primary-loading:
    content: "spinner 16px + texto en gerundio (Guardando…)"
    width: "se mantiene el ancho original"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border-strong}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 36px
    padding: "0 14px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-muted}"
  button-destructive:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    borderColor: "{colors.border-strong}"
    rounded: "{rounded.md}"
    height: 36px
  button-destructive-confirm:
    backgroundColor: "{colors.danger-solid}"
    textColor: "#FFFFFF"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.md}"
    height: 32px
  icon-button:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    size: 36px
    hitArea: 44px
  sidebar-item:
    backgroundColor: "transparent"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 36px
    padding: "0 10px"
    iconSize: 18px
  sidebar-item-hover:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
  sidebar-item-active:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink}"
    indicator: "barra 3px {colors.primary} a la izquierda; ícono en {colors.primary}"
  card:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
    shadow: "{elevation.card}"
  card-kpi:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg} {spacing.xl}"
    minHeight: 120px
  field-label:
    textColor: "{colors.ink}"
    typography: "{typography.label-sm}"
    requiredMark: "* en {colors.danger}"
    gap: 6px
  field-helper:
    textColor: "{colors.ink-tertiary}"
    typography: "{typography.caption}"
  field-error:
    textColor: "{colors.danger}"
    typography: "{typography.caption}"
    icon: "circle-alert 14px"
  input:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border-input}"
    textColor: "{colors.ink}"
    placeholderColor: "{colors.ink-tertiary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: 36px
    padding: "0 12px"
  input-hover:
    borderColor: "#A3A3A3"
  input-focus:
    borderColor: "{colors.primary}"
    shadow: "{elevation.focus-ring}"
  input-error:
    borderColor: "{colors.danger}"
    shadow: "{elevation.focus-ring-danger}"
  input-readonly:
    backgroundColor: "{colors.surface-readonly}"
    borderColor: "{colors.border}"
    textColor: "{colors.ink}"
  input-disabled:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink-disabled}"
  input-currency:
    prefix: "S/ o US$ en {colors.ink-tertiary}"
    textAlign: right
    typography: "{typography.numeric}"
  select:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border-input}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: 36px
  stepper:
    stepSize: 24px
    complete: "círculo {colors.ink} con check blanco"
    current: "círculo borde 2px {colors.primary}, número {colors.primary}"
    upcoming: "círculo borde {colors.border-strong}, número {colors.ink-tertiary}"
    error: "círculo {colors.danger-subtle}, ícono alerta {colors.danger}"
    connector: "1px {colors.border}; completado {colors.ink}"
  dropzone:
    backgroundColor: "{colors.canvas}"
    border: "1px dashed {colors.border-strong}"
    rounded: "{rounded.lg}"
    minHeight: 140px
  dropzone-dragover:
    backgroundColor: "{colors.primary-subtle}"
    border: "1px dashed {colors.primary}"
  file-item:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    height: 56px
  badge:
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    height: 22px
    padding: "0 8px"
    dot: 6px
  badge-new:
    backgroundColor: "{colors.primary-subtle}"
    textColor: "{colors.primary-subtle-text}"
  toggle-on:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.full}"
  toggle-off:
    backgroundColor: "{colors.border-strong}"
    rounded: "{rounded.full}"
  progress:
    trackColor: "{colors.surface-muted}"
    fillColor: "{colors.ink}"
    height: 6px
    rounded: "{rounded.full}"
  table-header:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-tertiary}"
    typography: "{typography.label-sm}"
    borderColor: "{colors.border}"
    height: 40px
    sticky: true
  table-row:
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    height: 52px
    borderColor: "{colors.border}"
  table-row-hover:
    backgroundColor: "{colors.canvas}"
  table-row-selected:
    backgroundColor: "{colors.primary-subtle}"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    typography: "{typography.caption}"
    maxWidth: 280px
  chart-tooltip:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    shadow: "{elevation.popover}"
  toast:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
    shadow: "{elevation.popover}"
    width: 360px
    position: "abajo a la derecha"
  alert-banner:
    rounded: "{rounded.md}"
    padding: "{spacing.md} {spacing.lg}"
    border: "1px del color semántico al 30%"
  modal:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    shadow: "{elevation.modal}"
    width-sm: 420px
    width-md: 560px
    width-lg: 800px
  drawer:
    backgroundColor: "{colors.surface}"
    width: "{layout.drawer-width}"
    shadow: "{elevation.modal}"
  skeleton:
    backgroundColor: "{colors.surface-muted}"
    rounded: "{rounded.sm}"
    animation: "pulso de opacidad 1.4s"
---

> **11 · Guía visual del equipo, v2.0.0** (recibida el 2026-12-03, copia literal; reemplaza a la v1 del mismo día). Manda en el **estilo**. El flujo y el contenido de cada pantalla salen del lienzo "Planify · Prototipo actualizado". Cuando la guía choca con una regla del Spec Pack (por ejemplo, "cálculos en vivo" o "OCR"), manda el Spec Pack: `09` §Estilo dice cómo se aplica en Planify (`PLN-PA-073`).

## Overview

Plataforma interna donde los asesores de negocio de Caja Trujillo registran solicitudes de crédito, cargan documentos del cliente, ejecutan evaluaciones y siguen el estado de su cartera. Los supervisores, analistas de riesgo y comités revisan y aprueban.

La interfaz sigue el minimalismo técnico estilo Vercel: superficies blancas, bordes de 1px, sombras casi imperceptibles y Geist con tracking negativo en titulares. Sobre esa base neutra, **el rojo Caja Trujillo significa "acción"**: botones principales, foco, toggles y el elemento que el usuario debe atender. No significa error ni "rechazado".

Principios, en orden de prioridad cuando entran en conflicto:

1. **Exactitud antes que estética.** Un monto, un DNI o una tasa mal leídos tienen costo real. Números tabulares, alineados a la derecha y con formato peruano siempre.
2. **El asesor nunca pierde trabajo.** Autoguardado, borradores, recuperación de sesión y advertencias antes de salir.
3. **El estado siempre es visible.** Cada solicitud, archivo y proceso muestra en qué etapa está, quién la tiene y qué falta.
4. **Las acciones irreversibles se sienten distintas.** Aprobar, rechazar, desembolsar y anular piden confirmación explícita y quedan auditadas.
5. **Densidad con jerarquía.** Mucha información por pantalla, pero un solo foco visual por vista.

## Usuarios y contextos

| Rol | Tareas principales | Dispositivo típico | Implicación de diseño |
|---|---|---|---|
| Asesor de negocio | Registrar solicitud, cargar documentos, visitar al cliente | Laptop en agencia, tablet o celular en campo | Formularios responsive, densidad `touch` en móvil, uso de la cámara para documentos, tolerancia a mala conexión |
| Jefe de agencia / supervisor | Revisar cartera, dar visto bueno, reasignar | Laptop | Tablas densas, filtros guardados, acciones masivas |
| Analista de riesgos | Evaluar capacidad de pago, revisar alertas | Monitor grande | Vista dividida (documento + datos), comparación lado a lado |
| Comité de créditos | Aprobar montos altos | Laptop / proyector | Vista resumen de una página, modo presentación |

## Colors

### Regla del rojo

- **Sí va en rojo de marca:** un botón primario por vista, foco de teclado, toggles encendidos, indicador del ítem activo del sidebar, paso actual del stepper, zona de arrastre activa, badge "Nuevo".
- **No va en rojo de marca:** errores, estado "Rechazado", variaciones negativas, texto de cuerpo, decoración, fondos de tarjetas KPI.
- **Errores y negativos usan `danger` (#B91C1C)**, que es más oscuro y siempre va acompañado de ícono (círculo de alerta, ▼ o ✕). La versión anterior usaba #DC2626 para danger, con un contraste de 1.01:1 respecto al rojo de marca: en la práctica eran el mismo color.

### Neutros

- **Ink (#0A0A0A):** titulares, cifras y datos ingresados.
- **Ink secondary (#525252):** cuerpo, descripciones, sidebar en reposo.
- **Ink tertiary (#737373):** metadatos, encabezados de tabla, ejes, placeholders y texto de ayuda. Se oscureció desde #8F8F8F, que daba 3.2:1 y no cumplía WCAG AA.
- **Ink disabled (#A3A3A3):** solo para controles deshabilitados. Nunca para información que el usuario debe leer.
- **Border input (#D4D4D4):** los campos de formulario llevan un borde más fuerte que las tarjetas para que se reconozcan como editables.

### Semánticos

Cada semántico tiene tres versiones: `texto` (oscuro, cumple 4.5:1 sobre su fondo), `solid` (íconos, puntos y gráficos) y `subtle` (fondo de badges y banners).

| Token | Texto | Fondo | Uso |
|---|---|---|---|
| success | #15803D | #EAF7EE | Aprobado, documento validado, variación positiva |
| warning | #B45309 | #FEF6E7 | Observado, documento por vencer, alertas de atención |
| danger | #B91C1C | #FDECEC | Rechazado, error, documento inválido, variación negativa |
| info | #1D4ED8 | #EAF1FD | En evaluación, mensajes informativos |
| review | #6D28D9 | #F3EEFE | En comité / escalado |
| disbursed | #0E7490 | #E6F6F8 | Desembolsado |

El amarillo #F59E0B nunca se usa como color de texto (2.1:1 sobre blanco).

## Typography

Una sola familia: **Geist**, con **Geist Mono** para números de solicitud, códigos de cliente, IDs de transacción y números de cuenta.

- **Titulares:** peso 600, tracking negativo de -0.01em a -0.04em.
- **Métricas:** `metric-lg` (32px) para el KPI principal y `metric-md` (24px) para los secundarios, siempre con `tnum`.
- **Cuerpo:** 14px / 400 / 1.5. No se baja de 12px en ningún texto informativo.
- **Section label:** 11px en mayúsculas con +0.04em, solo para agrupar secciones del sidebar y de formularios largos.
- **Todo número en tablas y formularios usa `font-variant-numeric: tabular-nums`.**

Jerarquía por peso y tamaño, no por color.

## Formato de datos (Perú)

| Dato | Formato | Ejemplo | Notas |
|---|---|---|---|
| Moneda soles | `S/ #,##0.00` | S/ 12,450.00 | Espacio después de S/. Separador de miles coma, decimal punto |
| Moneda dólares | `US$ #,##0.00` | US$ 3,200.00 | Nunca mezclar monedas en una misma columna sin indicador |
| Montos en KPIs | Abreviados con sufijo | S/ 1.24 M · S/ 845 K | Valor exacto en tooltip |
| Tasas | 2 decimales + tipo | TEA 32.50 % · TCEA 35.12 % | Siempre indicar si es TEA, TEM o TCEA |
| Fecha | `dd/mm/aaaa` | 03/12/2026 | Fechas relativas ("hace 2 h") solo en actividad reciente, con la absoluta en tooltip |
| Fecha y hora | `dd/mm/aaaa HH:mm` | 03/12/2026 14:35 | 24 horas |
| DNI | 8 dígitos, mono | 45879632 | Validar longitud mientras se escribe |
| RUC | 11 dígitos, mono | 20481234567 | Validar prefijo 10/15/17/20 |
| CE | hasta 12 caracteres | — | |
| Celular | `### ### ###` | 987 654 321 | Validar que empiece en 9 |
| N.º de solicitud | Mono, prefijo | SOL-2026-004871 | Copiable con un clic |
| Plazo | entero + unidad | 24 meses | |

**Alineación:** montos, tasas, cantidades y plazos a la derecha; texto y estados a la izquierda; fechas a la izquierda.

**Datos sensibles:** en listados, DNI y teléfono se muestran enmascarados (`4587****`) y se revelan con un clic que queda auditado. Ingresos y deudas solo son visibles para roles autorizados.

## Layout

- **Estructura de app:** sidebar fijo de 248px (colapsable a 64px) + topbar de 56px con búsqueda global (por DNI, nombre o N.º de solicitud), agencia activa, notificaciones y usuario.
- **Encabezado de página:** breadcrumb, título h1 y subtítulo a la izquierda; acciones a la derecha (secundarias primero, primaria al final).
- **Grid:** 12 columnas, gutter 16px, máximo 1440px.
- **Ritmo:** escala de 4px. Padding de tarjeta 24px, separación entre tarjetas 16px y entre secciones 32px.

### Patrones de página

1. **Dashboard / cartera:** fila de 4 KPIs → gráfico principal (8 col) + panel de pendientes (4 col) → tabla a ancho completo.
2. **Listado de solicitudes:** filtros y vistas guardadas arriba, tabla con selección y acciones masivas, detalle en drawer lateral de 480px para no perder el contexto.
3. **Registro de solicitud (wizard):** stepper horizontal arriba; formulario de máximo 880px a la izquierda; **riel de resumen de 320px a la derecha**, siempre visible, con cliente, monto, plazo, cuota estimada y checklist de documentos. Barra de acciones fija abajo (Atrás · Guardar borrador · Continuar).
4. **Evaluación / revisión:** vista dividida 50/50, con el visor de documentos a la izquierda y los datos extraídos editables a la derecha.
5. **Expediente del cliente:** cabecera con datos clave y calificación SBS; pestañas (Resumen, Solicitudes, Documentos, Historial, Notas).

### Responsive

- **≥1024px:** layout completo.
- **768–1023px:** sidebar colapsado; el riel de resumen pasa a ser un panel desplegable arriba del formulario.
- **<768px:** navegación inferior con 4 ítems; formularios en una columna; densidad `touch` (controles de 44px); tablas convertidas en tarjetas apiladas con los 3–4 campos clave.

## Elevation & Depth

La profundidad se construye con **bordes, no con sombras**.

- **Card:** borde 1px + sombra mínima.
- **Raised:** hover de tarjetas clicables y elementos arrastrables.
- **Popover:** dropdowns, menús y tooltips de gráficos.
- **Modal / drawer:** sombra amplia + overlay al 40%.
- **Focus ring:** halo de 3px al 20%; rojo en controles normales y danger en campos con error. Siempre visible con teclado (`:focus-visible`).

## Shapes

- **4px:** checkboxes, chips pequeños.
- **6–8px:** botones, inputs, selects, ítems de sidebar, tooltips.
- **12px:** tarjetas, paneles, dropzone.
- **16px:** modales.
- **Full:** badges, toggles, barras de progreso, avatares.

Íconos lineales Lucide de trazo 1.5px, 16px dentro de controles y 18–20px en navegación. Los íconos sin texto llevan `aria-label` y tooltip.

## Components

### Botones

- **Primario:** rojo, un solo por vista. Es la acción que avanza el flujo (Continuar, Enviar a evaluación, Guardar).
- **Secundario:** blanco con borde #D4D4D4.
- **Destructivo:** blanco con texto danger; el botón de confirmación dentro del modal es danger sólido. Nunca usar el rojo de marca para destruir.
- **Ghost / icon-button:** acciones terciarias. Área táctil mínima de 44px aunque el ícono mida 36px.
- **Carga:** spinner + texto en gerundio ("Procesando…"); el botón conserva su ancho y se bloquea para evitar doble envío.
- **Deshabilitado:** gris; si la razón no es obvia, un tooltip explica qué falta ("Carga el DNI para continuar").

### Sidebar

- Reposo: texto ink-secondary, sin fondo.
- Hover: fondo surface-muted, texto ink.
- **Activo: fondo surface-muted, texto ink, ícono rojo y barra roja de 3px a la izquierda.** El fondo rojo sólido de la versión anterior competía con el botón primario por la atención en cada pantalla.
- Contadores (pendientes, observadas) en pill neutral; "Nuevo" en primary-subtle.

### Formularios

**Estructura**
- Label siempre arriba del campo, nunca solo placeholder.
- Campos obligatorios con `*`; si la mayoría son obligatorios, marcar los opcionales con "(opcional)" en su lugar.
- Agrupar en secciones con título h3 y `section-label` (Datos personales, Domicilio, Actividad económica, Ingresos y gastos, Referencias).
- Ancho del campo proporcional al dato esperado: DNI 160px, celular 180px, monto 200px, dirección a ancho completo.
- Máximo 2 columnas en desktop; 1 en móvil.

**Validación**
- Validar al salir del campo (blur), no mientras se escribe, salvo los formatos con longitud fija (DNI, RUC).
- El mensaje de error va debajo del campo, en danger, con ícono, y dice qué hacer: "Ingresa 8 dígitos" y no "Campo inválido".
- Al enviar con errores: scroll al primer error, foco en él y un banner arriba con el resumen ("Hay 3 campos por corregir") y enlaces a cada uno.
- Los pasos del stepper con errores muestran ícono de alerta.

**Ayudas**
- Autocompletar con RENIEC o la base de clientes al ingresar el DNI; los campos traídos aparecen como `readonly` con la etiqueta "Fuente: RENIEC" y un botón para editar si el rol lo permite.
- Cálculos en vivo (cuota estimada, ratio cuota/ingreso, capacidad de pago) en el riel de resumen, con el desglose disponible.
- Selects con búsqueda cuando hay más de 7 opciones (ubigeo, actividad CIIU).

**Persistencia**
- Autoguardado cada 30 s y al cambiar de paso, con indicador discreto en la barra de acciones: "Guardado 14:32" / "Guardando…" / "Sin conexión, se guardará al reconectar".
- Al intentar salir con cambios sin guardar, se muestra un modal de confirmación.
- Aviso de expiración de sesión 2 minutos antes, con opción de extenderla.

### Stepper (wizard de solicitud)

- Pasos sugeridos: Cliente → Producto y condiciones → Evaluación económica → Documentos → Revisión y envío.
- Se puede volver a cualquier paso completado; no se puede saltar a pasos futuros con errores pendientes.
- El paso de revisión muestra todo en modo lectura con enlaces "Editar" por sección.

### Carga de archivos

**Dropzone**
- Texto: "Arrastra archivos aquí o **selecciona desde tu equipo**", con los formatos y el peso máximo debajo ("PDF, JPG o PNG · máx. 10 MB").
- En móvil se agrega el botón "Tomar foto", que abre la cámara.
- Al arrastrar encima: fondo primary-subtle y borde rojo discontinuo.

**Checklist documental**
- Los documentos requeridos dependen del producto (DNI anverso/reverso, recibo de servicio, sustento de ingresos, boletas, ficha RUC, etc.). Se muestran como lista de casillas donde cada fila tiene su propio destino de carga, en lugar de un único cajón genérico.
- Contador visible: "4 de 6 documentos cargados".

**Estados de cada archivo (file-item)**

| Estado | Visual |
|---|---|
| Subiendo | Barra de progreso + porcentaje + botón cancelar |
| Procesando / leyendo (OCR) | Spinner + "Extrayendo datos…" |
| Validado | Check success + nombre + peso + acciones (ver, reemplazar, eliminar) |
| Observado | Ícono warning + motivo ("Imagen borrosa", "Vence en 15 días") |
| Rechazado | Ícono danger + motivo + botón "Reemplazar" |
| Error de subida | Ícono danger + "No se pudo subir" + botón "Reintentar" |

- Miniatura de la primera página; clic abre el visor con zoom, rotación y navegación por páginas.
- Si la conexión se cae, las cargas en curso se reanudan solas; nunca se pierden en silencio.

### Procesamiento de datos e importación masiva

- Los procesos largos (evaluación automática, consulta a centrales de riesgo, importación de Excel) se ejecutan en segundo plano y muestran:
  - Barra de progreso con etapa actual ("Consultando Equifax… 2 de 4").
  - Tiempo estimado cuando se conoce.
  - Posibilidad de seguir trabajando; al terminar se avisa con un toast y una notificación.
- **Importación masiva:** subir → previsualizar las primeras filas con el mapeo de columnas → validar → mostrar resumen ("1,240 filas válidas · 18 con errores") → tabla de errores con fila, columna y motivo → descargar errores en Excel → confirmar importación solo de las válidas.
- Cada proceso queda en un historial con fecha, usuario, resultado y log descargable.

### Estados de solicitud

Cada estado tiene color, ícono y texto. Nunca solo color.

| Estado | Badge | Ícono |
|---|---|---|
| Borrador | neutral | file-pen |
| Registrada | info | send |
| En evaluación | info | loader |
| Observada | warning | alert-triangle |
| En comité | review | users |
| Aprobada | success | check-circle |
| Rechazada | danger | x-circle |
| Desembolsada | disbursed | banknote |
| Anulada / desistida | neutral tachado | ban |

**Timeline de la solicitud:** en el detalle, una línea de tiempo vertical muestra cada cambio de estado con fecha, hora, usuario y comentario. Es el registro de auditoría visible.

### Calificación y riesgo

- **Calificación SBS:** badge con el texto completo (Normal, CPP, Deficiente, Dudoso, Pérdida) más punto de color. Nunca solo la sigla o solo el color.
- **Score interno:** número grande + barra segmentada de 5 tramos + etiqueta ("Riesgo bajo"). Mostrar los factores que más influyeron.
- **Alertas de riesgo** (sobreendeudamiento, deuda en otras entidades, listas de control): banner warning o danger en la cabecera del expediente, con enlace al detalle.

### Tarjetas KPI

- Título label-sm en ink-secondary + ícono 16px opcional.
- Cifra `metric-lg` o `metric-md` en ink.
- Variación: ▲ success / ▼ danger + caption "vs. mes anterior". Indicar si subir es bueno o malo: en morosidad, ▲ es negativo y se pinta danger.
- Sparkline opcional de 12 periodos en ink-tertiary.
- Si la tarjeta es clicable, todo el bloque es el área de clic, con hover raised y flecha "→" que aparece al pasar el cursor.
- La tarjeta destacada en rojo sólido se elimina: el rojo es acción, no decoración. Para resaltar el KPI principal, usar `metric-lg` mientras los demás van en `metric-md`.

KPIs sugeridos para el asesor: Colocaciones del mes (S/), Solicitudes en curso, Tasa de aprobación, Morosidad de cartera (> 30 días), Meta del mes (barra de progreso).

### Gráficos

**Paleta**
- **Categórica:** ink → rojo → gris medio → rosa → gris claro. La serie que el usuario está comparando o la propia (p. ej., "Mi agencia") va en rojo; el resto en grises.
- **Secuencial:** de primary-subtle a #8C0410 para mapas de calor (morosidad por zona, concentración de cartera).
- **Positivo / negativo:** success y danger, solo cuando el signo es el mensaje.
- **Máximo 5 series.** Si hay más, agrupar en "Otros" o usar small multiples.

**Barras**
- Ancho de barra ≥ 60% del espacio de la categoría; separación entre grupos ≥ 2× la separación interna.
- Esquinas superiores con radio de 4px; base recta sobre el eje.
- Eje Y siempre desde cero.
- Barras horizontales cuando las etiquetas son largas (agencias, productos) u hay más de 8 categorías.
- Etiquetas de valor directamente sobre la barra cuando hay ≤ 12 barras; así el eje Y se puede omitir.

**Líneas**
- 2px, sin suavizado excesivo (monotone); puntos solo en hover.
- Metas y umbrales como línea punteada de 1px con etiqueta al final.

**Generales**
- Grilla horizontal punteada en #EBEBEB; sin grilla vertical.
- Ejes y etiquetas en ink-tertiary 12px.
- Leyenda arriba a la izquierda, en línea; o etiquetas directas al final de cada serie.
- Tooltip blanco con popover shadow, valores alineados a la derecha y formato completo (S/ 12,450.00).
- Cada gráfico tiene título que dice la conclusión ("Colocaciones crecieron 12% en noviembre"), subtítulo con la métrica y el periodo, y un selector de periodo (7 d · 30 d · 3 m · 12 m).
- Accesibilidad: no depender solo del color (usar patrones o etiquetas directas), y ofrecer "Ver como tabla".
- Estados vacío, cargando (skeleton con la forma del gráfico) y error, igual que las tablas.

### Tablas

- Encabezado sticky en canvas, label-sm ink-tertiary, con ícono de orden en las columnas ordenables.
- Densidad seleccionable: cómoda (52px) / compacta (40px).
- Primera columna (cliente o N.º de solicitud) fija en scroll horizontal.
- Checkbox de selección; al seleccionar, aparece una barra de acciones masivas ("3 seleccionadas · Reasignar · Exportar").
- Acciones de fila en menú "⋯" al final; la acción más frecuente puede ir visible en hover.
- Filtros como chips arriba de la tabla, con "Limpiar filtros"; las vistas guardadas ("Mis observadas", "Por vencer esta semana") como pestañas.
- Paginación con selector de filas (25 / 50 / 100) y total ("1–25 de 1,240").
- Exportar a Excel respetando filtros activos.
- Filas con alerta (p. ej., más de 48 h sin atender): borde izquierdo de 3px warning.

### Feedback

- **Toast:** confirmaciones de acciones cortas ("Solicitud guardada"). Desaparece a los 5 s; si permite deshacer, se queda 8 s con el botón "Deshacer".
- **Banner en página:** estados persistentes ("Esta solicitud está observada: falta sustento de ingresos").
- **Modal de confirmación:** obligatorio para aprobar, rechazar, desembolsar, anular y eliminar. El título es la acción ("¿Rechazar la solicitud SOL-2026-004871?"), el cuerpo resume las consecuencias, el botón dice el verbo exacto ("Rechazar solicitud") y nunca solo "Aceptar". Para rechazos y anulaciones se exige un motivo (select + comentario).
- **Acciones de alto monto:** por encima del umbral definido por riesgos, se pide reingresar la contraseña o un código.

### Estados vacíos, carga y error

- **Vacío:** ícono de 32px en ink-tertiary + título + descripción + acción ("Aún no tienes solicitudes · Crear solicitud"). Distinguir "no hay datos" de "ningún resultado con estos filtros".
- **Carga:** skeletons con la forma del contenido; spinners solo dentro de botones o elementos pequeños. Si tarda más de 3 s, añadir texto de lo que está pasando.
- **Error:** qué pasó, en lenguaje claro + qué puede hacer el usuario + botón "Reintentar". Código técnico en texto pequeño mono para soporte.
- **Sin conexión:** banner superior persistente; los formularios siguen funcionando y se sincronizan al volver.
- **Sin permiso:** explicar qué rol se necesita y a quién solicitarlo.

## Contenido y microcopy

- Español de Perú, tuteo en la interfaz interna ("Carga el documento"), con trato formal en todo lo que vea o firme el cliente.
- Botones con verbo + objeto: "Enviar a evaluación", no "Enviar"; "Agregar referencia", no "Nuevo".
- Términos consistentes en todo el sistema: elegir uno y usarlo siempre (solicitud, no expediente/caso/trámite intercalados).
- Mensajes sin culpar al usuario: "No encontramos ese DNI en RENIEC", no "DNI incorrecto".
- Siglas financieras (TEA, TCEA, CPP) con tooltip que las explica la primera vez que aparecen en una vista.

## Accesibilidad

- Contraste mínimo 4.5:1 en texto y 3:1 en bordes de controles e íconos informativos. Todos los tokens de texto de esta versión lo cumplen.
- Ningún estado se comunica solo con color: siempre ícono o texto.
- Navegación completa por teclado; orden de tabulación lógico en formularios; `Enter` avanza y `Esc` cierra modales.
- Atajos para usuarios frecuentes: `/` buscar, `N` nueva solicitud, `G` + `S` ir a solicitudes. Listados en un panel de ayuda (`?`).
- Errores de formulario anunciados con `aria-live` y asociados con `aria-describedby`.
- Respetar `prefers-reduced-motion`.
- Áreas táctiles de 44px en densidad `touch`.

## Motion

- Hover y cambios de color: 120ms.
- Aparición de popovers, toasts y dropdowns: 180ms con opacidad + desplazamiento de 4px.
- Drawers y modales: 280ms.
- Sin animaciones decorativas ni de entrada en cada carga de página. Los números de KPI no se animan contando: el asesor necesita leer el valor de inmediato.

## Do's and Don'ts

**Do**
- Usar el rojo de marca solo para acción, selección y foco.
- Usar danger (#B91C1C) con ícono para errores, rechazos y negativos.
- Formatear todos los montos como `S/ 12,450.00`, con números tabulares y alineados a la derecha.
- Mostrar siempre el estado, el responsable y lo que falta en cada solicitud.
- Autoguardar formularios y advertir antes de perder cambios.
- Confirmar con verbo explícito toda acción irreversible y registrar quién la hizo.
- Diseñar los estados vacío, cargando, error y sin conexión de cada componente.
- Probar cada pantalla en tablet y celular, no solo en desktop.

**Don't**
- No usar el rojo de marca para errores, rechazos o decoración.
- No poner más de un botón primario por vista.
- No usar placeholder como label.
- No comunicar estados solo con color.
- No usar #F59E0B, #A3A3A3 ni #F97380 como color de texto.
- No usar degradados, glassmorphism ni sombras pesadas.
- No mostrar DNI, teléfonos o ingresos completos en listados sin necesidad.
- No animar cifras ni bloquear la pantalla durante procesos que pueden ir en segundo plano.
- No mezclar otras familias tipográficas con Geist.
