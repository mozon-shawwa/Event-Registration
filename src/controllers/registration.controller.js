// src/controllers/registration.controller.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

exports.registerForEvent = async (req, res, next) => {
  try {
    const { eventId } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });

      if (!event) {
        const err = new Error('Event not found');
        err.status = 404;
        throw err;
      }

      if (!event.isActive) {
        const err = new Error('Event is not active');
        err.status = 400;
        throw err;
      }

      if (new Date(event.date) < new Date()) {
        const err = new Error('Event has already passed');
        err.status = 400;
        throw err;
      }

      const confirmedCount = await tx.registration.count({
        where: { eventId, status: 'CONFIRMED' }
      });

      const existingRegistration = await tx.registration.findUnique({
        where: {
          userId_eventId: {
            userId: req.user.id,
            eventId
          }
        }
      });

      if (existingRegistration) {
        if (existingRegistration.status === 'CANCELLED') {
          if (confirmedCount >= event.capacity) {
            const err = new Error('Event is fully booked');
            err.status = 400;
            throw err;
          }
          return tx.registration.update({
            where: { id: existingRegistration.id },
            data: { status: 'CONFIRMED' },
            include: {
              event: true,
              user: { select: { id: true, name: true, email: true } }
            }
          });
        }
        const err = new Error('Already registered for this event');
        err.status = 409;
        throw err;
      }

      if (confirmedCount >= event.capacity) {
        const err = new Error('Event is fully booked');
        err.status = 400;
        throw err;
      }

      return tx.registration.create({
        data: {
          userId: req.user.id,
          eventId,
          status: 'CONFIRMED'
        },
        include: {
          event: true,
          user: { select: { id: true, name: true, email: true } }
        }
      });
    }, { isolationLevel: 'Serializable' });

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

exports.cancelRegistration = async (req, res, next) => {
  try {
    const { id } = req.params;

    const registration = await prisma.registration.findUnique({
      where: { id },
      include: { event: true }
    });

    if (!registration) {
      return res.status(404).json({ error: 'Registration not found' });
    }

    if (registration.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not authorized to cancel this registration' });
    }

    if (registration.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Registration already cancelled' });
    }

    if (new Date(registration.event.date) < new Date()) {
      return res.status(400).json({ error: 'Cannot cancel past event registration' });
    }

    const updated = await prisma.registration.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: {
        event: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    res.json(updated);
  } catch (error) {
    next(error);
  }
};

exports.getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await prisma.registration.findMany({
      where: { 
        userId: req.user.id,
        status: 'CONFIRMED'
      },
      include: {
        event: true
      },
      orderBy: { 
        event: { date: 'asc' }
      }
    });

    res.json(registrations);
  } catch (error) {
    next(error);
  }
};

exports.getRegistrationHistory = async (req, res, next) => {
  try {
    const registrations = await prisma.registration.findMany({
      where: { userId: req.user.id },
      include: {
        event: true
      },
      orderBy: { registeredAt: 'desc' }
    });

    res.json(registrations);
  } catch (error) {
    next(error);
  }
};