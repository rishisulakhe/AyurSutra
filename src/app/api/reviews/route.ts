import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const therapistId = searchParams.get('therapistId');
    const patientId = searchParams.get('patientId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const skip = (page - 1) * limit;
    let whereClause: any = {};

    if (therapistId) {
      whereClause.therapistId = therapistId;
    }

    if (patientId) {
      whereClause.patientId = patientId;
    }

    // Apply role-based filtering
    if (user.role === 'PATIENT' && user.patient) {
      whereClause.patientId = user.patient.id;
    } else if (user.role === 'THERAPIST' && user.therapist) {
      whereClause.therapistId = user.therapist.id;
    }

    const [reviews, total] = await Promise.all([
      prisma.therapistReview.findMany({
        where: whereClause,
        include: {
          therapist: {
            include: {
              user: { select: { name: true, avatar: true } },
            },
          },
          patient: {
            include: {
              user: { select: { name: true, avatar: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.therapistReview.count({ where: whereClause }),
    ]);

    // Calculate average rating for therapist if specific therapist requested
    let averageRating = null;
    if (therapistId) {
      const avgResult = await prisma.therapistReview.aggregate({
        where: { therapistId },
        _avg: { rating: true },
        _count: { rating: true },
      });
      averageRating = {
        average: avgResult._avg.rating || 0,
        count: avgResult._count.rating,
      };
    }

    return NextResponse.json({
      reviews,
      averageRating,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('Reviews GET error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only patients can create reviews
    if (user.role !== 'PATIENT' || !user.patient) {
      return NextResponse.json(
        { error: 'Only patients can create reviews' },
        { status: 403 }
      );
    }

    const {
      therapistId,
      rating,
      comment,
    } = await request.json();

    // Validate required fields
    if (!therapistId || !rating) {
      return NextResponse.json({
        error: 'Therapist ID and rating are required',
      }, { status: 400 });
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json({
        error: 'Rating must be between 1 and 5',
      }, { status: 400 });
    }

    // Verify therapist exists
    const therapist = await prisma.therapist.findUnique({
      where: { id: therapistId },
    });

    if (!therapist) {
      return NextResponse.json({ error: 'Therapist not found' }, { status: 404 });
    }

    // Check if patient has had a completed session with this therapist
    const completedSession = await prisma.therapySession.findFirst({
      where: {
        patientId: user.patient.id,
        therapistId,
        status: 'COMPLETED',
      },
    });

    if (!completedSession) {
      return NextResponse.json({
        error: 'You can only review therapists after completing a session',
      }, { status: 400 });
    }

    // Check if review already exists
    const existingReview = await prisma.therapistReview.findFirst({
      where: {
        patientId: user.patient.id,
        therapistId,
      },
    });

    if (existingReview) {
      return NextResponse.json({
        error: 'You have already reviewed this therapist',
      }, { status: 400 });
    }

    const review = await prisma.therapistReview.create({
      data: {
        patientId: user.patient.id,
        therapistId,
        rating,
        comment,
      },
      include: {
        therapist: {
          include: {
            user: { select: { name: true, avatar: true } },
          },
        },
        patient: {
          include: {
            user: { select: { name: true, avatar: true } },
          },
        },
      },
    });

    // Update therapist's average rating
    const avgResult = await prisma.therapistReview.aggregate({
      where: { therapistId },
      _avg: { rating: true },
    });

    await prisma.therapist.update({
      where: { id: therapistId },
      data: { rating: avgResult._avg.rating || 0 },
    });

    return NextResponse.json({
      success: true,
      review,
      message: 'Review created successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Reviews POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only patients can update their own reviews
    if (user.role !== 'PATIENT' || !user.patient) {
      return NextResponse.json(
        { error: 'Only patients can update reviews' },
        { status: 403 }
      );
    }

    const { id, rating, comment } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Review ID is required' },
        { status: 400 }
      );
    }

    // Verify review belongs to patient
    const existingReview = await prisma.therapistReview.findFirst({
      where: {
        id,
        patientId: user.patient.id,
      },
    });

    if (!existingReview) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    const updatedReview = await prisma.therapistReview.update({
      where: { id },
      data: {
        ...(rating && { rating }),
        ...(comment !== undefined && { comment }),
      },
      include: {
        therapist: {
          include: {
            user: { select: { name: true, avatar: true } },
          },
        },
        patient: {
          include: {
            user: { select: { name: true, avatar: true } },
          },
        },
      },
    });

    // Update therapist's average rating
    const avgResult = await prisma.therapistReview.aggregate({
      where: { therapistId: existingReview.therapistId },
      _avg: { rating: true },
    });

    await prisma.therapist.update({
      where: { id: existingReview.therapistId },
      data: { rating: avgResult._avg.rating || 0 },
    });

    return NextResponse.json({
      success: true,
      review: updatedReview,
      message: 'Review updated successfully',
    });
  } catch (error: any) {
    console.error('Reviews PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only patients can delete their own reviews or admin can delete any
    if (user.role !== 'PATIENT' && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const { id } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Review ID is required' },
        { status: 400 }
      );
    }

    let whereClause: any = { id };
    
    // If patient, ensure they can only delete their own reviews
    if (user.role === 'PATIENT' && user.patient) {
      whereClause.patientId = user.patient.id;
    }

    const existingReview = await prisma.therapistReview.findFirst({
      where: whereClause,
    });

    if (!existingReview) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    await prisma.therapistReview.delete({
      where: { id },
    });

    // Update therapist's average rating
    const avgResult = await prisma.therapistReview.aggregate({
      where: { therapistId: existingReview.therapistId },
      _avg: { rating: true },
    });

    await prisma.therapist.update({
      where: { id: existingReview.therapistId },
      data: { rating: avgResult._avg.rating || 0 },
    });

    return NextResponse.json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error: any) {
    console.error('Reviews DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}