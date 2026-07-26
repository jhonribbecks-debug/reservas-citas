const { v4: uuidv4 } = require('uuid');
const { db } = require('../db/database.js');

class ServiceRepository {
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

    let items = this.db.prepare(`SELECT * FROM services ${whereClause} ORDER BY name`).all(...params);

    if (q) {
      const pattern = q.toLowerCase();
      items = items.filter(item =>
        item.name.toLowerCase().includes(pattern) ||
        (item.description && item.description.toLowerCase().includes(pattern))
      );
    }

    const total = items.length;
    const offset = (page - 1) * limit;
    items = items.slice(offset, offset + limit);

    return { items, total };
  }

  getById(id) {
    return this.db.prepare('SELECT * FROM services WHERE id = ?').get(id);
  }

  findByName(name) {
    return this.db.prepare('SELECT * FROM services WHERE name = ? COLLATE NOCASE').get(name);
  }

  create(data) {
    const id = uuidv4();
    const stmt = this.db.prepare(`
      INSERT INTO services (id, name, duration_minutes, price, description, active)
      VALUES (@id, @name, @duration_minutes, @price, @description, @active)
    `);
    stmt.run({
      id,
      name: data.name,
      duration_minutes: data.duration_minutes,
      price: data.price,
      description: data.description || null,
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
    const stmt = this.db.prepare(`UPDATE services SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...params);
    return this.getById(id);
  }

  delete(id) {
    const stmt = this.db.prepare('DELETE FROM services WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  exists(id) {
    const result = this.db.prepare('SELECT 1 FROM services WHERE id = ?').get(id);
    return !!result;
  }

  hasAppointments(id) {
    const result = this.db.prepare(
      'SELECT 1 FROM appointments WHERE service_id = ? LIMIT 1'
    ).get(id);
    return !!result;
  }
}

module.exports = new ServiceRepository();
