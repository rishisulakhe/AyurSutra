import { prisma } from './prisma';
import { SessionStatus } from './types';
import { addMinutes, isWithinInterval, parseISO } from 'date-fns';

export interface AvailableSlot {
  start: Date;
  end: Date;
  therapistId: string;
  roomId: string;
}

export interface SchedulingConstraints {
  therapistId?: string;
  treatmentId?: string;
  preferredDate?: Date;
  preferredTime?: string;
  duration?: number;
}

export class SchedulingService {
  /**
   * Find available slots for scheduling
   */
  static async findAvailableSlots(
    constraints: SchedulingConstraints,
    daysToCheck: number = 14
  ): Promise<AvailableSlot[]> {
    const startDate = constraints.preferredDate || new Date();
    const endDate = addMinutes(startDate, daysToCheck * 24 * 60);
    const duration = constraints.duration || 60;

    // Get therapists (filtered if specified)
    const therapists = await prisma.therapist.findMany({
      where: constraints.therapistId ? { id: constraints.therapistId } : {},
      include: { user: true },
    });

    // Get available rooms
    const rooms = await prisma.room.findMany({
      where: { isActive: true },
    });

    // Get existing sessions in the time range
    const existingSessions = await prisma.therapySession.findMany({
      where: {
        scheduledAt: {
          gte: startDate,
          lte: endDate,
        },
        status: {
          not: SessionStatus.CANCELLED,
        },
      },
    });

    const availableSlots: AvailableSlot[] = [];

    // Check each day
    for (let day = 0; day < daysToCheck; day++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(currentDate.getDate() + day);
      const dayName = currentDate.toISOString().toLocaleLowerCase().substring(0, 3); // mon, tue, etc.

      // Check each therapist
      for (const therapist of therapists) {
        if (!therapist.availability) continue;

        const dayAvailability = (therapist.availability as any)[dayName];
        if (!dayAvailability || dayAvailability.off) continue;

        const dayStart = parseISO(`${currentDate.toISOString().split('T')[0]}T${dayAvailability.start}:00`);
        const dayEnd = parseISO(`${currentDate.toISOString().split('T')[0]}T${dayAvailability.end}:00`);

        // Generate time slots for this therapist on this day
        let slotStart = dayStart;
        while (addMinutes(slotStart, duration) <= dayEnd) {
          const slotEnd = addMinutes(slotStart, duration);

          // Check if this slot conflicts with existing sessions
          const hasConflict = existingSessions.some((session:any) => {
            const sessionStart = new Date(session.scheduledAt);
            const sessionEnd = addMinutes(sessionStart, session.duration);
            
            return (
              (session.therapistId === therapist.id || session.roomId) &&
              (
                isWithinInterval(slotStart, { start: sessionStart, end: sessionEnd }) ||
                isWithinInterval(slotEnd, { start: sessionStart, end: sessionEnd }) ||
                isWithinInterval(sessionStart, { start: slotStart, end: slotEnd })
              )
            );
          });

          if (!hasConflict) {
            // Find an available room for this slot
            const availableRoom = rooms.find((room:any) => {
              return !existingSessions.some((session:any) => {
                if (session.roomId !== room.id) return false;
                
                const sessionStart = new Date(session.scheduledAt);
                const sessionEnd = addMinutes(sessionStart, session.duration);
                
                return (
                  isWithinInterval(slotStart, { start: sessionStart, end: sessionEnd }) ||
                  isWithinInterval(slotEnd, { start: sessionStart, end: sessionEnd }) ||
                  isWithinInterval(sessionStart, { start: slotStart, end: slotEnd })
                );
              });
            });

            if (availableRoom) {
              availableSlots.push({
                start: slotStart,
                end: slotEnd,
                therapistId: therapist.id,
                roomId: availableRoom.id,
              });
            }
          }

          // Move to next 30-minute slot
          slotStart = addMinutes(slotStart, 30);
        }
      }
    }

    return availableSlots.sort((a, b) => a.start.getTime() - b.start.getTime());
  }

