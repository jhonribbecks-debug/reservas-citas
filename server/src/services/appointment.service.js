const appointmentRepository = require('../repositories/appointment.repository.js');
const patientRepository = require('../repositories/patient.repository.js');
const professionalRepository = require('../repositories/professional.repository.js');
const serviceRepository = require('../repositories/service.repository.js');
const scheduleRepository = require('../repositories/schedule.repository.js');

const VALID_TRANSITIONS = {
  programada: ['confirmada', 'cancelada'],
  confirmada: ['completada', 'cancelada', 'no_asistio'],
  completada: [],
  cancelada: [],
  no_asistio: [],
};

function calculateEndAt(startAt, durationMinutes) {
  const [datePart, timePart] = startAt.split(' ');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hours, minutes] = timePart.split(':').map(Number);
  const start = new Date(year, month - 1, day, hours, minutes);
  start.setMinutes(start.getMinutes() + durationMinutes);
  const endYear = start.getFullYear();
  const endMonth = String(start.getMonth() + 1).padStart(2, '0');
  const endDay = String(start.getDate()).padStart(2, '0');
  const endHours = String(start.getHours()).padStart(2, '0');
  const endMinutes = String(start.getMinutes()).padStart(2, '0');
  return `${endYear}-${endMonth}-${endDay} ${endHours}:${endMinutes}`;
}

function getWeekday(startAt) {
  const [datePart] = startAt.split(' ');
  const [year, month, day] = datePart.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getDay();
}

function isWithinSchedule(schedules, startTime) {
  const [hours, minutes] = startTime.split(':').map(Number);
  const timeInMinutes = hours * 60 + minutes;
  return schedules.some(schedule => {
    const [startH, startM] = schedule.start_time.split(':').map(Number);
    const [endH, endM] = schedule.end_time.split(':').map(Number);
    const startInMinutes = startH * 60 + startM;
    const endInMinutes = endH * 60 + endM;
    return timeInMinutes >= startInMinutes && timeInMinutes < endInMinutes;
  });
}

function validateReferences(patientId, professionalId, serviceId) {
  if (!patientRepository.exists(patientId)) {
    const error = new Error('El paciente especificado no existe');
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }
  if (!professionalRepository.exists(professionalId)) {
    const error = new Error('El profesional especificado no existe');
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }
  const service = serviceRepository.getById(serviceId);
  if (!service) {
    const error = new Error('El servicio especificado no existe');
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }
  return service;
}

const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function formatSchedule(schedules) {
  const byWeekday = {};
  for (const s of schedules) {
    if (!byWeekday[s.weekday]) byWeekday[s.weekday] = [];
    byWeekday[s.weekday].push(s);
  }
  const parts = Object.keys(byWeekday).sort().map(w => {
    const days = byWeekday[w].map(s => `${s.start_time}-${s.end_time}`).join(', ');
    return `${DAY_NAMES[parseInt(w)]} ${days}`;
  });
  return parts.join('; ') || 'Sin horario configurado';
}

function validateScheduleAndConflict(professionalId, startAt, endAt, excludeId = null) {
  let professionalName = 'Profesional';
  try {
    const professional = professionalRepository.getById(professionalId);
    if (professional) professionalName = `${professional.first_name} ${professional.last_name}`;
  } catch { /* fallback */ }
  const weekday = getWeekday(startAt);
  const schedules = scheduleRepository.getAllByProfessional(professionalId);
  const daySchedules = schedules.filter(s => s.weekday === weekday);

  if (daySchedules.length === 0 || !isWithinSchedule(daySchedules, startAt.split(' ')[1])) {
    const scheduleStr = formatSchedule(schedules);
    const error = new Error(`La cita está fuera del horario. ${professionalName} atiende ${scheduleStr}`);
    error.statusCode = 400;
    error.code = 'OUTSIDE_SCHEDULE';
    throw error;
  }

  if (appointmentRepository.hasConflict(professionalId, startAt, endAt, excludeId)) {
    const error = new Error('El intervalo se solapa con otra cita activa del profesional');
    error.statusCode = 409;
    error.code = 'SCHEDULE_CONFLICT';
    throw error;
  }
}

class AppointmentService {
  create(data) {
    const { patient_id, professional_id, service_id, start_at, notes } = data;

    if (!patient_id || !professional_id || !service_id || !start_at) {
      const error = new Error('patient_id, professional_id, service_id y start_at son obligatorios');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    const service = validateReferences(patient_id, professional_id, service_id);
    const end_at = calculateEndAt(start_at, service.duration_minutes);
    validateScheduleAndConflict(professional_id, start_at, end_at);

    return appointmentRepository.create({
      patient_id, professional_id, service_id, start_at, end_at, notes,
    });
  }

  update(id, data) {
    if (!appointmentRepository.exists(id)) {
      const error = new Error('Cita no encontrada');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    const existing = appointmentRepository.getById(id);
    if (existing.status === 'completada' || existing.status === 'cancelada' || existing.status === 'no_asistio') {
      const error = new Error('No se puede reprogramar una cita en estado final');
      error.statusCode = 409;
      error.code = 'INVALID_TRANSITION';
      throw error;
    }

    const patientId = data.patient_id || existing.patient_id;
    const professionalId = data.professional_id || existing.professional_id;
    const serviceId = data.service_id || existing.service_id;
    const service = validateReferences(patientId, professionalId, serviceId);

    let startAt = data.start_at || existing.start_at;
    let endAt = existing.end_at;

    if (data.start_at || data.service_id) {
      endAt = calculateEndAt(startAt, service.duration_minutes);
    }

    validateScheduleAndConflict(professionalId, startAt, endAt, id);

    return appointmentRepository.update(id, {
      patient_id: patientId,
      professional_id: professionalId,
      service_id: serviceId,
      start_at: startAt,
      end_at: endAt,
      notes: data.notes !== undefined ? data.notes : existing.notes,
    });
  }

  delete(id) {
    if (!appointmentRepository.exists(id)) {
      const error = new Error('Cita no encontrada');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    appointmentRepository.delete(id);
    return { id };
  }

  changeStatus(id, newStatus) {
    if (!appointmentRepository.exists(id)) {
      const error = new Error('Cita no encontrada');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    const appointment = appointmentRepository.getById(id);
    const currentStatus = appointment.status;

    if (currentStatus === 'completada' || currentStatus === 'cancelada' || currentStatus === 'no_asistio') {
      const error = new Error('No se puede cambiar el estado de una cita finalizada');
      error.statusCode = 409;
      error.code = 'INVALID_TRANSITION';
      throw error;
    }

    const allowed = VALID_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      const error = new Error(`Transición no válida: ${currentStatus} → ${newStatus}`);
      error.statusCode = 400;
      error.code = 'INVALID_TRANSITION';
      throw error;
    }

    appointmentRepository.update(id, { status: newStatus });
    return appointmentRepository.getById(id);
  }

  getAll(filters, pagination) {
    return appointmentRepository.getAll(filters, pagination);
  }

  getById(id) {
    return appointmentRepository.getById(id);
  }
}

module.exports = new AppointmentService();
