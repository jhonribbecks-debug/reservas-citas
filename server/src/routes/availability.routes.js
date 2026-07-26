const express = require('express');
const { getSlots } = require('../controllers/availability.controller.js');

const router = express.Router();

router.get('/', getSlots);

module.exports = router;
