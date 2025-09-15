'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  PlusIcon,
  CalendarDaysIcon,
  UserPlusIcon,
  DocumentTextIcon,
  ChartBarIcon,
  BellIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '@/contexts/AuthContext';

interface QuickAction {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<any>;
  color: string;
  roles: string[];
}

const quickActions: QuickAction[] = [
  {
    title: 'Schedule Session',
    description: 'Book a new therapy session',
    href: '/sessions/new',
    icon: CalendarDaysIcon,
    color: 'from-blue-500 to-blue-600',
    roles: ['ADMIN', 'PATIENT', 'THERAPIST'],
  },
  {
    title: 'Add Patient',
    description: 'Register a new patient',
    href: '/patients/new',
    icon: UserPlusIcon,
    color: 'from-green-500 to-green-600',
    roles: ['ADMIN'],
  },
  {
    title: 'Dosha Assessment',
    description: 'Conduct a dosha evaluation',
    href: '/assessments/dosha',
    icon: DocumentTextIcon,
    color: 'from-purple-500 to-purple-600',
    roles: ['ADMIN', 'THERAPIST', 'PATIENT'],
  },
  {
    title: 'View Analytics',
    description: 'Check performance metrics',
    href: '/analytics',
    icon: ChartBarIcon,
    color: 'from-indigo-500 to-indigo-600',
    roles: ['ADMIN', 'THERAPIST'],
  },
  {
    title: 'Send Notification',
    description: 'Send message to users',
    href: '/notifications/new',
    icon: BellIcon,
    color: 'from-yellow-500 to-yellow-600',
    roles: ['ADMIN', 'THERAPIST'],
  },
  {
    title: 'Quick Booking',
    description: 'Find available slots',
    href: '/sessions/book',
    icon: PlusIcon,
    color: 'from-pink-500 to-pink-600',
    roles: ['ADMIN', 'PATIENT', 'THERAPIST'],
  },
];

export default function QuickActions() {
  const { user } = useAuth();

  const filteredActions = quickActions.filter(action =>
    action.roles.includes(user?.role || '')
  );

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Quick Actions</h2>
          <p className="text-gray-600 text-sm mt-1">Common tasks you can perform</p>
        </div>
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          className="text-2xl"
        >
          ⚡
        </motion.div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredActions.map((action, index) => (
          <motion.div
            key={action.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Link
              href={action.href}
              className="block p-4 rounded-xl border-2 border-gray-100 hover:border-gray-200 transition-all duration-200 group"
            >
              <div className="flex items-start space-x-4">
                <motion.div
                  whileHover={{ rotate: 5, scale: 1.1 }}
                  className={`flex-shrink-0 w-12 h-12 bg-gradient-to-br ${action.color} rounded-lg flex items-center justify-center shadow-lg`}
                >
                  <action.icon className="w-6 h-6 text-white" />
                </motion.div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                    {action.description}
                  </p>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Add floating animation to one of the cards */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.1, 0] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        <div className="absolute top-4 right-4 w-2 h-2 bg-blue-400 rounded-full"></div>
        <div className="absolute bottom-8 left-8 w-1 h-1 bg-purple-400 rounded-full"></div>
        <div className="absolute top-1/2 left-1/4 w-1.5 h-1.5 bg-green-400 rounded-full"></div>
      </motion.div>
    </div>
  );
}