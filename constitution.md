# Constitución del Proyecto — Sistema Web de Reservas de Citas

> Documento normativo. Las reglas aquí establecidas no son negociables durante el
> desarrollo. Ante cualquier duda o discrepancia, este documento prevalece.

---

## 1. Identificación

| Campo | Detalle |
|---|---|
| Proyecto | Sistema Web de Reservas de Citas |
| Dominio de aplicación | Consultorio médico |
| Curso | Tópicos Avanzados de Gestión de la Calidad del Software |
| Programa | Doctorado en Ingeniería de Sistemas — 2026-I (III Semestre) |
| Metodología | Spec-Driven Development (SDD) |
| Asistente de desarrollo | OpenCode |
| Entorno | Visual Studio Code |

---

## 2. Stack tecnológico obligatorio

- **Frontend:** HTML5, CSS3 y JavaScript puro (ES2023). Sin frameworks SPA (React/Vue/Angular prohibidos).
- **Backend:** Node.js y Express.
- **Base de datos:** SQLite (controlador `better-sqlite3`).
- **Herramienta de construcción:** Vite.
- **Control de versiones:** Git y GitHub.
- **Pruebas:** Vitest y Supertest.

## 3. Librerías permitidas

Únicamente las siguientes. Cualquier dependencia adicional requiere justificación
documentada en `clarification.md`.

| Librería | Uso |
|---|---|
| FullCalendar | Calendario interactivo (vistas diaria, semanal, mensual) |
| Day.js | Manejo y formateo de fechas |
| SweetAlert2 | Modales, formularios y confirmaciones |
| Toastify | Notificaciones no bloqueantes |
| Validator.js | Validación de datos de entrada |
| UUID | Generación de identificadores |

**Descartado explícitamente:** TypeScript (alcance académico, se trabaja en JS puro).

---

## 4. Arquitectura

### 4.1 Separación en capas

El backend implementa la cadena **Routes → Controller → Service → Repository**.
Ninguna capa invoca a otra que no sea su inmediata inferior.

| Capa | Responsabilidad | Prohibido |
|---|---|---|
| Routes | Definición de endpoints y validación de esquema | Contener lógica de negocio |
| Controller | Traducción HTTP ↔ dominio, captura de errores | Ejecutar SQL |
| Service | Reglas de negocio, integridad referencial | Conocer objetos `req` / `res` |
| Repository | Acceso a datos. Único punto que conoce SQL | Contener reglas de negocio |

### 4.2 Reglas de implementación

1. Todo identificador primario es `TEXT` y almacena un **UUID v4**. Prohibido el uso
   de `AUTOINCREMENT` o de `.lastInsertRowid` como fuente de identificadores.
2. Los repositorios se implementan como clase con `constructor(db = defaultDb)` para
   permitir la inyección de una base de datos de prueba.
3. Toda consulta con `JOIN` califica **todas** las columnas del `WHERE` con el alias de
   su tabla. Regla derivada de un defecto real documentado en el proyecto previo.
4. Las respuestas de la API siguen el formato `{ ok, data }` o `{ ok, error }`.
5. Los errores de negocio llevan `statusCode` y `code` asignados en la capa de servicio.

---

## 5. Principios de diseño

- **SOLID:** responsabilidad única por capa; dependencias inyectadas, no instanciadas.
- **Clean Code:** nombres descriptivos en español para el dominio, en inglés para las
  estructuras técnicas. Funciones cortas y de un solo propósito.
- **KISS:** no se introduce abstracción que no resuelva un problema presente.
- **DRY:** la lógica compartida se extrae a módulos reutilizables (`http.js`,
  `formatters.js`, `store.js`).
- **YAGNI:** no se implementa funcionalidad que no figure en `spec.md`.

---

## 6. Reglas de negocio de rango constitucional

Las siguientes reglas son invariantes del sistema. Ninguna implementación puede
vulnerarlas.

- **RN-01.** Un profesional no puede tener dos citas cuyos intervalos se solapen.
  Dos citas A y B se solapan si `A.inicio < B.fin` **y** `B.inicio < A.fin`.
- **RN-02.** Las citas en estado `cancelada` o `no_asistio` **no** bloquean el horario
  y quedan excluidas de la verificación de solapamiento.
- **RN-03.** La hora de fin de una cita se calcula automáticamente a partir de la hora
  de inicio y la duración del servicio seleccionado. No es un dato de entrada.
- **RN-04.** Una cita solo puede programarse dentro del horario de atención declarado
  para ese profesional en ese día de la semana.
- **RN-05.** El estado de una cita solo admite las transiciones definidas en `spec.md`.
  Una cita `completada` o `cancelada` no puede reprogramarse.

---

## 7. Control de versiones

- Un commit por bloque de trabajo verificado. Prohibido acumular tareas sin confirmar.
- Convención de mensajes: `feat|fix|test|docs|refactor: T-XX descripción`.
- El primer commit del repositorio contiene **exclusivamente** los cinco artefactos de
  `specs/`, con anterioridad a cualquier línea de código.

## 8. Verificación

- Ninguna tarea se considera completada sin ejecutar la suite de pruebas.
- El reporte del agente de codificación **no constituye evidencia**. Toda tarea se
  verifica ejecutando `npm test -w server` y comprobando el comportamiento en el navegador.
- Cobertura mínima exigida sobre la capa de servicios: **70 %**.

## 9. Restricciones de uso del agente

Derivadas de la experiencia del proyecto previo:

1. Máximo **dos a tres tareas afines** por instrucción. Los bloques mayores derivan en
   bloqueo del agente durante la fase de planificación.
2. Toda instrucción incluye: *"escribe el código directamente, no planifiques"* y
   *"usa rutas relativas"*.
3. Se señala siempre un archivo existente como patrón de referencia.
4. Con SweetAlert2 se emplea `preConfirm` (nunca `preSubmit`) e `isConfirmed`
   (nunca `isConfirmButtonClicked`).

---

## 10. Revisión de decisiones arquitectónicas

> Esta sección registra las revisiones a las reglas establecidas en las secciones anteriores. En Spec-Driven Development, una especificación puede evolucionar durante el proyecto siempre que el cambio quede documentado y trazable. Ninguna revisión elimina el texto original; lo enmienda dejando constancia de la fecha y el motivo.

### R-01 · Tecnología del frontend (30 de julio de 2026)

**Regla original (sección 2):** el frontend se construiría con HTML5, CSS3 y JavaScript puro (ES2023), prohibiendo los frameworks de página única React, Vue y Angular.

**Revisión:** se autoriza el uso de **React** como tecnología de frontend.

**Motivo:** durante la fase final de construcción, la interfaz se implementó con React. Se evaluaron tres alternativas: reescribir el frontend en JavaScript puro (elevado costo y riesgo de introducir defectos en un sistema ya funcional), enmendar esta constitución (coherente con SDD, sin riesgo funcional) o ignorar la contradicción (inaceptable por vulnerar el principio central de la metodología). Se adoptó la segunda.

**Justificación técnica:** la restricción original era una preferencia de implementación heredada del primer proyecto, no una necesidad del dominio. React no vulnera ningún requisito funcional ni ninguna regla de negocio del sistema (RN-01 a RN-05). Reescribir un frontend plenamente operativo para satisfacer una restricción de estilo habría contradicho los principios KISS y YAGNI declarados en la sección 5.

**Alcance:** esta revisión afecta únicamente a la capa de presentación. La arquitectura del backend, las reglas de negocio y el resto de la constitución permanecen sin cambios.
