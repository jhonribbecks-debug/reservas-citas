const { v4: uuidv4 } = require('uuid');
const { db } = require('../db/database.js');

class AppointmentRepository {
  constructor(dbInstance = db) {
    this.db = dbInstance;
  }

  getAll(filters = {}, pagination = {}) {
    const { from, to, patientId, professionalId, serviceId, status, q } = filters;
    const { page = 1, limit = 20 } = pagination;

    const conditions = [];
    const params = [];

    if (from) {
      conditions.push('start_at >= ?');
      params.push(from);
    }
    if (to) {
      conditions.push('start_at <= ?');
      params.push(to);
    }
    if (patientId) {
      conditions.push('patient_id = ?');
      params.push(patientId);
    }
    if (professionalId) {
      conditions.push('professional_id = ?');
      params.push(professionalId);
    }
    if (serviceId) {
      conditions.push('service_id = ?');
      params.push(serviceId);
    }
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let items = this.db.prepare(`
      SELECT a.*,
        p.first_name AS patient_first_name, p.last_name AS patient_last_name,
        pr.first_name AS professional_first_name, pr.last_name AS professional_last_name,
        s.name AS service_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN professionals pr ON a.professional_id = pr.id
      JOIN services s ON a.service_id = s.id
      ${whereClause}
      ORDER BY a.start_at DESC
    `).all(...params);

    if (q) {
      const pattern = q.toLowerCase();
      items = items.filter(item =>
        item.patient_first_name.toLowerCase().includes(pattern) ||
        item.patient_last_name.toLowerCase().includes(pattern) ||
        item.professional_first_name.toLowerCase().includes(pattern) ||
        item.professional_last_name.toLowerCase().includes(pattern) ||
        item.service_name.toLowerCase().includes(pattern)
      );
    }

    const total = items.length;
    const offset = (page - 1) * limit;
    items = items.slice(offset, offset + limit);

    return { items, total };
  }

  getById(id) {
    return this.db.prepare(`
      SELECT a.*,
        p.first_name AS patient_first_name, p.last_name AS patient_last_name,
        p.document_number AS patient_document_number,
        pr.first_name AS professional_first_name, pr.last_name AS professional_last_name,
        pr.specialty AS professional_specialty,
        s.name AS service_name, s.duration_minutes AS service_duration_minutes, s.price AS service_price
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN professionals pr ON a.professional_id = pr.id
      JOIN services s ON a.service_id = s.id
      WHERE a.id = ?
    `).get(id);
  }

  create(data) {
    const id = uuidv4();
    const stmt = this.db.prepare(`
      INSERT INTO appointments (
        id, patient_id, professional_id, service_id, start_at, end_at, status, notes
      ) VALUES (
        @id, @patient_id, @professional_id, @service_id, @start_at, @end_at, @status, @notes
      )
    `);
    stmt.run({
      id,
      patient_id: data.patient_id,
      professional_id: data.professional_id,
      service_id: data.service_id,
      start_at: data.start_at,
      end_at: data.end_at,
      status: data.status || 'programada',
      notes: data.notes || null,
    });
    return this.getById(id);
  }

  update(id, data) {
    const fields = [];
    const params = [];

    for (const [key, value] of Object.entries(data)) {
      fields.push(`${key} = ?`);
      params.push(value);
    }

    if (fields.length === 0) {
      return this.getById(id);
    }

    params.push(id);
    const stmt = this.db.prepare(`UPDATE appointments SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...params);
    return this.getById(id);
  }

  delete(id) {
    const stmt = this.db.prepare('DELETE FROM appointments WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  exists(id) {
    const result = this.db.prepare('SELECT 1 FROM appointments WHERE id = ?').get(id);
    return !!result;
  }

  getActiveByProfessionalAndDate(professionalId, date) {
    return this.db.prepare(`
      SELECT * FROM appointments
      WHERE professional_id = ?
        AND date(start_at) = ?
        AND status NOT IN ('cancelada', 'no_asistio')
      ORDER BY start_at
    `).all(professionalId, date);
  }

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
}

module.exports = new AppointmentRepository();
