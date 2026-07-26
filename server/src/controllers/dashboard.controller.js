const dashboardService = require('../services/dashboard.service.js');
const { sendResponse } = require('../utils/response.js');

function getStats(req, res, next) {
  try {
    const data = dashboardService.getStats();
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function getSummary(req, res, next) {
  try {
    const { from, to } = req.query;
    const data = dashboardService.getSummary({ from, to });
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function getToday(req, res, next) {
  try {
    const data = dashboardService.getToday();
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function getTopServices(req, res, next) {
  try {
    const { from, to, limit } = req.query;
    const data = dashboardService.getTopServices({ from, to, limit });
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function getTopPatients(req, res, next) {
  try {
    const { from, to, limit } = req.query;
    const data = dashboardService.getTopPatients({ from, to, limit });
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

function getByProfessional(req, res, next) {
  try {
    const { from, to } = req.query;
    const data = dashboardService.getByProfessional({ from, to });
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStats, getSummary, getToday, getTopServices, getTopPatients, getByProfessional,
};
