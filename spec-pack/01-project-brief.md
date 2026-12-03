# 01 · Project brief

> Clase 1 · v0.1 · El problema, para quién y cómo se mide el éxito.

## El problema

Hoy, el crédito MYPE se evalúa con un **ingreso mensual promedio** y se cobra con una **cuota fija** durante todo el plazo. Pero los negocios venden por temporadas: campañas, clima, ferias y la dinámica local generan cimas y valles en su utilidad. En los meses flojos, la cuota fija compite con la mercadería y con el hogar, lo que aumenta el riesgo de atraso para el cliente y para la Caja. Además, el asesor reconstruye las ventas a mano desde libretas, Riesgos revisa supuestos poco trazables y el Comité solo compara monto y cuota.

**Pregunta del reto:** ¿cómo estimar el ciclo económico de cada negocio y diseñar pagos que se ajusten a su capacidad en cada periodo, sin comprometer la sostenibilidad de Caja Trujillo?

## La idea en una frase

Planify convierte la información del negocio (el Excel mensual que ya consolida el asesor y la entrevista) en un **cronograma de pagos que respeta su capacidad mes a mes**, explicado para que Riesgos y el Comité decidan.

## Por qué

- **Cliente MYPE:** paga más cuando vende más y menos cuando vende menos, sin descapitalizar su negocio.
- **Asesor de Negocios:** digita menos (sube su Excel mensual y la entrevista es guiada) y obtiene la proyección y el cronograma en un solo flujo, con argumentos claros para el Comité.
- **Caja Trujillo:** capacidad verificada en cada periodo, stress test antes del desembolso, y reglas trazables y configurables.
- **Si no se hace:** el crédito sigue cobrando lo mismo en los valles y el riesgo de atraso se concentra justo en los meses de menor venta.

## Para quién

| Perfil | Qué hace | Qué necesita |
|---|---|---|
| **Asesor de Negocios** (usuario principal) | Registra el expediente, sube el Excel mensual, valida los meses marcados, conduce la entrevista y arma la propuesta | Captura asistida, una proyección confiable y un cronograma listo para el Comité |
| **Riesgos** | Valida supuestos, reglas y alertas; da conformidad u observa | Que cada cifra enlace a su documento o respuesta de origen |
| **Comité de Créditos** | Aprueba, observa o rechaza | Ver el ciclo, la capacidad mes a mes y el estrés del plan frente a la cuota fija |
| *Cliente MYPE* (beneficiario, no usa el sistema) | — | Entender por qué paga lo que paga |

## Referencias de diseño

- **Prototipo del MVP** (7 pasos y consola de JSON): pantalla modelo y referencia del contrato.
- **Prototipo de flujos:** flujo de originación en 4 fases, carriles por rol, simulador del motor y arquitectura.
- **Deck del equipo:** láminas 3 y 11 (caso de referencia) y 17 (criterios de éxito).

## Caso de referencia (caso dorado)

Taller de calzado **Calzados Quispe**, El Porvenir (Trujillo). Datos sintéticos.

- **Crédito:** S/ 15,000 a 12 meses · TEA 30% · factor de capacidad 0.85 · seguro de desgravamen 0.08% mensual sobre saldo · desembolso el 15/01/2027 · pagos el día 15 de cada mes (primera cuota el 15/02/2027).
- **Utilidad neta proyectada por mes calendario (S/):**

| Ene | Feb | Mar | Abr | May | Jun | Jul | Ago | Sep | Oct | Nov | Dic |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 5,200 | 6,000 | 4,200 | 1,900 | 2,300 | 1,550 | 3,800 | 1,500 | 1,800 | 2,400 | 3,600 | 5,800 |

