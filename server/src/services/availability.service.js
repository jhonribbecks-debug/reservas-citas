const scheduleRepository = require('../repositories/schedule.repository.js');
const serviceRepository = require('../repositories/service.repository.js');
const appointmentRepository = require('../repositories/appointment.repository.js');

function getWeekday(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).getDay();
}

function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(m) {
  const h = String(Math.floor(m / 60)).padStart(2, '0');
  const min = String(m % 60).padStart(2, '0');
  return `${h}:${min}`;
}

class AvailabilityService {
  getSlots({ professionalId, date, serviceId }) {
    if (!professionalId || !date || !serviceId) {
      const error = new Error('professionalId, date y serviceId son obligatorios');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    const service = serviceRepository.getById(serviceId);
    if (!service) {
      const error = new Error('El servicio no existe');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    const weekday = getWeekday(date);
    const schedules = scheduleRepository.getAllByProfessional(professionalId);
    const daySchedules = schedules.filter(s => s.weekday === weekday);
    if (daySchedules.length === 0) return { date, slots: [] };

    const appointments = appointmentRepository.getActiveByProfessionalAndDate(professionalId, date);
    const duration = service.duration_minutes;

    const bookedMinutes = appointments.map(a => ({
      start: timeToMinutes(a.start_at.split(' ')[1]),
      end: timeToMinutes(a.end_at.split(' ')[1]),
    }));

    function overlaps(s, e) {
      return bookedMinutes.some(b => s < b.end && e > b.start);
    }

    const slots = [];
    for (const sched of daySchedules) {
      const start = timeToMinutes(sched.start_time);
      const end = timeToMinutes(sched.end_time);
      for (let t = start; t + duration <= end; t += 15) {
        if (!overlaps(t, t + duration)) {
          slots.push(minutesToTime(t));
        }
      }
    }

    return { date, slots };
  }
}

module.exports = new AvailabilityService();
