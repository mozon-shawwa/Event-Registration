// src/controllers/admin.controller.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

exports.createEvent = async (req, res, next) => {
  try {
    const { title, description, date, location, capacity, category, price } = req.body;

    const event = await prisma.event.create({
      data: {
        title,
        description,
        date: new Date(date),
        location,
        capacity: parseInt(capacity),
        category,
        price: price ? parseFloat(price) : 0
      }
    });

    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, date, location, capacity, category, price, isActive } = req.body;

    const existingEvent = await prisma.event.findUnique({ where: { id } });

    if (!existingEvent) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const event = await prisma.event.update({
      where: { id },
      data: {
        title,
        description,
        date: date ? new Date(date) : undefined,
        location,
        capacity: capacity ? parseInt(capacity) : undefined,
        category,
        price: price ? parseFloat(price) : undefined,
        isActive
      }
    });

    res.json(event);
  } catch (error) {
    next(error);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingEvent = await prisma.event.findUnique({ 
      where: { id },
      include: {
        registrations: true
      }
    });

    if (!existingEvent) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (existingEvent.registrations.length > 0) {
      await prisma.registration.deleteMany({
        where: { eventId: id }
      });
    }

    await prisma.event.delete({ where: { id } });

    res.status(200).json({ message: 'Event deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getEventRegistrations = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        registrations: {
          where: { status: 'CONFIRMED' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                createdAt: true
              }
            }
          },
          orderBy: { registeredAt: 'asc' }
        }
      }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json({
      event: {
        id: event.id,
        title: event.title,
        date: event.date,
        location: event.location,
        capacity: event.capacity
      },
      registrations: event.registrations,
      totalRegistrations: event.registrations.length
    });
  } catch (error) {
    next(error);
  }
};

exports.getAdminDashboard = async (req, res, next) => {
  try {
    const [totalEvents, totalUsers, totalRegistrations, upcomingEvents] = await Promise.all([
      prisma.event.count(),
      prisma.user.count(),
      prisma.registration.count({ where: { status: 'CONFIRMED' } }),
      prisma.event.count({
        where: {
          date: { gte: new Date() },
          isActive: true
        }
      })
    ]);

    const recentRegistrations = await prisma.registration.findMany({
      take: 10,
      orderBy: { registeredAt: 'desc' },
      include: {
        user: {
          select: { name: true, email: true }
        },
        event: {
          select: { title: true, date: true }
        }
      }
    });

    const eventsByCategory = await prisma.event.groupBy({
      by: ['category'],
      _count: true
    });

    res.json({
      stats: {
        totalEvents,
        totalUsers,
        totalRegistrations,
        upcomingEvents
      },
      recentRegistrations,
      eventsByCategory
    });
  } catch (error) {
    next(error);
  }
};