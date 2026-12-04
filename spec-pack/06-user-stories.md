# 06 · Historias de usuario

> Clase 2 · v0.1 · Quién necesita qué y para qué. Cada criterio DADO / CUANDO / ENTONCES se convierte en una prueba.
> Perfiles (`01`): **Asesor** · **Riesgos** · **Comité**.
> Alcance: lo que entra en el MVP (`02`). Datos de los ejemplos: sintéticos, del caso dorado.

## 1. Acceso

### PLN-HU-001 · Abro la web, elijo el perfil y veo mi bandeja · *PLN-RN-062, A-1, PLN-PA-080*
Como **cualquier perfil** quiero entrar con mi usuario y ver los expedientes que me tocan para empezar a trabajar.
- **CA-1** DADO un navegador nuevo, CUANDO abro la web, ENTONCES entro sin login (usuario anónimo), como Asesor, y veo mis expedientes (incluido el de S/ 30,000 de la demo) con código, negocio, monto, estado y fecha, y el botón "Nuevo expediente".
- **CA-2** DADO el selector "Ver como: Riesgos", CUANDO lo elijo, ENTONCES veo solo los expedientes en `en_riesgos` (y los que ya revisé), sin el botón "Nuevo expediente".
- **CA-3** DADO el selector "Ver como: Comité", CUANDO lo elijo, ENTONCES veo solo los expedientes en `en_comite` y los ya decididos; y DADO otro navegador, CUANDO abre la web, ENTONCES no ve mis expedientes.
- **CA-4** DADO una bandeja con más de 25 expedientes, CUANDO la abro, ENTONCES veo 25 filas, el rango ("1–25 de N") y puedo pasar de página o elegir 50 o 100 filas (`PLN-PA-077`).

## 2. Captura

### PLN-HU-002 · Registro un expediente · *A-2, PLN-RN-052*
Como **Asesor** quiero registrar al cliente, su negocio y la solicitud para iniciar la evaluación.
- **CA-1** DADO el formulario con los datos del caso dorado (Calzados Quispe, CIIU 1520, El Porvenir, S/ 15,000, 12 meses), CUANDO guardo, ENTONCES se crea el expediente `EXP-2027-NNNN` en estado `en_captura` y queda un registro en la bitácora.
- **CA-2** DADO que escribo un documento de 8 dígitos, CUANDO guardo, ENTONCES se guarda enmascarado (`4•••••21`) y el número completo no se guarda en ninguna parte.
- **CA-3** DADO un monto de 0 o un plazo fuera de la lista (6, 9, 12, 18, 24), CUANDO guardo, ENTONCES veo el error y no se crea nada.
- **CA-4** DADO el campo distrito, CUANDO lo abro, ENTONCES solo puedo elegir uno de los 9 distritos soportados, y el CIIU solo de su catálogo; un valor fuera del catálogo lo rechaza la BD.
- **CA-5** DADO estado civil "Casado" y 10 años en el sector, CUANDO guardo, ENTONCES se ven en el registro y en el reporte, y ninguna petición a la API los lleva (`PLN-RN-072`).

### PLN-HU-018 · Evalúo la voluntad de pago antes que la capacidad · *A-18, PLN-RN-070*
Como **Asesor** quiero registrar las referencias del cliente y mi evaluación de su voluntad de pago para no avanzar con quien no va a pagar, aunque su negocio gane bien.
- **CA-1** DADO un expediente nuevo, CUANDO registro 2 referencias positivas (proveedor de cuero y vecino) y marco la voluntad como Positiva, ENTONCES queda guardada con mi comentario y en la bitácora.
- **CA-2** DADO 1 sola referencia, CUANDO intento marcar Positiva, ENTONCES veo "Se necesitan al menos 2 referencias" y la BD lo rechaza aunque se llame directo.
- **CA-3** DADO voluntad Observada, CUANDO intento continuar desde la validación con 0 pendientes, ENTONCES el botón está deshabilitado y la BD rechaza el paso a `validado`.
- **CA-4** DADO voluntad Negativa, CUANDO la marco, ENTONCES veo "No se puede continuar: descarta el expediente" y el botón Descartar.
- **CA-5** DADO el apartado Referencias, CUANDO agrego una, ENTONCES puedo elegir historial crediticio, redes sociales, vecinos, negocios cercanos o similares, proveedor, cliente, trabajo u otra.
- **CA-6** DADO voluntad Positiva con 2 referencias (proveedor y vecino), CUANDO se genera el cronograma, ENTONCES la petición lleva `voluntad_pago: { estado: "favorable", referencias_verificadas: 2, fuente_referencias: "proveedor, vecino", … }` y un comentario con 8 dígitos seguidos lo rechaza la BD (`PLN-RN-073`).

