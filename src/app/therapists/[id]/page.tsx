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
  StarIcon,
  CalendarDaysIcon,
  AcademicCapIcon,
  ClockIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { format } from 'date-fns';
import MainLayout from '@/components/Layout/MainLayout';
import Link from 'next/link';

interface TherapistProfile {
  id: string;
  licenseNumber: string;
  specializations: string[];
  experience: number;
  rating?: number;
  bio?: string;
  availability?: any;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
    isActive: boolean;
    createdAt: string;
  };
  sessions: Array<{
    id: string;
    scheduledAt: string;
    duration: number;
    status: string;
    patient: {
      user: { name: string; };
    };
    treatment?: {
      name: string;
      type: string;
    };
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    comment?: string;
    createdAt: string;
    patient: {
      user: { name: string; };
    };
  }>;
  _count: {
    sessions: number;
    reviews: number;
  };
}

const specializationColors = {
  PANCHAKARMA: 'bg-purple-100 text-purple-800 border-purple-200',
  ABHYANGA: 'bg-blue-100 text-blue-800 border-blue-200',
  SHIRODHARA: 'bg-green-100 text-green-800 border-green-200',
  UDVARTANA: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  KIZHI: 'bg-red-100 text-red-800 border-red-200',
  CONSULTATION: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  YOGA_THERAPY: 'bg-pink-100 text-pink-800 border-pink-200',
  MEDITATION: 'bg-gray-100 text-gray-800 border-gray-200',
};

const weekDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export default function TherapistProfilePage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const [therapist, setTherapist] = useState<TherapistProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const therapistId = params.id as string;

  useEffect(() => {
    fetchTherapistProfile();
  }, [therapistId]);

  const fetchTherapistProfile = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/therapists?id=${therapistId}`);
      setTherapist(response.data.therapist);
    } catch (error) {
      console.error('Failed to fetch therapist profile:', error);
      toast.error('Failed to load therapist profile');
      router.push('/therapists');
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating: number, size: 'sm' | 'md' | 'lg' = 'sm') => {
    const stars = [];
    const sizeClass = size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-5 h-5' : 'w-6 h-6';
    
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i}>
          {i <= rating ? (
            <StarIconSolid className={`${sizeClass} text-yellow-400`} />
          ) : (
            <StarIcon className={`${sizeClass} text-gray-300`} />
          )}
        </span>
      );
    }
    return <div className="flex items-center space-x-1">{stars}</div>;
  };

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

  if (!therapist) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Therapist not found</h2>
          <Link
            href="/therapists"
            className="text-indigo-600 hover:text-indigo-700 font-medium"
          >
            Back to therapists
          </Link>
        </div>
      </MainLayout>
    );
  }

  const tabs = [
    { id: 'overview', name: 'Overview', icon: UserIcon },
    { id: 'availability', name: 'Availability', icon: ClockIcon },
    { id: 'sessions', name: 'Sessions', icon: CalendarDaysIcon },
    { id: 'reviews', name: 'Reviews', icon: StarIcon },
  ];

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link
              href="/therapists"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{therapist.user.name}</h1>
              <p className="mt-2 text-gray-600">
                Licensed Ayurvedic Practitioner • {therapist.experience} years experience
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {user?.role === 'PATIENT' && (
              <Link
                href={`/sessions/new?therapistId=${therapistId}`}
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
              >
                <CalendarDaysIcon className="w-4 h-4 mr-2" />
                Book Session
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar - Therapist Summary */}
          <div className="lg:col-span-1 space-y-6">
            {/* Therapist Card */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <div className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-2xl">
                    {therapist.user.name.charAt(0)}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{therapist.user.name}</h3>
                <div className="flex items-center justify-center mt-2">
                  <CheckBadgeIcon className="w-5 h-5 text-green-500 mr-2" />
                  <span className="text-sm text-gray-600">Verified Practitioner</span>
                </div>
                <div className="flex items-center justify-center mt-2">
                  <div className={`w-3 h-3 rounded-full mr-2 ${
                    therapist.user.isActive ? 'bg-green-400' : 'bg-gray-300'
                  }`} />
                  <span className="text-sm text-gray-600">
                    {therapist.user.isActive ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center space-x-3">
                  <EnvelopeIcon className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600 truncate">{therapist.user.email}</span>
                </div>
                {therapist.user.phone && (
                  <div className="flex items-center space-x-3">
                    <PhoneIcon className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{therapist.user.phone}</span>
                  </div>
                )}
                <div className="flex items-center space-x-3">
                  <AcademicCapIcon className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">License: {therapist.licenseNumber}</span>
                </div>
              </div>

              {/* Rating Display */}
              <div className="mt-6 text-center">
                <div className="flex items-center justify-center mb-2">
                  {renderStars(Math.round(therapist.rating || 0), 'md')}
                </div>
                <p className="text-2xl font-bold text-gray-900">{(therapist.rating || 0).toFixed(1)}</p>
                <p className="text-sm text-gray-600">
                  Based on {therapist._count.reviews} reviews
                </p>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Sessions:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {therapist._count.sessions}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Experience:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {therapist.experience} years
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Reviews:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {therapist._count.reviews}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Member Since:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {format(new Date(therapist.user.createdAt), 'MMM yyyy')}
                  </span>
                </div>
              </div>
            </div>

            {/* Specializations */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Specializations</h3>
              <div className="flex flex-wrap gap-2">
                {therapist.specializations.map((spec, index) => (
                  <span
                    key={index}
                    className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${
                      specializationColors[spec as keyof typeof specializationColors] ||
                      'bg-gray-100 text-gray-800 border-gray-200'
                    }`}
                  >
                    {spec.replace('_', ' ')}
                  </span>
                ))}
              </div>
            </div>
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
                    {/* Bio */}
                    {therapist.bio && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">About</h3>
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <p className="text-gray-700 whitespace-pre-wrap">{therapist.bio}</p>
                        </div>
                      </div>
                    )}

                    {/* Experience Highlights */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Experience Highlights</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600 mb-1">
                            {therapist.experience}+
                          </div>
                          <div className="text-sm text-blue-800">Years of Practice</div>
                        </div>
                        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                          <div className="text-2xl font-bold text-green-600 mb-1">
                            {therapist._count.sessions}
                          </div>
                          <div className="text-sm text-green-800">Sessions Completed</div>
                        </div>
                        <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                          <div className="text-2xl font-bold text-purple-600 mb-1">
                            {therapist.specializations.length}
                          </div>
                          <div className="text-sm text-purple-800">Specializations</div>
                        </div>
                      </div>
                    </div>

                    {/* Recent Activity */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Recent Sessions</h3>
                      <div className="space-y-3">
                        {therapist.sessions.slice(0, 3).map((session) => (
                          <div key={session.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {session.treatment?.name || 'General Session'}
                              </p>
                              <p className="text-xs text-gray-600">
                                {session.patient.user.name} • {format(new Date(session.scheduledAt), 'MMM dd, HH:mm')}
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

                {activeTab === 'availability' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900">Weekly Schedule</h3>
                    {therapist.availability ? (
                      <div className="grid grid-cols-1 gap-3">
                        {weekDays.map((day) => {
                          const dayData = therapist.availability[day];
                          return (
                            <div key={day} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                              <div className="font-medium text-gray-900 capitalize w-24">
                                {day}
                              </div>
                              <div className="flex-1 mx-4">
                                {dayData?.off ? (
                                  <span className="text-red-600 font-medium">Unavailable</span>
                                ) : dayData?.start && dayData?.end ? (
                                  <div className="flex items-center space-x-2">
                                    <span className="text-green-600 font-medium">
                                      {dayData.start} - {dayData.end}
                                    </span>
                                    <div className="flex-1 bg-green-100 h-2 rounded-full">
                                      <div className="bg-green-500 h-2 rounded-full w-full"></div>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-gray-500">Not set</span>
                                )}
                              </div>
                              <div className={`w-3 h-3 rounded-full ${
                                dayData?.off ? 'bg-red-400' : 
                                dayData?.start ? 'bg-green-400' : 'bg-gray-300'
                              }`} />
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <ClockIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">Availability schedule not set</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'sessions' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-semibold text-gray-900">Session History</h3>
                      <span className="text-sm text-gray-600">
                        {therapist._count.sessions} total sessions
                      </span>
                    </div>
                    {therapist.sessions.length > 0 ? (
                      <div className="space-y-3">
                        {therapist.sessions.map((session, index) => (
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
                                  Patient: {session.patient.user.name}
                                </p>
                              </div>
                              <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                                session.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                                session.status === 'SCHEDULED' ? 'bg-blue-100 text-blue-800' :
                                session.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {session.status.replace('_', ' ')}
                              </span>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <CalendarDaysIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">No sessions found</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-semibold text-gray-900">Patient Reviews</h3>
                      <div className="text-center">
                        <div className="flex items-center space-x-2">
                          {renderStars(Math.round(therapist.rating || 0), 'md')}
                          <span className="text-lg font-bold text-gray-900">
                            {(therapist.rating || 0).toFixed(1)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">
                          {therapist._count.reviews} reviews
                        </p>
                      </div>
                    </div>
                    
                    {therapist.reviews.length > 0 ? (
                      <div className="space-y-4">
                        {therapist.reviews.map((review, index) => (
                          <motion.div
                            key={review.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="p-4 border border-gray-200 rounded-lg"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-start space-x-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
                                  <span className="text-white font-semibold text-sm">
                                    {review.patient.user.name.charAt(0)}
                                  </span>
                                </div>
                                <div>
                                  <h4 className="font-medium text-gray-900">
                                    {review.patient.user.name}
                                  </h4>
                                  <p className="text-sm text-gray-600">
                                    {format(new Date(review.createdAt), 'MMM dd, yyyy')}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-1">
                                {renderStars(review.rating)}
                              </div>
                            </div>
                            
                            {review.comment && (
                              <p className="text-gray-700 ml-13">
                                "{review.comment}"
                              </p>
                            )}
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <StarIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">No reviews yet</p>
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