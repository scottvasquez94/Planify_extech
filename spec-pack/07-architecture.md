# 07 · Arquitectura

> Clase 2 · v0.1 · Stack, datos, contrato de la API, rutas y permisos.
> Se aprueba en 3 partes, cada una por el equipo antes de construir:
> **Parte 1 · Stack y modelo de datos** (Dev Web) · **Parte 2 · Contrato de la API** (Dev Web + Dev API) · **Parte 3 · Rutas y permisos** (Dev Web).

## 0. Vista general

```
 Asesor · Riesgos · Comité (navegador, también celular)
                │
        ┌───────▼────────┐   JSON vía proxy /api/planify    ┌─────────────────────────┐
        │  Web (React)   │ ── (agrega X-API-Key, §3.0) ───▶ │  API Planify (FastAPI)  │
        │  Vercel        │ ◀─────────────────────────────── │  FastAPI Cloud · sin BD │
        └───────┬────────┘                                  │  entrevista ·           │
                │ supabase-js (RLS)                         │  predictor · motor ·    │
        ┌───────▼─────────────────────┐                     │  optimizador LP · stress│
        │ Supabase                    │                     │  narrativa              │
        │ Postgres · Storage · Auth   │                     └───────────┬─────────────┘
        └─────────────────────────────┘   (la API no toca Supabase)     │ pasarela de IA
                                                                         ▼ (sin datos personales)
                                                                   Gemini (Dev API)
```

**Cómo se reparten el trabajo:** la **web coordina el expediente**. Guarda todo en Supabase, llama a la API con los datos que necesita cada paso y guarda la respuesta completa. La **API no tiene BD**: recibe JSON y devuelve JSON. Así los dos devs avanzan en paralelo y la única dependencia entre ellos es el contrato (§3).

## 1. Stack (Parte 1)

| Capa | Tecnología | Por qué | Cambio frente al deck |
|---|---|---|---|
| Web | **React 18 + Vite + TypeScript**, Tailwind CSS, shadcn/ui, Recharts, TanStack Query, React Router, react-hook-form + zod | Los agentes de IA lo generan muy bien; formularios, tablas y gráficos en horas | Se agregan TypeScript, Tailwind y shadcn/ui |
| BD, archivos y login | **Supabase** (PostgreSQL 15, Storage, Auth, RLS) | Reemplaza el backend de CRUD, el almacén de archivos y el login. Plan gratuito y URL pública | Reemplaza "PostgreSQL en Docker" y el orquestador en FastAPI |
| API | **Python 3.12 + FastAPI + Pydantic v2** | El motor necesita `Decimal`; Pydantic valida y FastAPI publica `/openapi.json` | Igual, pero **sin estado** |
| Predictor | Pandas (+ statsmodels si hace falta) | Índices estacionales transparentes | Igual |
| Optimizador | Programación lineal (HiGHS), decidido por el Dev API (`PLN-PA-043`) | Concentra el capital en las cimas con un tope por cuota | Reemplaza el reparto por α del prototipo |
| IA | Modelos Gemini (Google ADK) que **elige, contrata y paga el Dev API**. Para la web es invisible: solo ve el contrato | Entrevista y narrativa del reporte (el OCR queda para la fase 2) | Lo decide el Dev API (`PLN-PA-009`) |
| Lectura del Excel | **SheetJS** (`xlsx`, dependencia aprobada) en el navegador: convierte las filas del archivo en JSON; la BD valida y marca pendientes (§2.1) | Sin servidor propio; la regla vive en la BD | Reemplaza el OCR del deck (`PLN-PA-067`) |
| PDF del reporte | Impresión del navegador (`window.print()` con CSS de impresión) | Cero dependencias; lo que se ve es lo que se imprime | Reemplaza WeasyPrint |
| Tipos compartidos | `openapi-typescript` genera los tipos de la web desde `/openapi.json` de la API | Un solo origen de verdad para los nombres de campos | Nuevo |
| Despliegue | Web en **Vercel** (con la función proxy de §3.0), API en **FastAPI Cloud** (`https://planify-caja-trujillo.fastapicloud.dev`), BD en **Supabase Cloud** | Tres URLs públicas, sin Docker en la demo | La API ya está publicada |

### 1.1 Repositorios (dos, uno por dev, `PLN-PA-010`)

Cada dev tiene **su propio repositorio**, trabaja con sus propios agentes y hace sus propios commits. La única unión entre los dos es la **API publicada**: la web le envía JSON y muestra lo que responde. El repo web nunca contiene código de la API, ni el repo de la API código de la web.

```
planify-web/              ← Dev Web (Scott): commits propios
├── CLAUDE.md
├── spec-pack/            ← copia maestra del Spec Pack (aquí se edita; se copia al repo de la API)
├── src/
│   ├── app/              (rutas y layout)
│   ├── features/         (bandeja, registro, datos, validacion, entrevista, proyeccion, cronograma, reporte)
│   ├── lib/supabase.ts
│   ├── lib/api/          (cliente HTTP hacia /api/planify; en modo demo lee demo/fixtures)
│   ├── demo/fixtures/    (respuestas de la API real para el caso dorado, grabadas con scripts/grabar-fixtures.js)
│   └── types/api.d.ts    (generado con openapi-typescript desde {PLANIFY_API_URL}/openapi.json)
├── api/planify/[...ruta].ts  (función de Vercel: proxy que agrega X-API-Key, §3.0)
├── e2e/                  (Playwright: recorrido del caso dorado en modo demo)
├── scripts/              (grabar-fixtures.js: llama a la API real con el caso dorado y guarda las respuestas)
└── supabase/
    ├── migrations/       (tablas, CHECK, RLS, funciones RPC, triggers)
    ├── tests/            (pgTAP: transiciones, RLS por perfil, bitácora inmutable)
    └── seed.sql          (plantilla del expediente de S/ 30,000 para la demo)

planify-api/              ← Dev API: commits propios. Su estructura interna la decide él (FastAPI + Google ADK,
                             controller → service → agentes). Para la web solo existe su /openapi.json.
```

