import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/auth';
import { DoshaType } from '@/lib/types';

interface DoshaCalculationResult {
  doshaType: DoshaType;
  scores: {
    vata: number;
    pitta: number;
    kapha: number;
  };
  percentages: {
    vata: number;
    pitta: number;
    kapha: number;
  };
}

export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get('patientId');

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

    const assessments = await prisma.doshaAssessment.findMany({
      where: { patientId: targetPatientId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    const patient = await prisma.patient.findUnique({
      where: { id: targetPatientId },
      include: {
        user: {
          select: { name: true, email: true },
        },
      },
    });

    return NextResponse.json({
      assessments,
      patient: patient ? {
        id: patient.id,
        name: patient.user.name,
        currentDoshaType: patient.doshaType,
        constitution: patient.constitution,
        currentState: patient.currentState,
      } : null,
    });
  } catch (error: any) {
    console.error('Dosha Assessment GET error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await authenticate(request);
    const {
      patientId,
      vataScore,
      pittaScore,
      kaphaScore,
      stressLevel,
      sleepQuality,
      digestiveHealth,
      energyLevel,
      notes,
      questionnaire,
    } = await request.json();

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

    // Validate scores
    if (
      typeof vataScore !== 'number' ||
      typeof pittaScore !== 'number' ||
      typeof kaphaScore !== 'number' ||
      vataScore < 0 || vataScore > 100 ||
      pittaScore < 0 || pittaScore > 100 ||
      kaphaScore < 0 || kaphaScore > 100
    ) {
      return NextResponse.json({
        error: 'All dosha scores must be numbers between 0 and 100',
      }, { status: 400 });
    }

    // Calculate dosha type and percentages
    const doshaResult = calculateDoshaType(vataScore, pittaScore, kaphaScore);

    // Create the assessment
    const assessment = await prisma.doshaAssessment.create({
      data: {
        patientId: targetPatientId,
        vataScore,
        pittaScore,
        kaphaScore,
        stressLevel: stressLevel || null,
        sleepQuality: sleepQuality || null,
        digestiveHealth: digestiveHealth || null,
        energyLevel: energyLevel || null,
        notes,
      },
    });

    // Update patient's current state
    await prisma.patient.update({
      where: { id: targetPatientId },
      data: {
        doshaType: doshaResult.doshaType,
        currentState: {
          vata: doshaResult.percentages.vata,
          pitta: doshaResult.percentages.pitta,
          kapha: doshaResult.percentages.kapha,
          lastAssessment: new Date(),
        },
      },
    });

    // Get recommendations based on dosha type
    const recommendations = generateDoshaRecommendations(doshaResult);

    return NextResponse.json({
      success: true,
      assessment,
      doshaResult,
      recommendations,
      message: 'Dosha assessment completed successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Dosha Assessment POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function calculateDoshaType(vata: number, pitta: number, kapha: number): DoshaCalculationResult {
  const total = vata + pitta + kapha;
  
  const percentages = {
    vata: Math.round((vata / total) * 100),
    pitta: Math.round((pitta / total) * 100),
    kapha: Math.round((kapha / total) * 100),
  };

  const scores = { vata, pitta, kapha };
  
  // Determine primary dosha type
  const sortedScores = [
    { type: 'vata', score: vata },
    { type: 'pitta', score: pitta },
    { type: 'kapha', score: kapha },
  ].sort((a, b) => b.score - a.score);

  let doshaType: DoshaType;

  // If all three are nearly equal (within 10% of each other)
  const difference1 = Math.abs(sortedScores[0].score - sortedScores[1].score);
  const difference2 = Math.abs(sortedScores[1].score - sortedScores[2].score);
  
  if (difference1 <= total * 0.1 && difference2 <= total * 0.1) {
    doshaType = DoshaType.TRIDOSHIC;
  }
  // If top two are close (within 15% of each other)
  else if (difference1 <= total * 0.15) {
    const primary = sortedScores[0].type;
    const secondary = sortedScores[1].type;
    
    if ((primary === 'vata' && secondary === 'pitta') || 
        (primary === 'pitta' && secondary === 'vata')) {
      doshaType = DoshaType.VATA_PITTA;
    } else if ((primary === 'pitta' && secondary === 'kapha') || 
               (primary === 'kapha' && secondary === 'pitta')) {
      doshaType = DoshaType.PITTA_KAPHA;
    } else {
      doshaType = DoshaType.VATA_KAPHA;
    }
  }
  // Single dominant dosha
  else {
    switch (sortedScores[0].type) {
      case 'vata':
        doshaType = DoshaType.VATA;
        break;
      case 'pitta':
        doshaType = DoshaType.PITTA;
        break;
      case 'kapha':
        doshaType = DoshaType.KAPHA;
        break;
      default:
        doshaType = DoshaType.TRIDOSHIC;
    }
  }

  return { doshaType, scores, percentages };
}

function generateDoshaRecommendations(doshaResult: DoshaCalculationResult) {
  const { doshaType } = doshaResult;
  
  const recommendations = {
    diet: [] as string[],
    lifestyle: [] as string[],
    treatments: [] as string[],
    yoga: [] as string[],
    meditation: [] as string[],
  };

  // Base recommendations on dominant dosha(s)
  if (doshaType === DoshaType.VATA || doshaType === DoshaType.VATA_PITTA || doshaType === DoshaType.VATA_KAPHA) {
    recommendations.diet.push(
      'Favor warm, cooked foods over cold or raw',
      'Include healthy fats like ghee and sesame oil',
      'Eat at regular times and avoid skipping meals',
      'Choose sweet, sour, and salty tastes'
    );
    recommendations.lifestyle.push(
      'Maintain regular daily routines',
      'Get adequate rest and sleep',
      'Practice gentle, calming exercises',
      'Avoid excessive travel and overstimulation'
    );
    recommendations.treatments.push('Abhyanga (oil massage)', 'Shirodhara', 'Steam therapy');
    recommendations.yoga.push('Gentle Hatha yoga', 'Restorative poses', 'Sun salutations (slow)');
    recommendations.meditation.push('Guided meditation', 'Body scan meditation', 'Mantra meditation');
  }

  if (doshaType === DoshaType.PITTA || doshaType === DoshaType.VATA_PITTA || doshaType === DoshaType.PITTA_KAPHA) {
    recommendations.diet.push(
      'Choose cooling foods and drinks',
      'Avoid spicy, sour, and fermented foods',
      'Eat plenty of fresh fruits and vegetables',
      'Favor sweet, bitter, and astringent tastes'
    );
    recommendations.lifestyle.push(
      'Avoid excessive heat and sun exposure',
      'Practice moderation in all activities',
      'Engage in cooling, non-competitive exercises',
      'Manage stress and anger through relaxation'
    );
    recommendations.treatments.push('Sheetali pranayama', 'Cooling herbal treatments', 'Moonlight meditation');
    recommendations.yoga.push('Moon salutations', 'Forward folds', 'Cooling pranayama');
    recommendations.meditation.push('Cooling visualization', 'Loving-kindness meditation', 'Walking meditation in nature');
  }

  if (doshaType === DoshaType.KAPHA || doshaType === DoshaType.VATA_KAPHA || doshaType === DoshaType.PITTA_KAPHA) {
    recommendations.diet.push(
      'Choose light, warm, and spicy foods',
      'Reduce dairy and sweet foods',
      'Eat your largest meal at midday',
      'Favor pungent, bitter, and astringent tastes'
    );
    recommendations.lifestyle.push(
      'Engage in regular vigorous exercise',
      'Wake up early and avoid daytime naps',
      'Stay active and avoid sedentary habits',
      'Seek variety and new experiences'
    );
    recommendations.treatments.push('Dry brushing', 'Udvartana (powder massage)', 'Steam therapy');
    recommendations.yoga.push('Dynamic Vinyasa flow', 'Backbends', 'Energizing pranayama');
    recommendations.meditation.push('Active meditation', 'Breath of fire', 'Movement meditation');
  }

  return recommendations;
}