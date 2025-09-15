import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const patientId = searchParams.get('patientId');
    const limit = parseInt(searchParams.get('limit') || '20');

    let targetPatientId = patientId;

    // If no patientId provided and user is a patient, use their own ID
    if (!targetPatientId && user.role === 'PATIENT' && user.patient) {
      targetPatientId = user.patient.id;
    }

    if (!targetPatientId) {
      return NextResponse.json(
        { error: 'Patient ID is required' },
        { status: 400 }
      );
    }

    // Check permissions
    if (user.role === 'PATIENT' && user.patient?.id !== targetPatientId) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const vitals = await prisma.patientVital.findMany({
      where: { patientId: targetPatientId },
      orderBy: { recordedAt: 'desc' },
      take: limit,
    });

    // Calculate trends if we have enough data
    const trends = calculateVitalTrends(vitals);

    return NextResponse.json({
      vitals,
      trends,
    });
  } catch (error: any) {
    console.error('Vitals GET error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only therapists and admins can record vitals
    if (user.role === 'PATIENT') {
      return NextResponse.json(
        { error: 'Patients cannot record vitals' },
        { status: 403 }
      );
    }

    const {
      patientId,
      weight,
      height,
      bloodPressure,
      heartRate,
      temperature,
    } = await request.json();

    if (!patientId) {
      return NextResponse.json(
        { error: 'Patient ID is required' },
        { status: 400 }
      );
    }

    // Verify patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    const vital = await prisma.patientVital.create({
      data: {
        patientId,
        weight,
        height,
        bloodPressure,
        heartRate,
        temperature,
        recordedBy: user.name,
      },
    });

    return NextResponse.json({
      success: true,
      vital,
      message: 'Vitals recorded successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Vitals POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function calculateVitalTrends(vitals: any[]) {
  if (vitals.length < 2) {
    return null;
  }

  const latest = vitals[0];
  const previous = vitals[1];

  const trends: any = {};

  if (latest.weight && previous.weight) {
    const weightChange = latest.weight - previous.weight;
    trends.weight = {
      change: Math.round(weightChange * 100) / 100,
      direction: weightChange > 0 ? 'up' : weightChange < 0 ? 'down' : 'stable',
    };
  }

  if (latest.heartRate && previous.heartRate) {
    const heartRateChange = latest.heartRate - previous.heartRate;
    trends.heartRate = {
      change: heartRateChange,
      direction: heartRateChange > 0 ? 'up' : heartRateChange < 0 ? 'down' : 'stable',
    };
  }

  if (latest.temperature && previous.temperature) {
    const tempChange = latest.temperature - previous.temperature;
    trends.temperature = {
      change: Math.round(tempChange * 10) / 10,
      direction: tempChange > 0 ? 'up' : tempChange < 0 ? 'down' : 'stable',
    };
  }

  return trends;
}