# Clarificaciones — Sistema Web de Reservas de Citas

> Registro de las ambigüedades detectadas en `spec.md` y de las decisiones adoptadas
> para resolverlas. Equivale al pliego de absolución de consultas de un expediente
> técnico: cada duda se zanja por escrito **antes** de ejecutar.

---

## C-01 · ¿El sistema requiere autenticación de usuarios?

**Ambigüedad.** El enunciado no menciona control de acceso, pero un sistema que maneja
datos de pacientes normalmente lo exigiría.

**Decisión.** No se implementa autenticación en esta versión. El sistema asume un único
perfil de personal administrativo operando en la red interna del consultorio.

**Justificación.** El enunciado no lo lista entre los once requisitos funcionales
mínimos. Incorporarlo vulneraría el principio YAGNI declarado en la constitución.
Se documenta como extensión futura en el `README.md`.

---

## C-02 · ¿"Cliente" o "paciente"?

**Ambigüedad.** El enunciado emplea el término genérico "cliente". El dominio elegido
es un consultorio médico, donde la denominación correcta es "paciente".

**Decisión.** La entidad se denomina **paciente** en la interfaz y en el código
(`patients`, `patient_id`). La correspondencia con el término del enunciado queda
registrada en la tabla de trazabilidad de `spec.md`, sección 7.

**Justificación.** La coherencia con el dominio prima sobre la literalidad del
enunciado, siempre que la trazabilidad quede documentada.

---

## C-03 · ¿Cómo se determina que dos citas se solapan?

**Ambigüedad.** El requisito (g) exige "evitar reservas duplicadas para un mismo
empleado en el mismo horario", sin precisar qué constituye una colisión.

**Decisión.** Se adopta la condición de intersección de intervalos semiabiertos:

```
Dos citas A y B del mismo profesional colisionan si y solo si:
    A.start_at < B.end_at   Y   B.start_at < A.end_at
```

Se emplean intervalos semiabiertos `[inicio, fin)`, de modo que una cita que termina
a las 10:00 **no** colisiona con otra que empieza a las 10:00.

**Justificación.** Es la formulación estándar y evita el error frecuente de bloquear
citas consecutivas legítimas.

---

## C-04 · ¿Las citas canceladas bloquean el horario?

**Ambigüedad.** No especificado.

**Decisión.** No. Los estados `cancelada` y `no_asistio` se excluyen de la verificación
de solapamiento, liberando la franja para nuevas reservas (RN-02).

**Implicación técnica.** La consulta de verificación debe filtrar por
`status NOT IN ('cancelada','no_asistio')`.

---

## C-05 · ¿La duración de la cita es editable?

**Ambigüedad.** El servicio tiene duración propia, pero una atención concreta podría
requerir más tiempo.

**Decisión.** La hora de fin se calcula automáticamente a partir de la duración del
servicio y **no** es editable por el usuario (RN-03). Si se requiere más tiempo, se
programan dos citas consecutivas o se crea un servicio de mayor duración.

**Justificación.** Simplifica la validación y evita estados inconsistentes entre la
duración declarada del servicio y la real de la cita.

---

## C-06 · ¿Qué ocurre si se modifica la duración de un servicio ya utilizado?

**Ambigüedad.** No especificado.

**Decisión.** Las citas ya registradas conservan su `end_at` original. El cambio solo
afecta a las citas creadas con posterioridad.

**Justificación.** Recalcular citas existentes podría generar solapamientos
retroactivos sin intervención del usuario.

---

## C-07 · ¿Cómo se modela el horario de atención?

**Ambigüedad.** El requisito (e) exige consultar disponibilidad por empleado y fecha,
pero el enunciado no define de dónde surge el horario base.

**Decisión.** Se incorpora la entidad **Horario** (`schedules`), con franjas por
profesional y día de la semana. Un profesional puede tener varias franjas en un mismo
día, lo que permite modelar el corte de mediodía.

**Descartado.** Un horario global único para todo el consultorio: impediría que cada
profesional tuviera su propia agenda, que es lo que el requisito (e) presupone.

---

## C-08 · ¿Se contemplan excepciones al horario (feriados, vacaciones)?

