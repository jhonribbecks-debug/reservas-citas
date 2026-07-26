const { v4: uuidv4 } = require('uuid');
const { db } = require('../db/database.js');

class ScheduleRepository {
  constructor(dbInstance = db) {
    this.db = dbInstance;
  }

  getAllByProfessional(professionalId) {
    return this.db.prepare(
      'SELECT * FROM schedules WHERE professional_id = ? ORDER BY weekday, start_time'
    ).all(professionalId);
  }

  getById(id) {
    return this.db.prepare('SELECT * FROM schedules WHERE id = ?').get(id);
  }

  create(data) {
    const id = uuidv4();
    const stmt = this.db.prepare(`
      INSERT INTO schedules (id, professional_id, weekday, start_time, end_time)
      VALUES (@id, @professional_id, @weekday, @start_time, @end_time)
    `);
    stmt.run({
      id,
      professional_id: data.professional_id,
      weekday: data.weekday,
      start_time: data.start_time,
      end_time: data.end_time,
    });
    return this.getById(id);
  }

  delete(id) {
    const stmt = this.db.prepare('DELETE FROM schedules WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  exists(id) {
    const result = this.db.prepare('SELECT 1 FROM schedules WHERE id = ?').get(id);
    return !!result;
  }

  findOverlapping(professionalId, weekday, startTime, endTime, excludeId = null) {
    let sql = `
      SELECT * FROM schedules
      WHERE professional_id = ?
        AND weekday = ?
        AND start_time < ?
        AND end_time > ?
    `;
    const params = [professionalId, weekday, endTime, startTime];

    if (excludeId) {
      sql += ' AND id != ?';
      params.push(excludeId);
    }

    return this.db.prepare(sql).all(...params);
  }
}

module.exports = new ScheduleRepository();
