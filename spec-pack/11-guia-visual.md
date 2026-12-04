---
name: Caja Trujillo — Dashboard System
description: Sistema de diseño para paneles administrativos de Caja Trujillo. Minimalismo nítido estilo Vercel, tipografía Geist y el rojo institucional como único motor de interacción.
colors:
  primary: "#E30613"
  primary-hover: "#C70511"
  primary-active: "#A8040E"
  primary-subtle: "#FDECEE"
  primary-foreground: "#FFFFFF"
  ink: "#0A0A0A"
  ink-secondary: "#525252"
  ink-tertiary: "#8F8F8F"
  surface: "#FFFFFF"
  canvas: "#FAFAFA"
  surface-muted: "#F4F4F5"
  border: "#EBEBEB"
  border-strong: "#D4D4D4"
  success: "#16A34A"
  success-subtle: "#EAF7EE"
  danger: "#DC2626"
  warning: "#F59E0B"
  warning-subtle: "#FEF6E7"
  info: "#2563EB"
  chart-1: "#E30613"
  chart-2: "#0A0A0A"
  chart-3: "#F97380"
  chart-4: "#A3A3A3"
typography:
  display:
    fontFamily: Geist
    fontSize: 2.5rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.04em
  h1:
    fontFamily: Geist
    fontSize: 2rem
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
  metric-lg:
    fontFamily: Geist
    fontSize: 2.25rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.04em
    fontFeature: "tnum"
  body-md:
    fontFamily: Geist
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0em
  body-sm:
    fontFamily: Geist
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0em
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
    letterSpacing: 0em
  caption:
    fontFamily: Geist
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0em
  mono:
    fontFamily: Geist Mono
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0em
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
elevation:
  none: "none"
  card: "0 1px 2px rgba(0,0,0,0.04)"
  raised: "0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.05)"
  popover: "0 0 0 1px rgba(0,0,0,0.06), 0 8px 24px rgba(0,0,0,0.08)"
  focus-ring: "0 0 0 3px rgba(227,6,19,0.20)"
layout:
  sidebar-width: 248px
  topbar-height: 56px
  content-max-width: 1440px
  grid-columns: 12
  grid-gutter: 16px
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
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 36px
    padding: "0 14px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-muted}"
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
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
  card:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
    shadow: "{elevation.card}"
  card-highlight:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
  input:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    textColor: "{colors.ink}"
    placeholderColor: "{colors.ink-tertiary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: 36px
  input-focus:
    borderColor: "{colors.primary}"
    shadow: "{elevation.focus-ring}"
  select:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.md}"
    height: 32px
  badge-success:
    backgroundColor: "{colors.success-subtle}"
    textColor: "{colors.success}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  badge-neutral:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  badge-new:
    backgroundColor: "{colors.primary-subtle}"
    textColor: "{colors.primary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  toggle-on:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.full}"
  toggle-off:
    backgroundColor: "{colors.border-strong}"
    rounded: "{rounded.full}"
  progress:
    trackColor: "{colors.surface-muted}"
    fillColor: "{colors.primary}"
    height: 6px
    rounded: "{rounded.full}"
  table-header:
    textColor: "{colors.ink-tertiary}"
    typography: "{typography.label-sm}"
    borderColor: "{colors.border}"
  table-row:
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    height: 52px
    borderColor: "{colors.border}"
  table-row-hover:
    backgroundColor: "{colors.canvas}"
  tooltip:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    shadow: "{elevation.popover}"
    typography: "{typography.caption}"
---

> **11 · Guía visual del equipo** (recibida el 2026-12-03, copia literal). Manda en el **estilo** (colores, tipografía, formas, componentes); el lienzo "Planify · Prototipo actualizado" sigue mandando en el **flujo y el contenido** de cada pantalla (`PLN-PA-073`). Cómo se aplica en Planify (fases, gráficos, contraste): `09` §Estilo.

## Overview