- **Por qué la API da 1 y 5 y no 2 y 6:** su proyección mezcla 75% del histórico y 25% del perfil del sector, así que agosto pasa de 1,500 a 1,660 y junio de 1,550 a 1,739 (capacidad 1,478 > 1,445.69). Vale lo de la API (`PLN-PA-043`).
- **Resultado esperado.** La columna "Cuota fija" es un cálculo estándar y **la API debe dar los mismos valores**. La columna "Cronograma adaptado" es la **referencia del prototipo** (reparto por α): la API publicada usa otro optimizador (programación lineal), así que sus valores del plan adaptado serán otros. Los vigentes son los que grabe `scripts/grabar-fixtures.js` (`PLN-PA-043`), y deben cumplir los invariantes: 0 meses sobre capacidad, saldo final 0 y la cuota de las cimas mayor que la de los valles.

| Indicador | Cuota fija | Cronograma adaptado |
|---|---|---|
| Cuota | S/ 1,445.69 todos los meses | *ref. prototipo:* de S/ 700.87 (ago) a S/ 2,602.01 (feb) |
| Meses sobre capacidad | **2** (jun y ago) con la utilidad de arriba · **1** (ago) con la proyección de la API | **0** |
| Máximo cuota ÷ utilidad | 96.4% (ago) | *ref. prototipo:* 48.1% |
| Intereses totales | S/ 2,267.11 | *ref. prototipo:* S/ 2,287.11 (+S/ 20.00) |
| Seguro total | S/ 81.22 | *ref. prototipo:* S/ 81.88 |
| TCEA | 31.21% | *ref. prototipo:* 31.21% |
| Uso de la holgura | — | *ref. prototipo (α):* 47.4%. En la API, `uso_holgura` es otra medida (máxima cuota ÷ utilidad) |
| Meses sobre capacidad con utilidad −10% / −20% / −30% | 3 / 4 / 6 con la utilidad de arriba · −30%: **5** con la proyección de la API | 0 / 0 / 0 (API −30%: 0) |

## Cómo se mide el éxito (MVP)

| # | Medida | Cómo se comprueba |
|---|---|---|
| E-1 | **Caso dorado:** con los datos de arriba, `POST /agent/cronograma` devuelve el plan de cuota fija de la tabla (tolerancia S/ 0.05 por monto; conteos exactos) y un plan adaptado viable que cumple los invariantes. | `scripts/grabar-fixtures.js` ("invariantes OK") + pruebas del Dev API |
| E-2 | **Inviabilidad explicada:** con el mismo negocio, S/ 30,000 a 12 meses se reporta como **no viable**, con su restricción incumplida (`diferimiento_excesivo`), y sugiere un monto máximo viable de **S/ 29,400** y los plazos de 18 y 24 meses; a 18 meses, S/ 30,000 **sí es viable**. | `scripts/grabar-fixtures.js` + demo |
| E-3 | **Recorrido completo:** del registro a la decisión del Comité en una sola sesión, con el caso dorado, en **menos de 8 minutos**. | Ensayo cronometrado de la demo |
| E-4 | **Ciclo detectado:** la pantalla de proyección muestra cimas y valles coherentes con lo que dijo el cliente en la entrevista (dic–feb y jul altos; abr, jun y ago bajos). | Demo |
| E-5 | Todas las reglas `PLN-RN-*` con prueba automática la pasan (pgTAP en la BD, pruebas del Dev API en la API), y la web compila con los tipos generados del `openapi.json` publicado. | pgTAP + `npm run sync-contrato` + build |
| E-6 | **La demo no se cae:** el recorrido E-3 se completa en modo demo, sin red ni API. | Ensayo de la demo sin red |
| E-7 | Una persona fuera del equipo, en el rol de Asesor, completa el recorrido del caso dorado sin ayuda. | `10-validation-log` |

### Estado al cierre del MVP (AAAA-MM-DD)

*Se completa antes de la presentación.*

| # | Estado | Evidencia |
|---|---|---|
| E-1 | | |
| E-2 | | |
| E-3 | | |
| E-4 | | |
| E-5 | | |
| E-6 | | |
| E-7 | | |
