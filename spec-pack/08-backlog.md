# 08 · Backlog

> Clase 2 · v0.1 · Tareas de menos de 2 horas, en orden, con su dueño, su origen y su condición de terminada.
> Dueños: **[WEB]** Dev Web · **[API]** Dev API e IA · **[DATA]** Datos y QA · **[PROD]** Producto y pitch.
> Se construye **de adentro hacia afuera**: primero el contrato y el motor, luego las pantallas del núcleo y al final la captura con IA.
> Una tarea a la vez por persona; el agente presenta el plan y se detiene para revisión. Estado: ⬜ pendiente · 🔄 en curso · ✅ terminada.
> **La API ya está publicada** ("Planify AI Agent Service", `PLN-PA-042`): las tareas de dueño **API** las resuelve el Dev API en su servicio, a su manera; aquí quedan como referencia de lo que la web espera. La web se adapta a su `openapi.json` (`07` §3).
> **El hackathon dura 2 días.** La Etapa 0 (Spec Pack, contrato, datos sintéticos y fixtures) se termina **antes** de empezar. Día 1: Etapas 1 y 2 (Hitos 1 y 2). Día 2: Etapa 3 hasta el mediodía y Etapa 4 en la tarde. Si a media mañana del día 2 la captura con IA no está, se presenta con carga manual + modo demo (P-5).

## Etapa 0 · Alinear (todos, antes del hackathon)

| ID | Tarea | Dueño | Viene de | Terminada cuando | Estado |
|---|---|---|---|---|---|
| PLN-T-001 | Aprobar `00` a `09` del Spec Pack | Todos | README | Los 4 dicen "aprobado" | ⬜ |
| PLN-T-002 | Aprobar el contrato: `07` §3 describe la API publicada; el Dev API confirma que la lectura es correcta | WEB + API | P-2, PLN-PA-042 | Los dos devs lo confirman | 🔄 web adaptada (2026-12-03) |
| PLN-T-060 | **Llave de prueba** de `X-API-Key` para el Dev Web (fuera del repo y del chat) | API | `07` §3.0 | El Dev Web la tiene en su entorno local | ⬜ |
| PLN-T-061 | **Grabar los fixtures** del caso dorado con `scripts/grabar-fixtures.js` contra la API real, y revisar que cumplen los invariantes (cuotas ≤ capacidad, saldo final 0, cuota fija 1,445.69) | WEB | E-1, HU-014, PLN-PA-043 | `src/demo/fixtures/calzado/` grabado y el script dice "invariantes OK" | ✅ 2026-12-03: 23 fixtures de la API v0.3.0; 3 revisiones del script corregidas (montos como texto; máximo viable 29,300) |
| PLN-T-062 | Agregar `sugerencias` (`monto_maximo_viable`, `plazos_viables`) a `/agent/cronograma` cuando `viable` es `false` | API | RN-013, PLN-PA-044 | Con S/ 30,000 a 12 meses trae 29,300 y [18, 24] | ✅ en el contrato publicado (2026-12-03); se confirma al grabar fixtures (T-061) |
| PLN-T-064 | ~~Alerta de monto atípico en el OCR~~ | API | RN-022, PLN-PA-050 | — | ❌ ya no se necesita: sin OCR en el MVP (`PLN-PA-067`); el error de feb lo detecta el cuadre de la BD (RN-021) |
| PLN-T-008 | Un `CLAUDE.md` por repo (apunta a `spec-pack/00` y a la sección C; comandos, estructura y reglas que aplican a ese repo) | WEB + API | P-1, P-6, P-9 | Un agente nuevo, sin más contexto, responde qué puede y qué no puede tocar | 🔄 web listo (`CLAUDE.md`, 2026-12-02) |
| PLN-T-009 | Proyecto Supabase **dev** (aparte del de la demo) donde los agentes pueden migrar y probar | WEB | C de `00` | Migraciones corren en dev; la demo no se toca | ✅ 2026-12-03: proyecto dev enlazado con la CLI; primera migración (`habilitar_pgtap`) aplicada con `supabase db push --remote` |
| PLN-T-003 | Crear los dos repos: `planify-web` (WEB) y la API (publicada por el Dev API), cada uno con su `spec-pack/` y `.gitignore` sin llaves | WEB + API | `07` §1.1 | Cada dev clona el suyo y ve la estructura | 🔄 web lista (2026-12-03): proyecto Vite en la raíz de `PLANIFY_EXTECH`, `build` y `sync-contrato` funcionan; git lo maneja Scott |
| PLN-T-004 | Serie sintética 2026 del caso dorado por mes (ventas, costo de ventas, gastos del negocio, utilidad y saldo disponible) que da la utilidad de `01` | DATA | `01`, HU-004 | Cada mes cuadra y la utilidad es la de `01` | ⬜ |
| PLN-T-005 | **Excel sintético del caso dorado** en el formato acordado (`PLN-PA-063`), en `public/plantillas/` del repo web: la plantilla vacía y `caso-dorado.xlsx` con los 12 meses de T-004, las filas "Total 12 meses" y "Promedio mensual" y 3 errores sembrados: feb con ventas 200,000 y utilidad 6,000 (no cuadra), jun con fuente "Estimado por entrevista" y una fila 2025-12 (fuera del periodo) | DATA | HU-003, HU-004, RN-020…023 | Al importarlo quedan 13 meses y exactamente 3 pendientes; sin datos reales | 🔄 2026-12-03: generados por `scripts/generar-datos-demo.js`; DATA debe revisarlos |
| PLN-T-006 | ~~Fixtures en `contracts/`~~ Reemplazada por T-061 (se graban de la API real) | — | PLN-PA-043 | — | ✅ |
| PLN-T-007 | Respuestas del caso dorado para el modo demo con `scripts/generar-fixtures.js` (motor del prototipo) | WEB | E-2, HU-014 CA-3 | Generado el 2026-12-02. **Retirado** al adoptar la API publicada: lo reemplaza T-061 | ✅ |

