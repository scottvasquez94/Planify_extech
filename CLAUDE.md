# Planify · repo web (`planify-web`)

Web de Planify para Caja Trujillo (reto NEG-01): el asesor arma el expediente de un crédito MYPE y obtiene un cronograma de pagos que sigue el ciclo del negocio. Este repo es **solo la web y su Supabase**. La API (IA y cálculos) es de otro dev, ya está publicada ("Planify AI Agent Service", rutas `/agent/*`) y aquí solo se consume. **La web se adapta a esa API** (`PLN-PA-042`).

## Fuente de verdad

El Spec Pack en `spec-pack/` manda. Lo que no está ahí no se construye: se pregunta y se anota en `spec-pack/05-preguntas-abiertas.md`.

Antes de cualquier tarea, lee:
1. `spec-pack/00-constitucion.md`: principios y la sección **C · Lo que ningún agente hace**.
2. La tarea en `spec-pack/08-backlog.md` (solo las de dueño **WEB**) y lo que cita en su columna "Viene de".

Según la tarea, consulta también:
- `03-reglas-de-negocio.md`: reglas con ID `PLN-RN-*`, ejemplo y contraejemplo.
- `06-user-stories.md`: criterios DADO / CUANDO / ENTONCES, cada uno es una prueba.
- `07-architecture.md`:
  - §2: tablas, RPC y RLS de Supabase.
  - §3.0: proxy que agrega la llave de la API.
  - §3: request y response de cada endpoint de la API (la fuente exacta es su `openapi.json`).
  - §3.3: qué llamada hace la web en cada paso.
  - §4: rutas y permisos.
- `09-ui-spec.md`: cada pantalla, el estilo y el formato de montos y fechas.
- `prototipo/README.md`: **referencia visual obligatoria**. El flujo y el contenido de cada pantalla salen del lienzo "Planify · Prototipo actualizado" (enlace en ese README).
- `11-guia-visual.md`: **guía visual del equipo**, manda en el estilo (colores, Geist, componentes). Cómo se aplica en Planify: `09` §Estilo.
- `04-glosario.md`: nombres de campos y términos.

## Cómo se trabaja

- **Modo autónomo (aprobado por Scott el 2026-12-03):** sigue el orden del backlog sin pedir aprobación por tarea; prueba cada tarea al terminarla y detente solo si algo te bloquea (falta un dato de la API, una decisión de negocio o un secreto). Al final, prueba de punta a punta y entrega a Scott el paso a paso para su prueba manual.
- **Cuándo está terminada:** cumple la columna "Terminada cuando" de la tarea y los criterios de las historias que cita, y lo mostraste funcionando.
- **Commits y push:** nunca. Los hace Scott.
- **Dependencias:** no agregues ni actualices paquetes sin aprobación (aprobado: `lucide-react`).

## Reglas de este repo

- **La web no calcula nada financiero.** Cuotas, intereses, saldos, fases (cima, valle, transición), capacidad, stress test, TCEA y meses sobre capacidad vienen de la API: la web los muestra tal cual. Si falta un valor, se le pide al Dev API que lo agregue a la respuesta.
- **La web sí hace:**
  - las pantallas, los gráficos (Recharts) y las tablas, con los tokens de la guía visual (`src/index.css` y `tailwind.config.ts`): **ningún color suelto** en los componentes;
  - el formato de montos, fechas y porcentajes (`09`);
  - guardar en Supabase cada respuesta de la API;
  - los estados del expediente.
- **Datos del negocio (sin OCR, `PLN-PA-067`):** el asesor sube un Excel mensual en el formato de `03` RN-020. La web lo lee con SheetJS solo para convertir filas en JSON y rechazar las de formato inválido; el cuadre, el dato estimado y el mes fuera del periodo los marca la BD (trigger de `meses_importados`). `Saldo disponible` se guarda y se muestra, nunca se recalcula ni se envía (RN-027).
- **La serie mensual** (`historico_mensual`) sale de la vista `v_historico_mensual` de Supabase, no de sumar en el navegador.
- **Contrato con la API:**
  - Los tipos se generan con `openapi-typescript` desde `{PLANIFY_API_URL}/openapi.json`, nunca a mano.
  - Los campos y rutas se escriben exactamente como en ese `openapi.json` (`07` §3 los explica).
  - No se cambia el contrato por tu cuenta. Si a una pantalla le falta un dato, se le pide al Dev API (se anota en `05`); mientras tanto, la pantalla se simplifica, nunca se calcula el dato en la web.
  - La web usa `/health`, `/agent/entrevista`, `/agent/proyeccion` (siempre con `aplicar_ajuste_climatico: false` y `aplicar_consulta_externa: false`), `/agent/cronograma` y `/agent/reporte`. No usa OCR, voz, chat, clima, `/agent/evaluar` ni las rutas `/excel` (proyectan el archivo sin validar).
