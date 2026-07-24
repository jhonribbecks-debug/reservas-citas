# Plan Técnico — Sistema Web de Reservas de Citas

> Describe **cómo** se construye el sistema: arquitectura, modelo de datos y contratos
> de la API. Equivale a los planos y especificaciones técnicas del expediente.

---

## 1. Arquitectura de despliegue

```
┌──────────────────────────┐         ┌──────────────────────────┐
│   CLIENTE  (Vite :5173)  │         │  SERVIDOR (Express :3000)│
│                          │  HTTP   │                          │
│  HTML5 + CSS3 + JS puro  │ ──────► │  Routes                  │
│  FullCalendar            │  /api   │    └─ Controller         │
│  SweetAlert2 · Toastify  │  proxy  │         └─ Service       │
│  Day.js · Validator.js   │ ◄────── │              └─ Repository│
└──────────────────────────┘  JSON   └────────────┬─────────────┘
                                                  │
                                          ┌───────▼────────┐
                                          │  SQLite (.db)  │
                                          └────────────────┘
```

El cliente consume rutas relativas `/api/v1/...`. Vite redirige esas peticiones al
puerto 3000 mediante configuración de proxy, evitando restricciones de origen cruzado.

> **Atención.** El archivo `client/vite.config.js` con el bloque `server.proxy` debe
> crearse en la tarea T-02. Su omisión provoca que las peticiones sean atendidas por
> Vite, que devuelve HTML, y el cliente falle al interpretarlo como JSON.

---

## 2. Estructura del repositorio

```
reservas-citas/
├── specs/
│   ├── constitution.md
│   ├── spec.md
│   ├── clarification.md
│   ├── plan.md
│   └── tasks.md
├── client/
│   ├── src/
│   │   ├── api/http.js
│   │   ├── pages/          dashboard, calendar, appointments,
│   │   │                   patients, professionals, services
│   │   ├── utils/          store.js, formatters.js, validators.js
│   │   ├── styles/main.css
│   │   └── main.js
│   ├── index.html
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── middlewares/    validate.js, errorHandler.js
│   │   ├── utils/response.js
│   │   ├── db/database.js
│   │   └── index.js
│   └── tests/
│       ├── unit/
│       ├── integration/
│       └── helpers/testDb.js
├── package.json            workspaces: client, server
└── README.md
```

---

## 3. Modelo de datos

### 3.1 Esquema

```sql
CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  document_type TEXT NOT NULL CHECK(document_type IN ('DNI','CE','PASAPORTE')),
  document_number TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  birth_date TEXT,
  notes TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS professionals (
  id TEXT PRIMARY KEY,
  document_number TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  color TEXT NOT NULL DEFAULT '#3788d8',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  duration_minutes INTEGER NOT NULL CHECK(duration_minutes > 0),
  price REAL NOT NULL CHECK(price >= 0),
  description TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Franjas de atencion por profesional y dia de la semana (0=domingo .. 6=sabado)
CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY,
  professional_id TEXT NOT NULL REFERENCES professionals(id),
  weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
  start_time TEXT NOT NULL,   -- HH:MM
  end_time TEXT NOT NULL,     -- HH:MM
  UNIQUE(professional_id, weekday, start_time)
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  professional_id TEXT NOT NULL REFERENCES professionals(id),
  service_id TEXT NOT NULL REFERENCES services(id),
  start_at TEXT NOT NULL,     -- YYYY-MM-DD HH:MM
  end_at TEXT NOT NULL,       -- calculado: start_at + service.duration_minutes
  status TEXT NOT NULL DEFAULT 'programada'
    CHECK(status IN ('programada','confirmada','completada','cancelada','no_asistio')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_appt_start ON appointments(start_at);
CREATE INDEX IF NOT EXISTS idx_appt_prof  ON appointments(professional_id, start_at);
CREATE INDEX IF NOT EXISTS idx_appt_pat   ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_sched_prof ON schedules(professional_id, weekday);
```

### 3.2 Nota sobre columnas homónimas

Las tablas `patients` y `professionals` comparten los nombres `first_name`, `last_name`,
`phone`, `email` y `active`. Toda consulta que las una mediante `JOIN` **debe** calificar
esas columnas con el alias de su tabla, tanto en el `SELECT` como en el `WHERE`.

Esta advertencia deriva de un defecto real del proyecto previo, donde una columna
homónima sin calificar produjo el error `ambiguous column name` y un fallo intermitente
difícil de diagnosticar.

---

## 4. Contratos de la API

Prefijo común: `/api/v1`. Formato de respuesta: `{ ok: true, data }` o
`{ ok: false, error: { code, message, details } }`.

### 4.1 Pacientes

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/patients` | Lista paginada. Filtros: `q`, `active`, `page`, `limit` |
| GET | `/patients/:id` | Detalle de un paciente |
| POST | `/patients` | Crea. Valida documento único |
| PUT | `/patients/:id` | Actualiza (parcial admitido) |
| DELETE | `/patients/:id` | Elimina. 409 si tiene citas asociadas |

### 4.2 Profesionales

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/professionals` | Lista. Filtros: `q`, `specialty`, `active` |
| GET | `/professionals/:id` | Detalle, incluye sus franjas horarias |
| POST | `/professionals` | Crea |
| PUT | `/professionals/:id` | Actualiza |
| DELETE | `/professionals/:id` | Elimina. 409 si tiene citas |
| GET | `/professionals/:id/schedules` | Franjas de atención |
| POST | `/professionals/:id/schedules` | Añade franja. Valida no solapamiento interno |
| DELETE | `/schedules/:id` | Elimina franja |

