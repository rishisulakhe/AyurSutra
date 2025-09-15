import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';
import { SchedulingService } from '@/lib/scheduling';
import { NotificationService } from '@/lib/notifications';
import { SessionStatus } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const patientId = searchParams.get('patientId');
    const therapistId = searchParams.get('therapistId');
    const status = searchParams.get('status');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    let whereClause: any = {};

    // Filter by user role
    if (user.role === 'PATIENT' && user.patient) {
      whereClause.patientId = user.patient.id;
    } else if (user.role === 'THERAPIST' && user.therapist) {
      whereClause.therapistId = user.therapist.id;
    } else {
      // Admin can see all sessions, apply filters if provided
      if (patientId) whereClause.patientId = patientId;
      if (therapistId) whereClause.therapistId = therapistId;
    }

    if (status) whereClause.status = status as SessionStatus;
    if (from || to) {
      whereClause.scheduledAt = {};
      if (from) whereClause.scheduledAt.gte = new Date(from);
      if (to) whereClause.scheduledAt.lte = new Date(to);
    }

    const sessions = await prisma.therapySession.findMany({
      where: whereClause,
      include: {
        patient: {
          include: {
            user: {
              select: { id: true, name: true, email: true, phone: true, avatar: true },
            },
          },
        },
        therapist: {
          include: {
            user: {
              select: { id: true, name: true, email: true, phone: true, avatar: true },
            },
          },
        },
        treatment: true,
        room: true,
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return NextResponse.json({ sessions });
  } catch (error: any) {
    console.error('Sessions GET error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const {
      patientId,
      therapistId,
      treatmentId,
      roomId,
      scheduledAt,
      duration,
      notes,
      preInstructions,
      postInstructions,
    } = await request.json();

    // Validate required fields
    if (!patientId || !therapistId || !scheduledAt) {
      return NextResponse.json(
        { error: 'Patient, therapist, and scheduled time are required' },
        { status: 400 }
      );
    }

    // Verify user permissions
    if (user.role === 'PATIENT' && user.patient?.id !== patientId) {
      return NextResponse.json(
        { error: 'Cannot schedule sessions for other patients' },
        { status: 403 }
      );
    }

    // Get treatment details if provided
    let treatment = null;
    let sessionDuration = duration || 60;
    
    if (treatmentId) {
      treatment = await prisma.treatment.findUnique({
        where: { id: treatmentId },
      });
      if (treatment) {
        sessionDuration = treatment.duration;
      }
    }

    // Check if the slot is available
    const scheduledDate = new Date(scheduledAt);
    const availableSlots = await SchedulingService.findAvailableSlots({
      therapistId,
      duration: sessionDuration,
      preferredDate: scheduledDate,
    }, 1);

    const isSlotAvailable = availableSlots.some(slot => 
      slot.start.getTime() === scheduledDate.getTime() &&
      slot.therapistId === therapistId
    );

    if (!isSlotAvailable) {
      return NextResponse.json(
        { error: 'The selected time slot is not available' },
        { status: 400 }
      );
    }

    // Create the session
    const session = await prisma.therapySession.create({
      data: {
        patientId,
        therapistId,
        treatmentId,
        roomId: roomId || availableSlots[0]?.roomId,
        scheduledAt: scheduledDate,
        duration: sessionDuration,
        notes,
        preInstructions: preInstructions || treatment?.preparationTime ? 
          `Please arrive ${treatment.preparationTime} minutes early for preparation.` : undefined,
        postInstructions: postInstructions || treatment?.recoveryTime ?
          `Please rest for ${treatment.recoveryTime} minutes after the treatment.` : undefined,
      },
      include: {
        patient: {
          include: {
            user: {
              select: { id: true, name: true, email: true, phone: true, avatar: true },
            },
          },
        },
        therapist: {
          include: {
            user: {
              select: { id: true, name: true, email: true, phone: true, avatar: true },
            },
          },
        },
        treatment: true,
        room: true,
      },
    });

    // Schedule automated notifications
    await NotificationService.scheduleAppointmentReminders(session.id);

    // Send immediate confirmation
    await NotificationService.create({
      userId: session.patient.userId,
      type: 'APPOINTMENT_CONFIRMATION',
      title: 'Appointment Confirmed',
      message: `Your ${treatment?.name || 'therapy session'} has been scheduled for ${scheduledDate.toLocaleString()} with ${session.therapist.user.name}.`,
      channels: ['email', 'in_app'],
      data: { sessionId: session.id },
    });

    return NextResponse.json({
      success: true,
      session,
      message: 'Session scheduled successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Sessions POST error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}