**Decisión.** No en esta versión. El horario se define únicamente por día de la semana.
Para bloquear un día concreto, el personal puede registrar una cita del tipo
"No disponible".

**Justificación.** YAGNI. Se documenta como extensión futura.

---

## C-09 · ¿Con qué granularidad se ofrecen los horarios disponibles?

**Ambigüedad.** El requisito (e) no precisa el intervalo entre horarios propuestos.

**Decisión.** Intervalos de **15 minutos**. La consulta de disponibilidad recorre el
horario de atención en pasos de 15 minutos y descarta aquellos donde la cita completa
no cabría sin solaparse.

**Justificación.** Es el estándar en agendas médicas y admite servicios de 15, 30, 45 y
60 minutos sin residuos.

---

## C-10 · ¿En qué formato se almacenan las fechas y horas?

**Decisión.** Texto en formato `YYYY-MM-DD HH:MM`, hora local, sin zona horaria.

**Justificación.** SQLite carece de tipo fecha nativo. Este formato ordena
lexicográficamente igual que cronológicamente, lo que permite comparaciones directas en
SQL sin conversión. El sistema opera en una única zona horaria (Perú, UTC-5).

---

## C-11 · ¿Se puede eliminar un profesional con citas históricas?

**Decisión.** No. Se responde con HTTP 409 y se ofrece **desactivarlo** en su lugar
(campo `active = 0`). Un profesional inactivo no aparece para nuevas citas pero
conserva su historial (RF-11).

**Justificación.** Eliminar destruiría la trazabilidad de atenciones ya realizadas.
Es el mismo criterio aplicable a pacientes y servicios.

---

## C-12 · ¿Qué ocurre al reprogramar sobre el propio horario de la cita?

**Ambigüedad.** Al editar una cita sin cambiar su horario, la verificación de
solapamiento la encontraría a sí misma y rechazaría la operación.

**Decisión.** La verificación excluye siempre la cita que se está editando, mediante
`AND id != ?` en la consulta de colisión.

**Nota.** Este caso debe cubrirse explícitamente con una prueba de integración.

---

## C-13 · ¿El calendario permite arrastrar citas para reprogramarlas?

**Decisión.** Sí, pero toda reprogramación por arrastre se somete a las mismas
validaciones del servidor. Si el destino es inválido, la cita retorna visualmente a su
posición original y se notifica el motivo.

**Justificación.** La validación reside en el servidor; la interfaz nunca decide por sí
misma si una reprogramación es admisible.

---

## C-14 · ¿Qué librería se usa para el calendario y bajo qué licencia?

**Decisión.** FullCalendar, en su distribución estándar, incluida en la relación de
librerías autorizadas por la constitución. Se emplean únicamente las vistas
`dayGridMonth`, `timeGridWeek` y `timeGridDay`, disponibles sin licencia comercial.

---

## C-15 · ¿Los datos semilla forman parte del entregable?

**Decisión.** Sí. Se incluye un conjunto de datos semilla con especialidades, servicios
y horarios representativos de un consultorio médico, de modo que el sistema resulte
demostrable inmediatamente tras la instalación.

**Justificación.** Un sistema que se presenta vacío no permite evaluar el calendario ni
el panel de indicadores.

---

## C-16 · Revisión de la tecnología del frontend (posterior a la especificación inicial)

**Situación.** La constitución establecía en su versión inicial que el frontend se desarrollaría con JavaScript puro, sin frameworks de página única. Durante la fase final de construcción, la interfaz se implementó con React.

**Decisión.** Se autoriza el uso de React y se enmienda la constitución en consecuencia (revisión R-01), en lugar de reescribir el frontend. La decisión, su análisis de opciones y su justificación quedan documentados en la sección 10 de constitution.md.

**Fundamento.** En Spec-Driven Development lo que se penaliza no es que una especificación cambie, sino que el código y la especificación se contradigan sin registro. React no afecta a ningún requisito funcional ni a ninguna regla de negocio; la restricción original era una preferencia de implementación, no una necesidad del dominio. Reescribir un sistema ya funcional para satisfacerla habría vulnerado los principios KISS y YAGNI.

**Trazabilidad.** Con esta clarificación y la revisión R-01, la correspondencia entre la especificación y el código construido queda restaurada de forma explícita.
