// src/routes/event.routes.js
const router = require('express').Router();
const { getEvents, getEventById } = require('../controllers/event.controller');
const { optionalAuth } = require('../middlewares/auth');
const { validate, eventValidation } = require('../middlewares/validation');

router.get('/', getEvents);
router.get('/:id', optionalAuth, eventValidation.id, validate, getEventById);

module.exports = router;