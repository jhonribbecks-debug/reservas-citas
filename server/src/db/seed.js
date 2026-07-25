const { db } = require('./database.js');
const { v4: uuidv4 } = require('uuid');

function seed() {
  const countProfessionals = db.prepare('SELECT COUNT(*) AS c FROM professionals').get().c;
  const countServices = db.prepare('SELECT COUNT(*) AS c FROM services').get().c;
  const countSchedules = db.prepare('SELECT COUNT(*) AS c FROM schedules').get().c;
  const countPatients = db.prepare('SELECT COUNT(*) AS c FROM patients').get().c;

  if (countProfessionals > 0 || countServices > 0 || countSchedules > 0 || countPatients > 0) {
    return;
  }

  const professionals = [
    {
      id: uuidv4(),
      document_number: '12345678',
      first_name: 'Carlos',
      last_name: 'Méndez',
      specialty: 'Medicina General',
      phone: '555-1001',
      email: 'carlos.mendez@example.com',
      color: '#3788d8',
      active: 1,
    },
    {
      id: uuidv4(),
      document_number: '23456789',
      first_name: 'Ana',
      last_name: 'López',
      specialty: 'Pediatría',
      phone: '555-1002',
      email: 'ana.lopez@example.com',
      color: '#e67e22',
      active: 1,
    },
    {
      id: uuidv4(),
      document_number: '34567890',
      first_name: 'Luis',
      last_name: 'Fernández',
      specialty: 'Cardiología',
      phone: '555-1003',
      email: 'luis.fernandez@example.com',
      color: '#27ae60',
      active: 1,
    },
  ];

  const insertProfessional = db.prepare(`
    INSERT INTO professionals (id, document_number, first_name, last_name, specialty, phone, email, color, active)
    VALUES (@id, @document_number, @first_name, @last_name, @specialty, @phone, @email, @color, @active)
  `);

  const insertMany = db.transaction((rows, stmt) => {
    for (const row of rows) stmt.run(row);
  });

  insertMany(professionals, insertProfessional);

  const services = [
    { id: uuidv4(), name: 'Consulta general', duration_minutes: 30, price: 80, description: 'Consulta médica general' },
    { id: uuidv4(), name: 'Control', duration_minutes: 15, price: 40, description: 'Control rápido de salud' },
    { id: uuidv4(), name: 'Consulta pediátrica', duration_minutes: 30, price: 90, description: 'Consulta para niños' },
    { id: uuidv4(), name: 'Electrocardiograma', duration_minutes: 20, price: 120, description: 'Estudio de electrocardiograma' },
    { id: uuidv4(), name: 'Chequeo preventivo', duration_minutes: 45, price: 150, description: 'Chequeo médico completo' },
    { id: uuidv4(), name: 'Consulta de urgencia', duration_minutes: 30, price: 100, description: 'Atención de urgencia' },
  ];

  const insertService = db.prepare(`
    INSERT INTO services (id, name, duration_minutes, price, description, active)
    VALUES (@id, @name, @duration_minutes, @price, @description, 1)
  `);

  insertMany(services, insertService);

  const insertSchedule = db.prepare(`
    INSERT INTO schedules (id, professional_id, weekday, start_time, end_time)
    VALUES (@id, @professional_id, @weekday, @start_time, @end_time)
  `);

  const insertSchedules = db.transaction((rows) => {
    for (const row of rows) insertSchedule.run(row);
  });

  const scheduleRows = [];
  for (const prof of professionals) {
    for (let weekday = 1; weekday <= 6; weekday++) {
      scheduleRows.push({
        id: uuidv4(),
        professional_id: prof.id,
        weekday,
        start_time: '08:00',
        end_time: '13:00',
      });
      scheduleRows.push({
        id: uuidv4(),
        professional_id: prof.id,
        weekday,
        start_time: '15:00',
        end_time: '19:00',
      });
    }
  }

  insertSchedules(scheduleRows);

  const patients = [
    {
      id: uuidv4(),
      document_type: 'DNI',
      document_number: '45678901',
      first_name: 'María',
      last_name: 'González',
      phone: '555-2001',
      email: 'maria.gonzalez@example.com',
      birth_date: '1985-03-15',
      notes: '',
      active: 1,
    },
    {
      id: uuidv4(),
      document_type: 'DNI',
      document_number: '56789012',
      first_name: 'José',
      last_name: 'Ramírez',
      phone: '555-2002',
      email: 'jose.ramirez@example.com',
      birth_date: '1990-07-22',
      notes: '',
      active: 1,
    },
    {
      id: uuidv4(),
      document_type: 'DNI',
      document_number: '67890123',
      first_name: 'Laura',
      last_name: 'Torres',
      phone: '555-2003',
      email: 'laura.torres@example.com',
      birth_date: '1978-11-30',
      notes: '',
      active: 1,
    },
    {
      id: uuidv4(),
      document_type: 'DNI',
      document_number: '78901234',
      first_name: 'Pedro',
      last_name: 'Silva',
      phone: '555-2004',
      email: 'pedro.silva@example.com',
      birth_date: '2000-05-10',
      notes: '',
      active: 1,
    },
    {
      id: uuidv4(),
      document_type: 'DNI',
      document_number: '89012345',
      first_name: 'Sofía',
      last_name: 'Rojas',
      phone: '555-2005',
      email: 'sofia.rojas@example.com',
      birth_date: '1995-09-18',
      notes: '',
      active: 1,
    },
  ];

  const insertPatient = db.prepare(`
    INSERT INTO patients (id, document_type, document_number, first_name, last_name, phone, email, birth_date, notes, active)
    VALUES (@id, @document_type, @document_number, @first_name, @last_name, @phone, @email, @birth_date, @notes, @active)
  `);

  insertMany(patients, insertPatient);
}

seed();

module.exports = { seed };
