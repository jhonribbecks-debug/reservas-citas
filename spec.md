# Especificación Funcional — Sistema Web de Reservas de Citas

> Describe **qué** debe hacer el sistema y **por qué**. No describe cómo se implementa;
> ese contenido corresponde a `plan.md`.

---

## 1. Propósito

Gestionar de manera eficiente la programación, administración y seguimiento de citas
de un consultorio médico, garantizando la disponibilidad de horarios y evitando
conflictos en la programación.

El sistema debe permitir al personal administrativo registrar pacientes, mantener el
catálogo de profesionales y servicios, agendar citas sin solapamientos y visualizar la
agenda en un calendario interactivo.

## 2. Usuario objetivo

Personal administrativo de recepción del consultorio. Un único perfil de usuario; el
sistema no contempla autenticación ni control de acceso por roles en esta versión
(ver `clarification.md`, punto C-01).

---

## 3. Entidades del dominio

| Entidad | Descripción | Correspondencia con el enunciado |
|---|---|---|
| Paciente | Persona que recibe la atención | "Cliente" |
| Profesional | Médico responsable de la atención | "Empleado o profesional" |
| Servicio | Tipo de consulta o procedimiento, con duración y costo | "Servicio" |
| Horario | Franja de atención de un profesional en un día de la semana | Derivada del requisito (e) |
| Cita | Reserva que vincula paciente, profesional, servicio y momento | "Cita" |

---

## 4. Requisitos funcionales

### RF-01 · Gestión de pacientes
Registrar, consultar, modificar y eliminar pacientes. Cada paciente se identifica por
tipo y número de documento, que debe ser único. Se registran nombres, apellidos,
teléfono, correo, fecha de nacimiento y observaciones.

No se permite eliminar un paciente con citas asociadas; el sistema debe advertirlo y
ofrecer una alternativa (ver RF-11).

### RF-02 · Gestión de profesionales
Registrar, consultar, modificar y eliminar profesionales. Cada profesional tiene
nombres, apellidos, especialidad, documento único, teléfono, correo y un color
asignado para su identificación visual en el calendario.

Un profesional puede marcarse como inactivo, en cuyo caso deja de ofrecerse para
nuevas citas pero conserva su historial.

### RF-03 · Horario de atención por profesional
Definir, para cada profesional, las franjas de atención por día de la semana
(por ejemplo: lunes de 08:00 a 13:00 y de 15:00 a 19:00). Un profesional puede tener
varias franjas en un mismo día.

Estas franjas delimitan los momentos en que el sistema acepta programar citas (RN-04).

### RF-04 · Gestión de servicios
Registrar, consultar, modificar y eliminar servicios. Cada servicio tiene nombre único,
duración en minutos, costo y descripción. La duración determina la hora de finalización
de las citas que lo utilicen.

### RF-05 · Registro de citas
Crear una cita seleccionando paciente, profesional, servicio, fecha y hora de inicio.
La hora de fin se calcula automáticamente sumando la duración del servicio.

El sistema debe rechazar la operación cuando:
- El intervalo se solapa con otra cita activa del mismo profesional (RN-01, RN-02).
- El intervalo cae fuera del horario de atención del profesional (RN-04).
- Alguna de las entidades referenciadas no existe.

### RF-06 · Modificación y reprogramación
Modificar los datos de una cita existente y reprogramarla a otra fecha, hora o
profesional. La reprogramación vuelve a someterse a las validaciones de RF-05.

No se permite reprogramar una cita en estado `completada` o `cancelada` (RN-05).

### RF-07 · Estados de la cita
Cada cita tiene uno de estos cinco estados:

| Estado | Significado | Bloquea horario |
|---|---|---|
| `programada` | Registrada, pendiente de confirmación | Sí |
| `confirmada` | El paciente confirmó su asistencia | Sí |
| `completada` | La atención se realizó | Sí |
| `cancelada` | Anulada antes de la atención | No |
| `no_asistio` | El paciente no se presentó | No |

