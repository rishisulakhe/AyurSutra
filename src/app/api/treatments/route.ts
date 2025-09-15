import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';
import { TreatmentType } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const id = searchParams.get('id');
    const type = searchParams.get('type');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    // If specific treatment ID is requested
    if (id) {
      const treatment = await prisma.treatment.findUnique({
        where: { id },
        include: {
          sessions: {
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
            },
            orderBy: { scheduledAt: 'desc' },
            take: 10,
          },
          _count: {
            select: { sessions: true },
          },
        },
      });

      if (!treatment) {
        return NextResponse.json({ error: 'Treatment not found' }, { status: 404 });
      }

      return NextResponse.json({ treatment });
    }

    // List treatments
    const skip = (page - 1) * limit;
    let whereClause: any = {};

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (type) {
      whereClause.type = type as TreatmentType;
    }

    const [treatments, total] = await Promise.all([
      prisma.treatment.findMany({
        where: whereClause,
        include: {
          _count: {
            select: { sessions: true },
          },
        },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      prisma.treatment.count({ where: whereClause }),
    ]);

    return NextResponse.json({
      treatments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('Treatments GET error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only admin and therapists can create treatments
    if (user.role === 'PATIENT') {
      return NextResponse.json(
        { error: 'Patients cannot create treatments' },
        { status: 403 }
      );
    }

    const {
      name,
      type,
      description,
      duration,
      price,
      preparationTime,
      recoveryTime,
    } = await request.json();

    // Validate required fields
    if (!name || !type || !duration || !price) {
      return NextResponse.json({
        error: 'Name, type, duration, and price are required',
      }, { status: 400 });
    }

    const treatment = await prisma.treatment.create({
      data: {
        name,
        type: type as TreatmentType,
        description,
        duration,
        price,
        preparationTime: preparationTime || 15,
        recoveryTime: recoveryTime || 30,
      },
    });

    return NextResponse.json({
      success: true,
      treatment,
      message: 'Treatment created successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Treatments POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only admin and therapists can update treatments
    if (user.role === 'PATIENT') {
      return NextResponse.json(
        { error: 'Patients cannot update treatments' },
        { status: 403 }
      );
    }

    const { id, ...updateData } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Treatment ID is required' },
        { status: 400 }
      );
    }

    const existingTreatment = await prisma.treatment.findUnique({
      where: { id },
    });

    if (!existingTreatment) {
      return NextResponse.json({ error: 'Treatment not found' }, { status: 404 });
    }

    const updatedTreatment = await prisma.treatment.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      treatment: updatedTreatment,
      message: 'Treatment updated successfully',
    });
  } catch (error: any) {
    console.error('Treatments PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only admin can delete treatments
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only admins can delete treatments' },
        { status: 403 }
      );
    }

    const { id } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Treatment ID is required' },
        { status: 400 }
      );
    }

    // Check if treatment has associated sessions
    const sessionCount = await prisma.therapySession.count({
      where: { treatmentId: id },
    });

    if (sessionCount > 0) {
      return NextResponse.json({
        error: 'Cannot delete treatment with existing sessions',
      }, { status: 400 });
    }

    await prisma.treatment.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Treatment deleted successfully',
    });
  } catch (error: any) {
    console.error('Treatments DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}