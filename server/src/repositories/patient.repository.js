const { v4: uuidv4 } = require('uuid');
const { db } = require('../db/database.js');

class PatientRepository {
  constructor(dbInstance = db) {
    this.db = dbInstance;
  }

  getAll(filters = {}, pagination = {}) {
    const { q, active } = filters;
    const { page = 1, limit = 20 } = pagination;

    const conditions = [];
    const params = [];

    if (active !== undefined && active !== null && active !== '') {
      conditions.push('active = ?');
      params.push(active);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const selectSql = `SELECT * FROM patients ${whereClause} ORDER BY first_name, last_name`;
    let items = this.db.prepare(selectSql).all(...params);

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
    return this.db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
  }

  findByDocumentNumber(documentNumber) {
    return this.db.prepare('SELECT * FROM patients WHERE document_number = ?').get(documentNumber);
  }

  create(data) {
    const id = uuidv4();
    const stmt = this.db.prepare(`
      INSERT INTO patients (
        id, document_type, document_number, first_name, last_name,
        phone, email, birth_date, notes, active
      ) VALUES (
        @id, @document_type, @document_number, @first_name, @last_name,
        @phone, @email, @birth_date, @notes, @active
      )
    `);
    stmt.run({
      id,
      document_type: data.document_type,
      document_number: data.document_number,
      first_name: data.first_name,
      last_name: data.last_name,
      phone: data.phone || null,
      email: data.email || null,
      birth_date: data.birth_date || null,
      notes: data.notes || null,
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
    const stmt = this.db.prepare(`UPDATE patients SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...params);
    return this.getById(id);
  }

  delete(id) {
    const stmt = this.db.prepare('DELETE FROM patients WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  exists(id) {
    const result = this.db.prepare('SELECT 1 FROM patients WHERE id = ?').get(id);
    return !!result;
  }

  hasAppointments(id) {
    const result = this.db.prepare(
      'SELECT 1 FROM appointments WHERE patient_id = ? LIMIT 1'
    ).get(id);
    return !!result;
  }
}

module.exports = new PatientRepository();
