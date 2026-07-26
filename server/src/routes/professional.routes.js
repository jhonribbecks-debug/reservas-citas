const express = require('express');
const { validate } = require('../middlewares/validate.js');
const {
  getAll, getById, create, update, remove,
  getAllSchedules, createSchedule, deleteSchedule,
} = require('../controllers/professional.controller.js');

const router = express.Router();

const createSchema = {
  document_number: { required: true, type: 'string' },
  first_name: { required: true, type: 'string' },
  last_name: { required: true, type: 'string' },
  specialty: { required: true, type: 'string' },
  phone: { type: 'string' },
  email: { type: 'string' },
  color: { type: 'string' },
  active: { type: 'number' },
};

const updateSchema = {
  document_number: { type: 'string' },
  first_name: { type: 'string' },
  last_name: { type: 'string' },
  specialty: { type: 'string' },
  phone: { type: 'string' },
  email: { type: 'string' },
  color: { type: 'string' },
  active: { type: 'number' },
};

const scheduleSchema = {
  weekday: { required: true, type: 'number' },
  start_time: { required: true, type: 'string' },
  end_time: { required: true, type: 'string' },
};

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', validate(createSchema), create);
router.put('/:id', validate(updateSchema), update);
router.delete('/:id', remove);

router.get('/:id/schedules', getAllSchedules);
router.post('/:id/schedules', validate(scheduleSchema), createSchedule);
router.delete('/schedules/:id', deleteSchedule);

module.exports = router;
