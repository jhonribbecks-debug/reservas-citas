const { db } = require('../db/database.js');

class DashboardRepository {
  constructor(dbInstance = db) {
    this.db = dbInstance;
  }

  getStats() {
    const total = this.db.prepare('SELECT COUNT(*) AS c FROM appointments').get().c;
    const today = this.db.prepare(
      "SELECT COUNT(*) AS c FROM appointments WHERE date(start_at) = date('now')"
    ).get().c;
    const byStatus = this.db.prepare(
      'SELECT status, COUNT(*) AS count FROM appointments GROUP BY status'
    ).all();

    return { total, today, byStatus };
  }

  getSummary(from, to) {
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

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = this.db.prepare(
      `SELECT status, COUNT(*) AS count FROM appointments ${whereClause} GROUP BY status`
    ).all(...params);

    const summary = {
      programada: 0,
      confirmada: 0,
      completada: 0,
      cancelada: 0,
      no_asistio: 0,
    };

    for (const row of rows) {
      summary[row.status] = row.count;
    }

    return summary;
  }

  getToday() {
    return this.db.prepare(
      `SELECT a.*,
        p.first_name AS patient_first_name, p.last_name AS patient_last_name,
        pr.first_name AS professional_first_name, pr.last_name AS professional_last_name,
        s.name AS service_name
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN professionals pr ON a.professional_id = pr.id
      JOIN services s ON a.service_id = s.id
      WHERE date(a.start_at) = date('now')
      ORDER BY a.start_at`
    ).all();
  }

  getTopServices(from, to, limit = 5) {
    const conditions = [];
    const params = [];

    if (from) {
      conditions.push('a.start_at >= ?');
      params.push(from);
    }
    if (to) {
      conditions.push('a.start_at <= ?');
      params.push(to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    return this.db.prepare(
      `SELECT s.name AS service_name, s.price, s.duration_minutes, COUNT(*) AS count, COUNT(*) * s.price AS total_revenue
      FROM appointments a
      JOIN services s ON a.service_id = s.id
      ${whereClause}
      GROUP BY s.id
      ORDER BY count DESC
      LIMIT ?`
    ).all(...params, limit);
  }

  getTopPatients(from, to, limit = 5) {
    const conditions = [];
    const params = [];

    if (from) {
      conditions.push('a.start_at >= ?');
      params.push(from);
    }
    if (to) {
      conditions.push('a.start_at <= ?');
      params.push(to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    return this.db.prepare(
      `SELECT p.first_name AS patient_first_name, p.last_name AS patient_last_name, COUNT(*) AS count
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      ${whereClause}
      GROUP BY p.id
      ORDER BY count DESC
      LIMIT ?`
    ).all(...params, limit);
  }

  getByProfessional(from, to) {
    const conditions = [];
    const params = [];

    if (from) {
      conditions.push('a.start_at >= ?');
      params.push(from);
    }
    if (to) {
      conditions.push('a.start_at <= ?');
      params.push(to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    return this.db.prepare(
      `SELECT pr.first_name AS professional_first_name, pr.last_name AS professional_last_name, pr.specialty, COUNT(*) AS count
      FROM appointments a
      JOIN professionals pr ON a.professional_id = pr.id
      ${whereClause}
      GROUP BY pr.id
      ORDER BY count DESC`
    ).all(...params);
  }
}

module.exports = new DashboardRepository();
