'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  UserIcon,
  MapPinIcon,
  DocumentTextIcon,
  PencilIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import MainLayout from '@/components/Layout/MainLayout';
import Link from 'next/link';

interface SessionDetails {
  id: string;
  scheduledAt: string;
  duration: number;
  status: string;
  notes?: string;
  preInstructions?: string;
  postInstructions?: string;
  createdAt: string;
  updatedAt: string;
  patient: {
    id: string;
    user: {
      name: string;
      email: string;
      phone?: string;
      avatar?: string;
    };
    dateOfBirth: string;
    gender: string;
    doshaType?: string;
  };
  therapist: {
    id: string;
    user: {
      name: string;
      email: string;
      phone?: string;
      avatar?: string;
    };
    specializations: string[];
    experience: number;
    rating?: number;
  };
  treatment?: {
    id: string;
    name: string;
    type: string;
    duration: number;
    price: number;
    description?: string;
  };
  room?: {
    id: string;
    name: string;
    type: string;
    equipment: string[];
  };
}

const statusColors = {
  SCHEDULED: 'bg-blue-100 text-blue-800 border-blue-200',
  IN_PROGRESS: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  COMPLETED: 'bg-green-100 text-green-800 border-green-200',
  CANCELLED: 'bg-red-100 text-red-800 border-red-200',
  NO_SHOW: 'bg-gray-100 text-gray-800 border-gray-200',
  RESCHEDULED: 'bg-purple-100 text-purple-800 border-purple-200',
};