**Cómo se sincroniza el contrato:**
1. El Dev API cambia su API y avisa al Dev Web **antes** de publicar (qué campo o ruta cambia).
2. El Dev Web corre `npm run sync-contrato`, que regenera `types/api.d.ts` desde la API publicada, y vuelve a grabar los fixtures afectados (`scripts/grabar-fixtures.js`). Si TypeScript marca errores, el cambio rompió la web y se conversa antes de publicarlo.
3. Un cambio que rompe algo (renombrar o quitar un campo) se acuerda con una hora para publicar los dos a la vez. Mientras tanto, la demo puede seguir en modo demo con los fixtures grabados.

### 1.2 Variables de entorno

| Dónde | Variable | Pública | Nota |
|---|---|---|---|
| web | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Sí (por diseño; la seguridad la da RLS) | |
| web (servidor) | `PLANIFY_API_URL` | No (no lleva `VITE_`) | URL de la API. La usan el proxy, `sync-contrato` y `grabar-fixtures.js` |
| web (servidor) | `PLANIFY_API_KEY` | **No** | Llave de `X-API-Key`. Solo en Vercel (variable de servidor) y en el entorno local del dev. **Nunca** con prefijo `VITE_`, nunca en el repo ni en el navegador (C de `00`) |
| web | `VITE_MODO_DEMO` | Sí | `true` = usa fixtures, no llama a la API |
| api | Llave del proveedor de IA (nombre a criterio del Dev API) | **No** | Solo en el servidor de la API. Nunca en la web (C de `00`). El costo lo cubre el Dev API |
| api | `CORS_ORIGINS` | No | URL de Vercel + `http://localhost:5173` |
| api | `MODELO_IA`, `LIMITE_POR_MINUTO` | No | Límite por IP para no gastar la llave |
| web | `VITE_MODO_DEMO=false` en la URL de la demo | Sí | La demo (en vivo y la que usa el jurado) es la **integrada**: web → API real. `true` solo como plan B si la API falla (`PLN-PA-012`) |

## 2. Modelo de datos en Supabase (Parte 1)

*Todo en el esquema `public`, nombres en snake_case y en español. Todas las tablas tienen `id uuid` (salvo que se indique otra cosa), `creado_en timestamptz default now()` y RLS activado.*

### 2.1 Tablas

