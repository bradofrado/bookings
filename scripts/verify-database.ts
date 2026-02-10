import { db } from '../lib/db';
import { bookingServices, bookingLocations, bookingAvailability, bookingAvailabilityExceptions } from '../lib/db/schema';

async function verify() {
  console.log('🔍 Verifying Database Setup...\n');

  try {
    // Check services
    const services = await db.select().from(bookingServices);
    console.log('✅ Services Table:');
    console.log(`   - Total: ${services.length} services`);
    console.log(`   - Active: ${services.filter(s => s.isActive).length}`);
    console.log(`   - Sample: ${services[0]?.label} - ${services[0]?.price / 100} USD`);
    console.log('');

    // Check locations
    const locations = await db.select().from(bookingLocations);
    console.log('✅ Locations Table:');
    console.log(`   - Total: ${locations.length} locations`);
    console.log(`   - Active: ${locations.filter(l => l.isActive).length}`);
    console.log(`   - Sample: ${locations[0]?.name}`);
    console.log('');

    // Check availability
    const availability = await db.select().from(bookingAvailability);
    console.log('✅ Availability Table:');
    console.log(`   - Total: ${availability.length} time slots`);
    console.log(`   - Days configured: ${new Set(availability.map(a => a.dayOfWeek)).size}`);
    console.log('');

    // Check exceptions
    const exceptions = await db.select().from(bookingAvailabilityExceptions);
    console.log('✅ Availability Exceptions Table:');
    console.log(`   - Total: ${exceptions.length} exceptions`);
    console.log(`   - Sample: ${exceptions[0]?.date} - ${exceptions[0]?.reason}`);
    console.log('');

    // Verify all images exist
    console.log('📸 Checking Images:');
    const fs = await import('fs');
    let missingImages = 0;
    for (const location of locations) {
      if (location.imageUrl) {
        const path = location.imageUrl.replace(/^\//, '');
        if (!fs.existsSync(path)) {
          console.log(`   ⚠️  Missing: ${location.imageUrl} (${location.name})`);
          missingImages++;
        }
      }
    }
    if (missingImages === 0) {
      console.log('   ✅ All location images exist');
    }
    console.log('');

    console.log('✅ Database verification complete!');
    console.log('');
    console.log('Next Steps:');
    console.log('1. Start dev server: pnpm dev');
    console.log('2. Navigate to booking form');
    console.log('3. Test form submission');
    console.log('4. Check email inbox for confirmation');
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('❌ Verification failed:', error);
    process.exit(1);
  }
}

verify();
