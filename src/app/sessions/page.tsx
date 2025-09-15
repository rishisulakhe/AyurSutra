'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  CalendarDaysIcon,
  PlusIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  CalendarIcon,
  ClockIcon,
  UserIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import MainLayout from '@/components/Layout/MainLayout';
interface Session {
  id: string;
  scheduledAt: string;
  duration: number;
  status: string;
  notes?: string;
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
    price: number;
  };
  room?: {
    name: string;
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

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'NO_SHOW', label: 'No Show' },
  { value: 'RESCHEDULED', label: 'Rescheduled' },
];

export default function SessionsPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    fetchSessions();
  }, [statusFilter, dateFilter]);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (dateFilter) {
        const date = new Date(dateFilter);
        params.append('from', date.toISOString());
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        params.append('to', nextDay.toISOString());
      }

      const response = await axios.get(`/api/sessions?${params.toString()}`);
      setSessions(response.data.sessions || []);
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const filteredSessions = sessions.filter(session => {
    const searchMatch = 
      session.patient.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.therapist.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.treatment?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.room?.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    return searchMatch;
  });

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

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Sessions</h1>
            <p className="mt-2 text-gray-600">
              Manage and track all therapy sessions
            </p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <Link
              href="/sessions/calendar"
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              <CalendarDaysIcon className="w-4 h-4 mr-2" />
              Calendar View
            </Link>
            <Link
              href="/sessions/new"
              className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              New Session
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search sessions..."
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Status Filter */}
            <div className="relative">
              <select
                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Filter */}
            <div className="relative">
              <input
                type="date"
                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>

            {/* Clear Filters */}
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('');
                setDateFilter('');
              }}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Sessions List */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
          {filteredSessions.length === 0 ? (
            <div className="text-center py-12">
              <CalendarDaysIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No sessions found</h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || statusFilter || dateFilter
                  ? 'Try adjusting your filters'
                  : 'Get started by scheduling your first session'
                }
              </p>
              <Link
                href="/sessions/new"
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                Schedule Session
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredSessions.map((session, index) => (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.01, y: -2 }}
                  className="p-6 hover:bg-gray-50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-3">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
                            <span className="text-white font-semibold text-sm">
                              {session.patient.user.name.charAt(0)}
                            </span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-semibold text-gray-900 truncate">
                            {session.treatment?.name || 'General Session'}
                          </h3>
                          <p className="text-sm text-gray-600">
                            {session.patient.user.name} • {session.therapist.user.name}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${
                            statusColors[session.status as keyof typeof statusColors] ||
                            statusColors.SCHEDULED
                          }`}
                        >
                          {session.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <CalendarIcon className="w-4 h-4 mr-2 text-gray-400" />
                          {format(new Date(session.scheduledAt), 'MMM dd, yyyy')}
                        </div>
                        <div className="flex items-center">
                          <ClockIcon className="w-4 h-4 mr-2 text-gray-400" />
                          {format(new Date(session.scheduledAt), 'HH:mm')} ({session.duration}m)
                        </div>
                        {session.room && (
                          <div className="flex items-center">
                            <MapPinIcon className="w-4 h-4 mr-2 text-gray-400" />
                            {session.room.name}
                          </div>
                        )}
                        {session.treatment && (
                          <div className="flex items-center">
                            <span className="text-green-600 font-medium">
                              ₹{session.treatment.price}
                            </span>
                          </div>
                        )}
                      </div>

                      {session.notes && (
                        <p className="mt-2 text-sm text-gray-600 truncate">
                          Notes: {session.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <Link
                        href={`/sessions/${session.id}`}
                        className="px-3 py-1 text-indigo-600 hover:text-indigo-700 text-sm font-medium transition-colors"
                      >
                        View
                      </Link>
                      <Link
                        href={`/sessions/${session.id}/edit`}
                        className="px-3 py-1 text-gray-600 hover:text-gray-700 text-sm font-medium transition-colors"
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {filteredSessions.length > 10 && (
          <div className="flex items-center justify-between bg-white px-6 py-4 rounded-lg border border-gray-200">
            <div className="text-sm text-gray-700">
              Showing {filteredSessions.length} sessions
            </div>
            <div className="flex space-x-2">
              <button className="px-3 py-1 text-gray-600 hover:text-gray-800 transition-colors">
                Previous
              </button>
              <button className="px-3 py-1 text-gray-600 hover:text-gray-800 transition-colors">
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}