| Tabla | Columnas principales | Restricciones | Reglas |
|---|---|---|---|
| `perfiles` | `id` (= `auth.users.id`), `nombre`, `rol` | `rol` CHECK in (`asesor`,`riesgos`,`comite`) | RN-062 |
| `parametros` | `clave` (pk), `valor numeric`, `descripcion` | Semilla: `tea`=0.30, `seguro_mensual`=0.0008, `confianza_estimado`=0.7 (ilustrativo, `PLN-PA-065`), `tolerancia_cuadre`=1.00, `meses_minimos`=6, `anio_evaluado`=2026, `referencias_minimas`=2, `max_meses_diferimiento`=2. El factor ya no va aquí: sale de `factores_capacidad` | C-11 |
| `factores_capacidad` | `version` (`F-2026-01`), `ciiu`, `producto`, `monto_desde`, `monto_hasta`, `factor numeric(4,3)`, `vigente_desde`, `vigente_hasta` | `factor > 0 and factor < 1` (rango de la API); `monto_desde < monto_hasta`; sin rangos superpuestos para la misma combinación vigente. Semilla `F-2026-01`: 1520 (calzado), 0122 (agro) y 4771 (ropa) · Capital de trabajo MYPE · 0–50,000 → 0.85 (ilustrativo). Solo lectura para la web | RN-017 |
| `catalogo_distritos` | `distrito` (pk), `provincia` | Semilla: los 9 de `GET /health` (`distritos_soportados`) | A-2 |
| `catalogo_ciiu` | `codigo` (pk, 4 dígitos), `descripcion` | Semilla: 1520, 0122, 4771 (los 3 casos de demo) | A-2 |
| `referencias` | `expediente_id`, `fuente`, `resultado`, `comentario`, `registrado_por` | `fuente` in (`historial_crediticio`,`redes_sociales`,`vecino`,`negocio_cercano`,`proveedor`,`cliente`,`trabajo`,`otra`); `resultado` in (`positiva`,`negativa`,`observada`); `comentario` obligatorio | RN-070 |
| `expedientes` | `codigo` (`EXP-2027-0001`), `estado`, `asesor_id`, `cliente_nombres`, `cliente_documento` (enmascarado), `negocio_nombre`, `actividad`, `ciiu`, `distrito`, `provincia`, `antiguedad_anios`, `tiempo_sector_anios`, `estado_civil`, `cliente_edad`, `trabajadores`, `regimen`, `tipo_operacion`, `producto`, `monto numeric(12,2)` y `plazo_meses` (lo solicitado; no se sobrescriben), `monto_propuesto`, `plazo_propuesto`, `fecha_desembolso date` (demo 2027-01-15), `periodo_desde`, `periodo_hasta` (meses evaluados; demo 2026-01 a 2026-12), `destino`, `caso_demo`, `meses_sin_pago` (0 por defecto), `factor_capacidad numeric(4,3)`, `factor_sugerido numeric(4,3)`, `factor_version`, `factor_comentario`, `voluntad_pago` (`pendiente` por defecto), `voluntad_comentario`, `motivo_descarte`, `comentario_descarte`, `actualizado_en` | `codigo` único; `ciiu` FK a `catalogo_ciiu` y `distrito` FK a `catalogo_distritos`; `voluntad_pago` in (`pendiente`,`positiva`,`observada`,`negativa`); `meses_sin_pago` between 0 and 2; `factor_capacidad > 0 and factor_capacidad < 1`; `factor_comentario` obligatorio si `factor_capacidad <> factor_sugerido`; `estado_civil` in (`soltero`,`casado`,`conviviente`,`divorciado`,`viudo`); `tiempo_sector_anios >= 0`; `voluntad_comentario` CHECK sin 8 dígitos seguidos ni celular (9 dígitos); `motivo_descarte` in (`voluntad_negativa`,`utilidad_no_positiva`,`no_es_oportunidad`,`cliente_desiste`,`otro`); formato `EXP-{año}-{secuencia de 4 dígitos}`; `estado` CHECK (lista de RN-060 + `observado` + `descartado`); `tipo_operacion` CHECK; `monto > 0`; `plazo_meses` in (6,9,12,18,24); `cliente_documento` CHECK sin 8 dígitos seguidos | RN-052, RN-060 |
| `archivos_importados` | `expediente_id`, `nombre`, `ruta_storage`, `mime`, `filas_leidas`, `filas_rechazadas`, `errores jsonb` (fila y motivo de cada rechazo), `subido_por` | `mime` in (xlsx, csv); `filas_leidas >= 0` | RN-020 |
| `meses_importados` | `expediente_id`, `archivo_id` (null si es manual), `mes` (`YYYY-MM`), `ventas`, `costo_ventas`, `gastos_negocio`, `un_archivo` (utilidad que trae el archivo), `un_calculada` (columna generada: ventas − costo − gastos, solo para mostrar el cuadre), `saldo_disponible`, `fuente` (texto del archivo), `fuente_tipo`, `observacion`, `valores_archivo jsonb` (lo que trajo el archivo, nunca se edita), `alerta`, `origen`, `estado`, `validado_por`, `validado_en` | único (`expediente_id`, `mes`); `ventas`, `costo_ventas`, `gastos_negocio >= 0`; `fuente_tipo` in (`documentado`,`estimado`) (`estimado` si `fuente` empieza con "Estimado"); `alerta` in (`no_cuadra`,`estimado`,`fuera_de_periodo`) o null; `origen` in (`importado`,`manual`); `estado` in (`pendiente`,`validado`,`excluido`). **Trigger al insertar:** pone `alerta` y `estado = 'pendiente'` si `abs(ventas − costo_ventas − gastos_negocio − un_archivo) > tolerancia_cuadre`, si `fuente_tipo = 'estimado'` o si `mes` está fuera de `periodo_desde`…`periodo_hasta` (en ese orden de prioridad); si no, `validado` | RN-020…027 |
| `entrevista_turnos` | `expediente_id`, `orden` (1–6), `pregunta_id`, `pregunta`, `respuesta_texto`, `dato_extraido jsonb`, `entrevista_actualizada jsonb` | único (`expediente_id`, `orden`) | RN-030 |
| `entrevistas` | `expediente_id` (único), `consolidado jsonb` (`InterviewConsolidated`), `origen` | `origen` in (`ia`,`manual`) | RN-030 |
| `alertas` | `expediente_id`, `origen`, `detalle` (texto tal cual de la API) | `origen` in (`entrevista`,`proyeccion`,`cronograma`) | RN-031, RN-012 |
| `proyecciones` | `expediente_id`, `version`, `entrada jsonb`, `salida jsonb`, `creado_por` | único (`expediente_id`, `version`) | RN-064 |
| `cronogramas` | `expediente_id`, `proyeccion_id`, `version`, `monto`, `plazo_meses`, `factor`, `factor_version`, `viable`, `entrada jsonb`, `salida jsonb`, `creado_por` | único (`expediente_id`, `version`) | RN-064 |
| `reportes` | `expediente_id`, `cronograma_id`, `entrada jsonb`, `salida jsonb` (respuesta completa de `/agent/reporte`) | uno por cronograma | RN-050 |
| `decisiones` | `expediente_id`, `rol`, `decision`, `comentario`, `usuario_id` | `rol` in (`riesgos`,`comite`); `decision` in (`conforme`,`observa`,`aprueba`,`rechaza`); `observa` exige comentario | RN-061 |
| `plantillas_demo` | `clave` (`calzado-30000-12`), `datos jsonb` (expediente, referencias, meses, entrevista y proyección) | RLS sin políticas: solo la lee `rpc_preparar_demo`. Se llena con `seed.sql` (generado por `scripts/generar-datos-demo.js`) | PA-080 |
| `bitacora` | `id bigserial`, `expediente_id`, `usuario_id`, `evento`, `detalle jsonb` | `evento` CHECK con la lista cerrada de RN-063; trigger que rechaza `UPDATE` y `DELETE` | RN-063 |

**Vista `v_historico_mensual`:** por expediente y mes del periodo evaluado (solo meses con datos), toma los `meses_importados` en estado `validado` y devuelve las columnas con los nombres de la API: `mes` (`YYYY-MM`), `ventas`, `compras` (= `costo_ventas`), `fijos` (= `gastos_negocio`), `un` (= ventas − compras − fijos, con los valores finales) y `confianza` (1, o `confianza_estimado` si `fuente_tipo = 'estimado'`). Trae además `saldo_disponible`, que **no viaja** a la API hasta que el contrato lo acepte (`PLN-PA-064`). La web la lee tal cual para armar `historico_mensual`; no suma nada en el navegador (P-3).

**Storage:** bucket privado `archivos`, ruta `{expediente_id}/{archivo_id}.{ext}`, hasta 5 MB, solo `.xlsx` (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) y `.csv` (`text/csv`).

### 2.2 Funciones RPC (equivalen a los SPs: ahí viven los cambios de estado)

*Todas son `security definer` con `set search_path = ''` (los nombres van con su esquema: `public.expedientes`; así nadie las engaña con un objeto falso, `PLN-PA-078`), se revocan de `public` y `anon` y se conceden solo a `authenticated`, toman el usuario de `auth.uid()` (nunca del parámetro), validan rol y estado, escriben la bitácora y devuelven `{ resultado: 1|0, mensaje, id? }`.*

| Función | Qué hace | Reglas |
|---|---|---|
| `rpc_crear_expediente(datos jsonb)` | Crea el expediente en `en_captura` (voluntad `pendiente`), genera el código y enmascara el documento | RN-052, RN-060 |
| `rpc_registrar_referencia(expediente_id, fuente, resultado, comentario)` | Agrega una referencia del asesor dueño, en `en_captura` | RN-070 |
| `rpc_evaluar_voluntad(expediente_id, resultado, comentario)` | Fija `voluntad_pago`. `positiva` exige al menos `referencias_minimas` referencias | RN-070 |
| `rpc_fijar_meses_sin_pago(expediente_id, n)` | `n` in 0, 1, 2; solo el asesor dueño, de `entrevistado` a `optimizado` (u `observado`). Si ya hay cronograma, el siguiente se genera como versión nueva | RN-018 |
| `rpc_factor_vigente(expediente_id)` | Devuelve `factor` y `version` sugeridos para el CIIU, el producto y el monto (propuesto o solicitado) del expediente, o `resultado 0` con "Sin factor configurado…" | RN-017 |
| `rpc_fijar_factor(expediente_id, factor, comentario)` | Guarda `factor_capacidad`, `factor_sugerido` y `factor_version` (de `rpc_factor_vigente`); `0 < factor < 1`; comentario obligatorio si difiere del sugerido; solo el asesor dueño, de `entrevistado` a `optimizado` (u `observado`); registra `factor_ajustado` en la bitácora con el valor anterior y el nuevo | RN-017 |
| `rpc_descartar(expediente_id, motivo, comentario)` | Pasa a `descartado` con motivo y comentario obligatorios; solo el asesor dueño y antes de `en_riesgos` (o en `observado`) | RN-071 |
| `rpc_importar_meses(expediente_id, archivo_id, filas jsonb)` | Inserta las filas que la web leyó del archivo (o de la carga manual, con `archivo_id` null y `origen = 'manual'`); el trigger pone alertas y estados. Solo en `en_captura`; reemplaza los meses `importado` aún no validados por el asesor | RN-020…023, RN-026 |
| `rpc_validar_mes(mes_id, accion, ventas, costo_ventas, gastos_negocio)` | `accion` in (`confirmar`,`corregir`,`excluir`); guarda los valores del archivo y los finales, el usuario y la hora | RN-024 |
| `rpc_avanzar_estado(expediente_id, nuevo_estado, comentario)` | Solo la tabla de transiciones de `03` (RN-060). A `validado` con voluntad `positiva`, 0 meses pendientes y ≥ 6 meses validados; a `en_riesgos` con un cronograma posterior a la última observación y, si no es viable, con comentario obligatorio | RN-012, RN-025, RN-060, RN-066 |
| `rpc_retroceder_estado(expediente_id, hacia)` | `hacia` in (`validado`,`entrevistado`); solo el asesor dueño, antes de `en_riesgos` o en `observado`. Los cálculos previos quedan como versiones | RN-065 |
| `rpc_registrar_decision(expediente_id, decision, comentario)` | Riesgos: `conforme` → `en_comite`, `observa` → `observado`. Comité (solo en `en_comite`): `aprueba` (rechazado si el último cronograma no es viable), `rechaza` u `observa` | RN-061 |
| `rpc_guardar_calculo(expediente_id, tipo, entrada, salida)` | Guarda una nueva versión de la proyección o del cronograma y cambia el estado. Rechaza si el factor o los meses sin pago de la entrada no son los del expediente ("Cambiaste el factor: vuelve a proyectar"); guarda `monto_propuesto`/`plazo_propuesto` y reemplaza las alertas del tipo | RN-064 |
| `rpc_actualizar_expediente(expediente_id, datos jsonb)` | Edita el registro (solo asesor dueño, en `en_captura`); vuelve a enmascarar el documento | RN-052 |
| `rpc_registrar_archivo(expediente_id, nombre, ruta, mime, filas_leidas, filas_rechazadas, errores)` | Registra el archivo subido; la ruta debe empezar con el `expediente_id` | RN-020 |
| `rpc_guardar_turno(expediente_id, orden, pregunta_id, pregunta, respuesta, dato, entrevista)` | Guarda un turno de `/agent/entrevista` | RN-030 |
| `rpc_guardar_entrevista(expediente_id, consolidado, origen)` | Guarda el consolidado (IA o manual), sus alertas y pasa a `entrevistado` | RN-030, RN-031 |
| `rpc_guardar_reporte(expediente_id, cronograma_id, entrada, salida)` | Guarda la respuesta de `/agent/reporte` del cronograma vigente | RN-050 |
| `rpc_cambiar_perfil(rol)` · `rpc_preparar_demo()` | Perfil de la sesión y copia del expediente de demo (§4.4) | PA-080 |

### 2.3 RLS en una línea por perfil

- **Asesor:** lee y escribe solo sus expedientes (`asesor_id = auth.uid()`) y lo que cuelga de ellos, mientras el estado sea `en_captura` … `optimizado` u `observado`.
- **Riesgos y Comité:** leen los expedientes en `en_riesgos`, `en_comite`, `observado`, `aprobado` y `rechazado`; solo escriben con `rpc_registrar_decision`.
- **Bitácora:** todos leen la de los expedientes que pueden ver; nadie escribe directo (solo las RPC y los triggers).
- **Storage (`archivos`):** cada sesión sube (en `en_captura`, como Asesor) y lee solo en la carpeta `{expediente_id}` de sus propios expedientes; nadie borra (`PLN-PA-078`).
- **Sin login (`PLN-PA-080`):** cada sesión anónima solo ve sus expedientes (`asesor_id = auth.uid()`), sea cual sea el perfil elegido. El perfil (`perfiles.rol`) lo cambia `rpc_cambiar_perfil(rol)`, solo sobre el propio perfil; las RPC validan el perfil activo antes de cada acción (Riesgos y Comité no editan, solo deciden).

## 3. Contrato de la API Planify (Parte 2)

> **El contrato es la API que publicó el Dev API** ("Planify AI Agent Service" v0.3.0, `PLN-PA-042`). La web se adapta a ella.
> **Fuente exacta:** `{PLANIFY_API_URL}/openapi.json` (público, sin llave). Los tipos de la web se generan de ahí con `npm run sync-contrato`. Esta sección explica, para personas, qué envía y qué usa la web en cada paso; los nombres exactos de cada campo los da el `openapi.json`.
> JSON en UTF-8, campos en snake_case y en español. Fechas `YYYY-MM-DD`; meses `YYYY-MM`. Tasas como fracción (0.30), **salvo `comparacion.tcea`, que viene en porcentaje**: la web solo le da formato.
> La API **no tiene estado ni BD**: la web guarda en Supabase cada entrada y cada respuesta completas.

### 3.0 Cómo llega la web a la API (proxy con la llave)

Los endpoints `/agent/*` exigen el header `X-API-Key`. Una llave en el navegador es pública (`00` §C), así que **la web nunca llama a la API directamente**:

- La web llama a `/api/planify/<ruta>` (mismo dominio) con el token de sesión de Supabase (`Authorization: Bearer …`).
- **En Vercel:** una función del repo web (`api/planify/[...ruta].ts`, sin dependencias; la lógica está en `api/_lib/proxy.ts` y la comparte el plugin de Vite) comprueba que el token sea de una sesión válida de Supabase, agrega `X-API-Key` desde la variable de servidor `PLANIFY_API_KEY` y reenvía la petición (JSON o multipart) a `PLANIFY_API_URL`. Sin sesión válida responde 401 y no llama a la API.
- **En local:** un plugin de Vite (`proxyPlanify` en `vite.config.ts`, en lugar de `server.proxy`, para validar la sesión igual que en Vercel) hace lo mismo con la llave leída del entorno del servidor de desarrollo, nunca de una variable `VITE_*`.
- **Solo las rutas que usa la web** (`PLN-PA-078`): el proxy reenvía únicamente `GET /health` y `POST /agent/entrevista`, `/agent/proyeccion`, `/agent/cronograma` y `/agent/reporte`. Cualquier otra ruta o método responde 403 sin llamar a la API, así nadie usa la llave para OCR, voz, chat, clima, `/agent/evaluar` o las rutas `/excel`.
- **Sin login, con sesión anónima** (`PLN-PA-080`): en Supabase Auth, "Allow anonymous sign-ins" activado y el registro con correo desactivado. La web llama a `signInAnonymously()` al abrir; esa sesión es la que el proxy exige. Como cualquiera con la URL obtiene una sesión, el proxy suma un **límite de 30 llamadas por minuto por sesión** (en memoria de la función; responde 429). La URL no se publica, solo el equipo ejecuta la demo y la llave se cambia después. Supabase limita además las sesiones anónimas nuevas por IP (≈30 por hora por defecto, en Authentication → Rate limits); las pruebas E2E gastan una por prueba.
- `/health` y `/openapi.json` son públicos y no necesitan llave.
- La API tiene CORS abierto (`PLN-PA-051`), pero la web no lo necesita: el navegador nunca la llama directo. Antes de la demo se le puede pedir al Dev API que lo cierre.

### 3.1 Respuestas y errores

| Caso | HTTP | Cuerpo | Qué hace la web |
|---|---|---|---|
| Correcto (incluye "plan no viable") | 200 | El objeto del endpoint. Algunos traen `status: "error"` y `error` | Si `status` es `"error"`, muestra `error` en un aviso, como un fallo |
| Entrada que no cumple el esquema | 422 | Formato estándar de FastAPI (`detail`) | Aviso "Datos incompletos para la API" + `detail` en la consola |
| Llave ausente o inválida | 401 | `application/problem+json` (RFC 9457): `type`, `title`, `status`, `detail`, `instance` | Aviso con `detail`. Es un error de configuración del proxy |
| Otro error (IA caída, límite, interno) | 4xx / 5xx | `application/problem+json` | Aviso con `detail` tal cual. En Entrevista ofrece "Completar a mano" (RN-051) |

### 3.2 Endpoints

| # | Endpoint | Paso de la web | IA | ¿La web lo usa? |
|---|---|---|---|---|
| 1 | `GET /health` | Al abrir la web (etiqueta "API en línea") | No | Sí |
| — | `POST /agent/ocr` | — | Sí | **No**: los datos llegan en el Excel del asesor; OCR es fase 2 (`PLN-PA-067`) |
| 3 | `POST /agent/entrevista` | Entrevista (texto) | Sí | Sí |
| 4 | `POST /agent/proyeccion` | Proyección | No* | Sí |
| 5 | `POST /agent/cronograma` | Cronograma | No | Sí |
| 6 | `POST /agent/reporte` | Reporte | Sí | Sí |
| — | `POST /agent/entrevista/voz` | — | Sí | **No** (voz es fase 2, `02`) |
| — | `GET /agent/clima/{distrito}` | — | No | **No** (`PLN-PA-045`) |
| — | `POST /agent/evaluar` | — | Sí | **No**: la web necesita guardar y mostrar cada paso por separado |
| — | `POST /agent/proyeccion/excel` y `POST /agent/evaluar/excel` | — | No | **No**: proyectan el archivo tal como llega. La web proyecta solo los meses que el asesor validó (RN-024, RN-025), leídos de `v_historico_mensual` |
| — | `POST /agent/chat` | — | Sí | **No** (fuera de alcance, `02`) |

*\*La proyección no usa el modelo de IA; con el ajuste climático consulta un servicio del clima, que la web apaga (§3.2.4).*

**Datos del negocio que viajan (`BusinessContext`, RN-052):** `nombre` = texto genérico armado por la web a partir de la actividad ("Negocio de calzado"), **nunca** el nombre comercial ni el del cliente; `actividad`, `ciiu`, `distrito`, `provincia`, `antiguedad_anios`, `regimen`, `trabajadores`, `destino_credito`, `producto` y `voluntad_pago` (RN-073). **No viajan** el estado civil ni el tiempo en el sector (RN-072). El campo `nombres_cliente_pii` de la entrevista **no se envía** (queda en su valor por defecto, vacío).

