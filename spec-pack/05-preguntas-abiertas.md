# 05 · Preguntas abiertas

> Clase 1 · Lo que todavía no se sabe y a quién preguntar.
> Cuando una pregunta se responde, se anota la respuesta y la fecha, y se lleva al archivo que corresponda.
> **Bloquea:** sin la respuesta, no se puede empezar la tarea indicada.
> El 2026-12-02 el equipo respondió la revisión general. El 2026-12-03 la web se adaptó a la API publicada por el Dev API (PA-042…047).

## Abiertas

| ID | Pregunta | Por qué importa | A quién | Estado |
|---|---|---|---|---|
| PLN-PA-059 | Dev API: ¿qué forma tiene la entrada **El Niño** de `stress_adicional` (campos, cómo se identifica)? | La pantalla debe mostrar El Niño como opción del stress test (P-008) | Dev API | Pendiente. Mientras tanto, El Niño se muestra con lo que traiga `stress_adicional` |
| PLN-PA-061 | ¿Qué **plazos** usa de verdad este producto? El asesor mencionó de 3 a 36 meses; hoy usamos 6, 9, 12, 18 y 24 | Cambia el CHECK de la BD, el selector del cronograma y `plazos_viables` | Asesor de Caja Trujillo | Pendiente. Mientras tanto, el MVP sigue con 6, 9, 12, 18 y 24 |
| PLN-PA-062 | ¿Cuántas **referencias mínimas** pide el asesor para dar la voluntad por positiva (hoy 2) y qué **factores** usa por tipo de negocio, producto y monto (hoy 0.85 para todo)? | Son la semilla de `parametros.referencias_minimas` y de `factores_capacidad` (RN-017, RN-070) | Asesor de Caja Trujillo / Riesgos | Pendiente; valores ilustrativos en la demo |
| PLN-PA-063 | ¿El **formato del Excel** es definitivo? Hoy: Mes, Ventas (S/), Costo de ventas (S/), Margen bruto %, Gastos del negocio (S/), Utilidad neta operativa (S/), Saldo disponible (S/), Fuente del dato y Observación del asesor | Cambia la lectura (RN-020), la plantilla (T-005) y la tabla `meses_importados` | Colega del equipo | Pendiente. Mientras tanto, se construye con este formato |
| PLN-PA-064 | Dev API: ¿la API recibirá el **saldo disponible** por mes (por ejemplo, `saldo_disponible` en `historico_mensual`) y lo usará para la capacidad? | Hoy el contrato no lo tiene; el caso dorado se mantiene con la capacidad actual | Dev API | Pendiente. Mientras tanto, la web lo guarda y lo muestra, pero no lo envía (RN-027) |
| PLN-PA-065 | Dev API: ¿qué `confianza` debe llevar un mes **estimado** ("Estimado por entrevista")? Hoy la web envía 0.7 (`parametros.confianza_estimado`) | La API la usa en la proyección; un valor distinto cambia la confianza de los periodos | Dev API | Pendiente; 0.7 ilustrativo |
| PLN-PA-068 | Dev API: en un mes con **cuota S/ 0** (`max_meses_oportunidad_nula`), ¿qué pasa con el interés y el seguro de ese mes? ¿Se difieren sin capitalizar (como `interes_pendiente`) y en qué campo de la fila se ve? | La web debe mostrarlo en la tabla y el Comité debe entender el costo; capitalizar contradice `PLN-PA-057` | Dev API | Pendiente. Mientras tanto, la web muestra la fila tal cual con la etiqueta "Sin pago" |
| PLN-PA-069 | Dev API: ¿quiere recibir el **tiempo en el sector** del cliente (años en el rubro)? Hoy el contrato solo tiene `antiguedad_anios` del negocio. El estado civil no se enviará (dato personal) | El asesor lo usa para evaluar; podría mejorar el perfil de riesgo | Dev API | Pendiente. Mientras tanto, se guarda y se muestra, sin enviarse |

