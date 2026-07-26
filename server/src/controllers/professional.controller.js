const professionalService = require('../services/professional.service.js');
const scheduleService = require('../services/schedule.service.js');
const { sendResponse } = require('../utils/response.js');

function getAll(req, res, next) {
  try {
    const { q, specialty, active, page, limit } = req.query;
    const filters = { q, specialty, active };
    const pagination = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    };
    const data = professionalService.getAll(filters, pagination);
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function getById(req, res, next) {
  try {
    const { id } = req.params;
    const professional = professionalService.getById(id);
    if (!professional) {
      const error = new Error('Profesional no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      return next(error);
    }
    const schedules = scheduleService.getAllByProfessional(id);
    const data = { ...professional, schedules };
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function create(req, res, next) {
  try {
    const data = professionalService.create(req.body);
    sendResponse(res, { data, statusCode: 201 });
  } catch (err) {
    next(err);
  }
}

function update(req, res, next) {
  try {
    const { id } = req.params;
    const data = professionalService.update(id, req.body);
    if (!data) {
      const error = new Error('Profesional no encontrado');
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
    const data = professionalService.delete(id);
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function getAllSchedules(req, res, next) {
  try {
    const { id } = req.params;
    if (!professionalService.getById(id)) {
      const error = new Error('Profesional no encontrado');
      error.statusCode = 404;
      error.code = 'NOT_FOUND';
      return next(error);
    }
    const data = scheduleService.getAllByProfessional(id);
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function createSchedule(req, res, next) {
  try {
    const { id } = req.params;
    const data = scheduleService.create(id, req.body);
    sendResponse(res, { data, statusCode: 201 });
  } catch (err) {
    next(err);
  }
}

function deleteSchedule(req, res, next) {
  try {
    const { id } = req.params;
    const data = scheduleService.delete(id);
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAll, getById, create, update, remove,
  getAllSchedules, createSchedule, deleteSchedule,
};
