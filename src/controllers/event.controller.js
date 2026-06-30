// src/controllers/event.controller.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

exports.getEvents = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search, 
      category, 
      location,
      dateFrom,
      dateTo,
      minPrice,
      maxPrice,
      upcoming = true
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const where = {
      isActive: true
    };

    if (upcoming !== 'false') {
      where.date = { gte: new Date() };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (category) {
      where.category = { contains: category, mode: 'insensitive' };
    }

    if (location) {
      where.location = { contains: location, mode: 'insensitive' };
    }

    if (dateFrom) {
      where.date = { ...where.date, gte: new Date(dateFrom) };
    }

    if (dateTo) {
      where.date = { ...where.date, lte: new Date(dateTo) };
    }

    if (minPrice) {
      where.price = { ...where.price, gte: parseFloat(minPrice) };
    }

    if (maxPrice) {
      where.price = { ...where.price, lte: parseFloat(maxPrice) };
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        skip,
        take,
        orderBy: { date: 'asc' },
        include: {
          _count: {
            select: { 
              registrations: {
                where: { status: 'CONFIRMED' }
              }
            }
          }
        }
      }),
      prisma.event.count({ where })
    ]);

    const eventsWithAvailability = events.map(event => ({
      ...event,
      availableSpots: event.capacity - event._count.registrations,
      registrations: undefined,
      _count: undefined
    }));

    res.json({
      data: eventsWithAvailability,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        registrations: {
          where: { status: 'CONFIRMED' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        }
      }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const confirmedRegistrations = event.registrations.filter(r => r.status === 'CONFIRMED');
    
    res.json({
      ...event,
      registeredCount: confirmedRegistrations.length,
      availableSpots: event.capacity - confirmedRegistrations.length,
      registrations: req.user?.role === 'ADMIN' ? event.registrations : undefined
    });
  } catch (error) {
    next(error);
  }
};