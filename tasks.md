# Tareas — Sistema Web de Reservas de Citas

> Descomposición en unidades de trabajo ejecutables y verificables.
> Equivale al cronograma valorizado del expediente técnico.
>
> **Regla de ejecución:** máximo 2 o 3 tareas afines por instrucción al agente.
> Ninguna fase se cierra sin la suite de pruebas en verde y su commit correspondiente.

---

## Fase 1 — Fundamentos y backend (T-01 a T-09)

- [ ] **T-01** Andamiaje del monorepo: `package.json` raíz con workspaces `client` y
      `server`, configuración de ESLint, `.gitignore`. Instalación de dependencias base.

- [ ] **T-02** Frontend con Vite: `index.html`, enrutador por hash y seis páginas base
      vacías (dashboard, calendario, citas, pacientes, profesionales, servicios).
      **Incluye la creación de `client/vite.config.js` con el proxy hacia el puerto 3000.**

- [ ] **T-03** Arranque de Express: `server/src/index.js`, middleware de manejo de
      errores, utilidad `sendResponse`, middleware `validate` y endpoint
      `GET /api/v1/health`.

- [x] **T-04** Base de datos SQLite: creación de las cinco tablas conforme al esquema de
      `plan.md`, índices y datos semilla (3 profesionales con especialidad, 6 servicios,
      franjas horarias de lunes a sábado y 5 pacientes de ejemplo).

- [x] **T-05** CRUD de **pacientes** por capas: repositorio, servicio, controlador y
      rutas. Validación de documento único. Bloqueo de eliminación con citas asociadas.

- [x] **T-06** CRUD de **profesionales** por capas, más la gestión de sus **franjas
      horarias** (`schedules`). Validación de no solapamiento entre franjas del mismo
      profesional y día.

- [x] **T-07** CRUD de **servicios** por capas. Validación de nombre único, duración
      positiva y costo no negativo.

- [x] **T-08** CRUD de **citas** por capas. Implementación del algoritmo de solapamiento
      (`hasConflict`), cálculo automático de `end_at`, validación de horario de atención
      y transiciones de estado. Rutas con filtros combinables y paginación en servidor.

- [x] **T-09** Suite de pruebas: unitarias sobre los cuatro servicios y de integración
      sobre la API completa. **Obligatorio cubrir los ocho casos de solapamiento
      enumerados en `plan.md`, sección 7.**

---

## Fase 2 — Interfaz de administración (T-10 a T-13)

- [x] **T-10** Módulos transversales del cliente: `api/http.js` (envoltorio de fetch con
      manejo de errores), `utils/store.js` (estado y eventos), `utils/formatters.js`
      (fechas, moneda, duración) y `utils/validators.js`.

- [x] **T-11** Página **Pacientes**: tabla paginada, buscador, modal de alta y edición
      con SweetAlert2, eliminación con confirmación y notificaciones con Toastify.

- [x] **T-12** Páginas **Profesionales** y **Servicios**. La de profesionales incluye la
      administración de franjas horarias y el selector de color para el calendario.

- [x] **T-13** Página **Citas**: tabla paginada con badge de estado, barra de filtros
      combinables (rango de fechas, paciente, profesional, servicio, estado, texto) y
      modal de alta que consume el endpoint de disponibilidad.

---

## Fase 3 — Calendario y disponibilidad (T-14 a T-17)

- [x] **T-14** Integración de **FullCalendar** en la página Calendario, con las tres
      vistas exigidas: mensual, semanal y diaria. Cada cita se colorea según su
      estado y muestra paciente, servicio y estado.
      **Destruir la instancia previa antes de re-renderizar.**

- [x] **T-15** Endpoint `GET /api/v1/availability` y su consumo desde la interfaz:
      al elegir profesional, fecha y servicio, el formulario ofrece únicamente los
      horarios libres, en intervalos de 15 minutos.

- [x] **T-16** Creación y **reprogramación** de citas desde el calendario: selección de
      una franja libre para crear, y arrastre para reprogramar. Toda reprogramación se
      valida en el servidor; si es rechazada, la cita retorna a su posición original.

- [x] **T-17** Gestión de **estados**: cambio de estado desde la tabla y desde el
      calendario, respetando las transiciones permitidas. Filtro por estado y
      diferenciación visual de cada uno.

---

## Fase 4 — Panel de control y cierre (T-18 a T-21)

- [ ] **T-18** **Panel de control** con los indicadores de RF-12: citas por estado,
      agenda del día, servicios más solicitados, pacientes frecuentes y distribución por
      profesional. Capa backend completa siguiendo Controller-Service-Repository.

- [ ] **T-19** **Estados vacíos** en las cinco vistas con listado, diferenciando entre
      ausencia de registros y filtros sin coincidencias. Manejo uniforme de errores de
      la API en la interfaz.

- [ ] **T-20** **Responsividad**: adaptación a tableta y escritorio. Revisión de la
      accesibilidad básica de los formularios y de la legibilidad del calendario en
      pantallas reducidas.

- [ ] **T-21** **Documentación final**: `README.md` con descripción, stack, arquitectura,
      metodología SDD, instalación, ejecución, pruebas, funcionalidades y tabla de
      endpoints. Revisión de cobertura ≥ 70 % y actualización de este archivo.

---

## Criterios de cierre por fase

| Fase | Condición de cierre |
|---|---|
| 1 | Suite de pruebas completa en verde, incluidos los ocho casos de solapamiento |
| 2 | Los tres CRUD operativos verificados en navegador, no solo por reporte del agente |
| 3 | Calendario navegable en las tres vistas; reprogramación validada contra el servidor |
| 4 | Panel con datos reales, README completo y las 21 tareas marcadas |

## Registro de avance

| Fase | Tareas | Estado |
|---|---|---|
| 1 — Fundamentos | T-01 a T-09 | T-04, T-05, T-06, T-07, T-08, T-09 completadas |
| 2 — Administración | T-10 a T-13 | T-10, T-11, T-12, T-13 completadas |
| 3 — Calendario | T-14 a T-17 | T-14, T-15, T-16, T-17 completadas |
| 4 — Panel y cierre | T-18 a T-21 | Pendiente |
