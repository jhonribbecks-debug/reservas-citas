const patientRepository = require('../repositories/patient.repository.js');

class PatientService {
  create(data) {
    if (!data.document_number || !data.first_name || !data.last_name) {
      const error = new Error('document_number, first_name y last_name son obligatorios');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      throw error;
    }

    const existing = patientRepository.findByDocumentNumber(data.document_number);
    if (existing) {
      const error = new Error('Ya existe un paciente con ese número de documento');
      error.statusCode = 409;
      error.code = 'CONFLICT';
      throw error;
    }

    return patientRepository.create(data);
  }

  update(id, data) {
    if (!patientRepository.exists(id)) {
      const error = new Error('Paciente no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    if (data.document_number) {
      const existing = patientRepository.findByDocumentNumber(data.document_number);
      if (existing && existing.id !== id) {
        const error = new Error('Ya existe un paciente con ese número de documento');
        error.statusCode = 409;
        error.code = 'CONFLICT';
        throw error;
      }
    }

    return patientRepository.update(id, data);
  }

  delete(id) {
    if (!patientRepository.exists(id)) {
      const error = new Error('Paciente no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      throw error;
    }

    if (patientRepository.hasAppointments(id)) {
      const error = new Error('No se puede eliminar el paciente porque tiene citas asociadas');
      error.statusCode = 409;
      error.code = 'CONFLICT';
      throw error;
    }

    patientRepository.delete(id);
    return { id };
  }

  getAll(filters, pagination) {
    return patientRepository.getAll(filters, pagination);
  }

  getById(id) {
    return patientRepository.getById(id);
  }
}

module.exports = new PatientService();
