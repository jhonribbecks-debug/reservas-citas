const express = require('express');
const { errorHandler } = require('../../src/middlewares/errorHandler');
const patientRoutes = require('../../src/routes/patient.routes');
const professionalRoutes = require('../../src/routes/professional.routes');
const serviceRoutes = require('../../src/routes/service.routes');
const appointmentRoutes = require('../../src/routes/appointment.routes');
const dashboardRoutes = require('../../src/routes/dashboard.routes');

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.get('/api/v1/health', (req, res) => res.json({ ok: true }));
  app.use('/api/v1/patients', patientRoutes);
  app.use('/api/v1/professionals', professionalRoutes);
  app.use('/api/v1/services', serviceRoutes);
  app.use('/api/v1/appointments', appointmentRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use(errorHandler);
  return app;
}

module.exports = { createTestApp };
