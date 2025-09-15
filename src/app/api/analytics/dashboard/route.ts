import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';
import { SessionStatus } from '@/lib/types';
import { subDays, subMonths, startOfDay, endOfDay, format } from 'date-fns';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const period = searchParams.get('period') || '30days';
    const therapistId = searchParams.get('therapistId');

    // Calculate date range based on period
    let startDate: Date;
    let endDate = new Date();

    switch (period) {
      case '7days':
        startDate = subDays(endDate, 7);
        break;
      case '30days':
        startDate = subDays(endDate, 30);
        break;
      case '3months':
        startDate = subMonths(endDate, 3);
        break;
      case '6months':
        startDate = subMonths(endDate, 6);
        break;
      case '1year':
        startDate = subMonths(endDate, 12);
        break;
      default:
        startDate = subDays(endDate, 30);
    }

    // Base where clause for filtering
    let baseWhere: any = {
      scheduledAt: {
        gte: startDate,
        lte: endDate,
      },
    };

    // Apply role-based filtering
    if (user.role === 'THERAPIST' && user.therapist) {
      baseWhere.therapistId = user.therapist.id;
    } else if (user.role === 'PATIENT' && user.patient) {
      baseWhere.patientId = user.patient.id;
    } else if (therapistId && user.role === 'ADMIN') {
      baseWhere.therapistId = therapistId;
    }

    // Get summary statistics
    const [
      totalSessions,
      completedSessions,
      cancelledSessions,
      totalRevenue,
      totalPatients,
      totalTherapists,
      popularTreatments,
      sessionsByStatus,
      revenueByTreatment,
      dailyStats,
      therapistPerformance,
      patientSatisfaction,
    ] = await Promise.all([
      // Total sessions
      prisma.therapySession.count({ where: baseWhere }),

      // Completed sessions
      prisma.therapySession.count({
        where: { ...baseWhere, status: SessionStatus.COMPLETED },
      }),

      // Cancelled sessions
      prisma.therapySession.count({
        where: { ...baseWhere, status: SessionStatus.CANCELLED },
      }),

      // Total revenue (completed sessions only)
      prisma.therapySession.aggregate({
        where: {
          ...baseWhere,
          status: SessionStatus.COMPLETED,
          treatment: { isNot: null },
        },
        _sum: { treatment: { price: true } },
      }),

      // Total unique patients
      prisma.therapySession.findMany({
        where: baseWhere,
        select: { patientId: true },
        distinct: ['patientId'],
      }),

      // Total unique therapists
      prisma.therapySession.findMany({
        where: baseWhere,
        select: { therapistId: true },
        distinct: ['therapistId'],
      }),

      // Popular treatments
      prisma.therapySession.groupBy({
        by: ['treatmentId'],
        where: { ...baseWhere, treatmentId: { not: null } },
        _count: { treatmentId: true },
        orderBy: { _count: { treatmentId: 'desc' } },
        take: 10,
      }),

      // Sessions by status
      prisma.therapySession.groupBy({
        by: ['status'],
        where: baseWhere,
        _count: { status: true },
      }),

      // Revenue by treatment
      prisma.therapySession.groupBy({
        by: ['treatmentId'],
        where: {
          ...baseWhere,
          status: SessionStatus.COMPLETED,
          treatmentId: { not: null },
        },
        _count: { treatmentId: true },
        _sum: { treatment: { price: true } },
      }),

      // Daily statistics for charts
      getDailyStats(baseWhere, startDate, endDate),

      // Therapist performance (admin only)
      user.role === 'ADMIN' ? getTherapistPerformance(baseWhere) : null,

      // Patient satisfaction (from reviews)
      getPatientSatisfaction(baseWhere),
    ]);

    // Calculate metrics
    const completionRate = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;
    const cancellationRate = totalSessions > 0 ? (cancelledSessions / totalSessions) * 100 : 0;
    const averageRevenue = completedSessions > 0 ? (totalRevenue._sum.treatment?.price || 0) / completedSessions : 0;

    // Enrich popular treatments with treatment details
    const treatmentIds = popularTreatments.map((pt:any) => pt.treatmentId).filter(Boolean);
    const treatments = await prisma.treatment.findMany({
      where: { id: { in: treatmentIds } },
    });

    const enrichedPopularTreatments = popularTreatments.map((pt:any) => {
      const treatment = treatments.find((t:any) => t.id === pt.treatmentId);
      return {
        ...pt,
        treatment: treatment ? {
          name: treatment.name,
          type: treatment.type,
          price: treatment.price,
        } : null,
      };
    });

    const analytics = {
      summary: {
        totalSessions,
        completedSessions,
        cancelledSessions,
        totalPatients: totalPatients.length,
        totalTherapists: totalTherapists.length,
        totalRevenue: totalRevenue._sum.treatment?.price || 0,
        completionRate: Math.round(completionRate * 100) / 100,
        cancellationRate: Math.round(cancellationRate * 100) / 100,
        averageRevenue: Math.round(averageRevenue * 100) / 100,
      },
      charts: {
        sessionsByStatus: sessionsByStatus.map((s:any) => ({
          status: s.status,
          count: s._count.status,
        })),
        popularTreatments: enrichedPopularTreatments,
        revenueByTreatment,
        dailyStats,
        ...(therapistPerformance && { therapistPerformance }),
        patientSatisfaction,
      },
      period: {
        start: startDate,
        end: endDate,
        period,
      },
    };

    return NextResponse.json({ analytics });
  } catch (error: any) {
    console.error('Analytics API error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function getDailyStats(baseWhere: any, startDate: Date, endDate: Date) {
  const sessions = await prisma.therapySession.findMany({
    where: baseWhere,
    include: { treatment: true },
    orderBy: { scheduledAt: 'asc' },
  });

  // Group by day
  const dailyStats: Record<string, any> = {};
  const currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    const dateKey = format(currentDate, 'yyyy-MM-dd');
    dailyStats[dateKey] = {
      date: dateKey,
      sessions: 0,
      completed: 0,
      cancelled: 0,
      revenue: 0,
    };
    currentDate.setDate(currentDate.getDate() + 1);
  }

  sessions.forEach((session:any) => {
    const dateKey = format(new Date(session.scheduledAt), 'yyyy-MM-dd');
    if (dailyStats[dateKey]) {
      dailyStats[dateKey].sessions++;
      if (session.status === SessionStatus.COMPLETED) {
        dailyStats[dateKey].completed++;
        dailyStats[dateKey].revenue += session.treatment?.price || 0;
      } else if (session.status === SessionStatus.CANCELLED) {
        dailyStats[dateKey].cancelled++;
      }
    }
  });

  return Object.values(dailyStats);
}