### PLN-HU-019 · Descarto un expediente con motivo · *A-19, PLN-RN-071*
Como **Asesor** quiero descartar un expediente que no conviene, dejando el motivo, para que quede auditado y no ocupe mi bandeja.
- **CA-1** DADO un expediente en `en_captura` con voluntad Negativa, CUANDO pulso "Descartar", elijo `voluntad_negativa` y escribo el comentario, ENTONCES pasa a `descartado` y queda en la bitácora.
- **CA-2** DADO el modal de descarte, CUANDO no escribo comentario, ENTONCES no se puede confirmar, y la BD lo rechaza si se llama directo.
- **CA-3** DADO un expediente en `en_riesgos`, CUANDO intento descartarlo, ENTONCES la BD lo rechaza.
- **CA-4** DADO un expediente `descartado`, CUANDO abro la bandeja, ENTONCES aparece con el filtro "Descartados" y en solo lectura.

### PLN-HU-003 · Subo el Excel con los datos del negocio · *A-3, PLN-RN-020*
Como **Asesor** quiero subir el Excel mensual que ya tengo consolidado para no digitar las ventas a mano.
- **CA-1** DADO un expediente en `en_captura`, CUANDO subo el `.xlsx` del caso dorado (hasta 5 MB), ENTONCES veo la vista previa con los 13 meses que trae (2025-12 a 2026-12), sin las filas "Total 12 meses" ni "Promedio mensual", y el original queda guardado en Storage vinculado al expediente.
- **CA-2** DADO un archivo que no es `.xlsx` ni `.csv`, CUANDO lo subo, ENTONCES se rechaza con el motivo.
- **CA-3** DADO un archivo con una fila de ventas vacías y otra con el mes "Marzo", CUANDO lo subo, ENTONCES esas 2 filas aparecen como rechazadas con su motivo ("Fila 5: ventas vacías", "Fila 6: mes inválido, usa YYYY-MM") y el resto se puede importar.
- **CA-4** DADO cualquier paso de la carga, CUANDO reviso la consola de JSON, ENTONCES no hay ninguna llamada a la API: el archivo solo va a Supabase (`PLN-RN-052`).

### PLN-HU-004 · Importo los meses y veo lo que hay que revisar · *A-4, PLN-RN-020…023, PLN-RN-027*
Como **Asesor** quiero que el sistema revise cada mes y me marque lo dudoso para revisar solo eso.
- **CA-1** DADO el Excel del caso dorado, CUANDO pulso "Importar 13 meses", ENTONCES veo "13 meses importados · 3 requieren revisión" y los 10 restantes quedan validados.
- **CA-2** DADO que feb 2026 viene con ventas 200,000 y utilidad 6,000, CUANDO se importa, ENTONCES la BD lo deja pendiente con la alerta "No cuadra" y la diferencia (ventas − costo − gastos = S/ 186,000.00).
- **CA-3** DADO que jun 2026 trae la fuente "Estimado por entrevista", CUANDO se importa, ENTONCES queda pendiente con la alerta "Dato estimado".
- **CA-4** DADO la fila 2025-12, CUANDO se importa en una evaluación de 2026-01 a 2026-12, ENTONCES queda pendiente con la alerta "Fuera del periodo" y la sugerencia de excluirla.
- **CA-5** DADO que inserto un mes que no cuadra directo en la BD (sin la pantalla), CUANDO se guarda, ENTONCES el trigger lo deja igual pendiente con `no_cuadra` (pgTAP).
- **CA-6** DADO la columna "Saldo disponible", CUANDO se importa, ENTONCES se guarda y se ve en la tabla tal cual (ene: S/ 3,800.00), sin que la web la recalcule.

### PLN-HU-005 · Cargo los meses a mano · *A-5, PLN-RN-026*
Como **Asesor** quiero llenar los meses a mano cuando no tengo el archivo para no detener la evaluación.
- **CA-1** DADO la tabla de carga manual, CUANDO lleno un mes con ventas, costo de ventas, gastos del negocio y utilidad, ENTONCES se guarda con origen "manual", validado por mí (salvo que no cuadre o esté fuera del periodo).
- **CA-2** DADO que subo un nuevo archivo cuando ya importé otro, CUANDO lo importo, ENTONCES reemplaza los meses importados que aún no validé y no toca los que ya validé o corregí.