## Etapa 1 · Núcleo (motor + base de la web, en paralelo)

| ID | Tarea | Dueño | Viene de | Terminada cuando | Estado |
|---|---|---|---|---|---|
| PLN-T-010 | Proyecto FastAPI con `/health`, CORS y llave | API | `07` §3.2 #1 | Publicado | ✅ |
| PLN-T-011 | **Prueba primero:** `test_caso_dorado.py` y `test_inviable.py` con los valores de `01` | API | E-1, E-2 | Las pruebas existen y fallan | ⬜ |
| PLN-T-012 | Motor financiero: interés por días, seguro, orden de aplicación, cuota fija y TCEA en `Decimal` | API | RN-001…008 | Pasa la parte "cuota fija" de T-011 | ⬜ |
| PLN-T-013 | Optimizador (programación lineal), viabilidad y restricciones incumplidas; monto máximo viable en T-062 | API | RN-010…013 | Cumple los invariantes en el caso dorado | 🔄 |
| PLN-T-014 | Stress test e indicadores de comparación | API | RN-014, RN-015 | Caso dorado: 3/4/6 vs 0/0/0 | ⬜ |
| PLN-T-015 | Endpoint `POST /agent/cronograma` | API | `07` §3.2 #5 | Publicado | ✅ |
| PLN-T-017 | Web: `npm run sync-contrato` (tipos desde `{PLANIFY_API_URL}/openapi.json`) | WEB | P-2, `07` §1.1 | `types/api.d.ts` generado de la API publicada | ✅ 2026-12-03: `npm run sync-contrato` con `--default-non-nullable false`; tipos por ruta en `src/lib/api/tipos.ts` |
| PLN-T-018 | ~~Prueba de la mediana~~ Retirada: la mediana es interna de la API | — | RN-043, PLN-PA-043 | — | ✅ |
| PLN-T-016 | Publicar la API | API | `07` §1 | `/health` responde en `https://planify-caja-trujillo.fastapicloud.dev` | ✅ |
| PLN-T-020 | Proyecto Supabase: migración de tablas, CHECK y Storage | WEB | `07` §2.1 | La migración corre en un proyecto limpio | ✅ 17 tablas con RLS, datos de referencia y bucket `archivos` en dev; `supabase/tests/01_esquema.test.sql`: 46 de 46 |
| PLN-T-021 | RLS por sesión y perfil, trigger de la bitácora, `rpc_cambiar_perfil`, `rpc_preparar_demo` y plantilla del expediente de S/ 30,000 en `seed.sql` (PA-080) | WEB | `07` §2.3, §4.4, RN-062, RN-063 | Prueba SQL: Riesgos no puede editar un mes importado; nadie borra la bitácora; un asesor no lee el archivo de otro asesor (Storage); otra sesión no ve mis expedientes; como Riesgos, una RPC de edición devuelve `resultado 0` (PA-080) | ✅ 2026-12-03: migración `20261204120000_rls_rpc_bitacora.sql`, plantilla `calzado-30000-12` en `seed.sql` (generado con `scripts/generar-datos-demo.js`) |
| PLN-T-022 | Funciones RPC (`crear_expediente`, `importar_meses`, `validar_mes`, `avanzar_estado`, `retroceder_estado`, `registrar_decision`, `guardar_calculo`), vista `v_historico_mensual` y trigger de `meses_importados` (cuadre, estimado, fuera del periodo) | WEB | `07` §2.2, RN-021…023, RN-060…066 | Prueba SQL: una transición inválida devuelve `resultado 0`; feb 200,000 / 6,000 queda pendiente `no_cuadra`; todas las RPC con `search_path` vacío y sin permiso para `anon` (PA-078) | ✅ 2026-12-03: además `rpc_actualizar_expediente`, `rpc_registrar_archivo`, `rpc_guardar_turno`, `rpc_guardar_entrevista`, `rpc_guardar_reporte` |
| PLN-T-029 | Pruebas pgTAP: tabla de transiciones, RLS por perfil, bitácora inmutable, Comité no aprueba un plan inviable | WEB | `07` §2, RN-061, RN-063 | `supabase test db` en verde | ✅ 2026-12-03: 46/46 y 93/93 con `node scripts/probar-db.js` (sin Docker; todo se revierte) |
| PLN-T-023 | Web base: Vite + TS + Tailwind + shadcn/ui + Router + layout del expediente (pasos a la izquierda) | WEB | `09` reglas comunes | Navega entre las 9 rutas vacías | ✅ 2026-12-03 |
| PLN-T-063 | **Proxy de la API:** función de Vercel `api/planify/[...ruta].ts` + `server.proxy` de Vite; agrega `X-API-Key` desde `PLANIFY_API_KEY` y exige una sesión válida de Supabase | WEB | `07` §3.0, `00` §C | Sin sesión → 401; con sesión → responde `/agent/cronograma`; una ruta fuera de las 5 permitidas (p. ej. `/agent/chat`) → 403 sin llamar a la API (PA-078); la llamada 31 en un minuto → 429 (PA-080); la llave no aparece en el bundle (`grep` del build) | ✅ 2026-12-03: `api/_lib/proxy.ts` (lista de 5 rutas, sesión, 30/min, 1 MB) y plugin de Vite; falta probar contra la URL pública (T-050) |
| PLN-T-024 | Cliente de la API hacia `/api/planify` con modo demo (lee fixtures), tipos desde `openapi.json` y manejo de `application/problem+json` | WEB | `07` §3.1, §3.3, A-15 | Con `VITE_MODO_DEMO=true` devuelve el fixture del cronograma; con la API, un 401 muestra el `detail` | ✅ 2026-12-03 |
| PLN-T-065 | Migración: `referencias`, voluntad de pago y descarte en `expedientes`, `factores_capacidad`, catálogos, RPC `rpc_registrar_referencia`, `rpc_evaluar_voluntad`, `rpc_factor_vigente`, `rpc_descartar`, y nuevas transiciones | WEB | RN-017, RN-070, RN-071, `07` §2 | Pruebas pgTAP: no valida sin voluntad positiva; positiva exige 2 referencias; descarte exige motivo; sin factor → `resultado 0` | ✅ 2026-12-03: probado en `supabase/tests` (01 y 02) |
| PLN-T-025 | Entrada automática (sesión anónima), selector "Ver como" y bandeja por perfil (sin login, PA-080) | WEB | HU-001, P-002 | CA-1…4 de HU-001 | ✅ 2026-12-03 |
| PLN-T-026 | Pantalla de registro (con "prellenar caso de demo" y catálogos) | WEB | HU-002, P-003 | CA-1…4 de HU-002 | ✅ 2026-12-03 |
| PLN-T-066 | Voluntad de pago (referencias y evaluación) y modal de descarte | WEB | HU-018, HU-019, P-003 | CA de HU-018 y HU-019 | ✅ 2026-12-03 |
| PLN-T-067 | Migración: `estado_civil`, `tiempo_sector_anios`, `meses_sin_pago` (0–2) y CHECK del comentario de voluntad en `expedientes`; nuevas fuentes en `referencias`; `parametros.max_meses_diferimiento`; RPC `rpc_fijar_meses_sin_pago` | WEB | RN-016, RN-018, RN-072, RN-073, `07` §2 | pgTAP: `meses_sin_pago = 3` rechazado; comentario con 8 dígitos rechazado | ✅ 2026-12-03: probado en `supabase/tests` (01 y 02) |
| PLN-T-068 | UI: perfil del cliente y apartado Referencias ampliado (P-003), selector de meses sin pago (P-007), filas "Sin pago" (P-008) y `voluntad_pago`, `max_meses_*` y `aplicar_consulta_externa` en las peticiones | WEB | HU-002 CA-5, HU-018 CA-5…6, HU-008 CA-3…4, HU-009 CA-7 | CA citados | ✅ 2026-12-03 |
| PLN-T-070 | Factor editable y líneas de la proyección: columnas `factor_*` y CHECK `0 < factor < 1` en `expedientes` y `factores_capacidad`, RPC `rpc_fijar_factor`, evento `factor_ajustado`; en P-007 el campo del factor con comentario y las líneas de utilidad neta estimada y cuota límite (Recharts `ReferenceLine`); P-008 en solo lectura; alerta "Factor sobre la matriz" en P-009 | WEB | RN-017, RN-019, HU-008 CA-5…6, HU-009 CA-5, `07` §2 | pgTAP: factor 1, 0 y 1.2 rechazados; cambio sin comentario rechazado; CA citados con el fixture | ✅ 2026-12-03 (UI) |
| PLN-T-071 | Aplicar la guía visual: tokens en `src/index.css`, nombres en `tailwind.config.ts`, Geist en `index.html` | WEB | `11`, `09` §Estilo, PA-073 | `npm run build` sin errores; ningún color suelto en `src/` | ✅ |
| PLN-T-072 | Sustento de la proyección en P-007: tarjeta "¿Por qué esta proyección?" (diagnóstico, método, `extract_by`) y columna de índice estacional | WEB | HU-008 CA-7, PA-074 | CA-7 con el fixture | ✅ 2026-12-03 |
| PLN-T-073 | Responder PA-075: `extract_by` y diagnóstico siempre presentes y coherentes con clima y consulta externa en `false` | API | PA-074 | Fixture de proyección con `extract_by` de 5 pasos | ⬜ |
| PLN-T-074 | Proyección y Cronograma sin repetir datos ni verse cargadas: P-008 sin campos de monto, plazo ni meses sin pago (línea en solo lectura + botones de sugerencia de la API), 3 indicadores por pantalla y secciones plegadas; seed con el expediente de S/ 30,000 a 12 en `proyectado`; sin botones de escenario | WEB | PA-076, HU-009 CA-1 y CA-4, HU-010 CA-1 y CA-3, HU-014 CA-3 | Esos criterios con los fixtures, en laptop y en 390 px | ✅ 2026-12-03 |
| PLN-T-075 | Paginado de bandeja y bitácora (25 · 50 · 100) y botón "Descargar cronograma (Excel)" con SheetJS en P-008 | WEB | PA-077, HU-001 CA-4, HU-009 CA-8 | Esos criterios; el Excel abre en Excel y coincide con la pantalla | ✅ 2026-12-03 |
| PLN-T-069 | Responder PA-068 (interés de los meses sin pago, sin capitalizar) y PA-069 (tiempo en el sector) | API | RN-018, RN-072 | Respuesta anotada en `05` | ⬜ |
| PLN-T-027 | **Pantalla de cronograma**: parámetros (factor de la matriz), veredicto, indicadores, gráfico, stress test (con El Niño) y tabla | WEB | HU-009, HU-010, P-008, RN-017 | CA de HU-009 y HU-010 con el fixture | ✅ 2026-12-03 |
| PLN-T-028 | Carga manual de meses (tabla mensual editable) | WEB | HU-005, P-004 | CA de HU-005 | ✅ 2026-12-03 |