async function getTherapistPerformance(baseWhere: any) {
  const therapistStats = await prisma.therapySession.groupBy({
    by: ['therapistId'],
    where: baseWhere,
    _count: { therapistId: true },
    _avg: { duration: true },
  });

  const therapistIds = therapistStats.map((ts:any) => ts.therapistId);
  const therapists = await prisma.therapist.findMany({
    where: { id: { in: therapistIds } },
    include: {
      user: { select: { name: true, avatar: true } },
      reviews: {
        select: { rating: true },
      },
    },
  });

  return therapistStats.map((stat:any) => {
    const therapist = therapists.find((t:any) => t.id === stat.therapistId);
    const avgRating = therapist?.reviews.length
      ? therapist.reviews.reduce((sum:any, r:any) => sum + r.rating, 0) / therapist.reviews.length
      : 0;

    return {
      therapistId: stat.therapistId,
      name: therapist?.user.name || 'Unknown',
      avatar: therapist?.user.avatar,
      sessionsCount: stat._count.therapistId,
      avgDuration: Math.round(stat._avg.duration || 0),
      avgRating: Math.round(avgRating * 10) / 10,
    };
  }).sort((a:any, b:any) => b.sessionsCount - a.sessionsCount);
}

async function getPatientSatisfaction(baseWhere: any) {
  const reviews = await prisma.therapistReview.findMany({
    where: {
      createdAt: {
        gte: baseWhere.scheduledAt.gte,
        lte: baseWhere.scheduledAt.lte,
      },
    },
    select: { rating: true },
  });

  if (reviews.length === 0) {
    return {
      averageRating: 0,
      totalReviews: 0,
      distribution: {},
    };
  }

  const averageRating = reviews.reduce((sum:any, r:any) => sum + r.rating, 0) / reviews.length;

  const distribution = reviews.reduce((acc:any, review:any) => {
    acc[review.rating] = (acc[review.rating] || 0) + 1;
    return acc;
  }, {} as Record<number, number>);

  return {
    averageRating: Math.round(averageRating * 10) / 10,
    totalReviews: reviews.length,
    distribution,
  };
}