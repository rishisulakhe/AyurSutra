import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';
import { NotificationService } from '@/lib/notifications';

// Import from custom types as fallback if Prisma client not generated
let NotificationType: any;
try {
  NotificationType = require('@prisma/client').NotificationType;
} catch {
  NotificationType = require('@/lib/types').NotificationType;
}

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const unreadOnly = searchParams.get('unreadOnly') === 'true';
    const type = searchParams.get('type');

    const skip = (page - 1) * limit;

    let whereClause: any = {
      userId: user.id,
    };

    if (unreadOnly) {
      whereClause.isRead = false;
    }

    if (type && Object.values(NotificationType).includes(type)) {
      whereClause.type = type;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.notification.count({ where: whereClause }),
      prisma.notification.count({
        where: {
          userId: user.id,
          isRead: false,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('Notifications GET error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only admin and therapists can create notifications for others
    if (user.role === 'PATIENT') {
      return NextResponse.json(
        { error: 'Patients cannot create notifications for others' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      userId,
      type,
      title,
      message,
      data,
      scheduledFor,
      channels = ['in_app'],
    } = body;

    // Validate required fields
    if (!userId || !type || !title || !message) {
      return NextResponse.json({
        error: 'User ID, type, title, and message are required',
      }, { status: 400 });
    }

    // Validate notification type
    if (!Object.values(NotificationType).includes(type)) {
      return NextResponse.json({
        error: 'Invalid notification type',
        validTypes: Object.values(NotificationType),
      }, { status: 400 });
    }

    // Verify target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'Target user not found' }, { status: 404 });
    }

    const notification = await NotificationService.create({
      userId,
      type: type,
      title,
      message,
      data,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
      channels,
    });

    return NextResponse.json({
      success: true,
      notification,
      message: 'Notification created successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Notifications POST error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const body = await request.json();
    const { id, isRead, readAll } = body;

    if (readAll) {
      // Mark all notifications as read for the user
      const updateResult = await prisma.notification.updateMany({
        where: {
          userId: user.id,
          isRead: false,
        },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        updatedCount: updateResult.count,
        message: `${updateResult.count} notifications marked as read`,
      });
    }

    if (!id) {
      return NextResponse.json(
        { error: 'Notification ID is required' },
        { status: 400 }
      );
    }

    // Verify notification belongs to user
    const notification = await prisma.notification.findFirst({
      where: {
        id,
        userId: user.id,
      },
    });

    if (!notification) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    const updatedNotification = await prisma.notification.update({
      where: { id },
      data: {
        isRead: isRead !== undefined ? isRead : true,
        readAt: isRead !== false ? new Date() : null,
      },
    });

    return NextResponse.json({
      success: true,
      notification: updatedNotification,
      message: 'Notification updated successfully',
    });
  } catch (error: any) {
    console.error('Notifications PUT error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined 
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const body = await request.json();
    const { id, deleteAll } = body;

    if (deleteAll) {
      // Delete all read notifications for the user
      const deleteResult = await prisma.notification.deleteMany({
        where: {
          userId: user.id,
          isRead: true,
        },
      });

      return NextResponse.json({
        success: true,
        deletedCount: deleteResult.count,
        message: `${deleteResult.count} notifications deleted`,
      });
    }

    if (!id) {
      return NextResponse.json(
        { error: 'Notification ID is required' },
        { status: 400 }
      );
    }

    // Verify notification belongs to user
    const notification = await prisma.notification.findFirst({
      where: {
        id,
        userId: user.id,
      },
    });

    if (!notification) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    await prisma.notification.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error: any) {
    console.error('Notifications DELETE error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined 
    }, { status: 500 });
  }
}

// Get notification statistics for dashboard
export async function PATCH(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'stats') {
      const stats = await Promise.all([
        // Total notifications
        prisma.notification.count({
          where: { userId: user.id },
        }),
        // Unread notifications
        prisma.notification.count({
          where: { userId: user.id, isRead: false },
        }),
        // Notifications by type (last 30 days)
        prisma.notification.groupBy({
          by: ['type'],
          where: {
            userId: user.id,
            createdAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
          },
          _count: { type: true },
        }),
        // Recent notifications
        prisma.notification.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
      ]);

      return NextResponse.json({
        success: true,
        stats: {
          total: stats[0],
          unread: stats[1],
          byType: stats[2],
          recent: stats[3],
        },
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Notifications PATCH error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined 
    }, { status: 500 });
  }
}