# 00 · Constitución

> Clase 1 · v0.2 · Principios que nunca se rompen.
> Si una spec, un plan o un código contradice esta página, gana esta página.
> Los números no se reasignan, para no romper referencias.

## A. Principios del negocio (no negociables)

*Cada principio se detalla en una o más reglas `PLN-RN-NNN` de `03`.*

### Crédito y capacidad de pago

| # | Principio |
|---|---|
| C-1 | **Capacidad primero:** ninguna cuota del cronograma adaptado supera `factor × utilidad neta` del mismo periodo. |
| C-2 | **Mismo crédito, misma tasa:** el cronograma adaptado y la cuota fija se comparan con el mismo monto, plazo, TEA, seguro y fechas. Planify no cambia el precio del crédito; cambia cómo se reparte el pago. |
| C-3 | **Cancelación en plazo:** el capital se cancela por completo en la última cuota del plazo. |
| C-4 | **Orden de aplicación:** cada cuota paga primero seguro, luego interés y después capital. Nada queda pendiente para capitalizarse. |
| C-5 | **Cimas y valles:** en las cimas se amortiza más capital; en los valles se cubren primero seguro e interés y solo se amortiza capital si queda holgura. |
| C-6 | **No se fuerza un plan inviable:** si no existe un cronograma que cumpla todas las reglas, Planify lo dice, indica qué regla falla y en qué periodo, y sugiere un ajuste (monto máximo viable o un plazo mayor). |

### IA y control humano

| # | Principio |
|---|---|
| C-7 | **La IA no calcula ni decide:** conversa (entrevista) y redacta (reporte). Las cuotas, la proyección y la viabilidad las calcula lógica programada y probada. |
| C-8 | **Validación humana de los datos:** toda extracción dudosa la revisa el asesor antes de proyectar. La IA no decide qué cifra es correcta. |
| C-9 | **Decisión humana:** Planify propone; Riesgos revisa y el Comité decide. Planify no aprueba créditos. |
| C-10 | **Trazabilidad:** cada cifra del reporte se puede rastrear hasta su documento, su respuesta de la entrevista o su cálculo. |

### Datos, seguridad y auditoría

| # | Principio |
|---|---|
| C-11 | **Solo datos sintéticos:** el MVP no usa datos de clientes reales de Caja Trujillo. La TEA, el factor y el seguro son ilustrativos y la pantalla lo dice ("Simulación con datos sintéticos"). |
| C-12 | **Datos personales protegidos:** nombres y número de documento nunca se envían a un modelo de IA externo; el documento se guarda enmascarado. |
| C-13 | **Roles:** cada perfil (Asesor, Riesgos, Comité) solo ve y hace lo que le corresponde, y eso se valida en la BD, no solo en la pantalla. |
| C-14 | **Auditoría:** cada acción sobre un expediente registra quién, qué y cuándo, en una bitácora en la que solo se agregan registros. |

## B. Principios de construcción

| # | Principio |
|---|---|
| P-1 | Este Spec Pack es la **fuente de verdad**. Lo que no está aquí no se construye: se pregunta y se anota en `05-preguntas-abiertas`. |
| P-2 | **Contrato primero:** la web y la API se hablan solo por la API publicada. Su `openapi.json` es la fuente del contrato y `07` §3 lo explica para personas. La web genera sus tipos con `openapi-typescript` desde la API publicada. Un cambio se avisa al otro dev antes de publicarlo, y uno que rompa campos o rutas necesita el visto bueno de los dos devs. |
| P-3 | **Cada regla en su capa:** los cálculos financieros viven **solo en la API** (la web nunca recalcula una cuota: muestra lo que recibe). Los estados, los roles y la auditoría se protegen en la **BD** (CHECK, RLS, triggers). La pantalla ayuda, pero nunca es la única barrera. |
| P-4 | **Prueba antes que código:** todo se prueba contra el caso de referencia (`01` E-1, E-2) y las reglas de `03`. **Oráculo:** la cuota fija del caso dorado (S/ 1,445.69) es exacta; el plan adaptado vale lo que devuelve la API, grabado con `scripts/grabar-fixtures.js`, siempre que cumpla los invariantes (ninguna cuota supera la capacidad, saldo final 0, más capital en las cimas que en los valles). Si un invariante falla, se corrige la API, no el valor esperado. |
| P-5 | **MVP = lo mínimo que gana.** Prioridad: motor + optimizador + predictor → pantallas del cronograma y el reporte → carga del Excel mensual y entrevista. Si falta tiempo, la entrevista se hace con el formulario manual. |
| P-6 | **Una tarea a la vez.** El agente presenta su plan y se detiene para revisión antes de editar. |
| P-7 | **Reutilizar antes de crear:** el prototipo del MVP es la referencia del flujo, de las pantallas y de los nombres del JSON. Lo que se aparte del prototipo se anota en `07`. |
| P-8 | **La demo siempre funciona:** existe un **modo demo** con respuestas reales de la API grabadas en `src/demo/fixtures/` para presentar aunque falle la red, la API o el proveedor de IA. |
| P-9 | **Cada uno en su repositorio:** el Dev Web trabaja en `planify-web` (web y Supabase) y el Dev API en el suyo (API e IA), cada uno con sus agentes y sus commits. La web solo envía datos a la API publicada y muestra lo que responde. Un cambio que el otro necesita (un campo nuevo, un error raro) se pide, no se hace en el repo ajeno. Tocar el repo del otro se propone y se espera aprobación. |

## C. Lo que ningún agente hace

- Leer, mostrar ni escribir llaves o secretos (`.env`, llaves de cualquier proveedor de IA, `service_role` de Supabase). Una llave de un modelo de IA **nunca** va en la web: toda variable `VITE_*` es pública.
- Ejecutar migraciones, borrar tablas o borrar datos en el proyecto de Supabase de la demo. Propone el script; lo ejecuta una persona.
- Usar datos reales (DNI, RUC, nombres o montos de clientes reales) en código, pruebas, ejemplos o specs. Solo los datos sintéticos del caso de demo (`src/demo/fixtures/` en la web).
- Cambiar el contrato de la API (rutas, nombres de campos o tipos) sin la aprobación de los dos devs.
- Poner cálculos financieros en la web o en un prompt de IA.
- Agregar o actualizar dependencias (npm, pip) sin aprobación.
- Hacer commits o push. Los hace cada dev cuando decide.
- Editar esta constitución. Solo puede proponer cambios (ver D).

## D. Cómo se cambia esta página

- Solo una persona del equipo la modifica, con el acuerdo del resto. El agente puede proponer cambios en el chat.
- Cada cambio sube la versión y se anota en el historial.
- Si un cambio afecta un principio, se revisan las reglas de `03` y todo lo que dependa de ellas.

| Versión | Fecha | Cambio |
|---|---|---|
| v0.1 | 2026-12-02 | Versión inicial, a partir del deck, el prototipo de flujos y el prototipo del MVP. |
| v0.2 | 2026-12-03 | P-2, P-4, P-8 y P-9: la web se adapta a la API publicada por el Dev API (`PLN-PA-042`, `PLN-PA-047`). Cambio pedido por Scott; queda sujeto a la aprobación del equipo (T-001). |
| v0.2.1 | 2026-12-03 | C-7 y P-5: sin OCR en el MVP; el asesor sube un Excel con los datos consolidados por mes (`PLN-PA-067`, decisión del equipo). Sujeto a la aprobación del equipo (T-001) |
