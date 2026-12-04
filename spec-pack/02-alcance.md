# 02 · Alcance

> Clase 1 · v0.1 · Qué entra y qué NO entra. Lo que no está en "Entra" no se construye.
> Prioridad: **P1** = sin esto no hay demo · **P2** = hace ganar · **P3** = si sobra tiempo.

## MVP del hackathon (en curso)

### Entra

| # | Funcionalidad | Prioridad | Dueño |
|---|---|---|---|
| A-1 | **Acceso por perfil sin login** (`PLN-PA-080`): la web entra sola (usuario anónimo de Supabase) y el selector "Ver como" cambia entre Asesor, Riesgos y Comité; cada perfil ve su bandeja. El login con correo y contraseña queda para después, si da el tiempo. | P1 | Web |
| A-2 | **Registro del expediente:** cliente (documento enmascarado), negocio (actividad, CIIU, distrito, antigüedad) y solicitud (tipo de operación, producto, monto, plazo, destino). | P1 | Web |
| A-3 | **Carga del archivo mensual:** el asesor sube el Excel (`.xlsx` o `.csv`) con los datos del negocio ya consolidados por mes, en el formato acordado; el original queda en Storage vinculado al expediente (`PLN-PA-063`). | P1 | Web |
| A-4 | **Revisión de los meses importados:** la web lee el archivo (SheetJS) y rechaza las filas con formato inválido; la BD marca como pendiente cada mes que no cuadra, es estimado o está fuera del periodo, con su motivo. | P1 | Web + BD |
| A-5 | **Carga manual de meses** (respaldo del archivo): tabla mensual editable con las mismas columnas. | P1 | Web |
| A-6 | **Validación humana:** el asesor confirma, corrige o excluye cada mes marcado. No se proyecta con meses pendientes. | P1 | Web |
| A-7 | **Entrevista guiada:** hasta 6 preguntas que formula la IA sobre 6 temas (meses altos y bajos, compras, campañas, gastos fijos, otras deudas). La IA convierte cada respuesta en datos y señala contradicciones con los datos del archivo. Respaldo: formulario manual con los mismos 6 temas si la IA falla. | P2 | API + Web |
| A-8 | **Proyección:** ingresos, costos y utilidad neta por periodo del plazo, con nivel de confianza y fase (cima, valle o transición), y su **sustento** (diagnóstico, método, pasos e índice estacional) para explicar por qué se estima así. | P1 | API + Web |
| A-9 | **Motor financiero y optimizador:** cronograma adaptado y cuota fija comparativa, con las reglas de `03`. | P1 | API |
| A-10 | **Ajuste de monto y plazo:** si el plan no es viable, el asesor ve la causa, el monto máximo viable y los plazos que lo hacen viable, y aplica una de esas propuestas con un botón (versión nueva). El monto y el plazo que pidió el cliente se definen en el Registro y no se sobrescriben (`PLN-PA-076`). | P1 | Web + API |
| A-11 | **Comparación y stress test:** cuota ÷ utilidad, meses sobre capacidad, intereses, seguros y TCEA de ambos planes; caídas de utilidad de 10%, 20% y 30%. | P1 | API + Web |
| A-12 | **Reporte explicable:** dictamen redactado por la IA solo con las cifras calculadas (resumen ejecutivo, recomendación y criterio por fase), más las alertas, el gráfico y el cronograma con la explicación de cada cuota. Se descarga como PDF desde el navegador. | P1 | API + Web |
| A-13 | **Revisión y decisión:** Riesgos da conformidad u observa; luego el Comité aprueba, observa o rechaza. Si alguien observa, el expediente vuelve al asesor. | P1 | Web |
| A-14 | **Bitácora** de cada acción del expediente, visible en el reporte. | P2 | Web |
| A-15 | **Modo demo:** todo el recorrido funciona con respuestas grabadas de la API real, sin red ni API. | P1 | Web |
| A-16 | **Consola de JSON** (opcional en pantalla): muestra la entrada y la salida de cada llamada a la API, para el jurado. | P3 | Web |
| A-18 | **Voluntad de pago:** antes de la capacidad, el asesor registra referencias de campo (historial crediticio, redes sociales, vecinos, negocios cercanos, proveedor…), estado civil y tiempo en el sector, y evalúa la voluntad (positiva, observada, negativa). Sin voluntad positiva no se valida. Método del asesor de Caja Trujillo. | P1 | Web |
| A-19 | **Descarte temprano:** el asesor descarta un expediente con motivo y comentario, auditado. | P2 | Web |
| A-20 | **Matriz de factores y factor editable:** el factor sugerido depende de la actividad, el producto y el rango de monto, con versión. El asesor lo puede editar antes de proyectar (0 < factor < 1, con comentario) y el gráfico de la proyección muestra la utilidad neta estimada y la cuota límite que devuelve la API. | P1 | Web + API |
| A-21 | **Meses sin pago:** antes de proyectar, el asesor elige 0, 1 o 2 meses con cuota S/ 0; la API los ubica en los valles. | P1 | Web + API |
| A-22 | **Descargar el cronograma en Excel** desde la pantalla de Cronograma: las cuotas tal cual las devolvió la API, sin fórmulas ni cálculos (`PLN-PA-077`). | P2 | Web |
| A-17 | **3 casos sintéticos:** calzado (caso dorado), agricultor (Chao, Virú) y tienda de ropa (La Hermelinda). | P2 (calzado P1) | Datos |

