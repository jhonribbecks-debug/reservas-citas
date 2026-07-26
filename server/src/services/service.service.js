const serviceRepository = require('../repositories/service.repository.js');

class ServiceService {
  create(data) {
    if (!data.name || data.duration_minutes === undefined || data.price === undefined) {
      const error = new Error('name, duration_minutes y price son obligatorios');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    if (typeof data.duration_minutes !== 'number' || data.duration_minutes <= 0) {
      const error = new Error('duration_minutes debe ser un número mayor a 0');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    if (typeof data.price !== 'number' || data.price < 0) {
      const error = new Error('price debe ser un número no negativo');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    const existing = serviceRepository.findByName(data.name);
    if (existing) {
      const error = new Error('Ya existe un servicio con ese nombre');
      error.statusCode = 409;
      error.code = 'CONFLICT';
      throw error;
    }

    return serviceRepository.create(data);
  }

  update(id, data) {
    if (!serviceRepository.exists(id)) {
      const error = new Error('Servicio no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    if (data.duration_minutes !== undefined) {
      if (typeof data.duration_minutes !== 'number' || data.duration_minutes <= 0) {
        const error = new Error('duration_minutes debe ser un número mayor a 0');
        error.statusCode = 400;
        error.code = 'VALIDATION_ERROR';
        throw error;
      }
    }

    if (data.price !== undefined) {
      if (typeof data.price !== 'number' || data.price < 0) {
        const error = new Error('price debe ser un número no negativo');
        error.statusCode = 400;
        error.code = 'VALIDATION_ERROR';
        throw error;
      }
    }

    if (data.name) {
      const existing = serviceRepository.findByName(data.name);
      if (existing && existing.id !== id) {
        const error = new Error('Ya existe un servicio con ese nombre');
        error.statusCode = 409;
        error.code = 'CONFLICT';
        throw error;
      }
    }

    return serviceRepository.update(id, data);
  }

  delete(id) {
    if (!serviceRepository.exists(id)) {
      const error = new Error('Servicio no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    if (serviceRepository.hasAppointments(id)) {
      const error = new Error('No se puede eliminar el servicio porque tiene citas asociadas');
      error.statusCode = 409;
      error.code = 'CONFLICT';
      throw error;
    }

    serviceRepository.delete(id);
    return { id };
  }

  getAll(filters, pagination) {
    return serviceRepository.getAll(filters, pagination);
  }

  getById(id) {
    return serviceRepository.getById(id);
  }
}

module.exports = new ServiceService();
