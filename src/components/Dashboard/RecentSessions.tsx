'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  CalendarIcon,
  ClockIcon,
  UserIcon,
  MapPinIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';

interface Session {
  id: string;
  scheduledAt: string;
  duration: number;
  status: string;
  patient: {
    user: {
      name: string;
      avatar?: string;
    };
  };
  therapist: {
    user: {
      name: string;
      avatar?: string;
    };
  };
  treatment?: {
    name: string;
    type: string;
  };
  room?: {
    name: string;
  };
}

interface RecentSessionsProps {
  sessions: Session[];
}

const statusColors = {
  SCHEDULED: 'bg-blue-100 text-blue-800 border-blue-200',
  IN_PROGRESS: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  COMPLETED: 'bg-green-100 text-green-800 border-green-200',
  CANCELLED: 'bg-red-100 text-red-800 border-red-200',
  NO_SHOW: 'bg-gray-100 text-gray-800 border-gray-200',
  RESCHEDULED: 'bg-purple-100 text-purple-800 border-purple-200',
};

export default function RecentSessions({ sessions }: RecentSessionsProps) {
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Recent Sessions</h2>
          <p className="text-gray-600 text-sm mt-1">Latest therapy sessions overview</p>
        </div>
        <Link
          href="/sessions"
          className="flex items-center text-sm text-indigo-600 hover:text-indigo-700 font-medium"
        >
          View all
          <ArrowRightIcon className="w-4 h-4 ml-1" />
        </Link>
      </div>

      <div className="space-y-4">
        {sessions.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <CalendarIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No recent sessions found</p>
            <Link
              href="/sessions/new"
              className="inline-flex items-center mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <CalendarIcon className="w-4 h-4 mr-2" />
              Schedule Session
            </Link>
          </motion.div>
        ) : (
          sessions.map((session, index) => (
            <motion.div
              key={session.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.01, y: -2 }}
              className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all duration-200"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold text-sm">
                          {session.patient.user.name.charAt(0)}
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-gray-900 truncate">
                        {session.treatment?.name || 'General Session'}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {session.patient.user.name} • {session.therapist.user.name}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        statusColors[session.status as keyof typeof statusColors] ||
                        statusColors.SCHEDULED
                      }`}
                    >
                      {session.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-gray-600">
                    <div className="flex items-center">
                      <CalendarIcon className="w-4 h-4 mr-1 text-gray-400" />
                      {format(new Date(session.scheduledAt), 'MMM dd, yyyy')}
                    </div>
                    <div className="flex items-center">
                      <ClockIcon className="w-4 h-4 mr-1 text-gray-400" />
                      {format(new Date(session.scheduledAt), 'HH:mm')}
                    </div>
                    <div className="flex items-center">
                      <UserIcon className="w-4 h-4 mr-1 text-gray-400" />
                      {session.duration} min
                    </div>
                    {session.room && (
                      <div className="flex items-center">
                        <MapPinIcon className="w-4 h-4 mr-1 text-gray-400" />
                        {session.room.name}
                      </div>
                    )}
                  </div>
                </div>

                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                  <Link
                    href={`/sessions/${session.id}`}
                    className="ml-4 p-2 text-gray-400 hover:text-indigo-600 transition-colors"
                  >
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {sessions.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-6 pt-4 border-t border-gray-200"
        >
          <Link
            href="/sessions"
            className="block w-full text-center py-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
          >
            View all sessions
          </Link>
        </motion.div>
      )}
    </div>
  );
}