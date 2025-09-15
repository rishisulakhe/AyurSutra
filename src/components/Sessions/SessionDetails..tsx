'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  CalendarIcon,
  ClockIcon,
  UserIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  DocumentTextIcon,
  PencilIcon,
  TrashIcon,
  PhoneIcon,
  ChatBubbleLeftIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
  PrinterIcon,
  ShareIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { useRoleCheck } from '../Auth/RoleGuard';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../Layout/LoadingSpinner';

interface SessionDetailsProps {
  sessionId: string;
}

interface Session {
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
    price: number;
    description?: string;
    duration: number;
  };
  room?: {
    id: string;
    name: string;
    type: string;
  };
}

const statusConfig = {
  SCHEDULED: {
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: CheckCircleIcon,
    bgColor: 'from-blue-50 to-blue-100',
  },
  IN_PROGRESS: {
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    icon: ClockIcon,
    bgColor: 'from-yellow-50 to-yellow-100',
  },
  COMPLETED: {
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: CheckCircleIcon,
    bgColor: 'from-green-50 to-green-100',
  },
  CANCELLED: {
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: XCircleIcon,
    bgColor: 'from-red-50 to-red-100',
  },
  NO_SHOW: {
    color: 'bg-gray-100 text-gray-800 border-gray-200',
    icon: ExclamationCircleIcon,
    bgColor: 'from-gray-50 to-gray-100',
  },
  RESCHEDULED: {
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: ArrowPathIcon,
    bgColor: 'from-purple-50 to-purple-100',
  },
};

export default function SessionDetails({ sessionId }: SessionDetailsProps) {
  const { user } = useAuth();
  const { isAdmin, isAdminOrTherapist } = useRoleCheck();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchSession();
  }, [sessionId]);

  const fetchSession = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/sessions/${sessionId}`);
      setSession(response.data.session);
    } catch (error) {
      console.error('Error fetching session:', error);
      toast.error('Failed to load session details');
      router.push('/sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    if (!session) return;

    try {
      setActionLoading(true);
      const response = await axios.put(`/api/sessions/${sessionId}`, {
        status: newStatus,
      });
      setSession(response.data.session);
      toast.success('Session status updated');
    } catch (error) {
      console.error('Error updating session:', error);
      toast.error('Failed to update session');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!session || !confirm('Are you sure you want to delete this session?')) return;

    try {
      setActionLoading(true);
      await axios.delete(`/api/sessions/${sessionId}`);
      toast.success('Session deleted');
      router.push('/sessions');
    } catch (error) {
      console.error('Error deleting session:', error);
      toast.error('Failed to delete session');
    } finally {
      setActionLoading(false);
    }
  };

  const canEdit = isAdminOrTherapist || (user?.role === 'PATIENT' && new Date(session?.scheduledAt || '') > new Date());
  const canDelete = isAdmin;
  const canUpdateStatus = isAdminOrTherapist;

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" text="Loading session details..." />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="text-center py-12">
        <ExclamationCircleIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Session Not Found</h3>
        <p className="text-gray-500 mb-6">The session you're looking for doesn't exist.</p>
        <button
          onClick={() => router.push('/sessions')}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Back to Sessions
        </button>
      </div>
    );
  }

  const status = statusConfig[session.status as keyof typeof statusConfig] || statusConfig.SCHEDULED;
  const StatusIcon = status.icon;
  const isUpcoming = new Date(session.scheduledAt) > new Date();
  const isPast = new Date(session.scheduledAt) < new Date();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`bg-gradient-to-r ${status.bgColor} rounded-2xl shadow-lg border border-gray-200 p-6`}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-4">
            <div className="w-16 h-16 bg-white rounded-xl shadow-md flex items-center justify-center">
              <StatusIcon className="w-8 h-8 text-gray-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {session.treatment?.name || 'General Session'}
              </h1>
              <div className="flex items-center space-x-3 mb-3">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${status.color}`}>
                  {session.status.replace('_', ' ')}
                </span>
                <span className="text-sm text-gray-600">
                  Session ID: {session.id.slice(-8)}
                </span>
              </div>
              <div className="flex items-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center">
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {format(new Date(session.scheduledAt), 'EEEE, MMMM dd, yyyy')}
                </div>
                <div className="flex items-center">
                  <ClockIcon className="w-4 h-4 mr-2" />
                  {format(new Date(session.scheduledAt), 'HH:mm')} ({session.duration} min)
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
              title="Print"
            >
              <PrinterIcon className="w-5 h-5" />
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
              title="Share"
            >
              <ShareIcon className="w-5 h-5" />
            </motion.button>

            {canEdit! && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push(`/sessions/${sessionId}/edit`)}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <PencilIcon className="w-4 h-4 mr-2" />
                Edit
              </motion.button>
            )}

            {canDelete! && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleDelete}
                disabled={actionLoading}
                className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                <TrashIcon className="w-4 h-4 mr-2" />
                Delete
              </motion.button>
            )}
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Participants */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Participants</h2>
            
            <div className="space-y-4">
              {/* Patient */}
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold">
                      {session.patient.user.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">{session.patient.user.name}</h3>
                    <p className="text-sm text-gray-600">Patient</p>
                    {session.patient.doshaType && (
                      <p className="text-xs text-blue-600">Dosha: {session.patient.doshaType}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="p-2 text-gray-500 hover:text-green-600 transition-colors"
                  >
                    <PhoneIcon className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="p-2 text-gray-500 hover:text-blue-600 transition-colors"
                  >
                    <ChatBubbleLeftIcon className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>

              {/* Therapist */}
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold">
                      {session.therapist.user.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">{session.therapist.user.name}</h3>
                    <p className="text-sm text-gray-600">Therapist</p>
                    <p className="text-xs text-green-600">
                      {session.therapist.experience} years • {session.therapist.specializations.join(', ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {session.therapist.rating && (
                    <div className="text-xs text-gray-500">
                      ⭐ {session.therapist.rating.toFixed(1)}
                    </div>
                  )}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="p-2 text-gray-500 hover:text-green-600 transition-colors"
                  >
                    <PhoneIcon className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="p-2 text-gray-500 hover:text-blue-600 transition-colors"
                  >
                    <ChatBubbleLeftIcon className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Treatment Details */}
          {session.treatment && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Treatment Details</h2>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Treatment</p>
                  <p className="font-medium text-gray-900">{session.treatment.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Type</p>
                  <p className="font-medium text-gray-900">{session.treatment.type}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Duration</p>
                  <p className="font-medium text-gray-900">{session.treatment.duration} minutes</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Price</p>
                  <p className="font-medium text-gray-900">₹{session.treatment.price.toLocaleString()}</p>
                </div>
              </div>

              {session.treatment.description && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600">Description</p>
                  <p className="text-gray-900 mt-1">{session.treatment.description}</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Instructions */}
          {(session.preInstructions || session.postInstructions) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Instructions</h2>
              
              <div className="space-y-4">
                {session.preInstructions && (
                  <div className="p-4 bg-amber-50 rounded-lg">
                    <h3 className="font-medium text-amber-800 mb-2">Pre-Treatment</h3>
                    <p className="text-sm text-amber-700">{session.preInstructions}</p>
                  </div>
                )}
                
                {session.postInstructions && (
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h3 className="font-medium text-green-800 mb-2">Post-Treatment</h3>
                    <p className="text-sm text-green-700">{session.postInstructions}</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Notes */}
          {session.notes && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Session Notes</h2>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-gray-700">{session.notes}</p>
              </div>
            </motion.div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          {canUpdateStatus! && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              
              <div className="space-y-3">
                {session.status === 'SCHEDULED' && isUpcoming && (
                  <>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleStatusUpdate('IN_PROGRESS')}
                      disabled={actionLoading}
                      className="w-full flex items-center justify-center px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50"
                    >
                      <ClockIcon className="w-4 h-4 mr-2" />
                      Start Session
                    </motion.button>
                    
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleStatusUpdate('CANCELLED')}
                      disabled={actionLoading}
                      className="w-full flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                    >
                      <XCircleIcon className="w-4 h-4 mr-2" />
                      Cancel Session
                    </motion.button>
                  </>
                )}

                {session.status === 'IN_PROGRESS' && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleStatusUpdate('COMPLETED')}
                    disabled={actionLoading}
                    className="w-full flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    <CheckCircleIcon className="w-4 h-4 mr-2" />
                    Complete Session
                  </motion.button>
                )}

                {session.status === 'SCHEDULED' && isPast && (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleStatusUpdate('NO_SHOW')}
                    disabled={actionLoading}
                    className="w-full flex items-center justify-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
                  >
                    <ExclamationCircleIcon className="w-4 h-4 mr-2" />
                    Mark No Show
                  </motion.button>
                )}
              </div>
            </motion.div>
          )}

          {/* Session Info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Session Info</h3>
            
            <div className="space-y-3">
              {session.room && (
                <div className="flex items-center">
                  <MapPinIcon className="w-4 h-4 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{session.room.name}</p>
                    <p className="text-xs text-gray-500">{session.room.type} Room</p>
                  </div>
                </div>
              )}
              
              <div className="flex items-center">
                <CalendarIcon className="w-4 h-4 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {format(new Date(session.createdAt), 'MMM dd, yyyy')}
                  </p>
                  <p className="text-xs text-gray-500">Session created</p>
                </div>
              </div>

              <div className="flex items-center">
                <DocumentTextIcon className="w-4 h-4 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {format(new Date(session.updatedAt), 'MMM dd, yyyy')}
                  </p>
                  <p className="text-xs text-gray-500">Last updated</p>
                </div>
              </div>

              {session.treatment?.price && (
                <div className="flex items-center">
                  <CurrencyDollarIcon className="w-4 h-4 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      ₹{session.treatment.price.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">Session fee</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Related Actions */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Related Actions</h3>
            
            <div className="space-y-3">
              <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                View Patient Profile
              </button>
              <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                Schedule Follow-up
              </button>
              <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                Send Reminder
              </button>
              <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                Add to Calendar
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}