### 4.3 Servicios

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/services` | Lista. Filtros: `q`, `active` |
| GET | `/services/:id` | Detalle |
| POST | `/services` | Crea. Valida nombre único y duración positiva |
| PUT | `/services/:id` | Actualiza |
| DELETE | `/services/:id` | Elimina. 409 si tiene citas |

### 4.4 Citas

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/appointments` | Lista paginada. Filtros: `from`, `to`, `patientId`, `professionalId`, `serviceId`, `status`, `q`, `page`, `limit` |
| GET | `/appointments/:id` | Detalle con datos de paciente, profesional y servicio |
| POST | `/appointments` | Crea. Aplica RN-01 a RN-04 |
| PUT | `/appointments/:id` | Actualiza o reprograma. Reaplica validaciones |
| PATCH | `/appointments/:id/status` | Cambia estado. Valida transición (RN-05) |
| DELETE | `/appointments/:id` | Elimina |

**Cuerpo de creación:**
```json
{
  "patient_id": "uuid",
  "professional_id": "uuid",
  "service_id": "uuid",
  "start_at": "2026-08-03 09:30",
  "notes": "Primera consulta"
}
```
`end_at` **no** se envía: lo calcula el servidor (RN-03).

**Errores específicos:**

| Código HTTP | `code` | Situación |
|---|---|---|
| 409 | `SCHEDULE_CONFLICT` | El intervalo se solapa con otra cita activa |
| 400 | `OUTSIDE_SCHEDULE` | Fuera del horario de atención del profesional |
| 400 | `INVALID_TRANSITION` | Cambio de estado no permitido |
| 400 | `VALIDATION_ERROR` | Datos inválidos o referencias inexistentes |

### 4.5 Disponibilidad

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/availability` | Parámetros: `professionalId`, `date`, `serviceId` |

Devuelve los horarios de inicio libres, en intervalos de 15 minutos (C-09):
```json
{ "ok": true, "data": { "date": "2026-08-03", "slots": ["09:00","09:15","09:30"] } }
```

### 4.6 Panel de control

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/dashboard/summary` | Conteo de citas por estado en un rango |
| GET | `/dashboard/today` | Citas del día en curso |
| GET | `/dashboard/top-services` | Servicios más solicitados |
| GET | `/dashboard/top-patients` | Pacientes con más atenciones |
| GET | `/dashboard/by-professional` | Distribución de citas por profesional |

---

## 5. Algoritmo de verificación de solapamiento

Núcleo del sistema (RN-01, RN-02, C-03, C-12). Se implementa en
`appointment.repository.js`:

```js
hasConflict(professionalId, startAt, endAt, excludeId = null) {
  const sql = `
    SELECT 1 FROM appointments a
    WHERE a.professional_id = ?
      AND a.status NOT IN ('cancelada','no_asistio')
      AND a.start_at < ?
      AND ? < a.end_at
      ${excludeId ? 'AND a.id != ?' : ''}
    LIMIT 1
  `;
  const params = excludeId
    ? [professionalId, endAt, startAt, excludeId]
    : [professionalId, endAt, startAt];
  return !!this.db.prepare(sql).get(...params);
}
```

Obsérvese que todas las columnas se califican con el alias `a`, conforme a la
regla 3 de la constitución.

---

## 6. Cálculo de disponibilidad

```
ENTRADA: professionalId, date, serviceId

1. weekday   ← día de la semana de `date`
2. franjas   ← schedules del profesional para ese weekday
3. duracion  ← services.duration_minutes del servicio
4. ocupadas  ← appointments activas del profesional en esa fecha
5. libres    ← []
6. PARA cada franja:
     PARA t desde franja.start_time hasta franja.end_time, en pasos de 15 min:
         fin ← t + duracion
         SI fin > franja.end_time  →  continuar
         SI [t, fin) se solapa con alguna de `ocupadas`  →  continuar
         libres.añadir(t)
7. DEVOLVER libres
```

---

## 7. Estrategia de pruebas

| Nivel | Objetivo | Herramienta |
|---|---|---|
| Unitaria | Reglas de negocio de la capa de servicio, con repositorio simulado | Vitest + `vi.mock` |
| Integración | Pila completa contra SQLite en memoria | Vitest + Supertest |

**Casos obligatorios sobre solapamiento:**

1. Cita que empieza durante otra → rechazada.
2. Cita que termina durante otra → rechazada.
3. Cita que contiene a otra por completo → rechazada.
4. Cita contigua (empieza cuando la otra termina) → **aceptada**.
5. Solapamiento con cita cancelada → **aceptada**.
6. Reprogramación sin cambio de horario → **aceptada** (C-12).
7. Cita fuera del horario de atención → rechazada.
8. Cita con profesional distinto en el mismo horario → **aceptada**.

**Patrón de simulación** (evita el error de elevación de variables):

```js
const mockRepo = vi.hoisted(() => ({ /* ... */ }));
vi.mock('../../src/repositories/appointment.repository.js', () => ({
  default: mockRepo,
}));
```

---

## 8. Riesgos técnicos anticipados

| Riesgo | Mitigación |
|---|---|
| Módulo nativo `better-sqlite3` sin compilar en Windows | Instalar versión con binarios precompilados: `npm install better-sqlite3@11.10.0 -w server` |
| Vitest falla al instalar por compilación nativa | `npm install -D vitest supertest -w server --ignore-scripts` |
| Columnas homónimas entre `patients` y `professionals` | Calificar siempre con alias en consultas con JOIN |
| FullCalendar duplica instancias al navegar entre vistas | Destruir la instancia previa antes de crear una nueva |
| Peticiones a `/api` atendidas por Vite | Crear `vite.config.js` con proxy en T-02 |
