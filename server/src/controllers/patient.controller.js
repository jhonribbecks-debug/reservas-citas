const patientService = require('../services/patient.service.js');
const { sendResponse } = require('../utils/response.js');

function getAll(req, res, next) {
  try {
    const { q, active, page, limit } = req.query;
    const filters = { q, active };
    const pagination = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    };
    const data = patientService.getAll(filters, pagination);
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function getById(req, res, next) {
  try {
    const { id } = req.params;
    const data = patientService.getById(id);
    if (!data) {
      const error = new Error('Paciente no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      return next(error);
    }
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function create(req, res, next) {
  try {
    const data = patientService.create(req.body);
    sendResponse(res, { data, statusCode: 201 });
  } catch (err) {
    next(err);
  }
}

function update(req, res, next) {
  try {
    const { id } = req.params;
    const data = patientService.update(id, req.body);
    if (!data) {
      const error = new Error('Paciente no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      return next(error);
    }
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function remove(req, res, next) {
  try {
    const { id } = req.params;
    const data = patientService.delete(id);
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getById, create, update, remove };