### PLN-HU-006 · Valido los meses dudosos · *A-6, PLN-RN-022, PLN-RN-024, PLN-RN-025*
Como **Asesor** quiero confirmar, corregir o excluir los meses marcados para que la proyección use datos correctos.
- **CA-1** DADO feb 2026 que no cuadra, CUANDO escribo ventas 20,000 y pulso "Guardar corrección", ENTONCES queda validado con 20,000 (cuadra con la utilidad de 6,000), y se guardan el valor del archivo, el final, mi usuario y la hora.
- **CA-2** DADO jun 2026 estimado, CUANDO pulso "Confirmar", ENTONCES queda validado y viaja a la proyección con la confianza de dato estimado (`parametros.confianza_estimado`).
- **CA-3** DADO el mes 2025-12, CUANDO pulso "Excluir", ENTONCES no entra en la serie mensual.
- **CA-4** DADO que queda 1 mes pendiente, CUANDO intento continuar, ENTONCES el botón está deshabilitado y veo "Quedan 1 meses por revisar".
- **CA-5** DADO 0 pendientes, CUANDO continúo, ENTONCES el expediente pasa a `validado` y la serie mensual (`v_historico_mensual`) da la utilidad neta de `01`.

### PLN-HU-007 · Hago la entrevista guiada · *A-7, PLN-RN-030…032*
Como **Asesor** quiero que el asistente me guíe con hasta 6 preguntas y convierta las respuestas del cliente en datos para entender su ciclo.
- **CA-1** DADO la pregunta sobre los meses de más venta, CUANDO registro "Diciembre, enero y febrero por la campaña escolar, y julio por Fiestas Patrias", ENTONCES veo el dato extraído con `meses_altos: [12, 1, 2, 7]` y la siguiente pregunta que formula la API.
- **CA-2** DADO las respuestas del caso dorado, CUANDO la API responde `completa = true`, ENTONCES se guarda el consolidado, no aparecen contradicciones y el expediente pasa a `entrevistado`.
- **CA-3** DADO que respondo "Marzo y abril" como meses bajos, CUANDO la API procesa el turno, ENTONCES veo la alerta de contradicción que devuelve (marzo no es un mes bajo en el archivo) y queda guardada para el reporte.
- **CA-4** DADO que el cliente declara otra deuda de S/ 300 al mes, CUANDO termina la entrevista, ENTONCES el consolidado trae `otras_deudas.cuota_mensual: 300` y la proyección la muestra en la columna "Otras deudas".
- **CA-5** DADO que la API de la entrevista falla, CUANDO pulso "Completar a mano" y lleno los 6 temas en el formulario, ENTONCES se guarda un consolidado con la misma forma y el expediente pasa a `entrevistado` (`PLN-RN-030`).

## 3. Proyección y cronograma

### PLN-HU-008 · Veo la proyección y el ciclo del negocio · *A-8, PLN-RN-040…042*
Como **Asesor** quiero ver la utilidad proyectada de cada mes del plazo con su fase y su confianza para explicar el ciclo al cliente.
- **CA-1** DADO el caso dorado validado y entrevistado, CUANDO pulso "Proyectar", ENTONCES veo 12 periodos (feb 2027 a ene 2028) con la utilidad neta que devuelve la API, un gráfico de barras por fase y la tabla con ingresos, costos, utilidad, otras deudas, fase y confianza.
- **CA-2** DADO la misma proyección, CUANDO la reviso, ENTONCES las cimas coinciden con lo declarado en la entrevista (dic a feb) y los valles incluyen abr, jun y ago (E-4 de `01`).
- **CA-3** DADO cualquier proyección, CUANDO reviso la petición, ENTONCES lleva `aplicar_ajuste_climatico: false`, `aplicar_consulta_externa: false` y el `historico_mensual` tal cual sale de `v_historico_mensual`.
- **CA-4** DADO el selector "Meses sin pago", CUANDO elijo 2 antes de proyectar, ENTONCES se guarda en el expediente; elegir 3 lo rechaza la BD (`PLN-RN-018`).
- **CA-5** DADO el caso dorado, CUANDO llego a la proyección, ENTONCES veo el factor sugerido 0.85 · `F-2026-01`; CUANDO lo cambio a 0.80 sin comentario, ENTONCES no se guarda; con comentario, se guarda y la bitácora registra `factor_ajustado` 0.85 → 0.80; y un factor de 1, 0 o 1.2 lo rechazan el formulario y la BD (`PLN-RN-017`).
- **CA-7** DADO la proyección generada, CUANDO abro "¿Por qué esta proyección?", ENTONCES veo el diagnóstico (`posicion_actual_macrociclo.diagnostico`), el método y una tarjeta por cada paso de `extract_by` con su sustento y sus fuentes, con el mismo texto de la respuesta de la API; y la tabla muestra el índice estacional de cada mes (`PLN-PA-074`).
- **CA-6** DADO la proyección generada, CUANDO miro el gráfico, ENTONCES veo dos líneas horizontales: utilidad neta estimada (`utilidad_promedio_historica`) y cuota límite (`cuota_limite_base`), con los valores de la API; y la petición llevó el `factor_capacidad` del expediente (`PLN-RN-019`).

