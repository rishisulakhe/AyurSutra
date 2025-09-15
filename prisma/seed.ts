import { PrismaClient} from '@prisma/client';
import {  Role, Gender, DoshaType, TreatmentType, RoomType  } from '@/lib/types';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@ayursutra.com',
      name: 'Admin User',
      role: Role.ADMIN,
    },
  });

  // Create sample therapists
  const therapistUsers = await Promise.all([
    prisma.user.create({
      data: {
        email: 'dr.sharma@ayursutra.com',
        name: 'Dr. Priya Sharma',
        role: Role.THERAPIST,
        phone: '+91-9876543210',
        therapist: {
          create: {
            licenseNumber: 'AYU001',
            specializations: ['PANCHAKARMA', 'ABHYANGA', 'SHIRODHARA'],
            experience: 15,
            rating: 4.8,
            bio: 'Expert in traditional Panchakarma therapies with 15+ years of experience.',
            availability: {
              monday: { start: '09:00', end: '17:00' },
              tuesday: { start: '09:00', end: '17:00' },
              wednesday: { start: '09:00', end: '17:00' },
              thursday: { start: '09:00', end: '17:00' },
              friday: { start: '09:00', end: '17:00' },
              saturday: { start: '09:00', end: '13:00' },
              sunday: { off: true }
            }
          }
        }
      },
      include: { therapist: true }
    }),
    prisma.user.create({
      data: {
        email: 'dr.patel@ayursutra.com',
        name: 'Dr. Rajesh Patel',
        role: Role.THERAPIST,
        phone: '+91-9876543211',
        therapist: {
          create: {
            licenseNumber: 'AYU002',
            specializations: ['CONSULTATION', 'YOGA_THERAPY', 'MEDITATION'],
            experience: 12,
            rating: 4.7,
            bio: 'Specialist in Ayurvedic consultations and holistic wellness approaches.',
            availability: {
              monday: { start: '10:00', end: '18:00' },
              tuesday: { start: '10:00', end: '18:00' },
              wednesday: { start: '10:00', end: '18:00' },
              thursday: { start: '10:00', end: '18:00' },
              friday: { start: '10:00', end: '18:00' },
              saturday: { off: true },
              sunday: { start: '10:00', end: '16:00' }
            }
          }
        }
      },
      include: { therapist: true }
    }),
  ]);

  // Create sample patients
  const patientUsers = await Promise.all([
    prisma.user.create({
      data: {
        email: 'john.doe@example.com',
        name: 'John Doe',
        role: Role.PATIENT,
        phone: '+91-9876543220',
        patient: {
          create: {
            dateOfBirth: new Date('1985-06-15'),
            gender: Gender.MALE,
            address: '123 Main Street, Mumbai, Maharashtra',
            emergencyContact: '+91-9876543221',
            doshaType: DoshaType.VATA_PITTA,
            constitution: {
              vata: 40,
              pitta: 45,
              kapha: 15
            },
            currentState: {
              vata: 50,
              pitta: 35,
              kapha: 15
            }
          }
        }
      },
      include: { patient: true }
    }),
    prisma.user.create({
      data: {
        email: 'priya.singh@example.com',
        name: 'Priya Singh',
        role: Role.PATIENT,
        phone: '+91-9876543222',
        patient: {
          create: {
            dateOfBirth: new Date('1990-03-22'),
            gender: Gender.FEMALE,
            address: '456 Garden Street, Pune, Maharashtra',
            emergencyContact: '+91-9876543223',
            doshaType: DoshaType.KAPHA,
            constitution: {
              vata: 20,
              pitta: 25,
              kapha: 55
            },
            currentState: {
              vata: 25,
              pitta: 20,
              kapha: 55
            }
          }
        }
      },
      include: { patient: true }
    }),
  ]);

  // Create rooms
  const rooms = await Promise.all([
    prisma.room.create({
      data: {
        name: 'Panchakarma Room 1',
        type: RoomType.PANCHAKARMA,
        capacity: 1,
        equipment: ['Massage Table', 'Steam Unit', 'Oil Warmer']
      }
    }),
    prisma.room.create({
      data: {
        name: 'Massage Room A',
        type: RoomType.MASSAGE,
        capacity: 1,
        equipment: ['Massage Table', 'Oil Warmer', 'Essential Oils']
      }
    }),
    prisma.room.create({
      data: {
        name: 'Steam Chamber 1',
        type: RoomType.STEAM,
        capacity: 1,
        equipment: ['Steam Unit', 'Towels', 'Herbal Steam Mixture']
      }
    }),
    prisma.room.create({
      data: {
        name: 'Consultation Room 1',
        type: RoomType.CONSULTATION,
        capacity: 2,
        equipment: ['Examination Table', 'Pulse Reading Mat', 'Ayurvedic Charts']
      }
    }),
    prisma.room.create({
      data: {
        name: 'Yoga Studio',
        type: RoomType.YOGA,
        capacity: 10,
        equipment: ['Yoga Mats', 'Props', 'Sound System', 'Meditation Cushions']
      }
    }),
  ]);

  // Create treatments
  const treatments = await Promise.all([
    prisma.treatment.create({
      data: {
        name: 'Panchakarma Consultation',
        type: TreatmentType.CONSULTATION,
        description: 'Initial consultation for Panchakarma treatment planning',
        duration: 60,
        price: 2000,
        preparationTime: 10,
        recoveryTime: 0
      }
    }),
    prisma.treatment.create({
      data: {
        name: 'Abhyanga (Full Body Oil Massage)',
        type: TreatmentType.ABHYANGA,
        description: 'Traditional Ayurvedic full body oil massage with warm herbal oils',
        duration: 90,
        price: 3500,
        preparationTime: 15,
        recoveryTime: 30
      }
    }),
    prisma.treatment.create({
      data: {
        name: 'Shirodhara',
        type: TreatmentType.SHIRODHARA,
        description: 'Continuous pouring of warm oil on the forehead for deep relaxation',
        duration: 60,
        price: 4000,
        preparationTime: 20,
        recoveryTime: 45
      }
    }),
    prisma.treatment.create({
      data: {
        name: 'Udvartana',
        type: TreatmentType.UDVARTANA,
        description: 'Herbal powder massage for detoxification and weight management',
        duration: 75,
        price: 3000,
        preparationTime: 15,
        recoveryTime: 30
      }
    }),
    prisma.treatment.create({
      data: {
        name: 'Kizhi (Herbal Bolus Massage)',
        type: TreatmentType.KIZHI,
        description: 'Massage with heated herbal boluses for joint and muscle relief',
        duration: 90,
        price: 3800,
        preparationTime: 25,
        recoveryTime: 30
      }
    }),
    prisma.treatment.create({
      data: {
        name: 'Yoga Therapy Session',
        type: TreatmentType.YOGA_THERAPY,
        description: 'Personalized yoga practice for therapeutic benefits',
        duration: 60,
        price: 1500,
        preparationTime: 10,
        recoveryTime: 15
      }
    }),
  ]);

  // Create sample therapy sessions
  const now = new Date();
  const sessions = await Promise.all([
    prisma.therapySession.create({
      data: {
        patientId: patientUsers[0].patient!.id,
        therapistId: therapistUsers[0].therapist!.id,
        roomId: rooms[0].id,
        treatmentId: treatments[1].id,
        scheduledAt: new Date(now.getTime() + 24 * 60 * 60 * 1000), // tomorrow
        duration: 90,
        preInstructions: 'Please arrive 15 minutes early. Avoid heavy meals 2 hours before treatment.',
        postInstructions: 'Rest for 30 minutes after treatment. Drink warm water and avoid cold foods.'
      }
    }),
    prisma.therapySession.create({
      data: {
        patientId: patientUsers[1].patient!.id,
        therapistId: therapistUsers[1].therapist!.id,
        roomId: rooms[3].id,
        treatmentId: treatments[0].id,
        scheduledAt: new Date(now.getTime() + 48 * 60 * 60 * 1000), // day after tomorrow
        duration: 60,
        preInstructions: 'Please bring all previous medical reports and current medications list.',
        postInstructions: 'Follow the prescribed dietary guidelines and lifestyle recommendations.'
      }
    }),
  ]);

  // Create dosha assessments
  await Promise.all([
    prisma.doshaAssessment.create({
      data: {
        patientId: patientUsers[0].patient!.id,
        vataScore: 65,
        pittaScore: 70,
        kaphaScore: 35,
        stressLevel: 7,
        sleepQuality: 6,
        digestiveHealth: 7,
        energyLevel: 6,
        notes: 'High Vata and Pitta, needs balancing therapies'
      }
    }),
    prisma.doshaAssessment.create({
      data: {
        patientId: patientUsers[1].patient!.id,
        vataScore: 30,
        pittaScore: 40,
        kaphaScore: 85,
        stressLevel: 4,
        sleepQuality: 8,
        digestiveHealth: 6,
        energyLevel: 5,
        notes: 'Predominantly Kapha constitution with slight imbalance'
      }
    }),
  ]);

  // Create sample notifications
  await Promise.all([
    prisma.notification.create({
      data: {
        userId: patientUsers[0].id,
        type: 'APPOINTMENT_REMINDER',
        title: 'Appointment Reminder',
        message: 'You have an Abhyanga session tomorrow at 2:00 PM with Dr. Priya Sharma.',
        scheduledFor: new Date(now.getTime() + 23 * 60 * 60 * 1000),
        data: {
          sessionId: sessions[0].id,
          therapistName: 'Dr. Priya Sharma',
          treatmentName: 'Abhyanga'
        }
      }
    }),
    prisma.notification.create({
      data: {
        userId: patientUsers[1].id,
        type: 'PRE_TREATMENT',
        title: 'Pre-Treatment Instructions',
        message: 'Please remember to bring all medical reports for your consultation.',
        scheduledFor: new Date(now.getTime() + 36 * 60 * 60 * 1000),
        data: {
          sessionId: sessions[1].id,
          instructions: 'Bring medical reports and medications list'
        }
      }
    }),
  ]);

  console.log('✅ Database seeded successfully!');
  
  console.log('\n📊 Created:');
  console.log(`- ${1} Admin user`);
  console.log(`- ${therapistUsers.length} Therapists`);
  console.log(`- ${patientUsers.length} Patients`);
  console.log(`- ${rooms.length} Rooms`);
  console.log(`- ${treatments.length} Treatments`);
  console.log(`- ${sessions.length} Therapy Sessions`);
  
  console.log('\n🔑 Login credentials:');
  console.log('Admin: admin@ayursutra.com');
  console.log('Therapist 1: dr.sharma@ayursutra.com');
  console.log('Therapist 2: dr.patel@ayursutra.com');
  console.log('Patient 1: john.doe@example.com');
  console.log('Patient 2: priya.singh@example.com');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });