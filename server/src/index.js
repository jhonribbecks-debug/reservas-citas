const express = require('express');
const { errorHandler } = require('./middlewares/errorHandler');
const { seed } = require('./db/seed');
const patientRoutes = require('./routes/patient.routes');
const professionalRoutes = require('./routes/professional.routes');
const serviceRoutes = require('./routes/service.routes');
const appointmentRoutes = require('./routes/appointment.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const availabilityRoutes = require('./routes/availability.routes');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/v1/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/v1/patients', patientRoutes);
app.use('/api/v1/professionals', professionalRoutes);
app.use('/api/v1/services', serviceRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/availability', availabilityRoutes);

app.use(errorHandler);

try {
  seed();
} catch (err) {
  console.error('Error al ejecutar el seed:', err.message);
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});

module.exports = app;
