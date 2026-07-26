const scheduleRepository = require('../repositories/schedule.repository.js');
const professionalRepository = require('../repositories/professional.repository.js');

class ScheduleService {
  create(professionalId, data) {
    if (!professionalRepository.exists(professionalId)) {
      const error = new Error('Profesional no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    const { weekday, start_time, end_time } = data;

    if (weekday === undefined || !start_time || !end_time) {
      const error = new Error('weekday, start_time y end_time son obligatorios');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    if (weekday < 0 || weekday > 6) {
      const error = new Error('weekday debe estar entre 0 y 6');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    if (start_time >= end_time) {
      const error = new Error('La hora de inicio debe ser anterior a la hora de fin');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    const overlapping = scheduleRepository.findOverlapping(professionalId, weekday, start_time, end_time);
    if (overlapping.length > 0) {
      const error = new Error('La franja horaria se solapa con otra existente para este profesional y día');
      error.statusCode = 409;
      error.code = 'SCHEDULE_CONFLICT';
      throw error;
    }

    return scheduleRepository.create({
      professional_id: professionalId,
      weekday,
      start_time,
      end_time,
    });
  }

  delete(id) {
    if (!scheduleRepository.exists(id)) {
      const error = new Error('Franja horaria no encontrada');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    scheduleRepository.delete(id);
    return { id };
  }

  getAllByProfessional(professionalId) {
    return scheduleRepository.getAllByProfessional(professionalId);
  }
}

module.exports = new ScheduleService();
