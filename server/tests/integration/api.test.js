const path = require('path');
const Database = require('better-sqlite3');
const { SCHEMA, seedTestData } = require('../helpers/testDb');

const testDb = new Database(':memory:');
testDb.pragma('foreign_keys = ON');
testDb.exec(SCHEMA);

const dbPath = path.resolve(__dirname, '../../src/db/database.js');
const appPath = path.resolve(__dirname, '../../src/index.js');
delete require.cache[dbPath];
delete require.cache[appPath];
require.cache[dbPath] = { exports: { db: testDb } };

const request = require('supertest');
const { createTestApp } = require('../helpers/createTestApp');

const app = createTestApp();

describe('API REST - Integration Tests', () => {
  let ids;

  beforeEach(() => {
    for (const table of ['appointments', 'schedules', 'services', 'professionals', 'patients']) {
      testDb.prepare(`DELETE FROM ${table}`).run();
    }
    ids = seedTestData(testDb);
  });

  describe('GET /api/v1/health', () => {
    it('debe responder con ok: true', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });

  describe('Patients CRUD', () => {
    it('POST /api/v1/patients - debe crear un paciente', async () => {
      const res = await request(app).post('/api/v1/patients').send({
        document_type: 'DNI', document_number: '99999999', first_name: 'Test', last_name: 'Paciente',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.document_number).toBe('99999999');
    });

    it('POST /api/v1/patients - debe rechazar documento duplicado', async () => {
      const res = await request(app).post('/api/v1/patients').send({
        document_type: 'DNI', document_number: '30000001', first_name: 'Dup', last_name: 'Paciente',
      });
      expect(res.status).toBe(409);
    });

    it('GET /api/v1/patients - debe listar pacientes', async () => {
      const res = await request(app).get('/api/v1/patients');
      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBeGreaterThanOrEqual(2);
    });

    it('GET /api/v1/patients/:id - debe obtener un paciente', async () => {
      const res = await request(app).get(`/api/v1/patients/${ids.patId1}`);
      expect(res.status).toBe(200);
      expect(res.body.data.first_name).toBe('María');
    });

    it('PUT /api/v1/patients/:id - debe actualizar', async () => {
      const res = await request(app).put(`/api/v1/patients/${ids.patId1}`).send({ first_name: 'María Actualizada' });
      expect(res.status).toBe(200);
      expect(res.body.data.first_name).toBe('María Actualizada');
    });

    it('DELETE /api/v1/patients/:id - debe eliminar sin citas', async () => {
      const res = await request(app).delete(`/api/v1/patients/${ids.patId2}`);
      expect(res.status).toBe(200);
    });
  });

  describe('Professionals CRUD', () => {
    it('POST /api/v1/professionals - debe crear', async () => {
      const res = await request(app).post('/api/v1/professionals').send({
        document_number: '99999999', first_name: 'Nuevo', last_name: 'Prof', specialty: 'Dermatología',
      });
      expect(res.status).toBe(201);
    });

    it('GET /api/v1/professionals - listar', async () => {
      const res = await request(app).get('/api/v1/professionals');
      expect(res.status).toBe(200);
    });

    it('GET /api/v1/professionals/:id - debe incluir horarios', async () => {
      const res = await request(app).get(`/api/v1/professionals/${ids.profId1}`);
      expect(res.status).toBe(200);
      expect(res.body.data.schedules).toBeDefined();
    });

    it('GET /api/v1/professionals/:id/schedules - listar horarios', async () => {
      const res = await request(app).get(`/api/v1/professionals/${ids.profId1}/schedules`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('POST /api/v1/professionals/:id/schedules - crear horario', async () => {
      const res = await request(app).post(`/api/v1/professionals/${ids.profId1}/schedules`).send({ weekday: 0, start_time: '10:00', end_time: '12:00' });
      expect(res.status).toBe(201);
    });

    it('DELETE /api/v1/professionals/schedules/:id - eliminar horario', async () => {
      const createRes = await request(app).post(`/api/v1/professionals/${ids.profId1}/schedules`).send({ weekday: 0, start_time: '10:00', end_time: '12:00' });
      expect(createRes.status).toBe(201);
      const scheduleId = createRes.body.data.id;
      const res = await request(app).delete(`/api/v1/professionals/schedules/${scheduleId}`);
      expect(res.status).toBe(200);
    });
  });

  describe('Services CRUD', () => {
    it('POST /api/v1/services - crear', async () => {
      const res = await request(app).post('/api/v1/services').send({ name: 'Nuevo Servicio', duration_minutes: 45, price: 200 });
      expect(res.status).toBe(201);
    });

    it('POST /api/v1/services - rechazar duración inválida', async () => {
      const res = await request(app).post('/api/v1/services').send({ name: 'Malo', duration_minutes: 0, price: 10 });
      expect(res.status).toBe(400);
    });

    it('GET /api/v1/services - listar', async () => {
      const res = await request(app).get('/api/v1/services');
      expect(res.status).toBe(200);
    });
  });

  describe('Appointments CRUD', () => {
    it('POST /api/v1/appointments - crear cita', async () => {
      const res = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.end_at).toBe('2026-08-03 09:30');
    });

    it('GET /api/v1/appointments - listar', async () => {
      await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).get('/api/v1/appointments');
      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/v1/appointments/:id - detalle', async () => {
      const createRes = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).get(`/api/v1/appointments/${createRes.body.data.id}`);
      expect(res.status).toBe(200);
      expect(res.body.data.patient_first_name).toBe('María');
    });

    it('PUT /api/v1/appointments/:id - reprogramar', async () => {
      const createRes = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).put(`/api/v1/appointments/${createRes.body.data.id}`).send({ start_at: '2026-08-03 10:00' });
      expect(res.status).toBe(200);
      expect(res.body.data.start_at).toBe('2026-08-03 10:00');
    });

    it('PATCH /api/v1/appointments/:id/status - cambiar estado', async () => {
      const createRes = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).patch(`/api/v1/appointments/${createRes.body.data.id}/status`).send({ status: 'confirmada' });
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('confirmada');
    });

    it('DELETE /api/v1/appointments/:id - eliminar', async () => {
      const createRes = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).delete(`/api/v1/appointments/${createRes.body.data.id}`);
      expect(res.status).toBe(200);
    });
  });

  describe('8 Casos de solapamiento', () => {
    it('Caso 1: Cita que empieza durante otra → 409', async () => {
      await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:15',
      });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('SCHEDULE_CONFLICT');
    });

    it('Caso 2: Cita que termina durante otra → 409', async () => {
      await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:15',
      });
      const res = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('SCHEDULE_CONFLICT');
    });

    it('Caso 3: Cita que contiene a otra → 409', async () => {
      const longServiceId = 'long-serv-test';
      testDb.prepare('INSERT INTO services (id, name, duration_minutes, price, description, active) VALUES (?, ?, ?, ?, ?, 1)')
        .run(longServiceId, 'Larga', 45, 100, 'Servicio largo');

      await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId2, start_at: '2026-08-03 09:30',
      });
      const res = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: longServiceId, start_at: '2026-08-03 09:00',
      });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('SCHEDULE_CONFLICT');
    });

    it('Caso 4: Cita contigua → 201', async () => {
      await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId2, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:30',
      });
      expect(res.status).toBe(201);
    });

    it('Caso 5: Solapamiento con cancelada → 201', async () => {
      const createRes = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      await request(app).patch(`/api/v1/appointments/${createRes.body.data.id}/status`).send({ status: 'cancelada' });
      const res = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:15',
      });
      expect(res.status).toBe(201);
    });

    it('Caso 6: Reprogramación sin cambio → 200', async () => {
      const createRes = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).put(`/api/v1/appointments/${createRes.body.data.id}`).send({ notes: 'Sin cambios' });
      expect(res.status).toBe(200);
    });

    it('Caso 7: Fuera del horario → 400', async () => {
      const res = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 13:30',
      });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('OUTSIDE_SCHEDULE');
    });

    it('Caso 8: Profesional distinto → 201', async () => {
      await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId2, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      expect(res.status).toBe(201);
    });
  });

  describe('Dashboard', () => {
    it('GET /api/v1/dashboard/stats', async () => {
      await request(app).post('/api/v1/appointments').send({
        patient_id: ids.patId1, professional_id: ids.profId1, service_id: ids.servId1, start_at: '2026-08-03 09:00',
      });
      const res = await request(app).get('/api/v1/dashboard/stats');
      expect(res.status).toBe(200);
      expect(res.body.data.total).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/v1/dashboard/summary', async () => {
      const res = await request(app).get('/api/v1/dashboard/summary');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('programada');
    });

    it('GET /api/v1/dashboard/top-services', async () => {
      const res = await request(app).get('/api/v1/dashboard/top-services');
      expect(res.status).toBe(200);
    });

    it('GET /api/v1/dashboard/top-patients', async () => {
      const res = await request(app).get('/api/v1/dashboard/top-patients');
      expect(res.status).toBe(200);
    });

    it('GET /api/v1/dashboard/by-professional', async () => {
      const res = await request(app).get('/api/v1/dashboard/by-professional');
      expect(res.status).toBe(200);
    });
  });
});
