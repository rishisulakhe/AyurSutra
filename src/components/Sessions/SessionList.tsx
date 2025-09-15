'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ViewColumnsIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';
import { useAuth}
  from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import SessionCard from './SessionCard';
import LoadingSpinner from '../Layout/LoadingSpinner';
import { useRoleCheck } from '../Auth/RoleGuard';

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

const statusOptions = [
  { value: '', label: 'All Sessions' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'NO_SHOW', label: 'No Show' },
];

const timeRangeOptions = [
  { value: '', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past Sessions' },
];

export default function SessionList() {
  const { user } = useAuth();
  const { isAdminOrTherapist } = useRoleCheck();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [timeRangeFilter, setTimeRangeFilter] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, [statusFilter, timeRangeFilter]);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (statusFilter) params.append('status', statusFilter);
      if (timeRangeFilter) {
        const now = new Date();
        switch (timeRangeFilter) {
          case 'today':
            params.append('from', new Date(now.setHours(0, 0, 0, 0)).toISOString());
            params.append('to', new Date(now.setHours(23, 59, 59, 999)).toISOString());
            break;
          case 'week':
            const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
            const weekEnd = new Date(now.setDate(weekStart.getDate() + 6));
            params.append('from', weekStart.toISOString());
            params.append('to', weekEnd.toISOString());
            break;
          case 'month':
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            params.append('from', monthStart.toISOString());
            params.append('to', monthEnd.toISOString());
            break;
          case 'upcoming':
            params.append('from', new Date().toISOString());
            break;
          case 'past':
            params.append('to', new Date().toISOString());
            break;
        }
      }

      const response = await axios.get(`/api/sessions?${params.toString()}`);
      setSessions(response.data.sessions || []);
    } catch (error) {
      console.error('Error fetching sessions:', error);
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const filteredSessions = sessions.filter(session => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    return (
      session.patient.user.name.toLowerCase().includes(searchLower) ||
      session.therapist.user.name.toLowerCase().includes(searchLower) ||
      session.treatment?.name.toLowerCase().includes(searchLower) ||
      session.room?.name.toLowerCase().includes(searchLower)
    );
  });

  const handleSessionUpdate = (updatedSession: Session) => {
    setSessions(prev => prev.map(session => 
      session.id === updatedSession.id ? updatedSession : session
    ));
  };

  const handleSessionDelete = (sessionId: string) => {
    setSessions(prev => prev.filter(session => session.id !== sessionId));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sessions</h1>
          <p className="text-gray-600 mt-1">
            Manage therapy sessions and appointments
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          {(isAdminOrTherapist! || user?.role === 'PATIENT') && (
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                href="/sessions/new"
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg font-medium hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
              >
                <PlusIcon className="w-5 h-5 mr-2" />
                New Session
              </Link>
            </motion.div>
          )}
          
          <Link
            href="/sessions/calendar"
            className="inline-flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <CalendarIcon className="w-5 h-5 mr-2" />
            Calendar View
          </Link>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search sessions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center px-3 py-2 border rounded-lg transition-colors ${
                showFilters
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                  : 'border-gray-300 hover:bg-gray-50'
              }`}
            >
              <FunnelIcon className="w-4 h-4 mr-2" />
              Filters
            </button>

            {/* View Mode Toggle */}
            <div className="flex border border-gray-300 rounded-lg">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${
                  viewMode === 'grid'
                    ? 'bg-indigo-500 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                } rounded-l-lg transition-colors`}
              >
                <Squares2X2Icon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${
                  viewMode === 'list'
                    ? 'bg-indigo-500 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                } rounded-r-lg transition-colors`}
              >
                <ViewColumnsIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Options */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-gray-200"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    {statusOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Time Range
                  </label>
                  <select
                    value={timeRangeFilter}
                    onChange={(e) => setTimeRangeFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    {timeRangeOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Sessions Grid/List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" text="Loading sessions..." />
        </div>
      ) : filteredSessions.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-200"
        >
          <CalendarIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No sessions found</h3>
          <p className="text-gray-500 mb-6">
            {searchTerm || statusFilter || timeRangeFilter
              ? 'Try adjusting your search criteria'
              : 'Get started by scheduling your first session'
            }
          </p>
          {(isAdminOrTherapist! || user?.role === 'PATIENT') && (
            <Link
              href="/sessions/new"
              className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg font-medium hover:from-indigo-600 hover:to-purple-700 transition-all"
            >
              <PlusIcon className="w-5 h-5 mr-2" />
              Schedule Session
            </Link>
          )}
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
              : 'space-y-4'
          }
        >
          {filteredSessions.map((session, index) => (
            <motion.div
              key={session.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <SessionCard
                session={session}
                viewMode={viewMode}
                onUpdate={handleSessionUpdate}
                onDelete={handleSessionDelete}
              />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Load More / Pagination */}
      {filteredSessions.length > 0 && (
        <div className="text-center">
          <p className="text-sm text-gray-500">
            Showing {filteredSessions.length} session{filteredSessions.length !== 1 ? 's' : ''}
          </p>
        </div>
      )}
    </div>
  );
}