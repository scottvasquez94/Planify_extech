# 09 · Diseño de pantallas

> Clase 3 · v0.1 · Pantallas, flujos y estilo. Rutas y acciones según `07` §4.
> **Referencias visuales obligatorias:** el lienzo "Planify · Prototipo actualizado" (https://claude.ai/artifact/Ln2dQFBqSzdi9k5izudGrx) para el **flujo y el contenido** de cada pantalla, y la **guía visual del equipo** (`11-guia-visual.md`) para el **estilo**. `prototipo/mvp.html` queda como historia (`PLN-PA-073`).

## Reglas comunes

- **Pantalla modelo:** el lienzo "Planify · Prototipo actualizado". Estructura: barra superior blanca de 56 px (Planify, código del expediente, "Modo demo", usuario), pasos del expediente a la izquierda como sidebar de 248 px, trabajo al centro en una tarjeta, consola de JSON a la derecha (opcional). Lo que se aparte del lienzo se anota aquí.
- **Para qué sirve cada pantalla:** debajo del título, una línea en `tinta-2` que dice qué hace la pantalla y de dónde salen sus datos (la del lienzo). Sirve al asesor y a quien presenta la demo.
- **Estilo** (guía visual `11`; tokens en `src/index.css` y nombres en `tailwind.config.ts`; **ningún color suelto** en los componentes): fondo `#FAFAFA`, tarjetas blancas con borde de 1 px `#EBEBEB`, tinta `#0A0A0A`, Geist y Geist Mono, botones de 36 px con radio 8 px, números tabulares. **Rojo `#E30613` solo para acción, selección y foco** (botón primario, paso activo, opción elegida); un solo botón primario por vista. Componentes de shadcn/ui con estos tokens.
- **Cómo se aplica la guía en Planify** (`PLN-PA-073`):
  - **Avisos:** en este documento, "aviso naranja" = aviso de atención (fondo `#FEF6E7`, texto `#92400E`) y "aviso azul" = aviso de éxito (fondo `#EAF7EE`). Los errores y lo negativo usan `#DC2626` siempre con ícono o ▼, para no confundirlos con el rojo de marca.
  - **Fases:** cima = rojo `#E30613` (serie 1), transición = `#F97380` (serie 3), valle = gris `#A3A3A3` (serie 4). Etiquetas: cima en `primary-subtle`, transición neutral, valle en fondo de aviso.
  - **Gráfico de proyección:** utilidad neta estimada = línea continua `#525252`; cuota límite = línea punteada `#0A0A0A`.
  - **Gráfico de cronograma:** capacidad = barras `#D4D4D4`, cuota adaptada = rojo, cuota fija = línea punteada tinta, mes en que la fija supera la capacidad = punto `#DC2626`.
  - **Contraste:** el texto terciario usa `#737373` en lugar de `#8F8F8F` (que no llega a 4.5:1); el ámbar `#F59E0B` solo en bordes e íconos, nunca como color de texto.
  - **Solo modo claro** (la guía no define oscuro).
- **Responsivo:** el asesor lo usa en el celular durante la visita. Desde 360 px de ancho, los pasos pasan a una barra horizontal y las tablas se desplazan de lado.
- **Pasos del expediente:** 1 Registro · 2 Datos del negocio · 3 Validación · 4 Entrevista · 5 Proyección · 6 Cronograma · 7 Reporte. Un paso se habilita solo cuando el estado del expediente lo permite (`PLN-RN-060`).
- **Nada de cálculos en la web:** cuotas, fases, capacidad e indicadores vienen de la API (P-3). Para el stress test, la web solo pinta los resultados que ya vienen en `stress_test` y en `capacidad`.
- **Cargando:** cada llamada a la API muestra un estado de carga; si tarda más de 3 s, el texto dice qué está haciendo ("Proyectando 12 meses…").
- **Errores:** el `detail` de la API (`application/problem+json`), el `error` de una respuesta con `status: "error"` o el `mensaje` de la RPC se muestran tal cual, en un aviso. Si el archivo no se puede leer, se ofrece "Cargar manualmente"; si falla la entrevista, "Completar a mano".
- **Confirmación** antes de lo que no se puede deshacer: enviar a Riesgos, conforme, aprueba y rechaza.
- **Formato:** montos con separador de miles y 2 decimales en las tablas (`S/ 1,445.69`); sin decimales en los indicadores grandes (`S/ 1,446`); fechas `dd/MM/yyyy`; porcentajes sin decimales en los indicadores (`96%`) y con 1 en las tablas.
- **Pie fijo** en las pantallas 5, 6 y 7 y en el PDF: "Simulación con datos sintéticos. TEA, factor y seguro son ilustrativos; no representan condiciones de Caja Trujillo." (`PLN-RN-053`).
- **Modo demo:** etiqueta "Modo demo" en la franja superior cuando `VITE_MODO_DEMO=true`. Con la API real, etiqueta "API en línea" si `GET /health` responde `ok`.
- **Textos de la API:** `motivo`, `alertas`, `explicacion`, `restricciones_incumplidas`, `resumen_ejecutivo` y `recomendacion_asesor` se muestran tal cual, sin reescribirlos.
- **Consola de JSON** (opcional, P3): panel derecho con pestañas Entrada / Salida / Expediente completo y botón Copiar. Se oculta con un interruptor "Ver API".

## P-001 · Login
Ruta `/login` · HU-001
- Correo y contraseña. Debajo, 3 botones de acceso rápido para la demo: "Entrar como Asesor", "como Riesgos" y "como Comité".

## P-002 · Bandeja de expedientes
Ruta `/expedientes` · HU-001 · Se trae completa (pocos expedientes) y se filtra en el navegador.
- **Filtros:** estado (chips, incluido "Descartados") y búsqueda por código o negocio.
- **Columnas:** código, negocio, actividad, monto, plazo, estado (con color), última actualización.
- **Botones:** "Nuevo expediente" (solo Asesor). Clic en una fila → abre el paso que corresponde al estado.
- **Vacío:** "No tienes expedientes en revisión" (Riesgos) o "Crea tu primer expediente" (Asesor).

## P-003 · Registro
Ruta `/expedientes/nuevo` y `/expedientes/:id/registro` · HU-002
- **Secciones:** Cliente (nombres, documento, edad, **estado civil**) · Negocio (nombre comercial, actividad, CIIU **del catálogo**, distrito **del catálogo** de los 9 soportados, provincia automática, antigüedad del negocio, **tiempo en el sector** (años en el rubro), régimen). Estado civil y tiempo en el sector no viajan a la API (RN-072) · Solicitud (tipo de operación, producto, monto, plazo, destino).
- **Voluntad de pago** (después de crear el expediente, RN-070): el asesor la evalúa primero, antes de la capacidad. Apartado **Referencias** con "Agregar referencia" (fuente: Historial crediticio · Redes sociales · Vecinos · Negocios cercanos o similares que lo conocen · Proveedor · Cliente · Trabajo · Otra; resultado; comentario). El comentario de la voluntad viaja a la API como resumen: aviso "Sin nombres, DNI ni teléfonos" junto al campo (RN-073) y un selector de resultado: Positiva · Observada · Negativa, con comentario. Contador "N de 2 referencias mínimas". Aviso naranja si es Observada ("Pide referencias adicionales") o Negativa ("No se puede continuar: descarta el expediente"). El paso 2 se puede trabajar, pero "Continuar" de la validación queda deshabilitado hasta que la voluntad sea Positiva.
- **Descartar expediente** (RN-071): botón secundario visible en los pasos 1 a 6 mientras se pueda; abre un modal con motivo (selector) y comentario obligatorio. Confirmación, porque no se puede deshacer.
- **Botones:** "Prellenar caso de demo" (selector: calzado, agro o ropa; también prellena 2 referencias sintéticas positivas) · "Crear expediente" / "Guardar cambios".
- El documento se muestra enmascarado al salir del campo.

## P-004 · Datos del negocio
Ruta `/expedientes/:id/datos` · HU-003, HU-004, HU-005 · **No llama a la API.**
- **Zona de carga:** arrastrar o elegir un `.xlsx` o `.csv` (hasta 5 MB) con el formato acordado (`PLN-RN-020`). Enlace "Descargar plantilla" (el Excel vacío con las columnas y una fila de ejemplo).
- **Vista previa** (lectura con SheetJS en el navegador): tabla con Mes, Ventas, Costo de ventas, Gastos del negocio, Utilidad neta operativa, Saldo disponible, Fuente del dato y Observación, tal como vienen en el archivo. Las filas de total, promedio y notas no aparecen. Las **filas rechazadas** (mes inválido o repetido, montos vacíos, no numéricos o negativos) se listan aparte con su motivo ("Fila 5: ventas vacías") y no se importan.
- **Botones:** "Importar N meses" · "Quitar archivo" (antes de importar) · "Cargar manualmente".
- **Resultado** (después de `rpc_importar_meses`): "12 meses importados · 3 requieren revisión", con las filas pendientes en naranja y la etiqueta de su alerta (`no_cuadra` → "No cuadra", `estimado` → "Dato estimado", `fuera_de_periodo` → "Fuera del periodo"). La alerta la pone la BD, no la web.
- **Saldo disponible** se muestra como columna informativa; la web no lo usa para nada (`PLN-RN-027`).
- **Carga manual:** tabla mensual editable con las mismas columnas (una fila por mes del periodo evaluado).

## P-005 · Validación
Ruta `/expedientes/:id/validacion` · HU-006
- Arriba: aviso naranja "Quedan N meses por revisar" o aviso azul "Datos validados".
- **Una tarjeta por mes pendiente:** mes, etiqueta y motivo de la alerta ("No cuadra: ventas − costo − gastos = S/ 186,000.00 y el archivo dice S/ 6,000.00"; "Dato estimado por entrevista: confírmalo"; "Fuera del periodo evaluado: sugerencia, excluir"), la fuente y la observación del asesor del archivo, y campos editables de ventas, costo de ventas y gastos (con los valores del archivo). Botones "Confirmar", "Guardar corrección" (si cambió algún valor) y "Excluir". Al resolverlo, la etiqueta "Validado por asesor", "Corregido" o "Excluido". La diferencia del cuadre la devuelve la BD; la web solo la muestra.
- Debajo: "Los demás N meses cuadran y quedan validados".
- **Continuar** solo con 0 pendientes.

## P-006 · Entrevista
Ruta `/expedientes/:id/entrevista` · HU-007
- **Botón "Iniciar entrevista":** llama al turno 0; la primera pregunta la formula la API.
- **Chat:** pregunta del asistente (`siguiente_pregunta`) → respuesta del asesor → línea gris con el dato extraído (`→ meses_altos: [12, 1, 2, 7]`). Contador "Pregunta N de hasta 6" con `preguntas_restantes`.
- Las `alertas` de cada turno aparecen como aviso naranja debajo del turno.
- **Respuestas sugeridas** (chips) para el caso de demo, según `siguiente_pregunta_id`, para no escribir frente al jurado.
- Al terminar (`completa = true`): resumen del consolidado (meses altos, bajos, compra fuerte, campañas, gastos fijos, otras deudas) y aviso con las contradicciones encontradas o "Entrevista consistente con los datos del negocio".
- **Formulario manual** (respaldo, `PLN-RN-030`): botón "Completar a mano" siempre visible y ofrecido automáticamente si la API responde 502. Muestra los 6 temas con campos estructurados (selector de meses, montos, sí/no) y produce el mismo consolidado (`InterviewConsolidated`).

## P-007 · Proyección
Ruta `/expedientes/:id/proyeccion` · HU-008
- **Antes de proyectar — Meses sin pago:** selector 0 · 1 · 2 (por defecto 0) con la ayuda "Meses en que el cliente no paga (cuota S/ 0). La API los ubica en los valles." Se guarda con `rpc_fijar_meses_sin_pago` y se usa en el cronograma (RN-018).
- **Antes de proyectar — Factor de capacidad:** campo numérico con el sugerido de la matriz ("Sugerido 0.85 · F-2026-01") y la ayuda "Cuota límite = utilidad neta estimada × factor. Entre 0 y 1, sin incluirlos." Si el asesor lo cambia, aparece el comentario obligatorio y la marca "editado"; si queda sobre el sugerido, aviso naranja "Por encima de la matriz: quedará como alerta en el reporte". Fuera de rango: "El factor debe estar entre 0 y 1 (sin incluirlos)". Se guarda con `rpc_fijar_factor` (RN-017). Sin factor sugerido: aviso naranja "Sin factor configurado…" y "Proyectar" deshabilitado.
- **Indicadores:** utilidad neta estimada (`utilidad_promedio_historica`) · cuota límite (`cuota_limite_base`, con `factor_aplicado`) · cimas / valles / transiciones (`resumen`) · confianza media (`resumen.confianza_media`) · método (`metodo`, en texto pequeño).
- **Alertas** de la proyección, si las hay, en aviso naranja.
- **Gráfico:** barras por periodo coloreadas por fase (rojo = cima, rosa = transición, gris = valle), con una barra gris clara delgada del mismo mes del año anterior, y **dos líneas horizontales** (`ReferenceLine` de Recharts): utilidad neta estimada (continua, `tinta-2`) y cuota límite (punteada, tinta), cada una con su monto en la etiqueta. Valores de la API (RN-019); si falta uno, esa línea no se dibuja.
- **Tabla:** periodo, mes, ingresos, costos, utilidad neta, otras deudas, capacidad base, índice estacional (`indice_estacional`), fase (etiqueta) y confianza.
- **¿Por qué esta proyección? · Sustento** (pedido del funcional, `PLN-PA-074`): tarjeta debajo del gráfico con (1) el **diagnóstico** (`posicion_actual_macrociclo.diagnostico`), (2) el **método** (`metodo`), sector y zona (`sector_cliente`, `actividad_zona`), y (3) una tarjeta por cada paso de `extract_by` con `paso` y `nombre` como título, `sustento` como texto y `ejecutado_por` y `fuentes` en letra mono pequeña. Todo **tal cual lo devuelve la API**: la web no redacta ni calcula el sustento. Si `extract_by` viene vacío, la tarjeta muestra solo el diagnóstico y el método.

## P-008 · Cronograma
Ruta `/expedientes/:id/cronograma` · HU-009, HU-010
- **Parámetros:** monto y plazo (6, 9, 12, 18, 24) editables; **meses sin pago** (0–2, elegido en P-007; se puede cambiar aquí y genera una versión nueva); TEA y seguro (de `parametros`) y factor (el de la proyección: "Factor 0.85 · F-2026-01", o "Factor 0.80 · editado (sugerido 0.85)") **en solo lectura**, con la etiqueta "ilustrativo"; el factor se cambia en P-007 · botón "Generar cronograma". Si el factor cambió después de proyectar: aviso naranja "Cambiaste el factor: vuelve a proyectar" y el botón deshabilitado (RN-017).
- **Solicitado vs. propuesto:** si el monto o el plazo difieren de lo que pidió el cliente, se muestran los dos ("Solicitado: S/ 30,000 · 12 meses → Propuesto: S/ 30,000 · 18 meses"). Lo solicitado no se sobrescribe.
- **Modo demo:** botones de escenario "15,000 a 12" · "30,000 a 12" · "29,400 a 12" · "30,000 a 18" · "30,000 a 24", que cargan las respuestas grabadas de la API.
- **Guion de la demo** (`PLN-PA-052`): el stress test se muestra con S/ 15,000 a 12. Con S/ 30,000 a 12 se muestra la inviabilidad y las sugerencias; al aplicar S/ 29,400 se muestra el aviso "Plan viable pero al límite" como valor de Planify (no como éxito), y se cierra con el plazo más seguro.
- **Datos cambiados:** si el asesor corrigió un mes o la entrevista (`PLN-RN-065`), aviso "Datos cambiados: vuelve a proyectar"; el cronograma anterior se ve como versión histórica.
- **Veredicto:** aviso azul "Plan adaptado viable. Ninguna cuota supera 0.85 × utilidad. La cuota fija de S/ 1,446 supera la capacidad en 1 de 12 meses." (cifras de `comparacion`) **o** aviso naranja "Alerta de inviabilidad" con el texto de cada código de `restricciones_incumplidas`:
  - `capacidad_insuficiente` → "La capacidad de pago no alcanza para cancelar el crédito en el plazo"
  - `cuota_excede_capacidad` → "Alguna cuota supera 0.85 × la utilidad del mes"
  - `diferimiento_excesivo` → "Habría que diferir intereses o seguros en más de 2 meses"
  - `tea_excede_tope_bcrp` → "La TEA supera el tope del BCRP"
  - otro código → se muestra tal cual.
  Con `sugerencias`: "Monto máximo viable a N meses: S/ …" y el botón "Aplicar S/ …" (si es > 0), y "Con S/ … es viable a 18 o 24 meses" con un botón por plazo (`plazos_viables`).
- **Plan al límite:** si el plan es viable y `uso_holgura` ≥ 0.85 o alguna fila trae interés o seguro diferido, aviso naranja "Plan viable pero al límite: una caída de ventas lo pone en riesgo. Revisa el stress test." (comparar un valor de la API con un umbral fijo no es un cálculo).
- **Alertas** del cronograma (`alertas`) en aviso naranja.
- **Indicadores** (de `comparacion`): cuota fija · máx. cuota ÷ utilidad (fija / adaptada) · TCEA (fija / adaptada; viene en porcentaje) · intereses (fija / adaptada) · seguros (fija / adaptada). El rango de la cuota adaptada se muestra como la menor y la mayor `cuota` de la tabla (es elegir dos valores de la lista, no un cálculo).
- **Stress test:** selector 0% / −10% / −20% / −30% / **El Niño** → "meses sobre capacidad: fija N · adaptada N" (0% de `comparacion.meses_sobre_capacidad`; −10% a −30% de `stress_test`; El Niño de su entrada en `stress_adicional`, mostrada tal cual, `PLN-PA-059`). El asesor de Caja Trujillo lo señaló como el riesgo climático clave de la zona. Otros escenarios de `stress_adicional` (retraso de campaña) se muestran debajo como lista.
- **Gráfico** (Recharts): barras de capacidad, línea punteada de la cuota fija (`cuota_fija` de cada fila), línea de la cuota adaptada y puntos naranjas donde una cuota supera la capacidad del periodo. Los puntos se marcan solo sin estrés; con estrés, el gráfico no cambia y se leen los conteos del selector (la web no recalcula capacidades).
- **Tabla:** N°, fecha, días, capacidad, cuota fija, cuota adaptada, seguro, interés, capital, saldo, fase y explicación (`explicacion`, en texto pequeño o al pasar el cursor). Columnas "Interés diferido" y "Seguro diferido" solo si alguna fila los trae > 0 (`PLN-RN-003`). Celdas de cuota mayores que la capacidad de su fila en naranja. Filas con `cuota` 0 por mes sin pago con la etiqueta "Sin pago".
- **Botón:** "Generar reporte →" o "Reportar como inviable →" (este pide un comentario obligatorio del asesor, `PLN-RN-012`).

## P-009 · Reporte y decisión
Ruta `/expedientes/:id/reporte` · HU-011, HU-012, HU-013
- **Cabecera:** nombre del negocio · código · estado.
- **Resumen ejecutivo** (`resumen_ejecutivo`) con la etiqueta de origen tomada de `narrativa_generada_por`.
- **Recomendación** (`recomendacion_asesor`) y **criterio por fase** (`explicaciones_por_fase`: cima, transición, valle).
- **Indicadores:** viable / no viable · monto y plazo · meses sobre capacidad (fija → adaptada) · alertas.
- **Gráfico y cronograma** (los mismos de P-008, en solo lectura).
- **Alertas** de la entrevista, la proyección, el cronograma y el reporte (`alertas`). Además, si el factor quedó por encima del sugerido: "Factor sobre la matriz: 0.95 (sugerido 0.85 · F-2026-01)" con el comentario del asesor (dato del expediente, RN-017).
- **Bitácora:** lista de eventos (fecha, usuario, evento).
- **Botones según el perfil y el estado:** Asesor: "Descargar PDF" · "Enviar a Riesgos". Riesgos: "Conforme" · "Observa" (con comentario obligatorio). Comité: "Aprueba" · "Observa" · "Rechaza" (solo en `en_comite`; con un plan no viable, "Aprueba" no aparece, `PLN-RN-061`). En `observado`, el Asesor ve el comentario y el botón "Corregir y volver a enviar" (el reenvío va a Riesgos, `PLN-RN-066`).
- **CSS de impresión:** oculta los pasos, la consola y los botones; una página A4 vertical para el resumen e indicadores, y otra para el cronograma.
