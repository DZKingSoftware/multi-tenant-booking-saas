
import { PrismaClient, StaffRole, AppointmentStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Clean existing data
  await prisma.appointment.deleteMany();
  await prisma.staffService.deleteMany();
  await prisma.break.deleteMany();
  await prisma.workSchedule.deleteMany();
  await prisma.service.deleteMany();
  await prisma.staff.deleteMany();
  await prisma.tenant.deleteMany();

  // Create demo tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: 'Go\'zallik Saloni "Antica"',
      subdomain: 'antica',
      phone: '+998 71 234 5678',
      email: 'info@antica.uz',
      address: 'Toshkent, Yunusobod tumani, Amir Temur ko\'chasi 107',
      timezone: 'Asia/Tashkent',
      bookingBufferMins: 15,
      cancellationHours: 24,
    },
  });

  console.log(`✅ Created tenant: ${tenant.name}`);

  // Create admin staff
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.staff.create({
    data: {
      tenantId: tenant.id,
      name: 'Aziz Karimov',
      email: 'admin@antica.uz',
      password: adminPassword,
      phone: '+998 90 123 4567',
      role: StaffRole.ADMIN,
      bio: 'Salon administratori va bosh xodim',
    },
  });

  console.log(`✅ Created admin: ${admin.email}`);

  // Create regular staff
  const staffPassword = await bcrypt.hash('staff123', 10);
  const stylist1 = await prisma.staff.create({
    data: {
      tenantId: tenant.id,
      name: 'Nilufar Saidova',
      email: 'nilufar@antica.uz',
      password: staffPassword,
      phone: '+998 91 234 5678',
      role: StaffRole.STAFF,
      bio: 'Professional soch bo\'yash ustasi',
    },
  });

  const stylist2 = await prisma.staff.create({
    data: {
      tenantId: tenant.id,
      name: 'Madina Raximova',
      email: 'madina@antica.uz',
      password: staffPassword,
      phone: '+998 93 345 6789',
      role: StaffRole.STAFF,
      bio: 'Soch kesish va parik qo\'yish ustasi',
    },
  });

  console.log(`✅ Created staff: ${stylist1.name}, ${stylist2.name}`);

  // Set up work schedules for all staff
  const staffIds = [admin.id, stylist1.id, stylist2.id];
  const workScheduleData = [];

  for (const staffId of staffIds) {
    // Monday to Friday: 09:00-18:00
    for (let day = 1; day <= 5; day++) {
      workScheduleData.push({
        staffId,
        dayOfWeek: day,
        startTime: '09:00',
        endTime: '18:00',
        isActive: true,
      });
    }
    // Saturday: 10:00-16:00
    workScheduleData.push({
      staffId,
      dayOfWeek: 6,
      startTime: '10:00',
      endTime: '16:00',
      isActive: true,
    });
  }

  await prisma.workSchedule.createMany({ data: workScheduleData });
  console.log('✅ Created work schedules');

  // Set up breaks for all staff
  const breakData = [];
  for (const staffId of staffIds) {
    // Lunch break Monday to Friday
    for (let day = 1; day <= 5; day++) {
      breakData.push({
        staffId,
        dayOfWeek: day,
        startTime: '13:00',
        endTime: '14:00',
        name: 'Tushlik tanaffusi',
        isActive: true,
      });
    }
  }

  await prisma.break.createMany({ data: breakData });
  console.log('✅ Created breaks');

  // Create services
  const services = await Promise.all([
    prisma.service.create({
      data: {
        tenantId: tenant.id,
        name: 'Ayollar soch kesish',
        description: 'Professional soch kesish, yuvish va fening',
        durationMinutes: 60,
        price: 150000,
        currency: 'UZS',
        color: '#EC4899',
      },
    }),
    prisma.service.create({
      data: {
        tenantId: tenant.id,
        name: 'Erkaklar soch kesish',
        description: 'Erkaklar uchun professional kesish va fening',
        durationMinutes: 30,
        price: 80000,
        currency: 'UZS',
        color: '#3B82F6',
      },
    }),
    prisma.service.create({
      data: {
        tenantId: tenant.id,
        name: 'Soch bo\'yash',
        description: 'Professional bo\'yash, ombre, balayage',
        durationMinutes: 120,
        price: 350000,
        currency: 'UZS',
        color: '#8B5CF6',
      },
    }),
    prisma.service.create({
      data: {
        tenantId: tenant.id,
        name: 'Manikyur',
        description: 'Professional qo\'l parvarishi va lak',
        durationMinutes: 45,
        price: 120000,
        currency: 'UZS',
        color: '#F97316',
      },
    }),
    prisma.service.create({
      data: {
        tenantId: tenant.id,
        name: 'Pedikyur',
        description: 'Professional oyoq parvarishi',
        durationMinutes: 60,
        price: 150000,
        currency: 'UZS',
        color: '#14B8A6',
      },
    }),
    prisma.service.create({
      data: {
        tenantId: tenant.id,
        name: 'Kosmetolog maslahati',
        description: 'Yuz parvarishi bo\'yicha individual maslahat',
        durationMinutes: 30,
        price: 100000,
        currency: 'UZS',
        color: '#EF4444',
      },
    }),
  ]);

  console.log(`✅ Created ${services.length} services`);

  // Assign services to staff
  const staffServiceData = [];

  // Admin does all services
  for (const service of services) {
    staffServiceData.push({ staffId: admin.id, serviceId: service.id });
  }

  // Stylist 1 specializes in hair
  for (const service of services.filter((s) => s.name.includes('soch') || s.name.includes('bo\'yash'))) {
    staffServiceData.push({ staffId: stylist1.id, serviceId: service.id });
  }

  // Stylist 2 does nails and cosmetology
  for (const service of services.filter((s) => 
    s.name.includes('manikyur') || 
    s.name.includes('pedikyur') || 
    s.name.includes('Kosmetolog')
  )) {
    staffServiceData.push({ staffId: stylist2.id, serviceId: service.id });
  }

  await prisma.staffService.createMany({ data: staffServiceData });
  console.log('✅ Assigned services to staff');

  // Create some demo appointments
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const appointments = [
    {
      tenantId: tenant.id,
      staffId: stylist1.id,
      serviceId: services[2].id, // Soch bo'yash
      customerName: 'Gulnora Alieva',
      customerPhone: '+998 90 111 2233',
      customerEmail: 'gulnora@mail.uz',
      startTime: tomorrow,
      endTime: new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000),
      status: AppointmentStatus.CONFIRMED,
    },
    {
      tenantId: tenant.id,
      staffId: stylist2.id,
      serviceId: services[3].id, // Manikyur
      customerName: 'Sabina Rahimova',
      customerPhone: '+998 93 444 5566',
      startTime: new Date(tomorrow.getTime() + 3 * 60 * 60 * 1000),
      endTime: new Date(tomorrow.getTime() + 3.75 * 60 * 60 * 1000),
      status: AppointmentStatus.PENDING,
    },
    {
      tenantId: tenant.id,
      staffId: admin.id,
      serviceId: services[0].id, // Ayollar soch kesish
      customerName: 'Dilorom Karimova',
      customerPhone: '+998 94 777 8899',
      customerEmail: 'dilorom@inbox.uz',
      startTime: new Date(tomorrow.getTime() + 5 * 60 * 60 * 1000),
      endTime: new Date(tomorrow.getTime() + 6 * 60 * 60 * 1000),
      status: AppointmentStatus.CONFIRMED,
    },
  ];

  await prisma.appointment.createMany({ data: appointments });
  console.log(`✅ Created ${appointments.length} demo appointments`);

  console.log('\n🎉 Seed completed successfully!\n');
  console.log('Demo credentials:');
  console.log('─────────────────────────────');
  console.log('Admin: admin@antica.uz / admin123');
  console.log('Staff: nilufar@antica.uz / staff123');
  console.log('Staff: madina@antica.uz / staff123');
  console.log('─────────────────────────────');
  console.log(`Tenant ID: ${tenant.id}`);
  console.log(`Subdomain: ${tenant.subdomain}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