Minimalismo técnico con confianza financiera. La interfaz se inspira en la claridad de las herramientas de desarrollo modernas (estilo Vercel): superficies blancas casi puras, bordes finos de 1px, sombras apenas perceptibles y una tipografía Geist precisa con tracking negativo en titulares.

Sobre esta base neutra y silenciosa, el **rojo Caja Trujillo** es el único color con intención: marca lo accionable, lo seleccionado y lo importante. Si algo es rojo, se puede hacer clic o está activo. Todo lo demás se resuelve en escala de grises.

Personalidad: nítida, ordenada, confiable, eficiente. Pensada para paneles de control densos en datos (KPIs, gráficos, tablas) donde la legibilidad manda.

## Colors

Paleta de alto contraste: neutros fríos y limpios + un solo acento institucional.

- **Primary (#E30613):** Rojo Caja Trujillo. Exclusivo para botones CTA, ítem activo del sidebar, toggles encendidos, barras de progreso, foco y la serie principal de los gráficos.
- **Primary hover / active (#C70511 / #A8040E):** Oscurecimientos del rojo para estados de interacción. Nunca aclarar el rojo para hover.
- **Primary subtle (#FDECEE):** Fondo tenue para badges "Nuevo", contadores y resaltes suaves.
- **Ink (#0A0A0A):** Titulares, cifras KPI y texto principal. Casi negro, nunca #000.
- **Ink secondary (#525252):** Texto de cuerpo, etiquetas del sidebar en reposo, descripciones.
- **Ink tertiary (#8F8F8F):** Metadatos, encabezados de tabla, ejes de gráficos, placeholders.
- **Surface (#FFFFFF) / Canvas (#FAFAFA):** Las tarjetas son blancas puras y descansan sobre un lienzo apenas gris, lo que crea separación sin sombras pesadas.
- **Surface muted (#F4F4F5):** Hover de ítems, tracks de progreso, campos deshabilitados.
- **Border (#EBEBEB):** El principal recurso de estructura. Bordes de 1px en tarjetas, inputs, tablas y divisores.
- **Semánticos:** Success (#16A34A) para variaciones positivas y estado "Completado"; Danger (#DC2626) solo para variaciones negativas y errores — se distingue del rojo de marca por contexto (siempre acompañado de ▼ o ícono de error); Warning (#F59E0B) para alertas e información de atención.

Los colores deben verse **nítidos y planos**: sin degradados en superficies de UI. La única excepción permitida es la tarjeta destacada (`card-highlight`), que puede usar rojo sólido.

## Typography

Una sola familia: **Geist** (Google Fonts), con **Geist Mono** para códigos, IDs de transacción y números de cuenta.

- **Titulares (display, h1, h2):** Peso 600 con letter-spacing negativo (-0.02em a -0.04em). Aportan la sensación compacta y precisa característica del estilo.
- **Métricas (metric-lg):** Cifras grandes de KPI en 2.25rem / 600, con números tabulares (`tnum`) para que no "bailen" al actualizarse.
- **Cuerpo (body-md 14px):** Tamaño base de la interfaz. Peso 400, interlineado 1.5.
- **Labels (label-md / label-sm):** Peso 500 para botones, ítems de navegación, selects y encabezados de tabla.
- **Caption (12px):** Variaciones "vs mes anterior", ejes y metadatos.

Jerarquía por peso y tamaño, no por color. Nunca usar mayúsculas sostenidas en párrafos; se permiten en etiquetas de sección del sidebar a 11–12px con tracking +0.04em.

## Layout

- **Estructura de app:** Sidebar fijo a la izquierda (248px) + área de contenido con barra superior (56px) que contiene búsqueda rápida y notificaciones.
- **Encabezado de página:** Título h1 + subtítulo en ink-secondary a la izquierda; acciones a la derecha (botón secundario + botón primario rojo + icon-button).
- **Grid:** 12 columnas, gutter 16px, máx. 1440px. KPIs en filas de 3–4 tarjetas; gráfico principal 8 col + panel lateral 4 col; tablas a ancho completo.
- **Ritmo:** Escala de 4px. Padding de tarjeta 24px; separación entre tarjetas 16px; separación entre secciones 32px.
- **Sidebar:** Logo arriba, tarjeta de usuario, navegación principal, divisor, navegación secundaria (Ayuda, Configuración) y un módulo inferior opcional (almacenamiento, upgrade).

## Elevation & Depth

La profundidad se construye con **bordes, no con sombras**.

- **Card:** Borde 1px #EBEBEB + sombra mínima (`0 1px 2px rgba(0,0,0,.04)`).
- **Raised:** Para elementos sobre hover o arrastrables.
- **Popover:** Dropdowns, tooltips de gráficos y menús — anillo de 1px + sombra difusa suave.
- **Focus ring:** Halo rojo al 20% de 3px; siempre visible en navegación por teclado.

Nunca usar sombras oscuras, duras o de color.

## Shapes

Geometría suave y contenida.

- **4px (xs):** Checkboxes, chips pequeños.
- **6–8px (sm–md):** Botones, inputs, selects, ítems de sidebar, tooltips.
- **12px (lg):** Tarjetas y paneles.
- **16px (xl):** Modales y contenedores grandes.
- **Full:** Badges de estado, toggles, barras de progreso, avatares.

Íconos lineales de trazo 1.5px, 16–18px, esquinas redondeadas (familia sugerida: Lucide / Geist Icons).

## Components

**Botones**
- *Primario:* Fondo rojo #E30613, texto blanco, 36px de alto, radio 8px. Hover #C70511, active #A8040E. Ícono opcional a la derecha (+). Un solo botón primario por vista.
- *Secundario:* Fondo blanco, borde #EBEBEB, texto ink. Hover a #F4F4F5.
- *Ghost / icon-button:* Para acciones terciarias (filtros, expandir, ocultar).

**Sidebar**
- Ítem en reposo: texto ink-secondary, ícono 18px, sin fondo.
- Hover: fondo #F4F4F5, texto ink.
- **Activo (al hacer clic): fondo rojo #E30613, texto e ícono blancos**, radio 8px. Solo un ítem activo a la vez.
- Badges en el ítem: "Nuevo" en primary-subtle/primary; contadores en pill neutral.

**Tarjetas KPI**
- Ícono en contenedor circular tenue + título h3 + flecha "↗" a la derecha.
- Cifra metric-lg en ink.
- Variación: ▲ verde success / ▼ danger + texto caption "vs mes anterior".
- *Card highlight:* versión en rojo sólido con texto blanco para la métrica principal (máx. una por vista).

**Gráficos**
- Serie principal en rojo, secundaria en ink, adicionales en #F97380 y #A3A3A3.
- Líneas de 2px suavizadas; grilla horizontal punteada en #EBEBEB; ejes en ink-tertiary.
- Tooltip blanco con popover shadow y valores alineados a la derecha.

**Tablas**
- Encabezados label-sm en ink-tertiary con ícono de orden.
- Filas de 52px, divisores de 1px, hover en #FAFAFA.
- Estados como badges pill (Completado = success, Borrador = neutral).
- Barra de progreso roja sobre track #F4F4F5.

**Inputs y selects**
- 36px (selects compactos 32px), borde #EBEBEB, ícono de búsqueda a la izquierda.
- Foco: borde rojo + focus ring.

**Toggles**
- Encendido rojo, apagado #D4D4D4, perilla blanca.

## Do's and Don'ts

**Do**
- Usar el rojo solo para acción, selección y foco.
- Mantener fondos blancos y bordes de 1px como estructura principal.
- Aplicar tracking negativo en titulares Geist.
- Usar números tabulares en métricas y tablas.
- Asegurar contraste mínimo 4.5:1 en texto (blanco sobre #E30613 cumple para labels de 14px/500).

**Don't**
- No usar degradados, glassmorphism ni sombras pesadas.
- No usar el rojo para texto de cuerpo o decoración.
- No colocar más de un botón primario rojo por vista.
- No confundir rojo de marca con estados de error: los negativos siempre llevan ▼ o ícono.
- No mezclar otras familias tipográficas con Geist.