#### 1 · `GET /health`
```json
{ "status": "ok", "modo": "stateless_ai_agent_service", "modelo_ocr": "…", "llm_configurado": true,
  "max_preguntas_entrevista": 6, "distritos_soportados": ["El Porvenir", "Trujillo", "…"] }
```
La web solo usa `status` y `llm_configurado` (si es `false`, avisa que la IA no está disponible y sugiere la carga manual).

#### 3 · `POST /agent/entrevista` (un turno por llamada)
La entrevista **no tiene estado en la API**: en cada turno la web envía lo acumulado y guarda la respuesta.
```json
// entrada, turno 0 (inicia)
{ "negocio": { /* BusinessContext */ }, "turno": 0, "historico_mensual": [ /* §3.2.4 */ ] }
// entrada, turno 1..6
{ "negocio": { … }, "turno": 1, "pregunta_id": "meses_altos", "pregunta": "¿En qué meses vende más?",
  "respuesta_texto": "Diciembre, enero y febrero por la campaña escolar, y julio por Fiestas Patrias",
  "entrevista_acumulada": { /* entrevista_actualizada del turno anterior */ },
  "preguntas_realizadas": ["meses_altos"], "historico_mensual": [ … ] }
// salida (InterviewApiResponse)
{ "turno": 1, "max_preguntas": 6, "preguntas_restantes": 5, "entrada_tipo": "texto", "modelo_usado": "…",
  "dato_extraido": { … }, "entrevista_actualizada": { /* InterviewConsolidated */ },
  "siguiente_pregunta_id": "meses_bajos", "siguiente_pregunta": "¿Y en qué meses vende menos?",
  "completa": false, "alertas": [] }
```
- La pregunta la formula la API (`siguiente_pregunta`), con un máximo de 6 (RN-030). La web muestra pregunta, respuesta y `dato_extraido` (línea gris).
- `alertas` trae las contradicciones con los datos del negocio (RN-031): la web las guarda en `alertas` con `origen = 'entrevista'`.
- Termina cuando `completa = true`. Lo que se usa después es `entrevista_actualizada` del último turno (`InterviewConsolidated`: `meses_altos`, `meses_bajos`, `meses_compra_fuerte`, `campanas`, `gastos_fijos {items, total_mensual}`, `otras_deudas {tiene, cuota_mensual, detalle}`, `carga_familiar_mensual`).
- **Formulario manual** (RN-030): produce directamente un `InterviewConsolidated` con la misma forma, sin llamar a la API.

#### 4 · `POST /agent/proyeccion`
```json
// entrada (EstimateCycleRequest)
{ "negocio": { /* BusinessContext */ },
  "historico_mensual": [ { "mes": "2026-01", "ventas": 18310, "compras": 11050, "fijos": 2060, "un": 5200, "confianza": 1 } ],
  "entrevista": { /* InterviewConsolidated */ },
  "plazo_meses": 12, "desembolso": "2027-01-15", "factor_capacidad": 0.85,
  "aplicar_ajuste_climatico": false, "aplicar_consulta_externa": false }
// salida (EstimateCycleResponse)
{ "status": "success", "proyeccion_id": "…", "metodo": "…", "utilidad_promedio_historica": 3337.50,
  "factor_aplicado": 0.85, "cuota_limite_base": …,
  "periodos": [ { "periodo": 1, "mes": "2027-02", "ingresos": 20000.00, "costos": 14000.00, "utilidad_neta": 6000.00,
      "otras_deudas": 0.00, "capacidad_base": 6000.00, "indice_estacional": 1.80, "confianza": "alta", "fase": "cima",
      "factor_climatico": 1 } ],
  "resumen": { "cimas": 3, "valles": 6, "transiciones": 3, "confianza_media": … },
  "alertas": [], "error": null }
```
- `historico_mensual` sale **tal cual** de la vista `v_historico_mensual` (columnas `mes`, `ventas`, `compras`, `fijos`, `un`, `confianza`); la web no suma nada.
- `aplicar_ajuste_climatico` y `aplicar_consulta_externa` **siempre `false`**: con el clima o las consultas en vivo (INEI, SBS, Cámara de Comercio) los números de la demo cambiarían de un día a otro (`PLN-PA-045`, `PLN-PA-070`). Ambos vienen en `true` por defecto: la web los envía siempre.
- `factor_capacidad`: `expedientes.factor_capacidad` (el sugerido de `rpc_factor_vigente` o el editado por el asesor con `rpc_fijar_factor`); el mismo irá al cronograma (RN-017).
- `utilidad_promedio_historica` y `cuota_limite_base` (utilidad × `factor_aplicado`, la calcula la API) se dibujan como líneas horizontales en el gráfico (RN-019). Si faltan, no se dibujan.
- `alertas` de la proyección se guardan con `origen = 'proyeccion'`.
- **Sustento** (P-007, `PLN-PA-074`): la web muestra tal cual `posicion_actual_macrociclo.diagnostico`, `metodo`, `sector_cliente`, `actividad_zona`, `extract_by[]` (`paso`, `nombre`, `ejecutado_por`, `fuentes`, `sustento`) y el `indice_estacional` de cada periodo. Se guardan con el resto de la respuesta en `salida`.

