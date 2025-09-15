'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeftIcon,
  UserIcon,
  HeartIcon,
  DocumentTextIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  PencilIcon,
  PhoneIcon,
  EnvelopeIcon,
  MapPinIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import MainLayout from '@/components/Layout/MainLayout';
import Link from 'next/link';

interface PatientProfile {
  id: string;
  dateOfBirth: string;
  gender: string;
  doshaType?: string;
  address?: string;
  emergencyContact?: string;
  medicalHistory?: string;
  allergies?: string;
  currentMedications?: string;
  constitution?: {
    vata: number;
    pitta: number;
    kapha: number;
  };
  currentState?: {
    vata: number;
    pitta: number;
    kapha: number;
    lastAssessment?: string;
  };
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
    isActive: boolean;
    createdAt: string;
  };
  assessments: Array<{
    id: string;
    createdAt: string;
    vataScore: number;
    pittaScore: number;
    kaphaScore: number;
    stressLevel?: number;
    sleepQuality?: number;
    digestiveHealth?: number;
    energyLevel?: number;
    notes?: string;
  }>;
  sessions: Array<{
    id: string;
    scheduledAt: string;
    duration: number;
    status: string;
    therapist: {
      user: { name: string; };
    };
    treatment?: {
      name: string;
      type: string;
    };
  }>;
  vitals: Array<{
    id: string;
    recordedAt: string;
    weight?: number;
    height?: number;
    bloodPressure?: string;
    heartRate?: number;
    temperature?: number;
  }>;
}

const doshaColors = {
  VATA: 'from-blue-400 to-blue-600',
  PITTA: 'from-red-400 to-red-600',
  KAPHA: 'from-green-400 to-green-600',
  VATA_PITTA: 'from-purple-400 to-purple-600',
  PITTA_KAPHA: 'from-orange-400 to-orange-600',
  VATA_KAPHA: 'from-indigo-400 to-indigo-600',
  TRIDOSHIC: 'from-gray-400 to-gray-600',
};

