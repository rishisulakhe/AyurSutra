import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const query = searchParams.get('q');
    const type = searchParams.get('type'); // patients, therapists, treatments, sessions
    const limit = parseInt(searchParams.get('limit') || '10');

    if (!query || query.length < 2) {
      return NextResponse.json({
        error: 'Query must be at least 2 characters long',
      }, { status: 400 });
    }

    const results: any = {
      patients: [],
      therapists: [],
      treatments: [],
      sessions: [],
    };

    // Search patients (admin and therapists only)
    if ((type === 'patients' || !type) && user.role !== 'PATIENT') {
      results.patients = await prisma.patient.findMany({
        where: {
          user: {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { email: { contains: query, mode: 'insensitive' } },
              { phone: { contains: query, mode: 'insensitive' } },
            ],
          },
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true },
          },
        },
        take: limit,
      });
    }

    // Search therapists
    if (type === 'therapists' || !type) {
      results.therapists = await prisma.therapist.findMany({
        where: {
          OR: [
            {
              user: {
                OR: [
                  { name: { contains: query, mode: 'insensitive' } },
                  { email: { contains: query, mode: 'insensitive' } },
                ],
              },
            },
            { specializations: { has: query.toUpperCase() } },
            { licenseNumber: { contains: query, mode: 'insensitive' } },
          ],
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true },
          },
        },
        take: limit,
      });
    }

    // Search treatments
    if (type === 'treatments' || !type) {
      results.treatments = await prisma.treatment.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { type: { equals: query.toUpperCase() as any } },
          ],
        },
        take: limit,
      });
    }

    // Search sessions (based on user role)
    if (type === 'sessions' || !type) {
      let sessionWhere: any = {
        OR: [
          {
            patient: {
              user: {
                name: { contains: query, mode: 'insensitive' },
              },
            },
          },
          {
            therapist: {
              user: {
                name: { contains: query, mode: 'insensitive' },
              },
            },
          },
          {
            treatment: {
              name: { contains: query, mode: 'insensitive' },
            },
          },
        ],
      };

      // Apply role-based filtering
      if (user.role === 'PATIENT' && user.patient) {
        sessionWhere.patientId = user.patient.id;
      } else if (user.role === 'THERAPIST' && user.therapist) {
        sessionWhere.therapistId = user.therapist.id;
      }

      results.sessions = await prisma.therapySession.findMany({
        where: sessionWhere,
        include: {
          patient: {
            include: {
              user: { select: { name: true, avatar: true } },
            },
          },
          therapist: {
            include: {
              user: { select: { name: true, avatar: true } },
            },
          },
          treatment: { select: { name: true, type: true } },
          room: { select: { name: true } },
        },
        take: limit,
        orderBy: { scheduledAt: 'desc' },
      });
    }

    // Calculate total results
    const totalResults = Object.values(results).reduce(
      (sum:any, arr) => sum + (arr as any[]).length,
      0
    );

    return NextResponse.json({
      query,
      totalResults,
      results,
    });
  } catch (error: any) {
    console.error('Search API error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}