## Respondidas



| ID | Pregunta | Respuesta (2026-12-02) | Llevado a |
|---|---|---|---|
| PLN-PA-066 | ¿Con qué se lee el Excel en el navegador? | **SheetJS** (`xlsx`), dependencia aprobada por Scott (2026-12-03). Convierte las filas en JSON; la BD valida | `07` §1, T-042 |
| PLN-PA-072 | ¿El asesor puede editar el factor de capacidad? | **Sí** (Scott, 2026-12-03; reemplaza PA-029 para el factor): la matriz lo sugiere, el asesor lo edita antes de proyectar con **0 < factor < 1** (rango de la API) y **comentario obligatorio**; puede subirlo sobre el sugerido con alerta en el reporte. El mismo factor va a la proyección y al cronograma. La cuota límite y la utilidad neta estimada las devuelve la API (`cuota_limite_base`, `utilidad_promedio_historica`) y se dibujan como líneas horizontales. | `02` A-20, `03` RN-017, RN-019, RN-063, `04`, `06` HU-008, HU-009, `07` §2, §3.2, §3.3, `09` P-007, P-008, P-009 |
| PLN-PA-070 | ¿Se usan las consultas externas en vivo de la proyección (`aplicar_consulta_externa`: INEI vía BCRP, SBS, Cámara de Comercio)? | **No en el MVP** (2026-12-03), por la misma razón que el clima: los números de la demo deben ser estables. La web envía `false` siempre (viene en `true` por defecto). | `07` §3.2 #4, CLAUDE.md |
| PLN-PA-071 | ¿Cómo viaja la voluntad de pago a la API? | Con el campo `voluntad_pago` que ya tiene el contrato (2026-12-03): `positiva` → `favorable`, `observada` → `observada`, `negativa` → `desfavorable`; cantidad y fuentes de referencias, y el comentario del asesor como resumen, sin nombres, DNI ni teléfonos (RN-073). | `03` RN-073, `07` §3.2 |
| PLN-PA-067 | ¿Se usa el OCR en el MVP? | **No** (decisión del equipo, 2026-12-03): el asesor ya tiene los datos consolidados por mes y sube un Excel. Las reglas de revisión pasan a la BD: cuadre de cada mes, dato estimado y mes fuera del periodo (RN-020…027, opción aprobada por Scott). El caso dorado no cambia; el saldo disponible queda para el Dev API (PA-064). Con esto **ya no se necesitan** PA-050 y PA-054 (atípico) ni T-064, T-032 y T-041 | `00`, `02`, `03`, `04`, `06`, `07`, `08`, `09`, `CLAUDE.md`, `scripts/grabar-fixtures.js` |
| PLN-PA-055 | ¿Se adoptan las sugerencias del asesor de Caja Trujillo (artifact "Flujo plan de pagos cíclico")? | **Sí, las compatibles** (2026-12-03): voluntad de pago antes que la capacidad (RN-070), descarte temprano con motivo (RN-071), matriz de factores versionada (RN-017), catálogos de distrito y CIIU, estrés El Niño visible (P-008) y máximo de meses seguidos sin cubrir interés (RN-016). Las que chocan con lo acordado quedan como PA-056 a PA-058; las de la API, como PA-059 y PA-060. | `02`, `03`, `04`, `06`, `07`, `08`, `09`. La **carga familiar** queda a criterio del Dev API (si la descuenta y cómo); la web no la pide ni la muestra aparte (2026-12-03) |
| PLN-PA-056 | ¿Cuota cero en los valles (sin pagar ni el interés)? | **Sí, hasta 2 meses** (cambio de Scott, 2026-12-03; reemplaza el "no" del mismo día): el asesor elige 0, 1 o 2 meses sin pago antes de proyectar y viajan como `max_meses_oportunidad_nula`. El diferimiento por falta de caja sigue con tope 2 (`max_meses_diferimiento`). | `02` A-21, `03` RN-016, RN-018, `07` §3.2 #5, `09` P-007, P-008 |
| PLN-PA-057 | ¿Se capitaliza el interés de los meses sin pago? | **No** (2026-12-03, aprobado por Scott). Lo diferido nunca se suma al saldo: capitalizar subiría la TCEA y es difícil de defender ante Riesgos y el jurado. | `03` RN-003 |
| PLN-PA-058 | ¿Aprobación por niveles de autonomía según el monto? | **Fase 2** (2026-12-03, aprobado por Scott). En el MVP todo expediente pasa por Riesgos y Comité: el flujo completo luce más en la demo. | `02` "NO entra" |
| PLN-PA-060 | ¿Ciclo armado con series públicas (INEI, BCRP, SBS, ENFEN)? | **Fase 2** (2026-12-03, aprobado por Scott). En el MVP, perfil sectorial sintético; queda como mejora del modelo del Dev API. | `02` "NO entra", fases futuras |
| PLN-PA-052 | ¿Qué se muestra en la demo para el caso inviable? | **Guion propuesto por el agente y aprobado por Scott** (2026-12-03): stress test solo con S/ 15,000 a 12 (fija 1 → 5 meses con −30%, adaptada 0). S/ 30,000 a 12 → no viable con sugerencias. Aplicar S/ 29,400 → "viable pero al límite", presentado como valor de Planify (avisa lo que una herramienta tradicional aprobaría). Cierre con el plazo más seguro: entre 18 y 24 meses, el que no supere la capacidad en ningún mes con −10% (se decide al grabar los fixtures; si ninguno cumple, se envía con observación del asesor). | `09` P-008, `06` HU-014, script (escenario 30,000 a 24) |
| PLN-PA-054 | ¿Cómo detecta la API un `atipico`? | *(Ya no aplica: sin OCR en el MVP, PA-067.)* A partir de la **mediana de su mismo tipo dentro del mismo documento**; el `motivo` dice cuántas veces la supera. (2026-12-03) Las fotos de T-005 deben dejar el error de feb (200,000) muy por encima de esa mediana (unas 11 veces). | `03` RN-022, T-005 |
| PLN-PA-047 | ¿Se actualiza la constitución a la API publicada? | **Sí**, a pedido de Scott (2026-12-03): `00` v0.2 cambia P-2, P-4, P-8 y P-9. Sujeto a la aprobación del equipo (T-001). | `00` |
| PLN-PA-050 | ¿Puede el OCR marcar montos atípicos? | *(Ya no aplica: sin OCR en el MVP, PA-067.)* **Sí** (en código, falta desplegar; simulación entregada el 2026-12-03): `alerta: "atipico"`, `accion_sugerida: "verificar"`, `motivo` con la mediana de su tipo en el mismo documento, y `resumen.atipicos` con los `mov_id`. | `03` RN-022, `06` HU-004 CA-2, `07` §3.2 #2, `09` P-004, T-064 |
| PLN-PA-044 | ¿Puede `/agent/cronograma` devolver el monto máximo viable y los plazos viables cuando `viable` es `false`? | **Sí** (falta desplegar): `sugerencias: { monto_maximo_viable, plazos_viables }`; `null` si es viable. Monto al plazo pedido; plazos (12, 18, 24) para el monto pedido. Caso dorado: S/ 29,400 y [18, 24]. Agrega los códigos `diferimiento_excesivo` y `cuota_excede_capacidad`, y quita las alertas `riesgo_encarecimiento` y `recomendacion_reestructuracion_admision`. (2026-12-03) | `03` RN-012, RN-013, `07` §3.2 #5, `09` P-008, T-062 |
| PLN-PA-051 | ¿CORS? | Abierto para cualquier origen. La web no lo necesita (usa el proxy); se le puede pedir que lo cierre antes de la demo. (2026-12-03) | `07` §3.0 |
| PLN-PA-053 | ¿El caso dorado con la API da los mismos conteos que `01`? | Cuota fija exacta (1,445.69). Meses sobre capacidad de la fija: **1** (no 2) y **5** con −30% (no 6), porque la proyección mezcla 75% histórico y 25% sector. Se aceptan los valores de la API. Valores de `alerta` del OCR: `fecha_fuera_de_rango` (excluir) y `baja_confianza_ocr` (verificar). (2026-12-03) | `01`, `06` HU-009, HU-015, `07` §3.2, script |
| PLN-PA-042 | ¿Qué contrato manda: el de `07` §3 v1 o la API que publicó el Dev API? | **La API publicada** ("Planify AI Agent Service" v0.3.0, rutas `/agent/*`). La web se adapta a sus nombres, rutas y esquemas; se pide al Dev API solo lo que la web no puede resolver (PA-044). (2026-12-03) | `07` §3, `08`, CLAUDE.md |
| PLN-PA-043 | ¿Qué valores del caso dorado valen si la API usa otro optimizador (programación lineal en vez de α)? | El plan de **cuota fija** debe coincidir con `01`. El plan **adaptado** vale lo que devuelva la API, grabado con `scripts/grabar-fixtures.js`, siempre que cumpla los invariantes (cuotas ≤ capacidad, saldo final 0, más capital en cimas). La mediana y el coeficiente de variación pasan a ser internos de la API (RN-043, RN-044 retiradas del contrato). (2026-12-03) | `01`, `03` RN-011…015, RN-041…044, `06`, T-061 |
| PLN-PA-045 | ¿Se usan el clima, la voz, el chat y `/agent/evaluar`? | **No en el MVP.** La web envía `aplicar_ajuste_climatico: false` para que los números de la demo no cambien con el clima del día. Voz, chat y evaluación en una llamada quedan fuera (`02`). (2026-12-03) | `02`, `03` RN-040, `07` §3.2 |
| PLN-PA-046 | ¿Se acepta el interés o seguro diferido (`interes_pendiente`, `seguro_pendiente`)? | **Sí**, como lo devuelve la API, sin capitalizar; la web los muestra en la tabla y el reporte cuando son > 0. (2026-12-03) | `03` RN-003, `09` P-008 |
| PLN-PA-048 | ¿Cómo se usa la llave `X-API-Key` sin exponerla? | **Proxy en el repo web** (función de Vercel + proxy de Vite) que agrega la llave del lado del servidor y exige una sesión válida de Supabase. La llave vive en `PLANIFY_API_KEY`, nunca en `VITE_*`. (2026-12-03) | `07` §1.2, §3.0, T-063 |
| PLN-PA-049 | ¿Qué nombre del negocio viaja a la API, si `negocio.nombre` es obligatorio? | Uno **genérico** armado con la actividad ("Negocio de calzado"); nunca el nombre comercial ni el del cliente. `nombres_cliente_pii` no se envía. (2026-12-03) | `03` RN-052, `07` §3.2 |
| PLN-PA-009 | ¿Qué modelo de IA usa el producto y quién lo paga? | Lo elige, contrata y paga el **Dev API**; es parte de su repo. La web no tiene ningún gasto de IA ni llave: solo consume el contrato. | `00` §C, `04`, `07` §1, §1.2 |
| PLN-PA-012 | ¿El jurado podrá usar la demo por su cuenta? | **Sí, la demo integrada:** la web publicada llama a la API real publicada (lo de los dos devs juntos), con los 3 usuarios de prueba. El modo demo (respuestas grabadas) es solo el plan B si falla la red o la API. El gasto de IA lo cubre el Dev API. | `07` §1.2, T-059 |
| PLN-PA-001 | ¿Quién hace qué? | Dev Web = Scott Vasquez; Dev API e IA = OCR, entrevista, predictor, motor, optimizador y narrativa; los otros dos = Producto y pitch, y Datos y QA. | README, `08` |
| PLN-PA-002 | ¿Cuándo es el hackathon y cuánto dura? | Dura **2 días**. El Spec Pack, el contrato, los datos sintéticos y los fixtures (Etapa 0) se terminan antes. | `01`, `08` |
| PLN-PA-003 | ¿Criterios del jurado? | No se conocen los pesos, pero el foco es el **uso de IA y agentes**. La propuesta para reforzarlo se discute aparte. | `01`, T-056 |
| PLN-PA-004 | ¿Stack? | React + Vite + TypeScript, Supabase y FastAPI. | `07` §1 |
| PLN-PA-005 | ¿Perfil sectorial? | Sintético. Para el calzado, el perfil del sector es igual al índice del cliente (reproduce la serie de `01`); agro y ropa usan un perfil suavizado. | `03` RN-040, T-030 |
| PLN-PA-006 | ¿Redondeo? | Decimal exacto; se redondea solo al devolver. | `03` RN-006 |
| PLN-PA-007 | ¿El factor se aplica a la utilidad menos otras deudas? | Sí; el gasto del hogar se considera incluido en el factor 0.85. | `03` RN-010 |
| PLN-PA-008 | ¿Fechas de pago variables? | No en el MVP; fase 2 en el pitch. | `02` |
| PLN-PA-010 | ¿Uno o varios repositorios? | **Dos repos, uno por dev**, cada uno con sus agentes y sus commits. El Dev Web solo envía datos a la API publicada y muestra la respuesta. `contracts/` (openapi, fixtures, changelog) vive en el repo de la API; la web lo trae con `npm run sync-contrato`. | `00` P-2, P-9, `07` §1.1, T-003, T-017 |
| PLN-PA-038 | ¿Git? | Cada dev hace los commits de su propio repo (nunca el agente, `00` §C). Un cambio del contrato se avisa antes de publicar la API. | `07` §1.1 |
| PLN-PA-011 | ¿Despliegue? | Vercel + Render + Supabase; abrir `/v1/salud` 5 minutos antes de presentar. | `07` §1 |
| PLN-PA-013 | ¿Casos? | Calzado obligatorio (P1); agricultor y ropa si hay tiempo (P2). | `06` HU-016 |
| PLN-PA-014 | ¿Escenarios de estrés? | Solo caídas de 10%, 20% y 30%. | `03` RN-014 |
| PLN-PA-015 | ¿Retroceder un paso? | Solo el asesor y antes de enviar; movimiento → `validado`, entrevista → `entrevistado`; versiones anteriores se conservan; `rpc_retroceder_estado`. | `03` RN-065, `06` HU-017, `07` §2.2 |
| PLN-PA-016 | ¿Devolución por observación? | El asesor edita todo, genera un cronograma nuevo y el reenvío vuelve siempre a Riesgos. | `03` RN-066, `06` HU-012 |
| PLN-PA-017 | ¿Plan inviable? | Se envía con comentario obligatorio; el Comité solo rechaza u observa. | `03` RN-012, RN-061, `06` HU-010, HU-013 |
| PLN-PA-018 | ¿Entrevista sin IA? | Formulario manual con las 6 respuestas estructuradas. | `02` A-7, `03` RN-030, `06` HU-007, `09` P-006 |
| PLN-PA-019 | ¿Mediana? | Valor central superior (posición `n ÷ 2` desde 0): 3,600 en el caso dorado. Prohibido `statistics.median`. | `03` RN-043, `04`, T-018 |
| PLN-PA-020 | ¿Meses 13 a 24? | Se repite el índice del mismo mes, sin crecimiento. | `03` RN-040 |
| PLN-PA-021 | ¿Ingresos y costos proyectados? | Con el margen histórico del mismo mes. | `03` RN-040 |
| PLN-PA-022 | ¿Negocio volátil? | Coeficiente de variación > 0.6 (calzado 0.48, agro 0.83, ropa 0.40). | `03` RN-044, `04`, `07` §3 #7 |
| PLN-PA-023 | ¿Meses sin datos? | Mínimo 6 meses con datos; los faltantes con el índice del sector y confianza baja. | `03` RN-042 |
| PLN-PA-024 | ¿Holgura negativa? | Capital 0, cuota = seguro + interés, plan no viable. | `03` RN-011 |
| PLN-PA-025 | ¿Monto sugerido de un atípico? | `monto ÷ 10` si queda entre 0.5 y 2 veces la mediana de su tipo. | `03` RN-022 |
| PLN-PA-026 | ¿Fechas del cálculo? | `expedientes.fecha_desembolso` (demo 15/01/2027) y periodo evaluado (demo 2026). | `07` §2.1 |
| PLN-PA-027 | ¿Serie mensual? | Vista SQL `v_historico_mensual`; la web no suma. | `07` §2.1, §3.3 |
| PLN-PA-028 | ¿Regla del OCR en la BD? | Trigger que deja `pendiente` lo dudoso; solo cambia con `rpc_validar_movimiento`. *(Desde PA-067: trigger de `meses_importados` y `rpc_validar_mes`.)* | `03` RN-021, `07` §2.1 |
| PLN-PA-029 | ¿TEA y factor editables? | Solo lectura; se editan monto y plazo. **El factor pasó a editable** (PA-072, 2026-12-03); la TEA y el seguro siguen en solo lectura. | `09` P-008 |
| PLN-PA-030 | ¿Solicitado frente a propuesto? | Se muestran los dos; lo solicitado no se sobrescribe. | `04`, `07` §2.1, `09` P-008 |
| PLN-PA-031 | ¿Fuente del contrato? | Modelos Pydantic → `contracts/openapi.json` → tipos de la web; cambios en `contracts/CHANGELOG.md`. | `00` P-2, `07` §1.1, T-017 |
| PLN-PA-032 | ¿Nombres de los fixtures? | `contracts/fixtures/<caso>/<endpoint>__<variante>.req.json` / `.res.json`. | `07` §1.1 |
| PLN-PA-033 | ¿Escenarios del modo demo? | Los 4 grabados de la API: 15,000-12, 30,000-12, 29,400-12 (el monto máximo que sugiere la API), 30,000-18. | `06` HU-014, `09` P-008, T-007 |
| PLN-PA-034 | ¿Contra qué se valida el motor? | Contra el motor JS del prototipo; nunca se regeneran desde Python. | `00` P-4, T-007 |
| PLN-PA-035 | ¿`CLAUDE.md` para los agentes? | Uno por repo (`planify-web` y `planify-api`). | T-008 |
| PLN-PA-036 | ¿Prompts de IA? | Los escribe el Dev API en `api/app/ia/prompts/` con versión; el Spec Pack fija los esquemas de salida y la plantilla de la narrativa. | `07` §3 |
| PLN-PA-037 | ¿Pruebas de la BD? | Supabase dev + pgTAP, más una E2E con Playwright. | `07` §1.1, T-009, T-029, T-058 |
| PLN-PA-039 | ¿Eventos de la bitácora? | Lista cerrada con CHECK. | `03` RN-063, `07` §2.1 |
| PLN-PA-040 | ¿Código del expediente? | `EXP-{año}-{secuencia de 4 dígitos}` en `rpc_crear_expediente`. | `07` §2.1 |
| PLN-PA-041 | ¿Historias para agro y ropa? | `PLN-HU-016 · Cambio de caso de demo`. | `06` |

*Nota: la mediana del caso dorado es **3,600** (antes decía 3,800); la clasificación no cambia: 3 cimas, 6 valles y 3 transiciones.*
