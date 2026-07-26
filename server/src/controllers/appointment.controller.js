const appointmentService = require('../services/appointment.service.js');
const { sendResponse } = require('../utils/response.js');

function getAll(req, res, next) {
  try {
    const { from, to, patientId, professionalId, serviceId, status, q, page, limit } = req.query;
    const filters = { from, to, patientId, professionalId, serviceId, status, q };
    const pagination = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    };
    const data = appointmentService.getAll(filters, pagination);
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function getById(req, res, next) {
  try {
    const { id } = req.params;
    const data = appointmentService.getById(id);
    if (!data) {
      const error = new Error('Cita no encontrada');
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
    const data = appointmentService.create(req.body);
    sendResponse(res, { data, statusCode: 201 });
  } catch (err) {
    next(err);
  }
}

function update(req, res, next) {
  try {
    const { id } = req.params;
    const data = appointmentService.update(id, req.body);
    if (!data) {
      const error = new Error('Cita no encontrada');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      return next(error);
    }
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function changeStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!status) {
      const error = new Error('El campo status es obligatorio');
      error.statusCode = 400;
      error.code = 'VALIDATION_ERROR';
      return next(error);
    }
    const data = appointmentService.changeStatus(id, status);
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function remove(req, res, next) {
  try {
    const { id } = req.params;
    const data = appointmentService.delete(id);
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getById, create, update, changeStatus, remove };