**Hito 1:** desde la carga manual hasta el cronograma, el caso dorado da los números grabados de la API (primero en modo demo y luego con la API real a través del proxy).

## Etapa 2 · Predicción y reporte

| ID | Tarea | Dueño | Viene de | Terminada cuando | Estado |
|---|---|---|---|---|---|
| PLN-T-030 | Perfiles sectoriales sintéticos (calzado, agro, ropa) | DATA | PLN-PA-005 | Archivo en `planify-api` revisado por PROD | ⬜ |
| PLN-T-031 | Predictor + `POST /agent/proyeccion` | API | RN-040…042 | Publicado; con el clima apagado, el caso dorado da las fases de HU-008 | 🔄 |
| PLN-T-032 | ~~Alertas del OCR por documento~~ | API | RN-021…023 | — | ❌ reemplazada por el trigger de `meses_importados` (T-022), sin OCR en el MVP |
| PLN-T-033 | Pantalla de validación | WEB | HU-006, P-005 | CA-1…4 de HU-006 | ✅ 2026-12-03 |
| PLN-T-034 | Pantalla de proyección (gráfico por fase y tabla) | WEB | HU-008, P-007 | CA-1, CA-2 de HU-008 | ✅ 2026-12-03 |
| PLN-T-035 | Dictamen del Comité: `POST /agent/reporte` | API | RN-050 | Publicado | ✅ |
| PLN-T-036 | Pantalla de reporte, PDF por impresión y bitácora | WEB | HU-011, P-009 | CA-1…4 de HU-011 | ✅ 2026-12-03 |
| PLN-T-037 | Revisión de Riesgos y decisión del Comité (incluye observado → reenvío a Riesgos) | WEB | HU-012, HU-013 | CA de HU-012 y HU-013 | ✅ 2026-12-03 |
| PLN-T-038 | Retroceder: corregir un mes o la entrevista después de proyectar | WEB | HU-017, RN-065 | CA de HU-017 | ✅ 2026-12-03 |