export default function PatientProfilePage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const patientId = params.id as string;

  useEffect(() => {
    fetchPatientProfile();
  }, [patientId]);

  const fetchPatientProfile = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/patients?id=${patientId}`);
      setPatient(response.data.patient);
    } catch (error) {
      console.error('Failed to fetch patient profile:', error);
      toast.error('Failed to load patient profile');
      router.push('/patients');
    } finally {
      setLoading(false);
    }
  };

  // Check permissions
  const canView = user?.role === 'ADMIN' || 
    user?.role === 'THERAPIST' ||
    (user?.role === 'PATIENT' && user.patient?.id === patientId);

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full"
          />
        </div>
      </MainLayout>
    );
  }

  if (!patient || !canView) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            {!patient ? 'Patient not found' : 'Access denied'}
          </h2>
          <Link
            href="/patients"
            className="text-indigo-600 hover:text-indigo-700 font-medium"
          >
            Back to patients
          </Link>
        </div>
      </MainLayout>
    );
  }

  const canEdit = user?.role === 'ADMIN';
  const age = 20

  const tabs = [
    { id: 'overview', name: 'Overview', icon: UserIcon },
    { id: 'medical', name: 'Medical History', icon: HeartIcon },
    { id: 'assessments', name: 'Dosha Assessments', icon: DocumentTextIcon },
    { id: 'sessions', name: 'Sessions', icon: CalendarDaysIcon },
    { id: 'vitals', name: 'Vitals', icon: ChartBarIcon },
  ];

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link
              href="/patients"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{patient.user.name}</h1>
              <p className="mt-2 text-gray-600">
                Patient Profile • {age} years old • {patient.gender}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {canEdit && (
              <Link
                href={`/patients/${patientId}/edit`}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                <PencilIcon className="w-4 h-4 mr-2" />
                Edit Profile
              </Link>
            )}
            <Link
              href={`/sessions/new?patientId=${patientId}`}
              className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
            >
              <CalendarDaysIcon className="w-4 h-4 mr-2" />
              Schedule Session
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar - Patient Summary */}
          <div className="lg:col-span-1 space-y-6">
            {/* Patient Card */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <div className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-2xl">
                    {patient.user.name.charAt(0)}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{patient.user.name}</h3>
                <div className="flex items-center justify-center mt-2">
                  <div className={`w-3 h-3 rounded-full mr-2 ${
                    patient.user.isActive ? 'bg-green-400' : 'bg-gray-300'
                  }`} />
                  <span className="text-sm text-gray-600">
                    {patient.user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center space-x-3">
                  <EnvelopeIcon className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600 truncate">{patient.user.email}</span>
                </div>
                {patient.user.phone && (
                  <div className="flex items-center space-x-3">
                    <PhoneIcon className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{patient.user.phone}</span>
                  </div>
                )}
                {patient.address && (
                  <div className="flex items-start space-x-3">
                    <MapPinIcon className="w-4 h-4 text-gray-400 mt-0.5" />
                    <span className="text-sm text-gray-600">{patient.address}</span>
                  </div>
                )}
              </div>

              {patient.doshaType && (
                <div className="mt-6">
                  <div className={`w-full h-12 bg-gradient-to-r ${
                    doshaColors[patient.doshaType as keyof typeof doshaColors] || doshaColors.TRIDOSHIC
                  } rounded-lg flex items-center justify-center`}>
                    <span className="text-white font-semibold">
                      {patient.doshaType.replace('_', '-')} Dosha
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Stats */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Sessions:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {patient.sessions.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Assessments:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {patient.assessments.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Member Since:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {format(new Date(patient.user.createdAt), 'MMM yyyy')}
                  </span>
                </div>
                {patient.vitals.length > 0 && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Last Vitals:</span>
                    <span className="text-sm font-medium text-gray-900">
                      {format(new Date(patient.vitals[0].recordedAt), 'MMM dd')}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Emergency Contact */}
            {patient.emergencyContact && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-6">
                <div className="flex items-center mb-3">
                  <ExclamationTriangleIcon className="w-5 h-5 text-red-600 mr-2" />
                  <h3 className="text-lg font-semibold text-red-900">Emergency Contact</h3>
                </div>
                <p className="text-sm text-red-800">{patient.emergencyContact}</p>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Tab Navigation */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 mb-6">
              <div className="border-b border-gray-200">
                <nav className="flex space-x-8 px-6" aria-label="Tabs">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                        activeTab === tab.id
                          ? 'border-indigo-500 text-indigo-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      <span>{tab.name}</span>
                    </button>
                  ))}
                </nav>
              </div>

              {/* Tab Content */}
              <div className="p-6">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Personal Information</h3>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Date of Birth:</span>
                            <span className="text-sm font-medium text-gray-900">
                              {format(new Date(patient.dateOfBirth), 'MMM dd, yyyy')}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Age:</span>
                            <span className="text-sm font-medium text-gray-900">{age} years</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Gender:</span>
                            <span className="text-sm font-medium text-gray-900 capitalize">
                              {patient.gender.toLowerCase()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {patient.constitution && (
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 mb-3">Constitutional Balance</h3>
                          <div className="space-y-3">
                            <div>
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-blue-600 font-medium">Vata</span>
                                <span className="text-gray-900">{patient.constitution.vata}%</span>
                              </div>
                              <div className="w-full bg-blue-200 rounded-full h-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full"
                                  style={{ width: `${patient.constitution.vata}%` }}
                                ></div>
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-red-600 font-medium">Pitta</span>
                                <span className="text-gray-900">{patient.constitution.pitta}%</span>
                              </div>
                              <div className="w-full bg-red-200 rounded-full h-2">
                                <div
                                  className="bg-red-600 h-2 rounded-full"
                                  style={{ width: `${patient.constitution.pitta}%` }}
                                ></div>
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-green-600 font-medium">Kapha</span>
                                <span className="text-gray-900">{patient.constitution.kapha}%</span>
                              </div>
                              <div className="w-full bg-green-200 rounded-full h-2">
                                <div
                                  className="bg-green-600 h-2 rounded-full"
                                  style={{ width: `${patient.constitution.kapha}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Recent Activity */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Recent Activity</h3>
                      <div className="space-y-3">
                        {patient.sessions.slice(0, 3).map((session) => (
                          <div key={session.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {session.treatment?.name || 'General Session'}
                              </p>
                              <p className="text-xs text-gray-600">
                                with {session.therapist.user.name} • {format(new Date(session.scheduledAt), 'MMM dd, HH:mm')}
                              </p>
                            </div>
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              session.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                              session.status === 'SCHEDULED' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {session.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'medical' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-6">
                      {patient.medicalHistory && (
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 mb-3">Medical History</h3>
                          <div className="p-4 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-700 whitespace-pre-wrap">{patient.medicalHistory}</p>
                          </div>
                        </div>
                      )}

                      {patient.allergies && (
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 mb-3">Allergies</h3>
                          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-sm text-red-800 whitespace-pre-wrap">{patient.allergies}</p>
                          </div>
                        </div>
                      )}

                      {patient.currentMedications && (
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 mb-3">Current Medications</h3>
                          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm text-blue-800 whitespace-pre-wrap">{patient.currentMedications}</p>
                          </div>
                        </div>
                      )}

                      {!patient.medicalHistory && !patient.allergies && !patient.currentMedications && (
                        <div className="text-center py-8">
                          <HeartIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                          <p className="text-gray-500">No medical information recorded yet</p>
                          {canEdit && (
                            <Link
                              href={`/patients/${patientId}/edit`}
                              className="mt-2 inline-flex items-center text-indigo-600 hover:text-indigo-700"
                            >
                              Add medical information
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'assessments' && (
                  <div className="space-y-6">
                    {patient.assessments.length > 0 ? (
                      <>
                        <div className="flex justify-between items-center">
                          <h3 className="text-lg font-semibold text-gray-900">Dosha Assessments</h3>
                          <Link
                            href={`/assessments/dosha?patientId=${patientId}`}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
                          >
                            New Assessment
                          </Link>
                        </div>
                        <div className="space-y-4">
                          {patient.assessments.map((assessment, index) => (
                            <motion.div
                              key={assessment.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1 }}
                              className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
                            >
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <p className="font-medium text-gray-900">
                                    Assessment #{patient.assessments.length - index}
                                  </p>
                                  <p className="text-sm text-gray-600">
                                    {format(new Date(assessment.createdAt), 'MMM dd, yyyy HH:mm')}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-sm font-medium text-gray-900">
                                    Dominant: {assessment.vataScore > assessment.pittaScore && assessment.vataScore > assessment.kaphaScore ? 'Vata' :
                                             assessment.pittaScore > assessment.kaphaScore ? 'Pitta' : 'Kapha'}
                                  </p>
                                </div>
                              </div>
                              
                              <div className="grid grid-cols-3 gap-4 mb-3">
                                <div className="text-center">
                                  <div className="text-blue-600 font-medium text-sm">Vata</div>
                                  <div className="text-lg font-bold text-gray-900">{assessment.vataScore}</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-red-600 font-medium text-sm">Pitta</div>
                                  <div className="text-lg font-bold text-gray-900">{assessment.pittaScore}</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-green-600 font-medium text-sm">Kapha</div>
                                  <div className="text-lg font-bold text-gray-900">{assessment.kaphaScore}</div>
                                </div>
                              </div>

                              {(assessment.stressLevel || assessment.sleepQuality || assessment.digestiveHealth || assessment.energyLevel) && (
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                                  {assessment.stressLevel && (
                                    <div className="text-center p-2 bg-gray-50 rounded">
                                      <div className="text-gray-600">Stress</div>
                                      <div className="font-medium">{assessment.stressLevel}/10</div>
                                    </div>
                                  )}
                                  {assessment.sleepQuality && (
                                    <div className="text-center p-2 bg-gray-50 rounded">
                                      <div className="text-gray-600">Sleep</div>
                                      <div className="font-medium">{assessment.sleepQuality}/10</div>
                                    </div>
                                  )}
                                  {assessment.digestiveHealth && (
                                    <div className="text-center p-2 bg-gray-50 rounded">
                                      <div className="text-gray-600">Digestion</div>
                                      <div className="font-medium">{assessment.digestiveHealth}/10</div>
                                    </div>
                                  )}
                                  {assessment.energyLevel && (
                                    <div className="text-center p-2 bg-gray-50 rounded">
                                      <div className="text-gray-600">Energy</div>
                                      <div className="font-medium">{assessment.energyLevel}/10</div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {assessment.notes && (
                                <div className="mt-3 p-3 bg-gray-50 rounded">
                                  <p className="text-sm text-gray-700">{assessment.notes}</p>
                                </div>
                              )}
                            </motion.div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8">
                        <DocumentTextIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500 mb-4">No dosha assessments yet</p>
                        <Link
                          href={`/assessments/dosha?patientId=${patientId}`}
                          className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                        >
                          Create First Assessment
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'sessions' && (
                  <div className="space-y-6">
                    {patient.sessions.length > 0 ? (
                      <>
                        <div className="flex justify-between items-center">
                          <h3 className="text-lg font-semibold text-gray-900">Treatment Sessions</h3>
                          <Link
                            href={`/sessions/new?patientId=${patientId}`}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
                          >
                            Schedule Session
                          </Link>
                        </div>
                        <div className="space-y-3">
                          {patient.sessions.map((session, index) => (
                            <motion.div
                              key={session.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.05 }}
                              className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className="font-medium text-gray-900">
                                    {session.treatment?.name || 'General Session'}
                                  </h4>
                                  <p className="text-sm text-gray-600">
                                    {format(new Date(session.scheduledAt), 'EEEE, MMM dd, yyyy HH:mm')} • {session.duration} min
                                  </p>
                                  <p className="text-sm text-gray-600">
                                    Therapist: {session.therapist.user.name}
                                  </p>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                                    session.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                                    session.status === 'SCHEDULED' ? 'bg-blue-100 text-blue-800' :
                                    session.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-gray-100 text-gray-800'
                                  }`}>
                                    {session.status.replace('_', ' ')}
                                  </span>
                                  <Link
                                    href={`/sessions/${session.id}`}
                                    className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
                                  >
                                    View →
                                  </Link>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8">
                        <CalendarDaysIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500 mb-4">No sessions scheduled yet</p>
                        <Link
                          href={`/sessions/new?patientId=${patientId}`}
                          className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                        >
                          Schedule First Session
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'vitals' && (
                  <div className="space-y-6">
                    {patient.vitals.length > 0 ? (
                      <>
                        <div className="flex justify-between items-center">
                          <h3 className="text-lg font-semibold text-gray-900">Vital Signs</h3>
                          <Link
                            href={`/patients/${patientId}/vitals`}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
                          >
                            Record Vitals
                          </Link>
                        </div>
                        <div className="space-y-3">
                          {patient.vitals.map((vital, index) => (
                            <motion.div
                              key={vital.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.05 }}
                              className="p-4 border border-gray-200 rounded-lg"
                            >
                              <div className="flex justify-between items-start mb-3">
                                <p className="text-sm text-gray-600">
                                  {format(new Date(vital.recordedAt), 'MMM dd, yyyy HH:mm')}
                                </p>
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                {vital.weight && (
                                  <div className="text-center p-2 bg-blue-50 rounded">
                                    <div className="text-xs text-blue-600 font-medium">Weight</div>
                                    <div className="text-sm font-bold text-gray-900">{vital.weight} kg</div>
                                  </div>
                                )}
                                {vital.height && (
                                  <div className="text-center p-2 bg-green-50 rounded">
                                    <div className="text-xs text-green-600 font-medium">Height</div>
                                    <div className="text-sm font-bold text-gray-900">{vital.height} cm</div>
                                  </div>
                                )}
                                {vital.bloodPressure && (
                                  <div className="text-center p-2 bg-red-50 rounded">
                                    <div className="text-xs text-red-600 font-medium">BP</div>
                                    <div className="text-sm font-bold text-gray-900">{vital.bloodPressure}</div>
                                  </div>
                                )}
                                {vital.heartRate && (
                                  <div className="text-center p-2 bg-purple-50 rounded">
                                    <div className="text-xs text-purple-600 font-medium">Heart Rate</div>
                                    <div className="text-sm font-bold text-gray-900">{vital.heartRate} bpm</div>
                                  </div>
                                )}
                                {vital.temperature && (
                                  <div className="text-center p-2 bg-yellow-50 rounded">
                                    <div className="text-xs text-yellow-600 font-medium">Temperature</div>
                                    <div className="text-sm font-bold text-gray-900">{vital.temperature}°F</div>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8">
                        <ChartBarIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500 mb-4">No vital signs recorded yet</p>
                        <Link
                          href={`/patients/${patientId}/vitals`}
                          className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                        >
                          Record First Vitals
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}