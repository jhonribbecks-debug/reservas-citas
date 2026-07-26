const express = require('express');
const { validate } = require('../middlewares/validate.js');
const { getAll, getById, create, update, remove } = require('../controllers/patient.controller.js');

const router = express.Router();

const createSchema = {
  document_type: { required: true, type: 'string', enum: ['DNI', 'CE', 'PASAPORTE'] },
  document_number: { required: true, type: 'string' },
  first_name: { required: true, type: 'string' },
  last_name: { required: true, type: 'string' },
  phone: { type: 'string' },
  email: { type: 'string' },
  birth_date: { type: 'string' },
  notes: { type: 'string' },
  active: { type: 'number' },
};

const updateSchema = {
  document_type: { type: 'string', enum: ['DNI', 'CE', 'PASAPORTE'] },
  document_number: { type: 'string' },
  first_name: { type: 'string' },
  last_name: { type: 'string' },
  phone: { type: 'string' },
  email: { type: 'string' },
  birth_date: { type: 'string' },
  notes: { type: 'string' },
  active: { type: 'number' },
};

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', validate(createSchema), create);
router.put('/:id', validate(updateSchema), update);
router.delete('/:id', remove);

module.exports = router;
