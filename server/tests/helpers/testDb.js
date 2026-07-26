const Database = require('better-sqlite3');

const SCHEMA = `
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

CREATE TABLE IF NOT EXISTS schedules (
  id TEXT PRIMARY KEY,
  professional_id TEXT NOT NULL REFERENCES professionals(id),
  weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  UNIQUE(professional_id, weekday, start_time)
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id),
  professional_id TEXT NOT NULL REFERENCES professionals(id),
  service_id TEXT NOT NULL REFERENCES services(id),
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'programada'
    CHECK(status IN ('programada','confirmada','completada','cancelada','no_asistio')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_appt_start ON appointments(start_at);
CREATE INDEX IF NOT EXISTS idx_appt_prof  ON appointments(professional_id, start_at);
CREATE INDEX IF NOT EXISTS idx_appt_pat   ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_sched_prof ON schedules(professional_id, weekday);
`;

function createTestDb() {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

function seedTestData(db) {
  const { v4: uuidv4 } = require('uuid');

  const profId1 = uuidv4();
  const profId2 = uuidv4();

  const insertProfessional = db.prepare(`
    INSERT INTO professionals (id, document_number, first_name, last_name, specialty, phone, email, color, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertProfessional.run(profId1, '10000001', 'Carlos', 'Méndez', 'Medicina General', '555-1001', 'carlos@test.com', '#3788d8', 1);
  insertProfessional.run(profId2, '20000002', 'Ana', 'López', 'Pediatría', '555-1002', 'ana@test.com', '#e67e22', 1);

  const insertSchedule = db.prepare(`
    INSERT INTO schedules (id, professional_id, weekday, start_time, end_time)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const pid of [profId1, profId2]) {
    insertSchedule.run(uuidv4(), pid, 1, '08:00', '13:00');
    insertSchedule.run(uuidv4(), pid, 1, '15:00', '19:00');
    insertSchedule.run(uuidv4(), pid, 2, '08:00', '13:00');
    insertSchedule.run(uuidv4(), pid, 2, '15:00', '19:00');
    insertSchedule.run(uuidv4(), pid, 3, '08:00', '13:00');
    insertSchedule.run(uuidv4(), pid, 3, '15:00', '19:00');
    insertSchedule.run(uuidv4(), pid, 4, '08:00', '13:00');
    insertSchedule.run(uuidv4(), pid, 4, '15:00', '19:00');
    insertSchedule.run(uuidv4(), pid, 5, '08:00', '13:00');
    insertSchedule.run(uuidv4(), pid, 5, '15:00', '19:00');
    insertSchedule.run(uuidv4(), pid, 6, '08:00', '13:00');
    insertSchedule.run(uuidv4(), pid, 6, '15:00', '19:00');
  }

  const servId1 = uuidv4();
  const servId2 = uuidv4();

  const insertService = db.prepare(`
    INSERT INTO services (id, name, duration_minutes, price, description, active)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertService.run(servId1, 'Consulta general', 30, 80, 'Consulta médica general', 1);
  insertService.run(servId2, 'Control', 15, 40, 'Control rápido de salud', 1);

  const patId1 = uuidv4();
  const patId2 = uuidv4();

  const insertPatient = db.prepare(`
    INSERT INTO patients (id, document_type, document_number, first_name, last_name, phone, email, birth_date, notes, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertPatient.run(patId1, 'DNI', '30000001', 'María', 'González', '555-2001', 'maria@test.com', '1985-03-15', '', 1);
  insertPatient.run(patId2, 'DNI', '40000002', 'José', 'Ramírez', '555-2002', 'jose@test.com', '1990-07-22', '', 1);

  return { profId1, profId2, servId1, servId2, patId1, patId2 };
}

module.exports = { createTestDb, SCHEMA, seedTestData };
