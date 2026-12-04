# 04 · Glosario

> Clase 1 · v0.1 · Qué significa cada palabra del Spec Pack, para que el negocio, los desarrolladores y los agentes la entiendan igual.
> Si un término no se puede definir todavía, va a `05-preguntas-abiertas`.
> En el código y en el JSON se usa el nombre de la columna "En el código" (snake_case, en español).

## Negocio y crédito

| Término | En el código | Qué significa |
|---|---|---|
| Caja Trujillo | — | Caja municipal que propone el reto NEG-01. Planify es una propuesta para ella; no usa sus sistemas ni sus datos. |
| Cliente MYPE | `cliente` | Dueño de una micro o pequeña empresa que solicita el crédito. Es el beneficiario; no usa el sistema. |
| Negocio | `negocio` | La actividad del cliente: nombre comercial, actividad, CIIU, distrito, antigüedad y régimen. |
| Expediente | `expediente` | La carpeta de una solicitud de crédito: cliente, negocio, solicitud, archivo y meses importados, entrevista, proyección, cronogramas, decisiones y bitácora. Tiene un código (`EXP-2027-0001`) y un estado (`PLN-RN-060`). |
| Solicitud | `solicitud` | Lo que el cliente pide: tipo de operación, producto, monto, plazo y destino. |
| Tipo de operación | `tipo_operacion` | `admision` (cliente nuevo), `ampliacion` (más crédito a un cliente vigente) o `recuperacion` (nueva evaluación de un cliente con dificultades). |
| CIIU | `ciiu` | Código de la actividad económica (por ejemplo, 1520 = fabricación de calzado). Sirve para elegir el perfil del sector. |
| Monto | `monto` | Capital desembolsado, en soles. |
| Plazo | `plazo_meses` | Número de cuotas mensuales. En la demo: 6, 9, 12, 18 o 24. |
| TEA | `tea` | Tasa efectiva anual, constante durante todo el crédito. En la demo: 30% (ilustrativa). |
| TCEA | `tcea` | Tasa de costo efectivo anual: incluye el interés y el seguro (`PLN-RN-008`). |
| Seguro de desgravamen | `seguro` | Seguro que cubre la deuda si fallece el titular. En la demo: 0.08% mensual sobre el saldo (ilustrativo). |
| Saldo | `saldo` | Capital pendiente de pago. |
| Cuota | `cuota` | Lo que el cliente paga en una fecha: seguro + interés + capital. |
| Cuota fija | `cuota_fija` | Cuota igual todos los meses (el método de hoy). En Planify solo se calcula para comparar. |
| Cuota adaptada | `cuota` (del plan adaptado) | Cuota del cronograma de Planify: cambia cada mes según la capacidad del negocio. |
| Cronograma | `cronograma` | Lista de cuotas con número, fecha, días, seguro, interés, capital y saldo. |
| Producto | `producto` | Tipo de crédito MYPE que se solicita (capital de trabajo o activo fijo). En el MVP solo se registra; no cambia el cálculo. |
| Régimen tributario | `regimen` | Régimen del negocio ante SUNAT (NRUS, RER, RMT u otro). Solo se registra. |
| Monto solicitado | `monto_solicitado` | Lo que pidió el cliente. Se registra al crear el expediente y no se sobrescribe. |
| Monto propuesto | `monto_propuesto` | Lo que el asesor propone tras el cronograma (por ejemplo, el monto máximo viable). Puede ser distinto del solicitado. |
| Desembolso | `desembolso` | Fecha en que se entrega el dinero. En la demo: 15/01/2027. |

## Capacidad y ciclo

