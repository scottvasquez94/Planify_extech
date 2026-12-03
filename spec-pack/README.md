# Spec Pack · Planify (PLN)

Planify ayuda a Caja Trujillo a dar créditos MYPE con un cronograma de pagos que sigue el ciclo del negocio: cuotas más altas en temporada alta y más bajas en temporada baja, sin superar nunca la capacidad de pago. Responde al reto **NEG-01** del hackathon de Caja Trujillo.

- **Autor y responsable:** Scott Vasquez, desarrollador web del equipo.
- **Elaborado con:** asistencia de IA (Claude), revisado por el equipo.
- **Enfoque:** AI-first. Este Spec Pack es lo que leen los agentes de los 4 integrantes antes de escribir una línea de código.
- **Código del proyecto:** `PLN`. Todos los IDs llevan ese prefijo (`PLN-RN-001`, `PLN-HU-001`, `PLN-T-001`).
- **Estado:** v0.1 · borrador completo, 2026-12-02. Falta la aprobación del equipo, archivo por archivo.

## Equipo y dueños

| Rol | Quién | Es dueño de |
|---|---|---|
| **Dev Web** | Scott Vasquez | repo `planify-web` (pantallas), la BD en Supabase, la coordinación del expediente y las llamadas a la API |
| **Dev API e IA** | *por confirmar (PLN-PA-001)* | API publicada "Planify AI Agent Service" (`https://planify-caja-trujillo.fastapicloud.dev`): entrevista, proyección, cronograma, stress test y dictamen |
| **Producto y pitch** | *por confirmar* | Caso de demo, reglas con criterio de PO, guion de la demo, criterios del jurado, `10-validation-log` |
| **Datos y QA** | *por confirmar* | Datos sintéticos (Excel mensual del caso dorado, seed), caso de referencia y pruebas de punta a punta |

El **contrato** entre la web y la API es el `openapi.json` de la API publicada, explicado en `07` §3 (`PLN-PA-042`): ninguno lo cambia sin avisar al otro. Cada dev trabaja en su propio repositorio (`planify-web` y `planify-api`) con sus agentes y sus commits; ver `07` §1.1.

## Cómo se trabaja (AI-first)

1. Cada integrante abre su agente con este Spec Pack como contexto. Lo que no está aquí no se construye: se pregunta y se anota en `05`.
2. Una tarea del backlog (`08`) a la vez: el agente presenta su plan, la persona lo revisa y recién entonces se edita.
3. Primero la prueba, después el código: el motor tiene su caso de referencia (`01` E-1) y la web genera sus tipos del `openapi.json` publicado y graba las respuestas reales del caso dorado como fixtures.
4. Si una decisión cambia una regla, se actualiza el archivo que corresponde **antes** de tocar el código.

## Archivos y cuándo están listos

| Clase | Archivo | Listo cuando | Estado |
|---|---|---|---|
| 1 · De la idea a las reglas | [00-constitucion](00-constitucion.md) | El equipo aprobó los principios | Borrador |
| | [01-project-brief](01-project-brief.md) | Problema, perfiles y medidas de éxito comprobables | Borrador |
| | [02-alcance](02-alcance.md) | Qué entra y qué no entra en el MVP | Borrador |
| | [03-reglas-de-negocio](03-reglas-de-negocio.md) | Cada regla con ID, ejemplo, contraejemplo y capa | Borrador |
| | [04-glosario](04-glosario.md) | Cada término definido | Borrador |
| | [05-preguntas-abiertas](05-preguntas-abiertas.md) | Vivo | Abierto |
| 2 · De las reglas a las tareas | [06-user-stories](06-user-stories.md) | Cada historia con DADO / CUANDO / ENTONCES | Borrador |
| | [07-architecture](07-architecture.md) | Stack, datos, contrato de la API y permisos aprobados | Borrador |
| | [08-backlog](08-backlog.md) | Tareas de menos de 2 horas por etapa y dueño | Borrador |
| 3 · Validar antes de construir | [09-ui-spec](09-ui-spec.md) | Pantallas definidas; prototipo revisado | Borrador |
| | [10-validation-log](10-validation-log.md) | Se completa con la validación y el ensayo de la demo | Estructura lista |

**Prueba de fuego:** se pega el Spec Pack en un chat nuevo y la IA responde preguntas de Planify sin inventar (por ejemplo: "¿cuánto es la cuota fija del caso de referencia?" → S/ 1,445.69).

## Material de referencia del equipo

- Deck: *Planify · Plan de pagos adaptado al ciclo del negocio* (19 láminas).
- Prototipo de flujos: flujo de originación, carriles por rol, simulador del motor y arquitectura.
- Prototipo del MVP: los 7 pasos del expediente con la consola de JSON. Es la **pantalla modelo** (`09`) y la referencia del contrato (`07` §3).

Si el prototipo y este Spec Pack difieren, **manda el Spec Pack**.