#### 5 · `POST /agent/cronograma` (el núcleo)
```json
// entrada (OptimizeScheduleRequest)
{ "proyeccion_id": "…", "periodos": [ /* periodos de la proyección, tal cual */ ],
  "parametros": { "monto": 15000.00, "plazo_meses": 12, "tea": 0.30, "factor_capacidad": 0.85,
                  "seguro_desgravamen_mensual": 0.0008, "desembolso": "2027-01-15",
                  "max_meses_oportunidad_nula": 0, "max_meses_diferimiento": 2 },
  "voluntad_pago": { "estado": "favorable", "referencias_verificadas": 2,
                     "fuente_referencias": "proveedor, vecino", "resumen_referencias": "…" },
  "escenarios_stress": [0.10, 0.20, 0.30], "alertas_proyeccion": [] }
// salida (OptimizeScheduleResponse)
{ "status": "success", "viable": true, "uso_holgura": …, "restricciones_incumplidas": [],
  "cronograma_adaptado": [
    { "n": 1, "fecha": "2027-02-15", "dias": 31, "utilidad_proyectada": 6000.00, "capacidad": 5100.00,
      "cuota": …, "seguro": 12.00, "interes": 342.74, "capital": …, "saldo_final": …, "cuota_fija": 1445.69,
      "fase": "cima", "interes_pendiente": 0, "seguro_pendiente": 0, "ratio_cuota_utilidad": …, "explicacion": "…" } ],
  "sugerencias": null,
  "comparacion": { "cuota_fija": 1445.69, "meses_sobre_capacidad": { "fija": 1, "adaptada": 0 },
    "max_cuota_sobre_utilidad": { "fija": 0.96, "adaptada": … }, "intereses": { "fija": 2267.11, "adaptada": … },
    "seguros": { "fija": 81.22, "adaptada": … }, "tcea": { "fija": 31.21, "adaptada": … } },
  "stress_test": [ { "caida_utilidad": 0.10, "meses_sobre_capacidad_fija": 3, "meses_sobre_capacidad_adaptada": 0, "escenario": "caida_utilidad" } ],
  "stress_adicional": [], "alertas": [], "error": null }
```
*Valores del cronograma adaptado: los que devuelva la API para el caso dorado, grabados en los fixtures (`PLN-PA-043`). Los de cuota fija deben coincidir con `01`.*
- Los parámetros salen de la tabla `parametros` (TEA y seguro) y de `expedientes.factor_capacidad` (el mismo factor de la última proyección, RN-017), **en solo lectura**; si el factor cambió después de proyectar, la web pide volver a proyectar y no llama; monto y plazo del expediente (plazo in 6, 9, 12, 18, 24: lo limita la BD, aunque la API acepte 2–60).
- `uso_holgura` de esta API = **relación máxima cuota ÷ utilidad proyectada del plan adaptado** (ya descuenta otras deudas), con 2 decimales; vale 1.0 si no hay cronograma. No es el α del prototipo.
- `interes_pendiente` y `seguro_pendiente`: la API puede diferirlos en hasta 2 periodos de un plan viable, sin sumarlos al saldo (RN-003). La web los muestra en la tabla solo si alguno es > 0.
- `max_meses_oportunidad_nula` = `expedientes.meses_sin_pago` (0 a 2, lo elige el asesor antes de proyectar, RN-018); `max_meses_diferimiento` = `parametros.max_meses_diferimiento` (2, RN-016). Las filas con `cuota` 0 se marcan "Sin pago". Caso dorado: 0.
- `voluntad_pago`: armado por la web desde `expedientes` y `referencias` (RN-073). Con `estado` distinto de `favorable` la API puede devolver no viable o alertas de voluntad: se muestran tal cual.
- `restricciones_incumplidas`: lista de códigos `capacidad_insuficiente`, `cuota_excede_capacidad`, `diferimiento_excesivo`, `tea_excede_tope_bcrp`. La web los traduce a texto (`09` P-008).
- **Si no es viable** (`PLN-PA-044`):
  ```json
  "sugerencias": { "monto_maximo_viable": 29300.00, "plazos_viables": [18, 24] }
  ```
  `monto_maximo_viable` = mayor múltiplo de S/ 100 viable **al plazo pedido** (0 si ninguno). `plazos_viables` = de 12, 18 y 24 meses, sin contar el pedido, los que hacen viable **el monto solicitado**. La web envía los mismos `periodos`; para 18 y 24 meses la API repite el ciclo anual. Si es viable, `sugerencias` es `null`.
- **Caso dorado con la proyección de la API** (75% histórico + 25% sector): la cuota fija supera la capacidad en **1 mes** sin estrés y en **5** con −30%; el plan adaptado, en 0. S/ 30,000 a 12: no viable (`diferimiento_excesivo`), máximo S/ 29,300, plazos viables 18 y 24. S/ 30,000 a 18: viable (`uso_holgura` 0.62).

#### 6 · `POST /agent/reporte`
La web arma la entrada **solo con lo ya calculado**: la proyección y el cronograma guardados, tal cual.
```json
// entrada (CommitteeReportRequest)
{ "expediente_id": "EXP-2027-0001", "negocio": { /* BusinessContext genérico */ },
  "proyeccion": { /* EstimateCycleResponse guardada */ }, "cronograma": { /* OptimizeScheduleResponse guardada */ } }
// salida (CommitteeReportResponse)
{ "expediente_id": "EXP-2027-0001", "resumen_ejecutivo": "…", "narrativa_generada_por": "…", "viable": true,
  "alertas": [], "cronograma": [ { "n": 1, "fecha": "2027-02-15", "cuota": …, "fase": "cima", "explicacion": "…" } ],
  "comparacion": { … }, "stress_test": [ … ], "recomendacion_asesor": "…", "explicaciones_por_fase": { … } }
```
- La web muestra `resumen_ejecutivo`, `recomendacion_asesor`, `explicaciones_por_fase` y la etiqueta de origen tomada de `narrativa_generada_por` (RN-050). El nombre del negocio lo agrega la web en pantalla; no viaja.
- Las cifras del reporte (gráfico, tabla, indicadores) salen del **cronograma guardado**, no del texto.

### 3.3 Cómo la web coordina cada paso