| Término | En el código | Qué significa |
|---|---|---|
| Archivo mensual | `archivos_importados` | El Excel (`.xlsx` o `.csv`) que sube el asesor con una fila por mes: Mes, Ventas, Costo de ventas, Margen bruto %, Gastos del negocio, Utilidad neta operativa, Saldo disponible, Fuente del dato y Observación (`PLN-RN-020`). |
| Mes importado | `meses_importados` | Una fila del archivo (o de la carga manual) ya guardada: ventas, costo de ventas, gastos del negocio y utilidad del archivo, con su estado (pendiente, validado o excluido). Guarda lo que trajo el archivo y los valores finales. |
| Cuadre | `no_cuadra` | Comprobación de la BD: ventas − costo de ventas − gastos del negocio debe dar la utilidad del archivo (tolerancia S/ 1). Si no, el mes queda pendiente (`PLN-RN-021`). |
| Fuente del dato | `fuente`, `fuente_tipo` | De dónde sacó el asesor el mes ("Libreta de ventas", "Estimado por entrevista"…). Si empieza con "Estimado", el mes es `estimado` y se confirma (`PLN-RN-022`). |
| Saldo disponible | `saldo_disponible` | Columna del archivo: utilidad − gastos familiares + otros ingresos del hogar − cuotas de otras deudas. Se guarda y se muestra; si la API la usa, lo decide el Dev API (`PLN-RN-027`, `PLN-PA-064`). |
| Serie mensual | `historico_mensual` | Ventas, compras, gastos fijos (`fijos`) y utilidad neta (`un`) de cada mes evaluado con datos, tomada de los meses importados validados (vista `v_historico_mensual`). |
| Utilidad neta (UN) | `utilidad_neta` (en el histórico: `un`) | Ventas − compras − gastos fijos de un mes. |
| Capacidad base | `capacidad_base` | Utilidad neta − cuota de otras deudas. |
| Factor de capacidad | `factor_capacidad` | Parte de la utilidad que se puede comprometer en la cuota. La matriz lo sugiere y el asesor lo puede editar (0 < factor < 1, con comentario). En la demo: 0.85 (ilustrativo). |
| Sustento de la proyección | `extract_by`, `posicion_actual_macrociclo.diagnostico` | Explicación paso a paso de cómo la API estimó la proyección (fuentes, cifras clave). La web la muestra tal cual en "¿Por qué esta proyección?" (`PLN-PA-074`). |
| Índice estacional | `indice_estacional` | Cuánto vende un mes respecto del promedio (1.80 = 80% más). Explica por qué un mes es cima o valle. |
| Cuota límite | `cuota_limite_base` | Utilidad neta estimada × factor. La calcula la API en la proyección; la web la dibuja como línea horizontal (`PLN-RN-019`). |
| Utilidad neta estimada | `utilidad_promedio_historica` | Utilidad neta mensual base que usa la API para proyectar (histórica o estimada). Línea horizontal del gráfico de la proyección. |
| Capacidad de pago | `capacidad` | `factor × capacidad base`. Ninguna cuota adaptada la supera (`PLN-RN-010`). |
| Holgura | `holgura` | Capacidad − interés − seguro de un periodo: lo que queda para amortizar capital. |
| Uso de holgura | `uso_holgura` | En la API: relación máxima cuota ÷ utilidad del plan adaptado. Cuanto más alta, menos margen ante una caída de ventas. (En el prototipo era α, el porcentaje de la holgura usado como capital.) |
| Explicación de la cuota | `explicacion` | Texto de la API que dice por qué una cuota es alta o baja. Se muestra tal cual. |
| Interés / seguro diferido | `interes_pendiente`, `seguro_pendiente` | Lo que la API deja sin cobrar en un valle extremo, sin sumarlo al saldo (`PLN-RN-003`). |
| Consolidado de la entrevista | `InterviewConsolidated` (`entrevista_actualizada`) | Datos estructurados de la entrevista: meses altos, bajos y de compra fuerte, campañas, gastos fijos, otras deudas y carga familiar. Lo usa la proyección. |
| Dictamen | `CommitteeReportResponse` | Respuesta de `/agent/reporte`: resumen ejecutivo, recomendación, criterio por fase, alertas y cifras. |
| Índice estacional | `indice_estacional` | Utilidad de un mes ÷ utilidad promedio. Mayor que 1 = mes mejor que el promedio. |
| Perfil sectorial | `perfil_sectorial` | Índices estacionales de referencia para una actividad y zona (datos sintéticos o públicos). |
| Proyección | `proyeccion` | Ingresos, costos, utilidad neta, fase y confianza de cada periodo del plazo. |
| Periodo | `periodo` | Cada mes del plazo, numerado desde 1. |
| Mediana | — | Interna de la API (`PLN-RN-043`, retirada del contrato). Referencia del prototipo: posición `n ÷ 2` contando desde 0; caso dorado 3,600. |
| Negocio volátil | — | Negocio cuya utilidad mensual varía mucho. La API lo informa en `alertas` si lo detecta (`PLN-RN-044`, retirada del contrato). |
| Cima | `cima` | Periodo de alta capacidad: se amortiza más capital. La fase la da la API. |
| Valle | `valle` | Periodo de baja capacidad: se cubren primero seguro e interés. |
| Transición | `transicion` | Periodo entre una cima y un valle. |
| Confianza | `confianza` | En un mes de la serie: 1, o `confianza_estimado` (0.7) si el dato es estimado. En un periodo proyectado: `alta`, `media` o `baja` (`PLN-RN-042`). |
| Stress test | `stress_test` | Simulación de una caída de la utilidad de 10%, 20% y 30% para contar en cuántos meses cada plan supera la capacidad. |
| Viable | `viable` | Existe un cronograma que cumple todas las reglas. |
| Voluntad de pago | `voluntad_pago` | Evaluación del asesor sobre si el cliente **quiere** pagar (no si puede): `positiva`, `observada` o `negativa`, a partir de referencias de campo. Se evalúa antes que la capacidad (`PLN-RN-070`). Viaja a la API como `favorable`, `observada` o `desfavorable` (`PLN-RN-073`). |
| Referencia | `referencias` | Opinión recogida en campo sobre el cliente: historial crediticio, redes sociales, vecinos, negocios cercanos o similares que lo conocen, proveedor, cliente, trabajo u otra; con resultado y comentario. Planify no consulta centrales ni redes: lo anota el asesor. |
| Mes sin pago ("hueco") | `meses_sin_pago` → `max_meses_oportunidad_nula` | Mes del cronograma con cuota S/ 0. El asesor elige 0, 1 o 2 antes de proyectar; la API los ubica en los valles (`PLN-RN-018`). |
| Estado civil | `estado_civil` | Dato del cliente para la evaluación del asesor. No viaja a la API (`PLN-RN-072`). |
| Tiempo en el sector | `tiempo_sector_anios` | Años del cliente en el rubro (no la antigüedad del negocio). No viaja a la API hasta que el contrato lo tenga (`PLN-PA-069`). |
| Descarte | `descartado` | Estado final de un expediente que el asesor no continúa, con motivo auditado (`PLN-RN-071`). |
| Matriz de factores | `factores_capacidad` | Tabla de factores de capacidad por actividad, producto y rango de monto, con versión y vigencia (`PLN-RN-017`). |
| Fenómeno El Niño | `stress_adicional` | Escenario de estrés climático que devuelve la API; el asesor de Caja Trujillo lo señaló como riesgo clave de la zona. |
| Monto máximo viable | `monto_maximo_viable` | El mayor monto (múltiplo de S/ 100) que es viable con el plazo pedido; 0 si ninguno lo es. Caso dorado a 12 meses: S/ 29,400. |
| Restricción incumplida | `restricciones_incumplidas` | Código de la regla que falla en un plan no viable: `capacidad_insuficiente`, `cuota_excede_capacidad`, `diferimiento_excesivo` o `tea_excede_tope_bcrp`. |
| Sugerencias | `sugerencias` | En un plan no viable: `monto_maximo_viable` al plazo pedido y `plazos_viables` para el monto pedido. `null` si es viable. |
| Plan al límite | — | Plan viable con `uso_holgura` ≥ 0.85 o con interés o seguro diferido: una caída de ventas lo pone en riesgo. |

## Personas y proceso

| Término | En el código | Qué significa |
|---|---|---|
| Asesor de Negocios | `asesor` | Usuario principal: arma el expediente y la propuesta. |
| Riesgos | `riesgos` | Analista que valida supuestos y reglas; da `conforme` u `observa`. |
| Comité | `comite` | Comité de créditos: `aprueba`, `observa` o `rechaza`. |
| Observación | `observa` | Devolución al asesor con un comentario; el expediente pasa a `observado` y el reenvío vuelve siempre a Riesgos (`PLN-RN-066`). |
| Retroceder | `estado_retrocedido` | El asesor corrige un paso anterior antes de enviar; el expediente vuelve a `validado` o `entrevistado` y los cálculos previos quedan como versiones históricas (`PLN-RN-065`). |
| Bitácora | `bitacora` | Registro de cada acción del expediente: quién, qué y cuándo. Solo se agregan registros. |

## Técnicos

| Término | En el código | Qué significa |
|---|---|---|
| Web | `planify-web` | La aplicación React que usan los 3 perfiles. Guarda los datos en Supabase y llama a la API. |
| API Planify | "Planify AI Agent Service" | Servicio del Dev API (FastAPI + Google ADK + Gemini) sin BD propia, publicado en `https://planify-caja-trujillo.fastapicloud.dev`: recibe JSON y devuelve JSON. Hace la entrevista, la proyección, el cronograma y el dictamen. |
| Proxy de la API | `/api/planify` | Función del repo web que agrega la llave `X-API-Key` del lado del servidor, para que la llave nunca llegue al navegador (`07` §3.0). |
| Contrato | `/openapi.json` | Rutas y esquemas JSON de la API publicada (`07` §3). La web genera sus tipos con `npm run sync-contrato`. |
| Fixture | `src/demo/fixtures/` | Respuesta real de la API para el caso dorado, grabada con `scripts/grabar-fixtures.js`. Sirve para el modo demo y como mock en la web. No se edita a mano. |
| OCR | `ocr` | Lectura de fotos de libretas con un modelo de visión. La API lo ofrece, pero **no se usa en el MVP** (fase 2, `PLN-PA-067`). |
| Pasarela de IA | `api/ia/` | Única parte del código que llama a un modelo externo: quita los datos personales, versiona los prompts y valida la salida contra su esquema. |
| Modo demo | `VITE_MODO_DEMO` | La web usa los fixtures en lugar de llamar a la API, para presentar aunque falle la red. |
| Caso dorado | — | El caso de referencia del taller de calzado (`01`), con resultados exactos que las pruebas deben reproducir. |
| Supabase | `supabase/` | Servicio que da la BD PostgreSQL, el almacenamiento de los archivos Excel (Storage) y el login (Auth). |
| RLS | — | Row Level Security: reglas de PostgreSQL que deciden qué filas puede ver o cambiar cada usuario. |