### PLN-HU-009 · Genero el cronograma adaptado y lo comparo con la cuota fija · *A-9, A-11, PLN-RN-001…015*
Como **Asesor** quiero un cronograma que respete la capacidad de cada mes y verlo junto a la cuota fija para defender la propuesta.
- **CA-1** DADO el caso dorado, CUANDO pulso "Generar cronograma", ENTONCES veo "Plan adaptado viable" y 3 indicadores: la cuota adaptada más alta como principal (con la más baja debajo), la cuota fija de S/ 1,445.69 y los meses sobre capacidad fija 1 → adaptada 0. Arriba veo monto, plazo, factor y meses sin pago del expediente en solo lectura, sin campos para cambiarlos.
- **CA-2** DADO el mismo cronograma, CUANDO miro el gráfico, ENTONCES veo las barras de capacidad, la línea punteada de la cuota fija (`cuota_fija` de cada fila), la línea de la cuota adaptada y un punto naranja en el mes donde la cuota fija supera la capacidad (ago, con la proyección de la API).
- **CA-3** DADO el mismo cronograma, CUANDO abro "¿Y si caen las ventas?" y elijo −30%, ENTONCES veo los meses sobre capacidad de `stress_test` (fija 5 · adaptada 0). El cronograma no cambia.
- **CA-4** DADO el mismo cronograma, CUANDO miro la tabla, ENTONCES cada fila muestra N°, fecha, capacidad, cuota fija, cuota adaptada y fase; CUANDO abro "Ver detalle de cada cuota", ENTONCES se agregan días, seguro, interés, capital, saldo y explicación, y el saldo de la cuota 12 es 0.00. Si alguna fila trae interés o seguro diferidos, aparecen sus columnas.
- **CA-5** DADO el caso dorado, CUANDO veo los parámetros, ENTONCES el factor es el de la proyección (0.85 · `F-2026-01`, o el editado con la marca "editado") en solo lectura, y la petición lleva ese `factor_capacidad`; DADO que cambié el factor después de proyectar, CUANDO intento generar, ENTONCES veo "Cambiaste el factor: vuelve a proyectar" y no se llama a la API; y DADO un CIIU sin factor configurado, CUANDO intento proyectar, ENTONCES veo "Sin factor configurado…" y no se llama a la API (`PLN-RN-017`).
- **CA-6** DADO el mismo cronograma, CUANDO elijo "El Niño" en el stress test, ENTONCES veo los meses sobre capacidad del escenario El Niño que devuelve la API.
- **CA-7** DADO 2 meses sin pago, CUANDO genero el cronograma, ENTONCES la petición lleva `max_meses_oportunidad_nula: 2` y `max_meses_diferimiento: 2`, y las filas con cuota 0 (a lo más 2) se ven con la etiqueta "Sin pago" (`PLN-RN-018`).
- **CA-8** DADO el cronograma del caso dorado, CUANDO pulso "Descargar cronograma (Excel)", ENTONCES obtengo `cronograma-<código>-v<versión>.xlsx` con la cabecera del expediente, las 12 cuotas con los mismos valores de la pantalla y el pie de datos sintéticos, sin nombre ni documento del cliente (`PLN-PA-077`).