Transiciones permitidas:

```
programada  →  confirmada | cancelada
confirmada  →  completada | cancelada | no_asistio
completada  →  (estado final)
cancelada   →  (estado final)
no_asistio  →  (estado final)
```

### RF-08 · Consulta de disponibilidad
Dado un profesional, una fecha y un servicio, el sistema devuelve la relación de
horarios libres en los que esa cita podría programarse, considerando el horario de
atención del profesional y sus citas activas de ese día.

### RF-09 · Calendario interactivo
Visualizar la agenda en tres vistas: **diaria**, **semanal** y **mensual**. Cada cita se
representa con el color del profesional asignado y muestra paciente, servicio y estado.

El calendario permite filtrar por profesional y crear una cita seleccionando
directamente una franja libre.

### RF-10 · Búsqueda y filtrado de citas
Listar las citas en formato de tabla, con filtros combinables por:
rango de fechas, paciente, profesional, servicio, estado y texto libre.

El listado se pagina del lado del servidor.

### RF-11 · Integridad referencial
Al intentar eliminar un paciente, profesional o servicio con citas asociadas, el sistema
responde con un error explicativo (HTTP 409) y no ejecuta la eliminación. La interfaz
ofrece al usuario la posibilidad de desactivar la entidad en lugar de eliminarla.

### RF-12 · Panel de control
Mostrar indicadores del período seleccionado:
- Número de citas por estado.
- Citas programadas para el día en curso.
- Servicios más solicitados.
- Pacientes con mayor número de atenciones.
- Distribución de citas por profesional.

### RF-13 · Validación y gestión de errores
Validar toda la información ingresada en dos niveles: en la interfaz antes del envío y
en el servidor antes de la persistencia. Los mensajes de error deben ser específicos y
en español.

Cuando una consulta no devuelve resultados, la interfaz muestra un estado vacío con
una acción sugerida, distinguiendo entre "no hay registros" y "los filtros no arrojan
coincidencias".

---

## 5. Requisitos no funcionales

| Código | Requisito |
|---|---|
| RNF-01 | Interfaz responsiva, utilizable desde escritorio y tableta |
| RNF-02 | Tiempo de respuesta de la API inferior a 300 ms en operaciones de consulta |
| RNF-03 | Paginación del lado del servidor; el cliente nunca recibe el conjunto completo |
| RNF-04 | Cobertura de pruebas sobre la capa de servicios no inferior al 70 % |
| RNF-05 | Documentación técnica en `README.md` con instalación, ejecución y endpoints |
| RNF-06 | Mensajes de interfaz íntegramente en español |

---

## 6. Fuera de alcance

Se excluyen expresamente de esta versión, por aplicación del principio YAGNI:

- Autenticación de usuarios y control de acceso por roles.
- Notificaciones por correo electrónico o mensajería.
- Historia clínica o registro de diagnósticos.
- Facturación y cobros.
- Sincronización con calendarios externos.
- Aplicación móvil nativa.

---

## 7. Trazabilidad con el enunciado

| Requisito del enunciado | Cubierto por |
|---|---|
| a. Gestionar clientes (CRUD) | RF-01 |
| b. Gestionar empleados o profesionales | RF-02, RF-03 |
| c. Gestionar servicios con duración y costo | RF-04 |
| d. Registrar, modificar, cancelar y reprogramar citas | RF-05, RF-06, RF-07 |
| e. Consultar disponibilidad por empleado y fecha | RF-08 |
| f. Agenda diaria, semanal y mensual | RF-09 |
| g. Evitar reservas duplicadas | RF-05 (RN-01) |
| h. Mostrar estado de cada cita | RF-07 |
| i. Buscar y filtrar citas | RF-10 |
| j. Panel de control con indicadores | RF-12 |
| k. Validar información y gestionar errores | RF-13 |
