const express = require('express');
const { validate } = require('../middlewares/validate.js');
const { getAll, getById, create, update, changeStatus, remove } = require('../controllers/appointment.controller.js');

const router = express.Router();

const createSchema = {
  patient_id: { required: true, type: 'string' },
  professional_id: { required: true, type: 'string' },
  service_id: { required: true, type: 'string' },
  start_at: { required: true, type: 'string' },
  notes: { type: 'string' },
};

const updateSchema = {
  patient_id: { type: 'string' },
  professional_id: { type: 'string' },
  service_id: { type: 'string' },
  start_at: { type: 'string' },
  notes: { type: 'string' },
};

const statusSchema = {
  status: { required: true, type: 'string' },
};

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', validate(createSchema), create);
router.put('/:id', validate(updateSchema), update);
router.patch('/:id/status', validate(statusSchema), changeStatus);
router.delete('/:id', remove);

module.exports = router;