| Paso | La web… |
|---|---|
| Registro | `rpc_crear_expediente` → por cada referencia `rpc_registrar_referencia` → `rpc_evaluar_voluntad`. Descartar en cualquier paso antes de enviar: `rpc_descartar` |
| Datos del negocio | Lee el `.xlsx`/`.csv` con SheetJS en el navegador (solo filas con `Mes` `YYYY-MM`; rechaza con motivo las de formato inválido) → sube el original a Storage y crea la fila en `archivos_importados` → `rpc_importar_meses` (la BD hace el cuadre y marca pendientes). **No llama a la API** |
| Validación | `rpc_validar_mes` por cada mes pendiente (confirmar, corregir o excluir) → `rpc_avanzar_estado('validado')` |
| Entrevista | Turno 0 → por cada turno `POST /agent/entrevista`, guarda `entrevista_turnos` y las `alertas` → con `completa = true` guarda el consolidado → `rpc_avanzar_estado('entrevistado')` |
| Proyección | El asesor elige los meses sin pago (`rpc_fijar_meses_sin_pago`) → ve el factor sugerido (`rpc_factor_vigente`; sin factor, se detiene) y, si lo edita, `rpc_fijar_factor` con comentario → lee `v_historico_mensual` → `POST /agent/proyeccion` con `expedientes.factor_capacidad` → `rpc_guardar_calculo('proyeccion')` |
| Cronograma | Lee `parametros` y `expedientes.factor_capacidad` (si no es el `factor_aplicado` de la última proyección, pide volver a proyectar) → `POST /agent/cronograma` con ese `factor_capacidad` con los `periodos` de la última proyección → `rpc_guardar_calculo('cronograma')`. Monto y plazo salen del expediente; solo cambian al aplicar una sugerencia de la API, y eso crea una versión nueva |
| Reporte | `POST /agent/reporte` con la proyección y el cronograma guardados → guarda `reportes` → "Enviar a Riesgos" = `rpc_avanzar_estado('en_riesgos')` |
| Decisión | `rpc_registrar_decision` |

En **modo demo**, cada llamada devuelve el fixture grabado de la API real (`src/demo/fixtures/<caso_demo>/<endpoint>__<variante>.res.json`, generados con `scripts/grabar-fixtures.js`) y Supabase se sigue usando. Si tampoco hay Supabase, el plan B es el video grabado del recorrido (`08` Etapa 4).

## 4. Rutas, acciones y permisos (Parte 3)

### 4.1 Rutas de la web

| Ruta | Pantalla (`09`) | Perfiles |
|---|---|---|
| `/login` | P-001 (fuera del MVP, `PLN-PA-080`) | — |
| `/expedientes` | P-002 Bandeja | Todos (cada uno ve lo suyo) |
| `/expedientes/nuevo` | P-003 Registro | Asesor |
| `/expedientes/:id/registro` | P-003 | Asesor (Riesgos y Comité: solo lectura) |
| `/expedientes/:id/datos` | P-004 | Asesor |
| `/expedientes/:id/validacion` | P-005 | Asesor |
| `/expedientes/:id/entrevista` | P-006 | Asesor |
| `/expedientes/:id/proyeccion` | P-007 | Asesor (otros: lectura) |
| `/expedientes/:id/cronograma` | P-008 | Asesor (otros: lectura) |
| `/expedientes/:id/reporte` | P-009 | Todos |

### 4.2 Acciones por vista

*Cruzar con los botones de cada pantalla de `09`: un botón sin acción aquí es un hueco.*

| Vista | Acciones |
|---|---|
| P-002 Bandeja | Listar · Filtrar por estado · Nuevo expediente · Abrir |
| P-003 Registro | Crear · Editar · Elegir caso de demo (prellenar) · Agregar referencia · Evaluar voluntad de pago · Descartar |
| P-007 Proyección (antes) | Elegir meses sin pago (0, 1, 2) |
| P-004 Datos del negocio | Descargar plantilla · Subir archivo · Quitar archivo (antes de importar) · Importar · Cargar manualmente |
| P-005 Validación | Confirmar · Corregir mes · Excluir · Continuar |
| P-006 Entrevista | Iniciar · Responder · Elegir respuesta sugerida (demo) · Completar a mano · Terminar |
| P-007 Proyección | Proyectar · Volver a proyectar |
| P-008 Cronograma | Generar · Cambiar monto/plazo · Aplicar monto máximo viable · Aplicar plazo viable · Elegir stress test · Ver tabla |
| P-009 Reporte | Generar reporte · Descargar PDF · Enviar a Riesgos · Conforme · Observa · Aprueba · Rechaza · Ver bitácora |

### 4.3 Acciones por perfil

| Pantalla | Asesor | Riesgos | Comité |
|---|---|---|---|
| P-002 Bandeja | Sus expedientes + Nuevo | Expedientes en `en_riesgos` y revisados | Expedientes en `en_comite` y decididos |
| P-003 a P-008 | Todo, hasta enviar | Lectura | Lectura |
| P-009 Reporte | Generar · PDF · Enviar | PDF · Conforme · Observa | PDF · Aprueba · Observa · Rechaza (solo en `en_comite`) |

### 4.4 Entrada a la demo (sin login, `PLN-PA-080`)

Al abrir la web: `signInAnonymously()` → `rpc_preparar_demo()`, que (una sola vez por sesión) crea el perfil "Asesor Demo · Agencia Trujillo Centro" con rol `asesor` y copia para esa sesión el expediente de S/ 30,000 desde una plantilla. El selector "Ver como" llama a `rpc_cambiar_perfil(rol)`. Nombres visibles por perfil:

| Perfil | Nombre visible |
|---|---|
| asesor | Asesor Demo · Agencia Trujillo Centro |
| riesgos | Analista de Riesgos Demo |
| comite | Comité de Créditos Demo |

**Expedientes de demo (`PLN-PA-076`):** `seed.sql` carga la **plantilla** de un expediente del caso dorado con S/ 30,000 a 12 meses, en estado `proyectado` (12 meses validados, entrevista y proyección con factor 0.85), para mostrar la inviabilidad y las sugerencias sin botones de escenario. El caso dorado de S/ 15,000 se crea en vivo en la demo. Solo datos sintéticos.

`rpc_preparar_demo` la copia para cada sesión nueva. Si después se agrega el login, los usuarios con correo reemplazan a la sesión anónima sin cambiar las tablas.
