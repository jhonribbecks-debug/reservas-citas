const { v4: uuidv4 } = require('uuid');
const { db } = require('../db/database.js');

class ProfessionalRepository {
  constructor(dbInstance = db) {
    this.db = dbInstance;
  }

  getAll(filters = {}, pagination = {}) {
    const { q, specialty, active } = filters;
    const { page = 1, limit = 20 } = pagination;

    const conditions = [];
    const params = [];

    if (q) {
      const pattern = q.toLowerCase();
      conditions.push('(LOWER(first_name) LIKE ? OR LOWER(last_name) LIKE ? OR LOWER(document_number) LIKE ?)');
      params.push(`%${pattern}%`, `%${pattern}%`, `%${pattern}%`);
    }

    if (specialty) {
      conditions.push('specialty = ?');
      params.push(specialty);
    }

    if (active !== undefined && active !== null && active !== '') {
      conditions.push('active = ?');
      params.push(active);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let items = this.db.prepare(`SELECT * FROM professionals ${whereClause} ORDER BY first_name, last_name`).all(...params);

    if (q) {
      const pattern = q.toLowerCase();
      items = items.filter(item =>
        item.first_name.toLowerCase().includes(pattern) ||
        item.last_name.toLowerCase().includes(pattern) ||
        item.document_number.toLowerCase().includes(pattern)
      );
    }

    const total = items.length;
    const offset = (page - 1) * limit;
    items = items.slice(offset, offset + limit);

    return { items, total };
  }

  getById(id) {
    return this.db.prepare('SELECT * FROM professionals WHERE id = ?').get(id);
  }

  findByDocumentNumber(documentNumber) {
    return this.db.prepare('SELECT * FROM professionals WHERE document_number = ?').get(documentNumber);
  }

  create(data) {
    const id = uuidv4();
    const stmt = this.db.prepare(`
      INSERT INTO professionals (
        id, document_number, first_name, last_name, specialty,
        phone, email, color, active
      ) VALUES (
        @id, @document_number, @first_name, @last_name, @specialty,
        @phone, @email, @color, @active
      )
    `);
    stmt.run({
      id,
      document_number: data.document_number,
      first_name: data.first_name,
      last_name: data.last_name,
      specialty: data.specialty,
      phone: data.phone || null,
      email: data.email || null,
      color: data.color || '#3788d8',
      active: data.active !== undefined ? data.active : 1,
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
    const stmt = this.db.prepare(`UPDATE professionals SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...params);
    return this.getById(id);
  }

  delete(id) {
    const stmt = this.db.prepare('DELETE FROM professionals WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  exists(id) {
    const result = this.db.prepare('SELECT 1 FROM professionals WHERE id = ?').get(id);
    return !!result;
  }

  hasAppointments(id) {
    const result = this.db.prepare(
      'SELECT 1 FROM appointments WHERE professional_id = ? LIMIT 1'
    ).get(id);
    return !!result;
  }

  hasSchedules(id) {
    const result = this.db.prepare(
      'SELECT 1 FROM schedules WHERE professional_id = ? LIMIT 1'
    ).get(id);
    return !!result;
  }
}

module.exports = new ProfessionalRepository();
