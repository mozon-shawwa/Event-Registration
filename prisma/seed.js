// prisma/seed.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: hashedPassword,
      name: 'Admin User',
      role: 'ADMIN'
    }
  });

  console.log('Admin created:', admin);

  const sampleEvents = [
    {
      title: 'Tech Conference 2026',
      description: 'Annual technology conference with industry leaders',
      date: new Date('2026-12-15T09:00:00Z'),
      location: 'Convention Center, New York',
      capacity: 500,
      category: 'Technology',
      price: 99.99
    },
    {
      title: 'Music Festival 2026',
      description: '3-day music festival featuring top artists',
      date: new Date('2026-11-20T14:00:00Z'),
      location: 'Central Park, Los Angeles',
      capacity: 1000,
      category: 'Music',
      price: 149.99
    },
    {
      title: 'Business Summit 2026',
      description: 'Networking and learning event for entrepreneurs',
      date: new Date('2026-10-10T10:00:00Z'),
      location: 'Business Center, Chicago',
      capacity: 300,
      category: 'Business',
      price: 79.99
    }
  ];

  for (const eventData of sampleEvents) {
    const existing = await prisma.event.findFirst({
      where: { title: eventData.title }
    });

    if (existing) {
      await prisma.event.update({
        where: { id: existing.id },
        data: eventData
      });
    } else {
      await prisma.event.create({ data: eventData });
    }
  }

  console.log('Sample events created');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });