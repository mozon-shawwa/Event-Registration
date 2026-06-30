// src/routes/registration.routes.js
const router = require('express').Router();
const { 
  registerForEvent, 
  cancelRegistration, 
  getMyRegistrations,
  getRegistrationHistory
} = require('../controllers/registration.controller');
const { auth } = require('../middlewares/auth');
const { validate, registrationValidation } = require('../middlewares/validation');

router.get('/my', auth, getMyRegistrations);
router.get('/history', auth, getRegistrationHistory);

router.post('/register', auth, registrationValidation.register, validate, registerForEvent);
router.delete('/:id', auth, registrationValidation.id, validate, cancelRegistration);

module.exports = router;