const professionalRepository = require('../repositories/professional.repository.js');

class ProfessionalService {
  create(data) {
    if (!data.document_number || !data.first_name || !data.last_name || !data.specialty) {
      const error = new Error('document_number, first_name, last_name y specialty son obligatorios');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    const existing = professionalRepository.findByDocumentNumber(data.document_number);
    if (existing) {
      const error = new Error('Ya existe un profesional con ese número de documento');
      error.statusCode = 409;
      error.code = 'CONFLICT';
      throw error;
    }

    return professionalRepository.create(data);
  }

  update(id, data) {
    if (!professionalRepository.exists(id)) {
      const error = new Error('Profesional no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    if (data.document_number) {
      const existing = professionalRepository.findByDocumentNumber(data.document_number);
      if (existing && existing.id !== id) {
        const error = new Error('Ya existe un profesional con ese número de documento');
        error.statusCode = 409;
        error.code = 'CONFLICT';
        throw error;
      }
    }

    return professionalRepository.update(id, data);
  }

  delete(id) {
    if (!professionalRepository.exists(id)) {
      const error = new Error('Profesional no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    if (professionalRepository.hasAppointments(id)) {
      const error = new Error('No se puede eliminar el profesional porque tiene citas asociadas');
      error.statusCode = 409;
      error.code = 'CONFLICT';
      throw error;
    }

    if (professionalRepository.hasSchedules(id)) {
      const error = new Error('No se puede eliminar el profesional porque tiene franjas horarias asociadas. Elimine las franjas primero');
      error.statusCode = 409;
      error.code = 'CONFLICT';
      throw error;
    }

    professionalRepository.delete(id);
    return { id };
  }

  getAll(filters, pagination) {
    return professionalRepository.getAll(filters, pagination);
  }

  getById(id) {
    return professionalRepository.getById(id);
  }
}

module.exports = new ProfessionalService();
