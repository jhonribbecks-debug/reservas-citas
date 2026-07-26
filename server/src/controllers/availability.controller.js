const availabilityService = require('../services/availability.service.js');
const { sendResponse } = require('../utils/response.js');

function getSlots(req, res, next) {
  try {
    const { professionalId, date, serviceId } = req.query;
    const data = availabilityService.getSlots({ professionalId, date, serviceId });
    sendResponse(res, { data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSlots };
