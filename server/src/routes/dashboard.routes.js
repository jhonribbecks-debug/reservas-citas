const express = require('express');
const {
  getStats, getSummary, getToday, getTopServices, getTopPatients, getByProfessional,
} = require('../controllers/dashboard.controller.js');

const router = express.Router();

router.get('/stats', getStats);
router.get('/summary', getSummary);
router.get('/today', getToday);
router.get('/top-services', getTopServices);
router.get('/top-patients', getTopPatients);
router.get('/by-professional', getByProfessional);

module.exports = router;
