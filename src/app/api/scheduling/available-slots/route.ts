import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/auth';
import { SchedulingService } from '@/lib/scheduling';

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);

    const therapistId = searchParams.get('therapistId');
    const treatmentId = searchParams.get('treatmentId');
    const preferredDate = searchParams.get('preferredDate');
    const duration = searchParams.get('duration');
    const daysToCheck = searchParams.get('daysToCheck') || '14';
    const smart = searchParams.get('smart') === 'true';

    // For smart suggestions, we need patient context
    if (smart && user.role === 'PATIENT' && user.patient && treatmentId) {
      const suggestions = await SchedulingService.getSmartSuggestions(
        user.patient.id,
        treatmentId,
        preferredDate ? new Date(preferredDate) : undefined
      );

      return NextResponse.json({ 
        slots: suggestions,
        type: 'smart_suggestions' 
      });
    }

    // Regular available slots
    const constraints = {
      therapistId: therapistId || undefined,
      treatmentId: treatmentId || undefined,
      preferredDate: preferredDate ? new Date(preferredDate) : undefined,
      duration: duration ? parseInt(duration) : undefined,
    };

    const slots = await SchedulingService.findAvailableSlots(
      constraints,
      parseInt(daysToCheck)
    );

    return NextResponse.json({ 
      slots,
      type: 'available_slots' 
    });
  } catch (error: any) {
    console.error('Scheduling API error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}