### Puerta de salida

El MVP está listo cuando se cumplen E-1, E-2, E-3 y E-6 de `01`: el caso dorado da la cuota fija exacta y un plan adaptado que cumple los invariantes, el caso inviable se explica, el recorrido completo dura menos de 8 minutos y también funciona en modo demo.

### NO entra

| Qué | Por qué / cuándo |
|---|---|
| Integración con el core de Caja Trujillo | Fuera del reto; piloto |
| Conexión real con Yape, Plin o WhatsApp | Piloto |
| Datos personales o cartera real | C-11; piloto con convenio |
| Desembolso, firma digital y aprobación real | Planify solo apoya la originación |
| Reprogramación de créditos vigentes | Fase 2 |
| Monitoreo posterior y predicción de mora real | No hay cartera real para entrenar; métrica del piloto |
| **Fechas de pago variables** (pagar otro día o saltar un mes) | MVP: pagos mensuales el mismo día. Fase 2 (`PLN-PA-008`) |
| Entrevista por voz (`/agent/entrevista/voz`), chat del asesor (`/agent/chat`), evaluación en una llamada (`/agent/evaluar`) y consulta del clima (`/agent/clima`) | La API los ofrece, pero la web no los usa en el MVP (`PLN-PA-045`) |
| **OCR de libretas y recibos** (`/agent/ocr`) | Fase 2 (`PLN-PA-067`): en el MVP el asesor sube los datos ya consolidados en Excel |
| Ajuste climático de la proyección | La web lo apaga (`aplicar_ajuste_climatico: false`): con datos del clima en vivo, los números de la demo cambiarían cada día (`PLN-PA-045`) |
| Mantenimiento de parámetros desde la pantalla | Los parámetros y la matriz de factores se leen de sus tablas; se editan con un script |
| Consulta real a centrales de riesgo (SBS) | El historial crediticio es un dato sintético que anota el asesor (RN-070). Piloto |
| Aprobación por niveles de autonomía (según monto) | Fase 2 (`PLN-PA-058`); en el MVP todo pasa por Riesgos y Comité |
| Ciclo armado con series públicas (INEI, BCRP, SBS, ENFEN) | Fase 2 del Dev API (`PLN-PA-060`); en el MVP, perfil sectorial sintético |
| Exportar a Excel (salvo el cronograma, A-22) | No suma frente al jurado; el reporte en PDF basta |
| App móvil nativa | La web es responsiva y se usa desde el celular |

## Fases futuras (referencia)

- **Piloto:** datos reales anonimizados, parámetros de Riesgos, métricas de tiempo de evaluación, % de planes viables y mora temprana frente a la cuota fija.
- **Fase 2:** aprobación por niveles de autonomía, ciclo armado con series públicas (INEI, BCRP, SBS, ENFEN), fechas variables, reprogramación de créditos vigentes, OCR de libretas y recibos, entrevista por voz e integración con canales digitales.
