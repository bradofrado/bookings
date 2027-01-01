import { db } from './index';
import {
  bookingServices,
  bookingLocations,
  bookingAvailability,
  bookingAvailabilityExceptions,
} from './schema';

async function seed() {
  console.log('Starting database seed...');

  try {
    // Seed Services
    console.log('Seeding services...');
    await db.insert(bookingServices).values([
      {
        value: 'brand-shoot',
        label: 'Brand Shoot',
        description: '1 hour professional brand photography session',
        price: 15000, // $150 in cents
        duration: 60,
        page: 'portraits',
        requiresGallery: 'portraits.brand',
        displayOrder: 1,
      },
      {
        value: 'extended-family',
        label: 'Extended Family (12-30+ people)',
        description: '1 hour 15 minute family photography session',
        price: 20000, // $200 in cents
        duration: 75,
        page: 'families',
        displayOrder: 2,
      },
      {
        value: 'medium-family',
        label: 'Medium Family (4-12 people)',
        description: '1 hour family photography session',
        price: 15000, // $150 in cents
        duration: 60,
        page: 'families',
        displayOrder: 3,
      },
      {
        value: 'small-family',
        label: 'Small Family (3 people)',
        description: '40 minute family photography session',
        price: 10000, // $100 in cents
        duration: 40,
        page: 'families',
        displayOrder: 4,
      },
      {
        value: 'couple',
        label: 'Couple',
        description: '40 minute couples photography session',
        price: 10000, // $100 in cents
        duration: 40,
        page: 'couples',
        displayOrder: 5,
      },
      {
        value: 'individual',
        label: 'Individual',
        description: '40 minute individual photography session',
        price: 10000, // $100 in cents
        duration: 40,
        page: 'portraits',
        displayOrder: 6,
      },
    ]);
    console.log('✓ Services seeded');

    // Seed Locations
    console.log('Seeding locations...');
    await db.insert(bookingLocations).values([
      {
        value: 'tibble-fork',
        name: 'Tibble Fork Reservoir',
        imageUrl: '/images/locations/Ellis-4295.jpeg',
        address: 'N American Fork Canyon Rd, Provo, UT 84604',
        displayOrder: 1,
      },
      {
        value: 'white-space-studio',
        name: 'White Space Studio Sandy (Extra $150)',
        imageUrl: '/images/locations/Larrabee 00047.jpeg',
        address: '115 Main St, Sandy, UT 84070',
        displayOrder: 2,
      },
      {
        value: 'utah-county-temple',
        name: 'Utah County Temple',
        imageUrl: '/images/locations/orem-temple.jpeg',
        address: 'Utah County, UT',
        displayOrder: 3,
      },
      {
        value: 'mount-timpanogos-temple',
        name: 'Mount Timpanogos Utah Temple',
        imageUrl: '/images/locations/timp-temple.jpeg',
        address: 'American Fork, UT',
        displayOrder: 4,
      },
      {
        value: 'provo-city-center-temple',
        name: 'Provo City Center Temple',
        imageUrl: '/images/locations/provo-temple.jpeg',
        address: 'Provo, UT',
        displayOrder: 5,
      },
      {
        value: 'payson-temple',
        name: 'Payson Utah Temple',
        imageUrl: '/images/locations/provo-temple.jpeg',
        address: 'Payson, UT',
        displayOrder: 6,
      },
      {
        value: 'saratoga-springs-temple',
        name: 'Saratoga Springs Temple',
        imageUrl: '/images/locations/timp-temple.jpeg',
        address: 'Saratoga Springs, UT',
        displayOrder: 7,
      },
      {
        value: 'orem-temple',
        name: 'Orem Utah Temple',
        imageUrl: '/images/locations/orem-temple.jpeg',
        address: 'Orem, UT',
        displayOrder: 8,
      },
    ]);
    console.log('✓ Locations seeded');

    // Seed Availability (Monday-Saturday, 2 slots per day)
    console.log('Seeding availability...');
    const availabilityData = [];

    // Monday (1) through Saturday (6)
    for (let day = 1; day <= 6; day++) {
      // Morning slot: 7:00 AM - 8:00 AM
      availabilityData.push({
        dayOfWeek: day,
        startTime: '07:00:00',
        endTime: '08:00:00',
      });

      // Evening slot: 5:00 PM - 6:00 PM
      availabilityData.push({
        dayOfWeek: day,
        startTime: '17:00:00',
        endTime: '18:00:00',
      });
    }

    await db.insert(bookingAvailability).values(availabilityData);
    console.log('✓ Availability seeded');

    // Seed Availability Exceptions (February 2026)
    console.log('Seeding availability exceptions...');
    const exceptions = [];

    // No evening slot (5-6 PM) on: Feb 11, 12, 13, 16, 18, 20, 26, 28
    const noEveningDates = [11, 12, 13, 16, 18, 20, 26, 28];
    for (const day of noEveningDates) {
      exceptions.push({
        date: `2026-02-${day.toString().padStart(2, '0')}`,
        type: 'blackout',
        allDay: false,
        startTime: '17:00:00',
        endTime: '18:00:00',
        reason: 'Evening slot unavailable',
      });
    }

    // No morning slot (7-8 AM) on: Feb 13, 14, 16, 28
    const noMorningDates = [13, 14, 16, 28];
    for (const day of noMorningDates) {
      exceptions.push({
        date: `2026-02-${day.toString().padStart(2, '0')}`,
        type: 'blackout',
        allDay: false,
        startTime: '07:00:00',
        endTime: '08:00:00',
        reason: 'Morning slot unavailable',
      });
    }

    await db.insert(bookingAvailabilityExceptions).values(exceptions);
    console.log('✓ Availability exceptions seeded');

    console.log('\n✅ Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

seed();