export default function SessionDetailsPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const [session, setSession] = useState<SessionDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  const sessionId = params.id as string;

  useEffect(() => {
    fetchSessionDetails();
  }, [sessionId]);

  const fetchSessionDetails = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/sessions/${sessionId}`);
      setSession(response.data.session);
    } catch (error) {
      console.error('Failed to fetch session details:', error);
      toast.error('Failed to load session details');
      router.push('/sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      setActionLoading(newStatus);
      await axios.patch(`/api/sessions/${sessionId}`, { status: newStatus });
      setSession(prev => prev ? { ...prev, status: newStatus } : null);
      toast.success(`Session ${newStatus.toLowerCase().replace('_', ' ')}`);
    } catch (error) {
      console.error('Failed to update session status:', error);
      toast.error('Failed to update session status');
    } finally {
      setActionLoading('');
    }
  };

  const handleDeleteSession = async () => {
    if (!confirm('Are you sure you want to delete this session? This action cannot be undone.')) {
      return;
    }

    try {
      setActionLoading('delete');
      await axios.delete(`/api/sessions/${sessionId}`);
      toast.success('Session deleted successfully');
      router.push('/sessions');
    } catch (error) {
      console.error('Failed to delete session:', error);
      toast.error('Failed to delete session');
    } finally {
      setActionLoading('');
    }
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

  if (!session) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Session not found</h2>
          <Link
            href="/sessions"
            className="text-indigo-600 hover:text-indigo-700 font-medium"
          >
            Back to sessions
          </Link>
        </div>
      </MainLayout>
    );
  }

  const canEdit = user?.role === 'ADMIN' || 
    (user?.role === 'THERAPIST' && user.therapist?.id === session.therapist.id) ||
    (user?.role === 'PATIENT' && user.patient?.id === session.patient.id);

  const canUpdateStatus = user?.role === 'ADMIN' || 
    (user?.role === 'THERAPIST' && user.therapist?.id === session.therapist.id);

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link
              href="/sessions"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Session Details</h1>
              <p className="mt-2 text-gray-600">
                {session.treatment?.name || 'General Session'} • {format(new Date(session.scheduledAt), 'MMM dd, yyyy HH:mm')}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {canEdit && (
              <Link
                href={`/sessions/${sessionId}/edit`}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                <PencilIcon className="w-4 h-4 mr-2" />
                Edit
              </Link>
            )}
            {canUpdateStatus && session.status === 'SCHEDULED' && (
              <>
                <button
                  onClick={() => handleStatusUpdate('IN_PROGRESS')}
                  disabled={actionLoading === 'IN_PROGRESS'}
                  className="inline-flex items-center px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50"
                >
                  <ClockIcon className="w-4 h-4 mr-2" />
                  Start Session
                </button>
                <button
                  onClick={() => handleStatusUpdate('COMPLETED')}
                  disabled={actionLoading === 'COMPLETED'}
                  className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  <CheckCircleIcon className="w-4 h-4 mr-2" />
                  Mark Complete
                </button>
              </>
            )}
            {canUpdateStatus && session.status === 'IN_PROGRESS' && (
              <button
                onClick={() => handleStatusUpdate('COMPLETED')}
                disabled={actionLoading === 'COMPLETED'}
                className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                <CheckCircleIcon className="w-4 h-4 mr-2" />
                Complete Session
              </button>
            )}
            {user?.role === 'ADMIN' && (
              <button
                onClick={handleDeleteSession}
                disabled={actionLoading === 'delete'}
                className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                <TrashIcon className="w-4 h-4 mr-2" />
                Delete
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Session Overview */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Session Overview</h2>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${
                    statusColors[session.status as keyof typeof statusColors] ||
                    statusColors.SCHEDULED
                  }`}
                >
                  {session.status.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <CalendarIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Date & Time</p>
                      <p className="text-sm text-gray-600">
                        {format(new Date(session.scheduledAt), 'EEEE, MMM dd, yyyy')}
                      </p>
                      <p className="text-sm text-gray-600">
                        {format(new Date(session.scheduledAt), 'HH:mm')} ({session.duration} minutes)
                      </p>
                    </div>
                  </div>

                  {session.room && (
                    <div className="flex items-start space-x-3">
                      <MapPinIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Room</p>
                        <p className="text-sm text-gray-600">{session.room.name}</p>
                        <p className="text-sm text-gray-500">{session.room.type}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {session.treatment && (
                    <div className="flex items-start space-x-3">
                      <DocumentTextIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Treatment</p>
                        <p className="text-sm text-gray-600">{session.treatment.name}</p>
                        <p className="text-sm text-green-600 font-medium">₹{session.treatment.price}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start space-x-3">
                    <ClockIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Created</p>
                      <p className="text-sm text-gray-600">
                        {format(new Date(session.createdAt), 'MMM dd, yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {session.notes && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="text-sm font-medium text-gray-900 mb-2">Session Notes</h3>
                  <p className="text-sm text-gray-600">{session.notes}</p>
                </div>
              )}
            </div>

            {/* Instructions */}
            {(session.preInstructions || session.postInstructions) && (
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-6">Treatment Instructions</h2>
                
                <div className="space-y-6">
                  {session.preInstructions && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
                        <DocumentTextIcon className="w-4 h-4 mr-2 text-blue-600" />
                        Pre-Treatment Instructions
                      </h3>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm text-blue-800">{session.preInstructions}</p>
                      </div>
                    </div>
                  )}

                  {session.postInstructions && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
                        <DocumentTextIcon className="w-4 h-4 mr-2 text-green-600" />
                        Post-Treatment Instructions
                      </h3>
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <p className="text-sm text-green-800">{session.postInstructions}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Treatment Details */}
            {session.treatment && (
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-6">Treatment Information</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {session.treatment.name}
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">
                      {session.treatment.description}
                    </p>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Type:</span>
                        <span className="text-sm font-medium text-gray-900">
                          {session.treatment.type}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Duration:</span>
                        <span className="text-sm font-medium text-gray-900">
                          {session.treatment.duration} minutes
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Price:</span>
                        <span className="text-sm font-medium text-green-600">
                          ₹{session.treatment.price}
                        </span>
                      </div>
                    </div>
                  </div>

                  {session.room && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">Room Details</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Room:</span>
                          <span className="text-sm font-medium text-gray-900">
                            {session.room.name}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Type:</span>
                          <span className="text-sm font-medium text-gray-900">
                            {session.room.type}
                          </span>
                        </div>
                        {session.room.equipment.length > 0 && (
                          <div>
                            <span className="text-sm text-gray-600">Equipment:</span>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {session.room.equipment.map((equipment, index) => (
                                <span
                                  key={index}
                                  className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700"
                                >
                                  {equipment}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Patient Info */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <UserIcon className="w-5 h-5 mr-2 text-indigo-600" />
                Patient Information
              </h2>
              
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold">
                      {session.patient.user.name.charAt(0)}
                    </span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {session.patient.user.name}
                  </h3>
                  <p className="text-sm text-gray-600">{session.patient.user.email}</p>
                  {session.patient.user.phone && (
                    <p className="text-sm text-gray-600">{session.patient.user.phone}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Gender:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {session.patient.gender}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Date of Birth:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {format(new Date(session.patient.dateOfBirth), 'MMM dd, yyyy')}
                  </span>
                </div>
                {session.patient.doshaType && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Dosha Type:</span>
                    <span className="text-sm font-medium text-purple-600">
                      {session.patient.doshaType}
                    </span>
                  </div>
                )}
              </div>

              <Link
                href={`/patients/${session.patient.id}`}
                className="mt-4 block w-full text-center py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors text-sm font-medium"
              >
                View Full Profile
              </Link>
            </div>

            {/* Therapist Info */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <UserIcon className="w-5 h-5 mr-2 text-green-600" />
                Therapist Information
              </h2>
              
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold">
                      {session.therapist.user.name.charAt(0)}
                    </span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {session.therapist.user.name}
                  </h3>
                  <p className="text-sm text-gray-600">{session.therapist.user.email}</p>
                  {session.therapist.user.phone && (
                    <p className="text-sm text-gray-600">{session.therapist.user.phone}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Experience:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {session.therapist.experience} years
                  </span>
                </div>
                {session.therapist.rating && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Rating:</span>
                    <span className="text-sm font-medium text-yellow-600">
                      ⭐ {session.therapist.rating.toFixed(1)}
                    </span>
                  </div>
                )}
              </div>

              {session.therapist.specializations.length > 0 && (
                <div className="mt-4">
                  <span className="text-sm text-gray-600">Specializations:</span>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {session.therapist.specializations.map((spec, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <Link
                href={`/therapists/${session.therapist.id}`}
                className="mt-4 block w-full text-center py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors text-sm font-medium"
              >
                View Full Profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}