  /**
   * Get intelligent scheduling suggestions
   */
  static async getSmartSuggestions(
    patientId: string,
    treatmentId: string,
    preferredDate?: Date
  ): Promise<AvailableSlot[]> {
    // Get patient's history for personalized suggestions
    const patientHistory = await prisma.therapySession.findMany({
      where: {
        patientId,
        status: SessionStatus.COMPLETED,
      },
      include: {
        therapist: true,
        treatment: true,
      },
      orderBy: { scheduledAt: 'desc' },
      take: 10,
    });

    // Get treatment details
    const treatment = await prisma.treatment.findUnique({
      where: { id: treatmentId },
    });

    if (!treatment) return [];

    // Get patient's dosha assessment for therapist matching
    const latestAssessment = await prisma.doshaAssessment.findFirst({
      where: { patientId },
      orderBy: { createdAt: 'desc' },
    });

    // Find therapists specialized in this treatment
    const specializedTherapists = await prisma.therapist.findMany({
      where: {
        specializations: {
          has: treatment.type,
        },
      },
      include: { user: true },
    });

    // Score therapists based on patient history and specialization
    const therapistScores = specializedTherapists.map((therapist:any) => {
      let score = 0;
      
      // Bonus for previous successful treatments
      const previousSessions = patientHistory.filter((session:any) => 
        session.therapistId === therapist.id
      );
      score += previousSessions.length * 10;
      
      // Bonus for high rating
      score += (therapist.rating || 0) * 5;
      
      // Bonus for experience
      score += therapist.experience;
      
      return { therapist, score };
    });

    // Get top 3 therapists
    const topTherapists = therapistScores
      .sort((a:any, b:any) => b.score - a.score)
      .slice(0, 3)
      .map((item:any) => item.therapist.id);

    // Find available slots with preferred therapists
    const constraints: SchedulingConstraints = {
      treatmentId,
      preferredDate,
      duration: treatment.duration,
    };

    const allSlots = await this.findAvailableSlots(constraints);
    
    // Prioritize slots with top therapists
    return allSlots.sort((a, b) => {
      const aTherapistIndex = topTherapists.indexOf(a.therapistId);
      const bTherapistIndex = topTherapists.indexOf(b.therapistId);
      
      if (aTherapistIndex !== -1 && bTherapistIndex !== -1) {
        return aTherapistIndex - bTherapistIndex;
      }
      if (aTherapistIndex !== -1) return -1;
      if (bTherapistIndex !== -1) return 1;
      
      return a.start.getTime() - b.start.getTime();
    }).slice(0, 20); // Return top 20 suggestions
  }

  /**
   * Check if rescheduling is possible
   */
  static async canReschedule(sessionId: string): Promise<boolean> {
    const session = await prisma.therapySession.findUnique({
      where: { id: sessionId },
    });

    if (!session) return false;

    const now = new Date();
    const sessionTime = new Date(session.scheduledAt);
    const hoursDifference = (sessionTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Allow rescheduling if session is more than 24 hours away
    return hoursDifference > 24;
  }

  /**
   * Suggest alternative slots for rescheduling
   */
  static async suggestRescheduleOptions(sessionId: string): Promise<AvailableSlot[]> {
    const session = await prisma.therapySession.findUnique({
      where: { id: sessionId },
      include: {
        treatment: true,
      },
    });

    if (!session) return [];

    // Find slots with same therapist first, then any available therapist
    const sameTherapistSlots = await this.findAvailableSlots({
      therapistId: session.therapistId,
      treatmentId: session.treatmentId || undefined,
      duration: session.duration,
    });

    const anyTherapistSlots = await this.findAvailableSlots({
      treatmentId: session.treatmentId || undefined,
      duration: session.duration,
    });

    // Combine and deduplicate
    const allSlots = [...sameTherapistSlots];
    anyTherapistSlots.forEach(slot => {
      if (!allSlots.some(existing => 
        existing.start.getTime() === slot.start.getTime() && 
        existing.therapistId === slot.therapistId
      )) {
        allSlots.push(slot);
      }
    });

    return allSlots.slice(0, 15);
  }
}