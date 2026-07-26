const express = require('express');
const { validate } = require('../middlewares/validate.js');
const { getAll, getById, create, update, remove } = require('../controllers/service.controller.js');

const router = express.Router();

const createSchema = {
  name: { required: true, type: 'string' },
  duration_minutes: { required: true, type: 'number' },
  price: { required: true, type: 'number' },
  description: { type: 'string' },
  active: { type: 'number' },
};

const updateSchema = {
  name: { type: 'string' },
  duration_minutes: { type: 'number' },
  price: { type: 'number' },
  description: { type: 'string' },
  active: { type: 'number' },
};

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', validate(createSchema), create);
router.put('/:id', validate(updateSchema), update);
router.delete('/:id', remove);

module.exports = router;
