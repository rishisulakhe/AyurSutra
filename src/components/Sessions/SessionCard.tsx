'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  CalendarIcon,
  ClockIcon,
  UserIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  PhoneIcon,
  ChatBubbleLeftIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { useRoleCheck } from '../Auth/RoleGuard';
import axios from 'axios';
import { toast } from 'react-hot-toast';

interface Session {
  id: string;
  scheduledAt: string;
  duration: number;
  status: string;
  notes?: string;
  patient: {
    id: string;
    user: {
      name: string;
      email: string;
      avatar?: string;
    };
  };
  therapist: {
    id: string;
    user: {
      name: string;
      email: string;
      avatar?: string;
    };
  };
  treatment?: {
    id: string;
    name: string;
    type: string;
    price: number;
  };
  room?: {
    id: string;
    name: string;
  };
}

interface SessionCardProps {
  session: Session;
  viewMode: 'grid' | 'list';
  onUpdate: (session: Session) => void;
  onDelete: (sessionId: string) => void;
}

const statusConfig = {
  SCHEDULED: {
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: '📅',
  },
  IN_PROGRESS: {
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    icon: '⏳',
  },
  COMPLETED: {
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: '✅',
  },
  CANCELLED: {
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: '❌',
  },
  NO_SHOW: {
    color: 'bg-gray-100 text-gray-800 border-gray-200',
    icon: '👻',
  },
  RESCHEDULED: {
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: '🔄',
  },
};

