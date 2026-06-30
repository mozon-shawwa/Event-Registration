// src/middlewares/validation.js
const { body, param, query, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

const authValidation = {
  register: [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('name').notEmpty().trim()
  ],
  login: [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
  ]
};

const eventValidation = {
  create: [
    body('title').notEmpty().trim(),
    body('description').notEmpty().trim(),
    body('date').isISO8601().toDate(),
    body('location').notEmpty().trim(),
    body('capacity').isInt({ min: 1 }),
    body('category').notEmpty().trim(),
    body('price').optional().isFloat({ min: 0 })
  ],
  update: [
    body('title').optional().trim(),
    body('description').optional().trim(),
    body('date').optional().isISO8601().toDate(),
    body('location').optional().trim(),
    body('capacity').optional().isInt({ min: 1 }),
    body('category').optional().trim(),
    body('price').optional().isFloat({ min: 0 }),
    body('isActive').optional().isBoolean()
  ],
  id: [
    param('id').isUUID()
  ],
  eventIdParam: [
    param('eventId').isUUID()
  ]
};

const registrationValidation = {
  register: [
    body('eventId').isUUID()
  ],
  id: [
    param('id').isUUID()
  ]
};

module.exports = { validate, authValidation, eventValidation, registrationValidation };
