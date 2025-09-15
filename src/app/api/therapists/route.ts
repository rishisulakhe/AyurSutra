import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const id = searchParams.get('id');
    const search = searchParams.get('search');
    const specialization = searchParams.get('specialization');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const available = searchParams.get('available') === 'true';

    // If specific therapist ID is requested
    if (id) {
      const therapist = await prisma.therapist.findUnique({
        where: { id },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true, isActive: true },
          },
          sessions: {
            where: {
              scheduledAt: {
                gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
              },
            },
            include: {
              patient: {
                include: {
                  user: { select: { name: true, avatar: true } },
                },
              },
              treatment: true,
            },
            orderBy: { scheduledAt: 'desc' },
            take: 20,
          },
          reviews: {
            include: {
              patient: {
                include: {
                  user: { select: { name: true, avatar: true } },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
          _count: {
            select: { 
              sessions: true,
              reviews: true,
            },
          },
        },
      });

      if (!therapist) {
        return NextResponse.json({ error: 'Therapist not found' }, { status: 404 });
      }

      return NextResponse.json({ therapist });
    }

    // List therapists
    const skip = (page - 1) * limit;
    let whereClause: any = {};

    if (search) {
      whereClause.user = {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      };
    }

    if (specialization) {
      whereClause.specializations = {
        has: specialization,
      };
    }

    if (available) {
      whereClause.user = {
        ...whereClause.user,
        isActive: true,
      };
    }

    const [therapists, total] = await Promise.all([
      prisma.therapist.findMany({
        where: whereClause,
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true, isActive: true },
          },
          _count: {
            select: { 
              sessions: true,
              reviews: true,
            },
          },
        },
        orderBy: { rating: 'desc' },
        skip,
        take: limit,
      }),
      prisma.therapist.count({ where: whereClause }),
    ]);

    return NextResponse.json({
      therapists,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('Therapists GET error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only admin can create new therapists
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only admins can create new therapists' },
        { status: 403 }
      );
    }

    const {
      name,
      email,
      phone,
      licenseNumber,
      specializations,
      experience,
      bio,
      availability,
    } = await request.json();

    // Validate required fields
    if (!name || !email || !licenseNumber || !specializations || !experience) {
      return NextResponse.json({
        error: 'Name, email, license number, specializations, and experience are required',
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

    // Check if license number already exists
    const existingTherapist = await prisma.therapist.findUnique({
      where: { licenseNumber },
    });

    if (existingTherapist) {
      return NextResponse.json(
        { error: 'Therapist with this license number already exists' },
        { status: 400 }
      );
    }

    // Create user and therapist in a transaction
    const result = await prisma.$transaction(async (tx:any) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email: email.toLowerCase(),
          phone,
          role: 'THERAPIST',
        },
      });

      const newTherapist = await tx.therapist.create({
        data: {
          userId: newUser.id,
          licenseNumber,
          specializations,
          experience,
          bio,
          availability,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true },
          },
        },
      });

      return newTherapist;
    });

    return NextResponse.json({
      success: true,
      therapist: result,
      message: 'Therapist created successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Therapists POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { id, ...updateData } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Therapist ID is required' },
        { status: 400 }
      );
    }

    // Check if therapist exists
    const existingTherapist = await prisma.therapist.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!existingTherapist) {
      return NextResponse.json({ error: 'Therapist not found' }, { status: 404 });
    }

    // Check permissions
    if (user.role === 'THERAPIST' && user.therapist?.id !== id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Separate user and therapist data
    const { name, email, phone, avatar, ...therapistData } = updateData;

    const updatedTherapist = await prisma.$transaction(async (tx:any) => {
      // Update user data if provided
      if (name || email || phone || avatar) {
        await tx.user.update({
          where: { id: existingTherapist.userId },
          data: {
            ...(name && { name }),
            ...(email && { email: email.toLowerCase() }),
            ...(phone && { phone }),
            ...(avatar && { avatar }),
          },
        });
      }

      // Update therapist data
      const updated = await tx.therapist.update({
        where: { id },
        data: therapistData,
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, avatar: true },
          },
        },
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      therapist: updatedTherapist,
      message: 'Therapist updated successfully',
    });
  } catch (error: any) {
    console.error('Therapists PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}