export default function SessionCard({ session, viewMode, onUpdate, onDelete }: SessionCardProps) {
  const { user } = useAuth();
  const { isAdmin, isAdminOrTherapist } = useRoleCheck();
  const [loading, setLoading] = useState(false);

  const status = statusConfig[session.status as keyof typeof statusConfig] || statusConfig.SCHEDULED;
  const isUpcoming = new Date(session.scheduledAt) > new Date();
  const canEdit = isAdminOrTherapist || (user?.role === 'PATIENT' && isUpcoming);
  const canDelete = isAdmin;

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      setLoading(true);
      const response = await axios.put(`/api/sessions/${session.id}`, {
        status: newStatus,
      });
      onUpdate(response.data.session);
      toast.success('Session status updated');
    } catch (error) {
      console.error('Error updating session:', error);
      toast.error('Failed to update session');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this session?')) return;

    try {
      setLoading(true);
      await axios.delete(`/api/sessions/${session.id}`);
      onDelete(session.id);
      toast.success('Session deleted');
    } catch (error) {
      console.error('Error deleting session:', error);
      toast.error('Failed to delete session');
    } finally {
      setLoading(false);
    }
  };

  if (viewMode === 'list') {
    return (
      <motion.div
        whileHover={{ y: -2 }}
        className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-lg transition-all duration-200"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 flex-1">
            {/* Avatar */}
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <span className="text-white font-semibold">
                  {session.patient.user.name.charAt(0)}
                </span>
              </div>
            </div>

            {/* Session Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-3 mb-1">
                <h3 className="text-lg font-semibold text-gray-900 truncate">
                  {session.treatment?.name || 'General Session'}
                </h3>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${status.color}`}>
                  <span className="mr-1">{status.icon}</span>
                  {session.status.replace('_', ' ')}
                </span>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                <div className="flex items-center">
                  <UserIcon className="w-4 h-4 mr-1 text-gray-400" />
                  {session.patient.user.name}
                </div>
                <div className="flex items-center">
                  <CalendarIcon className="w-4 h-4 mr-1 text-gray-400" />
                  {format(new Date(session.scheduledAt), 'MMM dd, yyyy')}
                </div>
                <div className="flex items-center">
                  <ClockIcon className="w-4 h-4 mr-1 text-gray-400" />
                  {format(new Date(session.scheduledAt), 'HH:mm')} ({session.duration}m)
                </div>
                {session.room && (
                  <div className="flex items-center">
                    <MapPinIcon className="w-4 h-4 mr-1 text-gray-400" />
                    {session.room.name}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-2">
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                href={`/sessions/${session.id}`}
                className="p-2 text-gray-500 hover:text-indigo-600 transition-colors"
              >
                <EyeIcon className="w-4 h-4" />
              </Link>
            </motion.div>
            
            {canEdit! && (
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  href={`/sessions/${session.id}/edit`}
                  className="p-2 text-gray-500 hover:text-blue-600 transition-colors"
                >
                  <PencilIcon className="w-4 h-4" />
                </Link>
              </motion.div>
            )}
            
            {canDelete! && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleDelete}
                disabled={loading}
                className="p-2 text-gray-500 hover:text-red-600 transition-colors disabled:opacity-50"
              >
                <TrashIcon className="w-4 h-4" />
              </motion.button>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  // Grid view
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-all duration-300"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <span className="text-white font-semibold text-sm">
                {session.patient.user.name.charAt(0)}
              </span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 text-sm">
                {session.patient.user.name}
              </h3>
              <p className="text-xs text-gray-500">
                with {session.therapist.user.name}
              </p>
            </div>
          </div>
          
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${status.color}`}>
            <span className="mr-1">{status.icon}</span>
            {session.status.replace('_', ' ')}
          </span>
        </div>

        <h2 className="text-lg font-bold text-gray-900 mb-2">
          {session.treatment?.name || 'General Session'}
        </h2>
        
        <div className="text-sm text-gray-600 space-y-2">
          <div className="flex items-center">
            <CalendarIcon className="w-4 h-4 mr-2 text-gray-400" />
            {format(new Date(session.scheduledAt), 'EEEE, MMMM dd, yyyy')}
          </div>
          <div className="flex items-center">
            <ClockIcon className="w-4 h-4 mr-2 text-gray-400" />
            {format(new Date(session.scheduledAt), 'HH:mm')} • {session.duration} minutes
          </div>
          {session.room && (
            <div className="flex items-center">
              <MapPinIcon className="w-4 h-4 mr-2 text-gray-400" />
              {session.room.name}
            </div>
          )}
          {session.treatment?.price && (
            <div className="flex items-center">
              <CurrencyDollarIcon className="w-4 h-4 mr-2 text-gray-400" />
              ₹{session.treatment.price.toLocaleString()}
            </div>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-4">
        {session.notes && (
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 mb-1">Notes</h4>
            <p className="text-sm text-gray-600 line-clamp-2">{session.notes}</p>
          </div>
        )}

        {/* Quick Actions for Status Update */}
        {isAdminOrTherapist! && session.status === 'SCHEDULED' && (
          <div className="mb-4">
            <div className="flex space-x-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleStatusUpdate('IN_PROGRESS')}
                disabled={loading}
                className="flex-1 px-3 py-2 text-xs bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition-colors disabled:opacity-50"
              >
                Start Session
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleStatusUpdate('COMPLETED')}
                disabled={loading}
                className="flex-1 px-3 py-2 text-xs bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors disabled:opacity-50"
              >
                Mark Complete
              </motion.button>
            </div>
          </div>
        )}

        {isAdminOrTherapist! && session.status === 'IN_PROGRESS' && (
          <div className="mb-4">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleStatusUpdate('COMPLETED')}
              disabled={loading}
              className="w-full px-3 py-2 text-xs bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors disabled:opacity-50"
            >
              Complete Session
            </motion.button>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                href={`/sessions/${session.id}`}
                className="flex items-center px-3 py-1.5 text-xs bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors"
              >
                <EyeIcon className="w-3 h-3 mr-1" />
                View
              </Link>
            </motion.div>
            
            {canEdit! && (
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  href={`/sessions/${session.id}/edit`}
                  className="flex items-center px-3 py-1.5 text-xs bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <PencilIcon className="w-3 h-3 mr-1" />
                  Edit
                </Link>
              </motion.div>
            )}
          </div>

          <div className="flex items-center space-x-1">
            {/* Contact Actions */}
            {(isAdminOrTherapist! || user?.patient?.id === session.patient.id) && (
              <>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="p-1.5 text-gray-500 hover:text-green-600 transition-colors"
                  title="Call"
                >
                  <PhoneIcon className="w-4 h-4" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="p-1.5 text-gray-500 hover:text-blue-600 transition-colors"
                  title="Message"
                >
                  <ChatBubbleLeftIcon className="w-4 h-4" />
                </motion.button>
              </>
            )}
            
            {canDelete! && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleDelete}
                disabled={loading}
                className="p-1.5 text-gray-500 hover:text-red-600 transition-colors disabled:opacity-50"
                title="Delete"
              >
                <TrashIcon className="w-4 h-4" />
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </motion.div>
  );
}