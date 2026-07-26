# Sistema Web de Reservas de Citas

Aplicación web full-stack para la gestión de citas médicas en un consultorio. Permite administrar pacientes, profesionales, servicios y el calendario de citas con validación de solapamiento y disponibilidad en tiempo real.

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| **Frontend** | React 18 + Vite 5 + TailwindCSS 3 + Lucide React |
| **Calendario** | FullCalendar 6 (vistas mes/semana/día) |
| **Backend** | Node.js + Express 4 |
| **Base de datos** | SQLite (better-sqlite3) |
| **Pruebas** | Vitest + Supertest |
| **Docker** | Docker Compose (Node 20 + Nginx) |

## Arquitectura

```
┌──────────────────────┐         ┌──────────────────────┐
│   CLIENTE (:5173/80) │  HTTP   │  SERVIDOR (:3000)    │
│                      │ ──────► │                      │
│  React + Tailwind    │  /api   │  Routes → Controller │
│  FullCalendar        │  proxy  │    → Service → Repo  │
│  Lucide Icons        │ ◄────── │         → SQLite     │
└──────────────────────┘   JSON  └──────────────────────┘
```

El frontend se comunica con el backend a través de `/api/v1/*`. En desarrollo, Vite redirige estas peticiones al puerto 3000 mediante proxy. En producción con Docker, Nginx hace de proxy inverso.

## Prerrequisitos

- Node.js 20+
- npm 9+
- Docker y Docker Compose (opcional)

## Instalación y Ejecución Local

```bash
# Clonar el repositorio
git clone <repo-url>
cd reservas-citas

# Instalar dependencias (raíz, server y client)
npm install

# Iniciar servidor backend (puerto 3000)
npm run dev:server

# En otra terminal, iniciar frontend (puerto 5173)
npm run dev:client

# O ambos a la vez
npm run dev
```

El servidor crea automáticamente la base de datos SQLite en `server/data/reservas.db` y la seed con datos de ejemplo (3 profesionales, 6 servicios, horarios L–S, 5 pacientes).

## Ejecución con Docker

```bash
# Construir y arrancar ambos servicios
docker compose up --build

# Frontend: http://localhost
# Backend:  http://localhost:3000
# API:      http://localhost:3000/api/v1/health
```

## Ejecución de Pruebas

```bash
# Todas las pruebas del backend
npm test

# Solo unitarias
npx vitest run tests/unit/ -w server

# Solo integración
npx vitest run tests/integration/ -w server

# Con cobertura
npx vitest run --coverage -w server
```

### Resultado actual: **87 pruebas** (52 unit + 35 integración) — todas pasan.

## Endpoints de la API

Prefijo: `/api/v1`

### Pacientes
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/patients` | Lista paginada (`q`, `active`, `page`, `limit`) |
| GET | `/patients/:id` | Detalle |
| POST | `/patients` | Crear (valida documento único) |
| PUT | `/patients/:id` | Actualizar |
| DELETE | `/patients/:id` | Eliminar (409 si tiene citas) |

### Profesionales
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/professionals` | Lista (`q`, `specialty`, `active`) |
| GET | `/professionals/:id` | Detalle + horarios |
| POST | `/professionals` | Crear |
| PUT | `/professionals/:id` | Actualizar |
| DELETE | `/professionals/:id` | Eliminar (409 si tiene citas) |
| GET | `/professionals/:id/schedules` | Franjas horarias |
| POST | `/professionals/:id/schedules` | Añadir franja |
| DELETE | `/professionals/schedules/:id` | Eliminar franja |

### Servicios
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/services` | Lista (`q`, `active`) |
| GET | `/services/:id` | Detalle |
| POST | `/services` | Crear (valida nombre único, duración > 0) |
| PUT | `/services/:id` | Actualizar |
| DELETE | `/services/:id` | Eliminar (409 si tiene citas) |

### Citas
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/appointments` | Lista paginada (`from`, `to`, `patientId`, `professionalId`, `serviceId`, `status`, `q`, `page`, `limit`) |
| GET | `/appointments/:id` | Detalle completo |
| POST | `/appointments` | Crear (solapamiento validado) |
| PUT | `/appointments/:id` | Reprogramar |
| PATCH | `/appointments/:id/status` | Cambiar estado |
| DELETE | `/appointments/:id` | Eliminar |

### Disponibilidad
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/availability` | Slots libres de 15 min (`professionalId`, `date`, `serviceId`) |

### Dashboard
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/dashboard/stats` | Total, hoy, por estado |
| GET | `/dashboard/summary` | Resumen por estado (con filtro de fechas) |
| GET | `/dashboard/today` | Citas del día |
| GET | `/dashboard/top-services` | Servicios más solicitados |
| GET | `/dashboard/top-patients` | Pacientes frecuentes |
| GET | `/dashboard/by-professional` | Distribución por profesional |

## Funcionalidades

- **CRUD completo** de pacientes, profesionales, servicios y citas
- **Calendario interactivo** con vistas mensual, semanal y diaria
- **Validación de solapamiento** en 8 casos (start overlap, end overlap, contain, contiguo, cancelada, reprogramación, fuera de horario, distinto profesional)
- **Cálculo automático** de hora fin según duración del servicio
- **Disponibilidad en tiempo real** con slots de 15 minutos
- **Transiciones de estado** (programada → confirmada → completada / cancelada / no_asistio)
- **Filtros combinables** por profesional, rango de fechas, estado y búsqueda de texto
- **Dashboard** con métricas, citas por estado y agenda del día
- **Drag & drop** en calendario para reprogramar citas
- **Docker Compose** para despliegue en un solo comando

## Estructura del Proyecto

```
reservas-citas/
├── client/                    # Frontend React
│   ├── src/
│   │   ├── api/               # Cliente HTTP (Axios)
│   │   ├── components/        # Componentes reutilizables
│   │   ├── pages/             # Páginas (Dashboard, Calendar, CRUDs)
│   │   └── styles/            # TailwindCSS
│   ├── Dockerfile
│   └── nginx.conf             # Proxy inverso para producción
├── server/                    # Backend Express
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/          # Lógica de negocio
│   │   ├── repositories/      # Acceso a datos
│   │   ├── routes/
│   │   ├── middlewares/
│   │   ├── db/                # SQLite + schema
│   │   └── utils/
│   ├── tests/                 # Vitest + Supertest
│   ├── Dockerfile
│   └── data/                  # Base de datos SQLite
├── docker-compose.yml         # Orquestación Docker
├── package.json               # Workspaces raíz
└── tasks.md                   # Seguimiento de tareas
```

## Metodología

Proyecto desarrollado siguiendo SDD (Specification-Driven Development):
1. Especificaciones en `specs/spec.md` y `specs/clarification.md`
2. Plan técnico en `specs/plan.md`
3. Descomposición en tareas en `tasks.md`
4. Implementación por capas (Controller → Service → Repository)
5. Pruebas unitarias + integración antes del cierre de cada fase
