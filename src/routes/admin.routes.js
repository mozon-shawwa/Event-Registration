// src/routes/admin.routes.js
const router = require('express').Router();
const { 
  createEvent, 
  updateEvent, 
  deleteEvent, 
  getEventRegistrations,
  getAdminDashboard
} = require('../controllers/admin.controller');
const { auth, authorize } = require('../middlewares/auth');
const { validate, eventValidation } = require('../middlewares/validation');

router.use(auth, authorize('ADMIN'));

router.get('/dashboard', getAdminDashboard);

router.post('/events', eventValidation.create, validate, createEvent);
router.put('/events/:id', eventValidation.id, eventValidation.update, validate, updateEvent);
router.delete('/events/:id', eventValidation.id, validate, deleteEvent);

router.get('/events/:eventId/registrations', eventValidation.eventIdParam, validate, getEventRegistrations);

module.exports = router;