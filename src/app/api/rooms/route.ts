import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';
import { RoomType } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    
    const id = searchParams.get('id');
    const type = searchParams.get('type');
    const available = searchParams.get('available') === 'true';
    const date = searchParams.get('date');
    const duration = parseInt(searchParams.get('duration') || '60');

    // If specific room ID is requested
    if (id) {
      const room = await prisma.room.findUnique({
        where: { id },
        include: {
          sessions: {
            where: {
              scheduledAt: {
                gte: new Date(),
              },
            },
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
              treatment: true,
            },
            orderBy: { scheduledAt: 'asc' },
            take: 20,
          },
          _count: {
            select: { sessions: true },
          },
        },
      });

      if (!room) {
        return NextResponse.json({ error: 'Room not found' }, { status: 404 });
      }

      return NextResponse.json({ room });
    }

    // List rooms
    let whereClause: any = {};

    if (type) {
      whereClause.type = type as RoomType;
    }

    if (available !== undefined) {
      whereClause.isActive = available;
    }

    const rooms = await prisma.room.findMany({
      where: whereClause,
      include: {
        _count: {
          select: { sessions: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    // If date and duration provided, filter by availability
    if (date && available) {
      const requestedDate = new Date(date);
      const endTime = new Date(requestedDate.getTime() + duration * 60 * 1000);

      const conflictingSessions = await prisma.therapySession.findMany({
        where: {
          scheduledAt: {
            lt: endTime,
          },
          status: {
            not: 'CANCELLED',
          },
        },
        select: { roomId: true, scheduledAt: true, duration: true },
      });

      const unavailableRoomIds = new Set();
      conflictingSessions.forEach((session:any) => {
        if (session.roomId) {
          const sessionEnd = new Date(
            new Date(session.scheduledAt).getTime() + session.duration * 60 * 1000
          );
          if (
            requestedDate < sessionEnd &&
            endTime > new Date(session.scheduledAt)
          ) {
            unavailableRoomIds.add(session.roomId);
          }
        }
      });

      const availableRooms = rooms.filter((room:any) => !unavailableRoomIds.has(room.id));
      return NextResponse.json({ rooms: availableRooms });
    }

    return NextResponse.json({ rooms });
  } catch (error: any) {
    console.error('Rooms GET error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only admin can create rooms
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only admins can create rooms' },
        { status: 403 }
      );
    }

    const {
      name,
      type,
      capacity,
      equipment,
    } = await request.json();

    // Validate required fields
    if (!name || !type) {
      return NextResponse.json({
        error: 'Name and type are required',
      }, { status: 400 });
    }

    const room = await prisma.room.create({
      data: {
        name,
        type: type as RoomType,
        capacity: capacity || 1,
        equipment: equipment || [],
      },
    });

    return NextResponse.json({
      success: true,
      room,
      message: 'Room created successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Rooms POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only admin can update rooms
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only admins can update rooms' },
        { status: 403 }
      );
    }

    const { id, ...updateData } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Room ID is required' },
        { status: 400 }
      );
    }

    const existingRoom = await prisma.room.findUnique({
      where: { id },
    });

    if (!existingRoom) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const updatedRoom = await prisma.room.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      room: updatedRoom,
      message: 'Room updated successfully',
    });
  } catch (error: any) {
    console.error('Rooms PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await authenticate(request);
    
    // Only admin can delete rooms
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only admins can delete rooms' },
        { status: 403 }
      );
    }

    const { id } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Room ID is required' },
        { status: 400 }
      );
    }

    // Check if room has future sessions
    const futureSessionsCount = await prisma.therapySession.count({
      where: {
        roomId: id,
        scheduledAt: {
          gt: new Date(),
        },
        status: {
          not: 'CANCELLED',
        },
      },
    });

    if (futureSessionsCount > 0) {
      return NextResponse.json({
        error: 'Cannot delete room with future sessions scheduled',
      }, { status: 400 });
    }

    await prisma.room.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Room deleted successfully',
    });
  } catch (error: any) {
    console.error('Rooms DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}