### PLN-HU-010 · Ajusto monto o plazo cuando el plan no es viable · *A-10, PLN-RN-012, PLN-RN-013*
Como **Asesor** quiero saber por qué un plan no es viable y qué ajuste lo hace viable para decidir con el cliente.
- **CA-1** DADO el expediente del mismo negocio con S/ 30,000 a 12 meses (el monto se define en el Registro, no en esta pantalla), CUANDO genero el cronograma, ENTONCES veo "Alerta de inviabilidad" con las `restricciones_incumplidas` y las `alertas` que devuelve la API.
- **CA-2** DADO esa alerta, CUANDO la veo, ENTONCES leo "Monto máximo viable a 12 meses: S/ 29,300" y "Con S/ 30,000 es viable a 18 o 24 meses" (`sugerencias`), y CUANDO pulso "Aplicar S/ 29,300", ENTONCES se genera una nueva versión del cronograma, viable, que muestra el aviso de plan al límite (`uso_holgura` 0.85).
- **CA-3** DADO S/ 30,000, CUANDO pulso la sugerencia "18 meses", ENTONCES se genera una versión nueva, viable, y veo "Solicitado: S/ 30,000 · 12 meses → Propuesto: S/ 30,000 · 18 meses".
- **CA-4** DADO un plan no viable, CUANDO decido enviarlo igual, ENTONCES puedo enviarlo como "Reportar como inviable" solo si escribo un comentario, y el reporte muestra el plan como no viable con mi comentario.

## 4. Reporte y decisión

### PLN-HU-011 · Genero el reporte y lo envío a Riesgos · *A-12, A-14, PLN-RN-050, PLN-RN-053*
Como **Asesor** quiero un reporte claro con el ciclo, el plan, la comparación y el estrés para enviarlo a revisión.
- **CA-1** DADO un cronograma viable, CUANDO pulso "Generar reporte", ENTONCES veo el resumen ejecutivo, los indicadores, el gráfico, el cronograma, las alertas, la bitácora y el pie "Simulación con datos sintéticos".
- **CA-2** DADO el resumen ejecutivo, CUANDO lo leo, ENTONCES todas sus cifras están en los indicadores calculados (ninguna nueva).
- **CA-3** DADO el reporte, CUANDO pulso "Descargar PDF", ENTONCES obtengo el mismo contenido en PDF.
- **CA-4** DADO el reporte, CUANDO pulso "Enviar a Riesgos", ENTONCES el expediente pasa a `en_riesgos` y ya no puedo editar sus datos.

### PLN-HU-012 · Riesgos revisa · *A-13, PLN-RN-061, PLN-RN-062*
Como **Riesgos** quiero revisar los supuestos y las alertas y dar conformidad u observar para cuidar la calidad de la propuesta.
- **CA-1** DADO un expediente en `en_riesgos`, CUANDO pulso "Conforme", ENTONCES pasa a `en_comite` y queda en la bitácora.
- **CA-2** DADO el mismo expediente, CUANDO pulso "Observa" con el comentario "Confirmar meses de campaña con visita", ENTONCES pasa a `observado` y el asesor lo ve con el comentario.
- **CA-3** DADO que soy Riesgos, CUANDO intento cambiar un mes o el monto (aunque llame directo a la BD), ENTONCES se rechaza.
- **CA-4** DADO un expediente `observado` por el Comité, CUANDO el asesor genera un cronograma nuevo y lo reenvía, ENTONCES pasa a `en_riesgos` (no a `en_comite`) y las decisiones anteriores siguen en la bitácora (`PLN-RN-066`).
- **CA-5** DADO un expediente `observado`, CUANDO el asesor intenta reenviarlo sin generar un cronograma nuevo, ENTONCES la BD lo rechaza.

### PLN-HU-013 · El Comité decide · *A-13, PLN-RN-061*
Como **Comité** quiero aprobar, observar o rechazar con el reporte y la opinión de Riesgos para decidir el crédito.
- **CA-1** DADO un expediente en `en_comite`, CUANDO pulso "Aprueba", ENTONCES pasa a `aprobado` y queda en la bitácora con mi usuario y la hora.
- **CA-2** DADO un expediente en `en_riesgos`, CUANDO intento decidir, ENTONCES los botones están deshabilitados y la BD rechaza el cambio.
- **CA-3** DADO un expediente en `en_comite` con un plan no viable, CUANDO abro el reporte, ENTONCES solo veo "Observa" y "Rechaza", y si intento aprobar llamando directo a la BD, se rechaza.

### PLN-HU-017 · Corrijo un paso anterior antes de enviar · *PLN-RN-065*
Como **Asesor** quiero corregir un mes o una respuesta de la entrevista después de proyectar para que el cronograma use datos correctos.
- **CA-1** DADO un expediente `optimizado`, CUANDO corrijo las ventas de un mes, ENTONCES el expediente vuelve a `validado`, veo "Datos cambiados: vuelve a proyectar" y el cronograma anterior queda como versión histórica.
- **CA-2** DADO un expediente `proyectado`, CUANDO corrijo una respuesta de la entrevista, ENTONCES vuelve a `entrevistado`.
- **CA-3** DADO un expediente `en_riesgos`, CUANDO intento corregir un mes, ENTONCES la BD lo rechaza.