- **La llave de la API** (`X-API-Key`) nunca llega al navegador: el navegador llama a `/api/planify/*` y el proxy (función de Vercel en producción, `server.proxy` de Vite en local) agrega la llave desde `PLANIFY_API_KEY` y exige una sesión válida de Supabase (`07` §3.0).
- **Nunca envíes a la API** nombres, DNI ni RUC del cliente (`PLN-RN-052`). Tampoco el estado civil ni el tiempo en el sector (RN-072); el resumen de `voluntad_pago` va sin nombres, DNI ni teléfonos (RN-073). `nombres_cliente_pii` nunca se llena, y `negocio.nombre` es un texto genérico ("Negocio de calzado"), no el nombre comercial.
- **Modo demo** (`VITE_MODO_DEMO=true`):
  - El cliente de la API devuelve los JSON de `src/demo/fixtures/calzado/<endpoint>__<variante>.res.json` en lugar de llamar a la API.
  - Esos archivos **no se editan a mano**: son respuestas reales de la API, grabadas por Scott con `node scripts/grabar-fixtures.js` (necesita `PLANIFY_API_KEY` en su terminal; tú no la lees ni la pides).
  - Construye y prueba cada pantalla contra estos fixtures; después, contra la API real a través del proxy.
- **Supabase:**
  - Los cambios de estado van por funciones RPC (`security definer`, usuario desde `auth.uid()`).
  - Las reglas se protegen en la BD con CHECK, RLS y triggers; la pantalla nunca es la única barrera.
  - Las migraciones se prueban en el proyecto **dev**. Nunca ejecutes migraciones ni borres datos en el proyecto de la demo: propone el script y lo corre Scott.
- **Secretos:**
  - No leas ni escribas `.env` ni la `service_role`.
  - Toda variable `VITE_*` es pública: nunca pongas ahí una llave. `PLANIFY_API_KEY` no se imprime, no se escribe en archivos ni se pega en el chat.
- **Datos:** solo los sintéticos del caso de demo. Nunca datos de clientes reales.

## Stack

React 18 + Vite + TypeScript, Tailwind CSS, shadcn/ui, Recharts, SheetJS (`xlsx`), TanStack Query, React Router, react-hook-form + zod, supabase-js. Pruebas: pgTAP en `supabase/tests/` y Playwright en `e2e/`. Despliegue en Vercel.

## Estructura

```
spec-pack/                 Spec Pack (fuente de verdad)
scripts/grabar-fixtures.js   graba en src/demo/fixtures las respuestas de la API real para el caso dorado
api/planify-proxy.ts       proxy de Vercel (vercel.json le reescribe /api/planify/*) hacia la API (agrega X-API-Key); lógica en api/_lib/proxy.ts
src/app/                   rutas y layout
src/features/<paso>/       bandeja, registro, datos, validacion, entrevista, proyeccion, cronograma, reporte
src/lib/supabase.ts        cliente de Supabase
src/lib/api/               cliente HTTP hacia /api/planify (y modo demo)
src/demo/fixtures/calzado/ respuestas grabadas de la API para el caso dorado
src/types/api.d.ts         tipos generados del contrato
supabase/                  migrations/, tests/ (pgTAP), seed.sql
e2e/                       Playwright
```

## Comandos

- `node scripts/grabar-fixtures.js`: graba los fixtures del modo demo desde la API real (lo corre Scott, con la llave en su entorno).
- `supabase migration new <nombre>`: crea una migración en `supabase/migrations/`.
- `supabase db push --remote`: aplica las migraciones pendientes en el proyecto **dev** enlazado. Esta CLI apunta por defecto a una base local en Docker (que no usamos): sin `--remote` falla. Nunca contra el proyecto de la demo.
- `supabase migration list --remote`: compara las migraciones locales con las aplicadas en dev.
- `npm run dev`: web en local (lee `.env`).
- `npm run build`: revisa los tipos y arma la web en `dist/`.
- `npm run sync-contrato`: regenera `src/types/api.d.ts` desde `{PLANIFY_API_URL}/openapi.json` (público, sin llave).
- `npm run test:e2e`: pruebas de Playwright en `e2e/`. Cada prueba abre una sesión anónima nueva: Supabase permite ≈30 por hora por IP. La bandeja es compartida (PLN-PA-082) y dev es la web del equipo: las pruebas crean expedientes que el equipo ve; no correrlas mientras el equipo prueba.
- `node scripts/probar-db.js`: corre las pruebas pgTAP de `supabase/tests/` contra **dev** sin Docker (cada archivo se revierte). Necesita `SUPABASE_CLI` con la ruta de `supabase.exe`.
- `node scripts/generar-datos-demo.js`: regenera `supabase/seed.sql` y los Excel de `public/plantillas/` desde `scripts/caso-dorado.js` (no se editan a mano).
- `scripts/` es CommonJS (`scripts/package.json`); el resto del proyecto es ESM.
