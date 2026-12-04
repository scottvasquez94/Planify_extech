# 09 · Diseño de pantallas

> Clase 3 · v0.1 · Pantallas, flujos y estilo. Rutas y acciones según `07` §4.
> **Referencias visuales obligatorias:** el lienzo "Planify · Prototipo actualizado" (https://claude.ai/artifact/Ln2dQFBqSzdi9k5izudGrx) para el **flujo y el contenido** de cada pantalla, y la **guía visual del equipo** (`11-guia-visual.md`) para el **estilo**. `prototipo/mvp.html` queda como historia (`PLN-PA-073`).

## Reglas comunes

- **Entrada y perfil** (`PLN-PA-080`): sin pantalla de login. Al abrir, la web entra sola (mensaje breve "Preparando la demo…" la primera vez). En la barra superior, en lugar del usuario, el selector **"Ver como: Asesor · Riesgos · Comité"**; al cambiarlo se vuelve a la bandeja de ese perfil.
- **Pantalla modelo:** el lienzo "Planify · Prototipo actualizado". Estructura: barra superior blanca de 56 px (Planify, "← Bandeja", código del expediente, "Modo demo", usuario), pasos del expediente como stepper horizontal debajo de la barra, trabajo al centro en una tarjeta, consola de JSON a la derecha (opcional). Lo que se aparte del lienzo se anota aquí.
- **Para qué sirve cada pantalla:** debajo del título, una línea en `tinta-2` que dice qué hace la pantalla y de dónde salen sus datos (la del lienzo). Sirve al asesor y a quien presenta la demo.
- **Estilo** (guía visual `11`; tokens en `src/index.css` y nombres en `tailwind.config.ts`; **ningún color suelto** en los componentes): fondo `#FAFAFA`, tarjetas blancas con borde de 1 px `#EBEBEB`, tinta `#0A0A0A`, Geist y Geist Mono, botones de 36 px con radio 8 px, números tabulares. **Rojo `#E30613` solo para acción, selección y foco** (botón primario, paso activo, opción elegida); un solo botón primario por vista. Componentes de shadcn/ui con estos tokens.
- **Cómo se aplica la guía v2 en Planify** (`PLN-PA-073`; Scott cambió a la v2 el 2026-12-03):
  - **Avisos:** en este documento, "aviso naranja" = aviso de atención (`warning`: fondo `#FEF6E7`, texto `#B45309`, ícono triángulo) y "aviso azul" = aviso de éxito (`success`: fondo `#EAF7EE`, texto `#15803D`, ícono check). Los errores y lo negativo usan `danger` `#B91C1C`, siempre con ícono o ▼; nunca el rojo de marca.
  - **Sin tarjeta roja destacada:** el KPI principal de cada vista va con cifra `metric-lg` (32 px) y los demás con `metric-md` (24 px), todos en tinta. Principal: P-007 = cuota límite; P-008 = cuota adaptada más alta; P-009 = monto y plazo propuestos.
  - **Tarjetas KPI:** etiqueta de 12 px en `tinta-2` con ícono Lucide de 16 px, cifra en tinta con números tabulares, mínimo 120 px de alto, máximo 4 por fila. Los datos que son texto (meses altos, fases) van con cifra de 18 px.
  - **Fases** (paleta de gráficos): cima = `#E30613`, transición = `#F97380`, valle = `#737373`. En tablas y textos, etiqueta neutral (gris) con un punto del color de la fase y el nombre escrito: el color nunca va solo. El valle no va en ámbar: el ámbar es solo para alertas.
  - **Gráfico de proyección:** barras por fase; utilidad neta estimada y cuota límite como líneas punteadas de 1 px (utilidad en `#737373`, cuota límite en tinta) con su etiqueta al final. Grilla horizontal punteada `#EBEBEB`, sin grilla vertical; ejes en `#737373` de 12 px; eje Y desde cero.
  - **Gráfico de cronograma:** capacidad = barras `#D4D4D4`; cuota adaptada = rojo (es la serie propia); cuota fija = línea punteada tinta; mes en que la fija supera la capacidad = punto `danger` y en la leyenda "▼ Fija supera la capacidad".
  - **Negativos:** todo valor negativo o fuera de regla en una tabla (cuota fija sobre la capacidad, mes que no cuadra) va en `danger` con **▼** delante.
  - **Tablas:** encabezado fijo de 40 px con fondo `#FAFAFA` y texto de 12 px en `tinta-3`; filas de 52 px; hover `#FAFAFA`; montos a la derecha.
  - **Stepper de los 7 pasos** (horizontal, debajo de la barra superior): paso hecho = círculo tinta con check; paso actual = borde rojo de 2 px y número rojo; paso por venir = borde gris; paso con error = ícono de alerta `danger`. Los pasos aún no habilitados (`PLN-RN-060`) no se pueden abrir.
  - **Botones:** primario rojo, uno por vista; secundario blanco con borde `#D4D4D4`; los que borran o rechazan, blancos con texto `danger` (y `danger` sólido solo en el botón del modal de confirmación). Con carga: spinner y texto en gerundio ("Proyectando…").
  - **Campos:** borde `#D4D4D4`, foco con borde rojo y halo; error con borde `danger` y mensaje debajo que dice qué hacer; los datos que vienen de la API o de la BD en solo lectura (fondo `#F9F9FA`).
  - **Estados del expediente** (`PLN-RN-060`), siempre con ícono y texto: `en_captura` neutral; `validado`, `entrevistado`, `proyectado`, `optimizado` y `en_riesgos` info (azul); `observado` warning; `en_comite` review (morado); `aprobado` success; `rechazado` danger; `descartado` neutral tachado.
  - **Panel de resumen** (riel de 320 px a la derecha, en los pasos 1 a 7; aprobado por Scott el 2026-12-03): código del expediente, actividad, estado, monto, plazo, factor, cuota límite, cuota adaptada más alta y avance de los pasos. **Solo muestra datos guardados en Supabase o que devolvió la API**; lo que aún no existe va como "—". Debajo de 1024 px pasa arriba del trabajo.
  - **Lo que la guía trae y Planify no usa** (manda el Spec Pack): cálculos en vivo en el panel de resumen (la web no calcula, P-3), autocompletar con RENIEC, OCR, consulta a centrales, autoguardado cada 30 s, modo sin conexión, atajos de teclado, exportar a Excel (salvo el cronograma, P-008), calificación SBS y score. Se dice "expediente", no "solicitud" (`04`).
  - **Solo modo claro** (la guía no define oscuro).
- **Responsivo:** la demo se presenta en laptop, pero la web se adapta desde 360 px. Menos de 1024 px: el panel de resumen pasa arriba del trabajo y se puede plegar. Menos de 768 px: botones y campos de 44 px, los pasos muestran solo números (y el nombre del paso actual), las tablas se desplazan de lado y las tarjetas de números van una debajo de otra. El lienzo tiene "Proyección en celular (390 px)" como referencia.
- **Paginado en las listas** (`PLN-PA-077`): las tablas que son listas que crecen (bandeja y bitácora) muestran debajo "Filas por página 25 · 50 · 100", el rango ("1–25 de 40") y los botones ‹ ›. Se traen completas y se paginan en el navegador. Las tablas de un plan (proyección, cronograma, meses importados) **no** se paginan: tienen como máximo 24 filas y se leen completas para ver el ciclo.
- **Textos de pantalla:** una línea debajo del título, en lenguaje simple. Los nombres técnicos de campos de la API no aparecen en pantalla.
- **Pasos del expediente:** 1 Registro · 2 Datos del negocio · 3 Validación · 4 Entrevista · 5 Proyección · 6 Cronograma · 7 Reporte. Un paso se habilita solo cuando el estado del expediente lo permite (`PLN-RN-060`).
- **Nada de cálculos en la web:** cuotas, fases, capacidad e indicadores vienen de la API (P-3). Para el stress test, la web solo pinta los resultados que ya vienen en `stress_test` y en `capacidad`.
- **Cargando:** cada llamada a la API muestra un estado de carga; si tarda más de 3 s, el texto dice qué está haciendo ("Proyectando 12 meses…").
- **Errores:** el `detail` de la API (`application/problem+json`), el `error` de una respuesta con `status: "error"` o el `mensaje` de la RPC se muestran tal cual, en un aviso. Si el archivo no se puede leer, se ofrece "Cargar manualmente"; si falla la entrevista, "Completar a mano".
- **Confirmación** antes de lo que no se puede deshacer: enviar a Riesgos, conforme, aprueba y rechaza.
- **Formato:** montos con separador de miles y 2 decimales en las tablas (`S/ 1,445.69`); sin decimales en los indicadores grandes (`S/ 1,446`); fechas `dd/MM/yyyy`; porcentajes sin decimales en los indicadores (`96%`) y con 1 en las tablas.
- **Pie fijo** en las pantallas 5, 6 y 7 y en el PDF: "Simulación con datos sintéticos. TEA, factor y seguro son ilustrativos; no representan condiciones de Caja Trujillo." (`PLN-RN-053`).
- **Modo demo:** etiqueta "Modo demo" en la franja superior cuando `VITE_MODO_DEMO=true`. Con la API real, etiqueta "Conectado" si `GET /health` responde `ok` y "Sin conexión al cálculo" si no. **Los textos de pantalla no mencionan la API ni la base de datos** (lo pidió Scott el 2026-12-04): se dice "Planify" o "el servicio de cálculo". En modo demo solo se pueden probar los valores grabados: factor 0.80, 0.85 o 0.95, y 0, 1 o 2 meses sin pago. Con otro factor, aviso: "En la demo solo se pueden probar los factores 0.80, 0.85 y 0.95" y no se proyecta.
- **Textos de la API:** `motivo`, `alertas`, `explicacion`, `restricciones_incumplidas`, `resumen_ejecutivo` y `recomendacion_asesor` se muestran tal cual, sin reescribirlos.
- **Consola de JSON** (opcional, P3): panel derecho con pestañas Entrada / Salida / Expediente completo y botón Copiar. Se oculta con un interruptor "Ver API".

## P-001 · Login
**Fuera del MVP** (`PLN-PA-080`): solo si da el tiempo. Mientras tanto la web entra sola y el perfil se elige con "Ver como" (reglas comunes).

## P-002 · Bandeja de expedientes
Ruta `/expedientes` · HU-001 · Se trae completa (pocos expedientes) y se filtra en el navegador.
- **Filtros:** estado (chips, incluido "Descartados") y búsqueda por código o negocio.
- **Columnas:** código, negocio, actividad, monto, plazo, estado (con color), última actualización.
- **Botones:** "Nuevo expediente" (solo Asesor). Clic en una fila → abre el paso que corresponde al estado.
- **Paginado:** 25 filas por página, con selector 25 · 50 · 100 y el rango ("1–25 de 40").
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
- **Orden de la pantalla** (para que no se vea cargada; `PLN-PA-076`): antes de proyectar (la única decisión) → 3 indicadores → gráfico → diagnóstico en una línea → secciones plegadas "Ver cómo se calculó" (sustento) y "Ver mes a mes" (tabla). Monto y plazo vienen del expediente y no se piden aquí.
- **Indicadores:** cuota límite (`cuota_limite_base`, con `factor_aplicado`; KPI principal) · utilidad neta estimada (`utilidad_promedio_historica`) · cimas / valles / transiciones (`resumen`). Si `resumen.confianza_media` es mayor que 0, aviso naranja "N meses con confianza media". El método (`metodo`) va en texto pequeño dentro del sustento.
- **Alertas** de la proyección, si las hay, en aviso naranja.
- **Gráfico:** barras por periodo coloreadas por fase (rojo = cima, rosa = transición, gris = valle), con una barra gris clara delgada del mismo mes del año anterior, y **dos líneas horizontales** (`ReferenceLine` de Recharts): utilidad neta estimada (continua, `tinta-2`) y cuota límite (punteada, tinta), cada una con su monto en la etiqueta. Valores de la API (RN-019); si falta uno, esa línea no se dibuja.
- **Tabla** (plegada, "Ver mes a mes"): periodo, mes, ingresos, costos, utilidad neta, índice estacional (`indice_estacional`), fase (etiqueta) y confianza. "Otras deudas" y "Capacidad base" solo si algún mes trae otras deudas mayores que 0 (si no, capacidad base = utilidad y la columna se repite).
- **¿Por qué esta proyección? · Sustento** (pedido del funcional, `PLN-PA-074`): debajo del gráfico, el **diagnóstico** (`posicion_actual_macrociclo.diagnostico`) siempre visible; el resto, plegado en "Ver cómo se calculó": el **método** (`metodo`), sector y zona (`sector_cliente`, `actividad_zona`), y una tarjeta por cada paso de `extract_by` con `paso` y `nombre` como título, `sustento` como texto y `ejecutado_por` y `fuentes` en letra mono pequeña. Todo **tal cual lo devuelve la API**: la web no redacta ni calcula el sustento. Si `extract_by` viene vacío, la tarjeta muestra solo el diagnóstico y el método.

## P-008 · Cronograma
Ruta `/expedientes/:id/cronograma` · HU-009, HU-010
- **Lo ya definido no se vuelve a pedir** (`PLN-PA-076`): monto y plazo vienen del expediente (Registro); factor y meses sin pago, de la proyección (P-007). Arriba, una sola línea en solo lectura: "S/ 15,000 · 12 meses · factor 0.85 · 0 meses sin pago · TEA 30% y seguro 0.08% ilustrativos", con el enlace "Cambiar en Proyección" · botón "Generar cronograma" (la única acción). Si el factor cambió después de proyectar: aviso naranja "Cambiaste el factor: vuelve a proyectar" y el botón deshabilitado (RN-017).
- **Orden de la pantalla:** veredicto → 3 indicadores → gráfico → tabla resumida → secciones plegadas "Ver detalle de cada cuota", "Comparar cuota fija y adaptada" y "¿Y si caen las ventas?" (stress test).
- **Monto o plazo distintos solo por propuesta de la API:** si el plan no es viable, los botones de `sugerencias` ("Aplicar S/ 29,300", "18 meses", "24 meses") generan una versión nueva con ese monto o plazo. El asesor no escribe otro monto ni elige otro plazo en esta pantalla.
- **Solicitado vs. propuesto:** si el monto o el plazo difieren de lo que pidió el cliente, se muestran los dos ("Solicitado: S/ 30,000 · 12 meses → Propuesto: S/ 30,000 · 18 meses"). Lo solicitado no se sobrescribe.
- **Guion de la demo** (`PLN-PA-052`): se usan **dos expedientes ya cargados** en la bandeja, sin botones de escenario: el caso dorado (S/ 15,000 a 12, viable; ahí se muestra el stress test) y el mismo negocio con S/ 30,000 a 12 (no viable). En el segundo, "Aplicar S/ 29,300" muestra el aviso "Plan viable pero al límite" como valor de Planify (no como éxito), y se cierra con "18 meses", el plazo más seguro.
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
- **Indicadores (3):** **cuota adaptada más alta** (KPI principal, cifra de 32 px, con la más baja como texto debajo: son la mayor y la menor `cuota` de la tabla, elegir dos valores de la lista no es un cálculo) · cuota fija · meses en que la cuota fija supera la capacidad (`comparacion.meses_sobre_capacidad`, fija → adaptada).
- **Comparar cuota fija y adaptada** (plegada): tabla de dos columnas (fija · adaptada) con máx. cuota ÷ utilidad, TCEA (viene en porcentaje), intereses y seguros, de `comparacion`.
- **Stress test** (plegado, "¿Y si caen las ventas?"): selector 0% / −10% / −20% / −30% / **El Niño** → "meses sobre capacidad: fija N · adaptada N" (0% de `comparacion.meses_sobre_capacidad`; −10% a −30% de `stress_test`; El Niño de su entrada en `stress_adicional`, mostrada tal cual, `PLN-PA-059`). El asesor de Caja Trujillo lo señaló como el riesgo climático clave de la zona. Otros escenarios de `stress_adicional` (retraso de campaña) se muestran debajo como lista.
- **Gráfico** (Recharts): barras de capacidad, línea punteada de la cuota fija (`cuota_fija` de cada fila), línea de la cuota adaptada y puntos naranjas donde una cuota supera la capacidad del periodo. Los puntos se marcan solo sin estrés; con estrés, el gráfico no cambia y se leen los conteos del selector (la web no recalcula capacidades).
- **Tabla:** a la vista, N°, fecha, capacidad, cuota fija, cuota adaptada y fase. En "Ver detalle de cada cuota" (plegado) se agregan días, seguro, interés, capital, saldo y explicación (`explicacion`, en texto pequeño o al pasar el cursor). Columnas "Interés diferido" y "Seguro diferido" solo si alguna fila los trae > 0 (`PLN-RN-003`). Celdas de cuota mayores que la capacidad de su fila en naranja. Filas con `cuota` 0 por mes sin pago con la etiqueta "Sin pago".
- **Descargar cronograma (Excel)** (`PLN-PA-077`): botón secundario sobre la tabla, solo cuando hay un cronograma generado. Crea con SheetJS (ya instalado) el archivo `cronograma-<código>-v<versión>.xlsx` con: una cabecera (código del expediente, monto, plazo, factor, meses sin pago, versión, fecha), todas las columnas de la tabla y del detalle con los valores **tal cual los devolvió la API** (sin fórmulas ni cálculos) y el pie de `PLN-RN-053`. Sin nombre, DNI ni RUC del cliente. Es solo la versión que se ve en pantalla.
- **Botón:** "Generar reporte →" o "Reportar como inviable →" (este pide un comentario obligatorio del asesor, `PLN-RN-012`).

## P-009 · Reporte y decisión
Ruta `/expedientes/:id/reporte` · HU-011, HU-012, HU-013
- **Cabecera:** nombre del negocio · código · estado.
- **Resumen ejecutivo** (`resumen_ejecutivo`) con la etiqueta de origen tomada de `narrativa_generada_por`.
- **Recomendación** (`recomendacion_asesor`) y **criterio por fase** (`explicaciones_por_fase`: cima, transición, valle).
- **Indicadores:** viable / no viable · monto y plazo · meses sobre capacidad (fija → adaptada) · alertas.
- **Gráfico y cronograma** (los mismos de P-008, en solo lectura).
- **Alertas** de la entrevista, la proyección, el cronograma y el reporte (`alertas`). Además, si el factor quedó por encima del sugerido: "Factor sobre la matriz: 0.95 (sugerido 0.85 · F-2026-01)" con el comentario del asesor (dato del expediente, RN-017).
- **Bitácora:** lista de eventos (fecha, usuario, evento), del más reciente al más antiguo, con el paginado de las listas.
- **Botones según el perfil y el estado:** Asesor: "Descargar PDF" · "Enviar a Riesgos". Riesgos: "Conforme" · "Observa" (con comentario obligatorio). Comité: "Aprueba" · "Observa" · "Rechaza" (solo en `en_comite`; con un plan no viable, "Aprueba" no aparece, `PLN-RN-061`). En `observado`, el Asesor ve el comentario y el botón "Corregir y volver a enviar" (el reenvío va a Riesgos, `PLN-RN-066`).
- **CSS de impresión:** oculta los pasos, la consola y los botones; una página A4 vertical para el resumen e indicadores, y otra para el cronograma.
