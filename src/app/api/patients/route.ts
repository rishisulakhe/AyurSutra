import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';
// import { DoshaType } from '@/lib/types'; // Removed to avoid conflict with local declaration
// Import from custom types as fallback if Prisma client not generated
let Gender: any, DoshaType: any;
try {
  const prismaClient = require('@prisma/client');
  Gender = prismaClient.Gender;
  DoshaType = prismaClient.DoshaType;
} catch {
  const customTypes = require('@/lib/types');
  Gender = customTypes.Gender;
  DoshaType = customTypes.DoshaType;
}

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const id = searchParams.get('id');
    const search = searchParams.get('search');
    const doshaType = searchParams.get('doshaType');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    // If specific patient ID is requested
    if (id) {
      const patient = await prisma.patient.findUnique({
        where: { id },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true, isActive: true },
          },
          assessments: {
            orderBy: { createdAt: 'desc' },
            take: 5,
          },
          vitals: {
            orderBy: { recordedAt: 'desc' },
            take: 10,
          },
          sessions: {
            include: {
              therapist: {
                include: {
                  user: { select: { name: true, avatar: true } },
                },
              },
              treatment: true,
            },
            orderBy: { scheduledAt: 'desc' },
            take: 10,
          },
        },
      });

      if (!patient) {
        return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
      }

      // Check permissions
      if (user.role === 'PATIENT' && user.patient?.id !== patient.id) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 });
      }

      return NextResponse.json({ patient });
    }

    // List patients (admin and therapist only)
    if (user.role === 'PATIENT') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const skip = (page - 1) * limit;
    let whereClause: any = {};

    if (search) {
      whereClause.user = {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
        ],
      };
    }

    if (doshaType) {
      whereClause.doshaType = doshaType ;
    }

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({
        where: whereClause,
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true, isActive: true },
          },
          assessments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          _count: {
            select: { sessions: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.patient.count({ where: whereClause }),
    ]);

    return NextResponse.json({
      patients,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('Patients GET error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only admin can create new patients
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only admins can create new patients' },
        { status: 403 }
      );
    }

    const {
      name,
      email,
      phone,
      dateOfBirth,
      gender,
      address,
      emergencyContact,
      medicalHistory,
      allergies,
      currentMedications,
      doshaType,
      constitution,
      currentState,
    } = await request.json();

    // Validate required fields
    if (!name || !email || !dateOfBirth || !gender) {
      return NextResponse.json({
        error: 'Name, email, date of birth, and gender are required',
      }, { status: 400 });
    }

    // Check if user with email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Create user and patient in a transaction
    const result = await prisma.$transaction(async (tx:any) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email: email.toLowerCase(),
          phone,
          role: 'PATIENT',
        },
      });

      const newPatient = await tx.patient.create({
        data: {
          userId: newUser.id,
          dateOfBirth: new Date(dateOfBirth),
          gender: gender,
          address,
          emergencyContact,
          medicalHistory,
          allergies,
          currentMedications,
          doshaType: doshaType,
          constitution,
          currentState,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true },
          },
        },
      });

      return newPatient;
    });

    return NextResponse.json({
      success: true,
      patient: result,
      message: 'Patient created successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Patients POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { id, ...updateData } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Patient ID is required' },
        { status: 400 }
      );
    }

    // Check if patient exists
    const existingPatient = await prisma.patient.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!existingPatient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    // Check permissions
    if (user.role === 'PATIENT' && user.patient?.id !== id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Separate user and patient data
    const { name, email, phone, avatar, ...patientData } = updateData;

    const updatedPatient = await prisma.$transaction(async (tx:any) => {
      // Update user data if provided
      if (name || email || phone || avatar) {
        await tx.user.update({
          where: { id: existingPatient.userId },
          data: {
            ...(name && { name }),
            ...(email && { email: email.toLowerCase() }),
            ...(phone && { phone }),
            ...(avatar && { avatar }),
          },
        });
      }

      // Update patient data
      const updated = await tx.patient.update({
        where: { id },
        data: {
          ...patientData,
          ...(patientData.dateOfBirth && { 
            dateOfBirth: new Date(patientData.dateOfBirth) 
          }),
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true },
          },
          assessments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      patient: updatedPatient,
      message: 'Patient updated successfully',
    });
  } catch (error: any) {
    console.error('Patients PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}