**Hito 2:** recorrido completo con carga manual: registro → validación → proyección → cronograma → reporte → Riesgos → Comité.

## Etapa 3 · Captura (archivo mensual y entrevista con IA)

| ID | Tarea | Dueño | Viene de | Terminada cuando | Estado |
|---|---|---|---|---|---|
| PLN-T-040 | Pasarela de IA (Google ADK), validación de esquema y enmascarado | API | RN-051, RN-052 | Publicado | ✅ |
| PLN-T-041 | ~~`POST /agent/ocr`~~ | API | RN-020 | — | ❌ fase 2 (`PLN-PA-067`); la API lo mantiene, la web no lo usa |
| PLN-T-042 | Pantalla **Datos del negocio**: leer el `.xlsx`/`.csv` con SheetJS (dependencia aprobada), vista previa con filas rechazadas, subir el original a Storage, `rpc_importar_meses` y resultado con pendientes; "Descargar plantilla" | WEB | HU-003, HU-004, P-004 | CA de HU-003 y HU-004 con el Excel de T-005 | ✅ 2026-12-03 |
| PLN-T-043 | Entrevista: `POST /agent/entrevista` por turnos | API | RN-030…032 | Las respuestas del caso dorado dan el consolidado de `07` §3.2 #3 | 🔄 |
| PLN-T-044 | Pantalla de entrevista (turno 0, chat, dato extraído, alertas, consolidado) | WEB | HU-007, P-006 | CA-1…4 de HU-007 | ✅ 2026-12-03 |
| PLN-T-046 | Formulario manual de la entrevista (respaldo si la IA falla) | WEB | HU-007 CA-5, RN-030 | CA-5 de HU-007 | ✅ 2026-12-03 |
| PLN-T-045 | Casos agro y ropa: Excel en el formato acordado y fixtures | DATA | A-17 | Recorrido completo con los 2 casos | 🔄 2026-12-04: 9 casos (6 rubros nuevos) con Excel en `public/plantillas/casos/` (`scripts/casos-prueba.js`), prellenar y respuestas en `src/demo/casos.ts`, migración `20261204140000_rubros_de_prueba.sql`; DATA debe revisarlos y anotar resultados con la API |

## Etapa 4 · Demo y cierre

| ID | Tarea | Dueño | Viene de | Terminada cuando | Estado |
|---|---|---|---|---|---|
| PLN-T-050 | Publicar la web en Vercel con `PLANIFY_API_URL` y `PLANIFY_API_KEY` como variables de servidor, y Supabase | WEB | `07` §1, §1.2 | URL pública funcionando a través del proxy | ⬜ |
| PLN-T-059 | **Demo integrada para el jurado:** la URL pública de la web apunta a la API real publicada, con entrada automática y el caso dorado listo para recorrer (PA-080). Modo demo solo como interruptor de respaldo | WEB + API | PLN-PA-012 | El equipo abre la URL, cambia de perfil con "Ver como" y recorre el caso con la API real | ⬜ |
| PLN-T-051 | **Prueba de otro rol:** Riesgos y Comité intentan editar y decidir fuera de turno, desde la web y directo contra Supabase | WEB + DATA | HU-012 CA-3, HU-013 CA-2 | Todo se rechaza | ⬜ |
| PLN-T-052 | **Prueba de aceptación** del caso dorado de punta a punta, cronometrada | DATA | HU-015, E-1, E-3 | Números iguales a los fixtures grabados (T-061) y menos de 8 minutos | ⬜ |
| PLN-T-053 | Ensayo en modo demo, sin red | WEB + DATA | HU-014, E-6 | Recorrido completo sin red | ⬜ |
| PLN-T-058 | Prueba E2E con Playwright: recorrido del caso dorado en modo demo, que corre antes de cada ensayo | WEB | HU-015 | Pasa en local y contra la URL pública | 🔄 2026-12-03: `e2e/caso-dorado.spec.ts` pasa en local (modo demo); falta correrla contra la URL pública (`E2E_URL`) |
| PLN-T-054 | Grabar el video del recorrido (plan B final) | PROD | P-8 | Video de menos de 3 minutos | ⬜ |
| PLN-T-055 | Validación con una persona fuera del equipo en el rol de Asesor | PROD | E-7 | Anotada en `10-validation-log` | ⬜ |
| PLN-T-056 | Guion del pitch alineado con los criterios del jurado y con E-1…E-7 | PROD | PLN-PA-003 | Ensayo completo en el tiempo asignado | ⬜ |
| PLN-T-057 | Completar el estado de E-1…E-7 en `01` | Todos | `01` | Tabla llena con evidencia | ⬜ |
