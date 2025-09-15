'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  CalendarIcon, 
  UserGroupIcon, 
  ChartBarIcon,
  ClockIcon,
  BellIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/contexts/AuthContext';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import StatsCard from '@/components/Dashboard/StatsCard';
import RecentSessions from '@/components/Dashboard/RecentSessions';
import QuickActions from '@/components/Dashboard/QuickActions';
import AnalyticsChart from '@/components/Dashboard/AnalyticsChart';
import NotificationCenter from '@/components/Dashboard/NotificationCenter';

interface DashboardData {
  stats: {
    totalSessions: number;
    upcomingSessions: number;
    completedSessions: number;
    totalPatients: number;
    totalTherapists: number;
    unreadNotifications: number;
  };
  recentSessions: any[];
  analytics: any;
  notifications: any[];
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [sessionsRes, analyticsRes, notificationsRes] = await Promise.all([
        axios.get('/api/sessions'),
        axios.get('/api/analytics/dashboard?period=30days'),
        axios.get('/api/notifications?limit=5'),
      ]);

      const sessions = sessionsRes.data.sessions || [];
      const analytics = analyticsRes.data.analytics || {};
      const notifications = notificationsRes.data.notifications || [];

      // Calculate stats based on user role
      const now = new Date();
      const upcomingSessions = sessions.filter((s: any) => 
        new Date(s.scheduledAt) > now && s.status === 'SCHEDULED'
      );
      const completedSessions = sessions.filter((s: any) => s.status === 'COMPLETED');

      setData({
        stats: {
          totalSessions: sessions.length,
          upcomingSessions: upcomingSessions.length,
          completedSessions: completedSessions.length,
          totalPatients: analytics.summary?.totalPatients || 0,
          totalTherapists: analytics.summary?.totalTherapists || 0,
          unreadNotifications: notificationsRes.data.unreadCount || 0,
        },
        recentSessions: sessions.slice(0, 5),
        analytics,
        notifications,
      });
    } catch (error) {
      console.error('Dashboard data fetch error:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const getStatsForRole = () => {
    if (!data) return [];

    const baseStats = [
      {
        title: 'Upcoming Sessions',
        value: data.stats.upcomingSessions,
        icon: CalendarIcon,
        color: 'blue',
        trend: '+12%',
      },
      {
        title: 'Completed Sessions',
        value: data.stats.completedSessions,
        icon: ChartBarIcon,
        color: 'green',
        trend: '+8%',
      },
    ];

    if (user?.role === 'ADMIN') {
      return [
        ...baseStats,
        {
          title: 'Total Patients',
          value: data.stats.totalPatients,
          icon: UserGroupIcon,
          color: 'purple',
          trend: '+15%',
        },
        {
          title: 'Total Therapists',
          value: data.stats.totalTherapists,
          icon: UserGroupIcon,
          color: 'indigo',
          trend: '+5%',
        },
      ];
    } else if (user?.role === 'THERAPIST') {
      return [
        ...baseStats,
        {
          title: 'My Patients',
          value: data.stats.totalPatients,
          icon: UserGroupIcon,
          color: 'purple',
          trend: '+10%',
        },
        {
          title: 'Notifications',
          value: data.stats.unreadNotifications,
          icon: BellIcon,
          color: 'yellow',
          trend: '',
        },
      ];
    } else {
      return [
        ...baseStats,
        {
          title: 'My Sessions',
          value: data.stats.totalSessions,
          icon: ClockIcon,
          color: 'purple',
          trend: '+20%',
        },
        {
          title: 'Notifications',
          value: data.stats.unreadNotifications,
          icon: BellIcon,
          color: 'yellow',
          trend: '',
        },
      ];
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name}! 🌿
          </h1>
          <p className="mt-2 text-gray-600">
            Here's what's happening with your {user?.role.toLowerCase()} dashboard today.
          </p>
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-4 sm:mt-0"
        >
          <div className="text-right">
            <p className="text-sm text-gray-500">Today</p>
            <p className="text-lg font-semibold text-gray-900">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {getStatsForRole().map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * (index + 1) }}
          >
            <StatsCard {...stat} />
          </motion.div>
        ))}
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <QuickActions />
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Sessions & Analytics */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 space-y-8"
        >
          <RecentSessions sessions={data?.recentSessions || []} />
          <AnalyticsChart data={data?.analytics} />
        </motion.div>

        {/* Notification Center */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
        >
          <NotificationCenter notifications={data?.notifications || []} />
        </motion.div>
      </div>
    </div>
  );
}