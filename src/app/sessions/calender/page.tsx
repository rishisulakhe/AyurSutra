'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, momentLocalizer, Views, View } from 'react-big-calendar';
import moment from 'moment';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  CalendarDaysIcon,
  PlusIcon,
  FunnelIcon,
  ListBulletIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import MainLayout from '@/components/Layout/MainLayout';
import Link from 'next/link';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = momentLocalizer(moment);

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: {
    session: {
      id: string;
      status: string;
      patient: {
        user: { name: string; };
      };
      therapist: {
        user: { name: string; };
      };
      treatment?: {
        name: string;
        type: string;
      };
      room?: {
        name: string;
      };
    };
  };
}

const statusColors = {
  SCHEDULED: '#3b82f6', // blue
  IN_PROGRESS: '#f59e0b', // yellow
  COMPLETED: '#10b981', // green
  CANCELLED: '#ef4444', // red
  NO_SHOW: '#6b7280', // gray
  RESCHEDULED: '#8b5cf6', // purple
};

export default function SessionsCalendarPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>(Views.WEEK);
  const [date, setDate] = useState(new Date());
  const [statusFilter, setStatusFilter] = useState<string>('');

  useEffect(() => {
    fetchSessions();
  }, [date, view, statusFilter]);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      
      // Calculate date range based on current view
      const start = moment(date).startOf(view === Views.MONTH ? 'month' : 'week').toDate();
      const end = moment(date).endOf(view === Views.MONTH ? 'month' : 'week').toDate();
      
      const params = new URLSearchParams();
      params.append('from', start.toISOString());
      params.append('to', end.toISOString());
      if (statusFilter) params.append('status', statusFilter);

      const response = await axios.get(`/api/sessions?${params.toString()}`);
      const sessions = response.data.sessions || [];

      const calendarEvents: CalendarEvent[] = sessions.map((session: any) => {
        const startTime = new Date(session.scheduledAt);
        const endTime = new Date(startTime.getTime() + session.duration * 60000);
        
        return {
          id: session.id,
          title: `${session.patient.user.name} - ${session.treatment?.name || 'General Session'}`,
          start: startTime,
          end: endTime,
          resource: { session },
        };
      });

      setEvents(calendarEvents);
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
      toast.error('Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectEvent = (event: CalendarEvent) => {
    // Navigate to session details
    window.location.href = `/sessions/${event.id}`;
  };

  const handleSelectSlot = ({ start, end }: { start: Date; end: Date; }) => {
    // Navigate to new session with pre-filled time
    const scheduledAt = start.toISOString();
    window.location.href = `/sessions/new?scheduledAt=${scheduledAt}`;
  };

  const handleNavigate = (newDate: Date) => {
    setDate(newDate);
  };

  const handleViewChange = (newView: View) => {
    setView(newView);
  };

  const eventStyleGetter = (event: CalendarEvent) => {
    const status = event.resource.session.status;
    const backgroundColor = statusColors[status as keyof typeof statusColors] || statusColors.SCHEDULED;
    
    return {
      style: {
        backgroundColor,
        borderRadius: '6px',
        opacity: 0.9,
        color: 'white',
        border: '0px',
        display: 'block',
        fontSize: '12px',
        padding: '2px 4px',
      },
    };
  };

  const EventComponent = ({ event }: { event: CalendarEvent }) => {
    const session = event.resource.session;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="h-full"
        whileHover={{ scale: 1.02 }}
      >
        <div className="text-xs font-medium truncate">
          {session.patient.user.name}
        </div>
        <div className="text-xs opacity-90 truncate">
          {session.treatment?.name || 'General'}
        </div>
        <div className="text-xs opacity-75 truncate">
          {session.therapist.user.name}
        </div>
      </motion.div>
    );
  };

  const CustomToolbar = ({ label, onNavigate, onView }: any) => (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 space-y-4 sm:space-y-0">
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onNavigate('PREV')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeftIcon className="w-5 h-5 text-gray-600" />
          </motion.button>
          <h2 className="text-xl font-semibold text-gray-900 min-w-0">
            {label}
          </h2>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onNavigate('NEXT')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRightIcon className="w-5 h-5 text-gray-600" />
          </motion.button>
        </div>
        <button
          onClick={() => onNavigate('TODAY')}
          className="px-3 py-1 text-sm bg-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-200 transition-colors"
        >
          Today
        </button>
      </div>

      <div className="flex items-center space-x-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          <option value="">All Status</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        <div className="flex border border-gray-300 rounded-lg overflow-hidden">
          {[
            { key: Views.DAY, label: 'Day' },
            { key: Views.WEEK, label: 'Week' },
            { key: Views.MONTH, label: 'Month' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => onView(key)}
              className={`px-3 py-2 text-sm font-medium transition-colors ${
                view === key
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <Link
          href="/sessions"
          className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
        >
          <ListBulletIcon className="w-4 h-4 mr-2" />
          List View
        </Link>

        <Link
          href="/sessions/new"
          className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl text-sm font-medium"
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          New Session
        </Link>
      </div>
    </div>
  );

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Sessions Calendar</h1>
            <p className="mt-2 text-gray-600">
              Visual overview of all scheduled therapy sessions
            </p>
          </div>
        </div>

        {/* Calendar */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          {loading ? (
            <div className="flex items-center justify-center h-96">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full"
              />
            </div>
          ) : (
            <div style={{ height: '600px' }}>
              <Calendar
                localizer={localizer}
                events={events}
                startAccessor="start"
                endAccessor="end"
                view={view}
                date={date}
                onNavigate={handleNavigate}
                onView={handleViewChange}
                onSelectEvent={handleSelectEvent}
                onSelectSlot={handleSelectSlot}
                selectable
                popup
                eventPropGetter={eventStyleGetter}
                components={{
                  toolbar: CustomToolbar,
                  event: EventComponent,
                }}
                views={[Views.MONTH, Views.WEEK, Views.DAY]}
                step={30}
                showMultiDayTimes
                min={new Date(2024, 0, 1, 8, 0)}
                max={new Date(2024, 0, 1, 20, 0)}
                formats={{
                  timeGutterFormat: 'HH:mm',
                  eventTimeRangeFormat: ({ start, end }, culture, localizer) =>
                    `${localizer?.format(start, 'HH:mm', culture)} - ${localizer?.format(end, 'HH:mm', culture)}`,
                }}
                className="custom-calendar"
              />
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Status Legend</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {Object.entries(statusColors).map(([status, color]) => (
              <div key={status} className="flex items-center space-x-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: color }}
                />
                <span className="text-sm text-gray-700 capitalize">
                  {status.replace('_', ' ').toLowerCase()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'This Week', value: events.filter(e => moment(e.start).isSame(moment(), 'week')).length, color: 'blue' },
            { label: 'This Month', value: events.filter(e => moment(e.start).isSame(moment(), 'month')).length, color: 'green' },
            { label: 'Completed', value: events.filter(e => e.resource.session.status === 'COMPLETED').length, color: 'purple' },
            { label: 'Scheduled', value: events.filter(e => e.resource.session.status === 'SCHEDULED').length, color: 'indigo' },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                </div>
                <div className={`w-12 h-12 bg-${stat.color}-100 rounded-lg flex items-center justify-center`}>
                  <CalendarDaysIcon className={`w-6 h-6 text-${stat.color}-600`} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <style jsx global>{`
        .custom-calendar {
          font-family: inherit;
        }
        .custom-calendar .rbc-header {
          background-color: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
          padding: 12px 8px;
          font-weight: 600;
          color: #374151;
        }
        .custom-calendar .rbc-time-view {
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          overflow: hidden;
        }
        .custom-calendar .rbc-time-gutter {
          background-color: #f8fafc;
          border-right: 1px solid #e2e8f0;
        }
        .custom-calendar .rbc-current-time-indicator {
          background-color: #ef4444;
          height: 2px;
        }
        .custom-calendar .rbc-event {
          border-radius: 6px;
          padding: 2px 4px;
          font-size: 12px;
        }
        .custom-calendar .rbc-slot-selection {
          background-color: rgba(99, 102, 241, 0.1);
          border: 2px solid #6366f1;
        }
      `}</style>
    </MainLayout>
  );
}