## 5. Demo

### PLN-HU-014 · La demo funciona sin red · *A-15, E-6*
Como **equipo** queremos presentar el recorrido completo aunque falle la red o la API para no perder la demo.
- **CA-1** DADO `VITE_MODO_DEMO=true`, CUANDO recorro el caso dorado completo, ENTONCES todas las pantallas muestran los mismos resultados que con la API, usando los fixtures grabados de la API real (`src/demo/fixtures/`).
- **CA-2** DADO el modo demo, CUANDO miro la cabecera, ENTONCES veo la etiqueta "Modo demo".
- **CA-3** DADO el modo demo, CUANDO abro en la bandeja el caso dorado (S/ 15,000 a 12) y el expediente de S/ 30,000 a 12, ENTONCES veo las respuestas grabadas de la API: viable en el primero; no viable con máximo S/ 29,300 en el segundo, y al aplicar "S/ 29,300", "18 meses" o "24 meses", viable al límite, viable y viable. No hay botones de escenario.
- **CA-4** DADO el modo demo en la proyección, CUANDO pongo el factor 0.80 o 0.95, ENTONCES veo la cuota límite y el sustento grabados con ese factor; y CUANDO pongo 0.83, ENTONCES veo "En la demo solo se pueden probar los factores 0.80, 0.85 y 0.95" y no se proyecta.

### PLN-HU-016 · Cambio de caso de demo · *A-2, PLN-RN-042*
Como **equipo** queremos mostrar que Planify sirve para otros negocios, no solo para el caso dorado.
- **CA-1** DADO el caso del agricultor (otra deuda S/ 300 al mes), CUANDO proyecto, ENTONCES la columna "Otras deudas" muestra 300 y veo las alertas que devuelva la API.
- **CA-2** DADO el caso de la tienda de ropa, CUANDO proyecto, ENTONCES las cimas son mayo, julio y diciembre.

## 6. Aceptación final

### PLN-HU-015 · Recorrido del caso dorado de punta a punta · *E-1, E-3 de `01`*
- **CA-1** DADO la entrada automática, el selector de perfil y el Excel del caso dorado, CUANDO el asesor registra, anota 2 referencias positivas y marca la voluntad Positiva, sube el Excel, valida (1 corrección del mes que no cuadra, 1 confirmación del estimado y 1 exclusión), entrevista, proyecta, genera el cronograma, envía; Riesgos da conformidad y el Comité aprueba, ENTONCES el expediente queda `aprobado`, el reporte muestra cuota fija S/ 1,445.69, el rango de cuota adaptada, meses sobre capacidad fija 1 → adaptada 0 y estrés −30% fija 5 → adaptada 0, con los valores del plan adaptado iguales a los grabados de la API (`PLN-PA-043`), y todo toma menos de 8 minutos.

## Trazabilidad regla → historia

| Reglas | Historias |
|---|---|
| PLN-RN-001…008 | HU-009, HU-015 |
| PLN-RN-010, 011, 014, 015 | HU-009, HU-015 |
| PLN-RN-012, 013 | HU-010 |
| PLN-RN-020…023, 027 | HU-003, HU-004 |
| PLN-RN-022, 024, 025 | HU-006 |
| PLN-RN-026 | HU-005 |
| PLN-RN-030…032 | HU-007 |
| PLN-RN-040…042 | HU-008, HU-016 |
| PLN-RN-043, 044 | Retiradas del contrato (internas de la API, `PLN-PA-043`) |
| PLN-RN-050, 053 | HU-011 |
| PLN-RN-051 | HU-004 |
| PLN-RN-052 | HU-002, HU-004 |
| PLN-RN-060…063 | HU-001, HU-011, HU-012, HU-013 |
| PLN-RN-064 | HU-010 |
| PLN-RN-065 | HU-017 |
| PLN-RN-066 | HU-012 |
| PLN-RN-016, 017 | HU-009, HU-010 |
| PLN-RN-018 | HU-008, HU-009 |
| PLN-RN-019 | HU-008 |
| PLN-RN-070, 073 | HU-018 |
| PLN-RN-072 | HU-002 |
| PLN-RN-071 | HU-019 |
