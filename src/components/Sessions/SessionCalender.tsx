'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import {
  CalendarIcon,
  ViewColumnsIcon,
  Squares2X2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '@/contexts/AuthContext';
import { useRoleCheck } from '../Auth/RoleGuard';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import LoadingSpinner from '../Layout/LoadingSpinner';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = momentLocalizer(moment);

interface Session {
  id: string;
  scheduledAt: string;
  duration: number;
  status: string;
  patient: {
    user: {
      name: string;
    };
  };
  therapist: {
    user: {
      name: string;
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

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: Session;
  status: string;
}

const statusColors = {
  SCHEDULED: '#3B82F6',     // Blue
  IN_PROGRESS: '#F59E0B',   // Amber
  COMPLETED: '#10B981',     // Green
  CANCELLED: '#EF4444',     // Red
  NO_SHOW: '#6B7280',       // Gray
  RESCHEDULED: '#8B5CF6',   // Purple
};

export default function SessionCalendar() {
  const { user } = useAuth();
  const { isAdminOrTherapist } = useRoleCheck();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [date, setDate] = useState(new Date());
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [therapistFilter, setTherapistFilter] = useState('');

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/sessions');
      setSessions(response.data.sessions || []);
    } catch (error) {
      console.error('Error fetching sessions:', error);
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const calendarEvents: CalendarEvent[] = useMemo(() => {
    return sessions
      .filter(session => {
        if (statusFilter && session.status !== statusFilter) return false;
        if (therapistFilter && session.therapist.user.name !== therapistFilter) return false;
        return true;
      })
      .map(session => {
        const start = new Date(session.scheduledAt);
        const end = new Date(start.getTime() + session.duration * 60 * 1000);
        
        return {
          id: session.id,
          title: `${session.treatment?.name || 'Session'} - ${session.patient.user.name}`,
          start,
          end,
          resource: session,
          status: session.status,
        };
      });
  }, [sessions, statusFilter, therapistFilter]);

  const uniqueTherapists = useMemo(() => {
    const therapists = sessions.map(s => s.therapist.user.name);
    return [...new Set(therapists)];
  }, [sessions]);

  const eventStyleGetter = (event: CalendarEvent) => {
    const backgroundColor = statusColors[event.status as keyof typeof statusColors] || '#6B7280';
    
    return {
      style: {
        backgroundColor,
        borderRadius: '4px',
        opacity: 0.8,
        color: 'white',
        border: '0px',
        display: 'block',
        fontSize: '12px',
        padding: '2px 4px',
      },
    };
  };

  const handleSelectEvent = (event: CalendarEvent) => {
    // Navigate to session details
    window.location.href = `/sessions/${event.id}`;
  };

  const handleSelectSlot = ({ start, end }: { start: Date; end: Date }) => {
    if (isAdminOrTherapist! || user?.role === 'PATIENT') {
      // Navigate to new session form with pre-filled time
      const scheduledAt = start.toISOString().slice(0, 16);
      window.location.href = `/sessions/new?scheduledAt=${scheduledAt}`;
    }
  };

  const CustomToolbar = ({ label, onNavigate, onView }: any) => (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 space-y-4 sm:space-y-0">
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onNavigate('PREV')}
            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <ChevronLeftIcon className="w-4 h-4" />
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate('TODAY')}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            Today
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onNavigate('NEXT')}
            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </motion.button>
        </div>
        
        <h2 className="text-xl font-bold text-gray-900">{label}</h2>
      </div>

      <div className="flex items-center space-x-3">
        {/* Filters */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center px-3 py-2 border rounded-lg transition-colors ${
            showFilters 
              ? 'border-indigo-500 bg-indigo-50 text-indigo-700' 
              : 'border-gray-300 hover:bg-gray-50'
          }`}
        >
          <FunnelIcon className="w-4 h-4 mr-2" />
          Filters
        </motion.button>

        {/* View Toggle */}
        <div className="flex border border-gray-300 rounded-lg">
          {['month', 'week', 'day'].map((viewType) => (
            <motion.button
              key={viewType}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setView(viewType as any);
                onView(viewType);
              }}
              className={`px-3 py-2 text-sm font-medium transition-colors first:rounded-l-lg last:rounded-r-lg ${
                view === viewType
                  ? 'bg-indigo-500 text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {viewType.charAt(0).toUpperCase() + viewType.slice(1)}
            </motion.button>
          ))}
        </div>

        {/* Add Session Button */}
        {(isAdminOrTherapist! || user?.role === 'PATIENT') && (
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Link
              href="/sessions/new"
              className="flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg font-medium hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              New Session
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" text="Loading calendar..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Session Calendar</h1>
          <p className="text-gray-600 mt-1">
            View and manage therapy sessions in calendar format
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <CalendarIcon className="w-5 h-5 text-indigo-600" />
          <span className="text-sm text-gray-600">
            {sessions.length} total sessions
          </span>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-4"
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
                <option value="">All Statuses</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="NO_SHOW">No Show</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Therapist
              </label>
              <select
                value={therapistFilter}
                onChange={(e) => setTherapistFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">All Therapists</option>
                {uniqueTherapists.map(therapist => (
                  <option key={therapist} value={therapist}>
                    {therapist}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </motion.div>
      )}

      {/* Legend */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-sm font-medium text-gray-700">Status Legend:</span>
          {Object.entries(statusColors).map(([status, color]) => (
            <div key={status} className="flex items-center space-x-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: color }}
              />
              <span className="text-xs text-gray-600">
                {status.replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Calendar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
        style={{ height: '700px' }}
      >
        <Calendar
          localizer={localizer}
          events={calendarEvents}
          startAccessor="start"
          endAccessor="end"
          views={['month', 'week', 'day']}
          view={view}
          onView={setView}
          date={date}
          onNavigate={setDate}
          onSelectEvent={handleSelectEvent}
          onSelectSlot={handleSelectSlot}
          selectable
          eventPropGetter={eventStyleGetter}
          components={{
            toolbar: CustomToolbar,
          }}
          formats={{
            timeGutterFormat: (date: Date) => moment(date).format('HH:mm'),
            eventTimeRangeFormat: ({ start, end }: { start: Date; end: Date }) =>
              `${moment(start).format('HH:mm')} - ${moment(end).format('HH:mm')}`,
          }}
          step={15}
          timeslots={4}
          min={new Date(2023, 0, 1, 8, 0)} // 8 AM
          max={new Date(2023, 0, 1, 20, 0)} // 8 PM
        />
      </motion.div>

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <CalendarIcon className="w-5 h-5 text-blue-600 mt-0.5" />
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">Calendar Tips:</p>
            <ul className="space-y-1">
              <li>• Click on a session to view details</li>
              <li>• Click on empty time slots to create new sessions</li>
              <li>• Use the view buttons to switch between month, week, and day views</li>
              <li>• Colors indicate different session statuses</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}