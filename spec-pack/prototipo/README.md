# Prototipo del MVP · referencia visual

`mvp.html` es el primer prototipo navegable del equipo. **Queda como historia**: el flujo y el contenido de cada pantalla salen del lienzo "Prototipo actualizado" (abajo) y el estilo, de la guía visual del equipo (`../11-guia-visual.md`, `PLN-PA-073`). Lo que sigue de este README explica qué se tomó de `mvp.html` y qué cambió.

Copia del artifact "Planify · MVP" (versión del 2026-12-02). El prototipo de flujos y arquitectura está en claude.ai como "Planify · Prototipo de flujos".

**Prototipo actualizado (2026-12-03):** lienzo "Planify · Prototipo actualizado" en claude.ai (https://claude.ai/artifact/Ln2dQFBqSzdi9k5izudGrx, compartido). Tiene el **flujo vigente** de las 9 pantallas: Excel sin OCR, validación por mes, voluntad de pago con referencias y perfil del cliente, descarte, meses sin pago, sugerencias de monto y plazo, El Niño y decisión por perfil, factor editable con las líneas de utilidad neta estimada y cuota límite,, la guía visual del equipo aplicada (Geist, rojo solo para acción), el sustento de la proyección ("¿Por qué esta proyección?") y el artboard **"Simulación 5 → 7"**, donde el factor y los meses sin pago viajan de la proyección al cronograma y al reporte. Para el **flujo y el contenido** de cada pantalla manda el lienzo; `mvp.html` queda solo como referencia de estilo hasta que llegue la guía visual del equipo, que reemplazará colores y tipografía. Sus cifras son ilustrativas: las reales salen de la API.

## Qué se copió de `mvp.html` (historia; el estilo vigente es el de `11-guia-visual.md`)

- Pasos a la izquierda, trabajo al centro y consola JSON a la derecha (la consola es opcional, P3).
- ~~Colores y fuentes de `mvp.html`~~: reemplazados por la guía visual (rojo `#E30613` solo para acción, Geist y Geist Mono, solo modo claro).
- Estilo de tarjetas y tablas del paso 2 (el contenido cambia: ahora es la carga del Excel, `09` P-004), tarjetas de validación del paso 3, chat con chips del paso 4, KPIs, leyendas, gráficos y tablas de los pasos 5 y 6, y cajas de decisión del paso 7.
- Textos de títulos, ayudas, avisos y botones.

## Dónde manda el Spec Pack (el prototipo está desactualizado)

| En el prototipo | Lo que se construye |
|---|---|
| El navegador calcula la proyección, el cronograma, la entrevista y la narrativa | **Todo viene de la API** (`00` P-3). La web solo pinta las respuestas (`07` §3). |
| Rutas `/api/v1/expedientes/...` y JSON propios en la consola | Las rutas `/agent/*` de la API publicada y sus campos (`07` §3); respuestas reales grabadas en `src/demo/fixtures/calzado/`. |
| Reparto del capital por α (optimizador del navegador) | Optimizador de la API (programación lineal): el plan adaptado tiene otros valores, con la misma forma de gráfico y tabla (`03` RN-011). |
| Botón "Usar sugerido" en la validación | No existe: el asesor corrige ventas, costo o gastos del mes (`09` P-005). |
| 6 preguntas fijas en la entrevista | Hasta 6 preguntas que formula la API turno a turno (`09` P-006). |
| Paso 2 con fotos de libretas y OCR; la historia se genera con un margen y errores del OCR distintos (feb ×10 con 81%, jul +4,000 con 58%) | Paso 2 "Datos del negocio": carga del Excel mensual, sin OCR (`09` P-004, `PLN-PA-067`), con los datos del caso dorado de `01` y sus 3 errores sembrados (no cuadra, estimado, fuera del periodo). |
| TEA y factor editables en el paso 6 | En el paso 6 son **solo lectura**; se editan monto y plazo (`09` P-008). El factor se edita en el paso 5, antes de proyectar (0 < factor < 1, con comentario, `PLN-PA-072`). |
| Stress test con un deslizador de 0% a 50% | Selector 0% / −10% / −20% / −30% (`03` RN-014). |
| Un solo usuario recorre los 7 pasos y decide Riesgos y Comité en la misma pantalla | Login por perfil, bandeja, estados del expediente y botones según perfil y estado (`03` RN-060…066, `09` P-001, P-002, P-009). |
| No existen | Login, bandeja, formulario manual de la entrevista, "Solicitado → Propuesto", botones de escenarios del modo demo, comentario obligatorio para enviar un plan inviable, bitácora y PDF (`09`). |
| Gráficos en SVG a mano | Recharts, con el mismo aspecto. |

Si algo del prototipo choca con `03`, `07` o `09`, manda el Spec Pack. Si `09` no dice nada sobre un detalle visual, se copia el prototipo.
