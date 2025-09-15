'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  BellIcon,
  CalendarIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  CheckCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { formatDistanceToNow } from 'date-fns';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  data?: any;
}

interface NotificationCenterProps {
  notifications: Notification[];
}

const notificationIcons = {
  APPOINTMENT_REMINDER: CalendarIcon,
  PRE_TREATMENT: InformationCircleIcon,
  POST_TREATMENT: CheckCircleIcon,
  MEDICATION_REMINDER: ExclamationTriangleIcon,
  FOLLOW_UP: BellIcon,
  GENERAL: InformationCircleIcon,
  EMERGENCY: ExclamationTriangleIcon,
};

const notificationColors = {
  APPOINTMENT_REMINDER: 'text-blue-600 bg-blue-50',
  PRE_TREATMENT: 'text-purple-600 bg-purple-50',
  POST_TREATMENT: 'text-green-600 bg-green-50',
  MEDICATION_REMINDER: 'text-yellow-600 bg-yellow-50',
  FOLLOW_UP: 'text-indigo-600 bg-indigo-50',
  GENERAL: 'text-gray-600 bg-gray-50',
  EMERGENCY: 'text-red-600 bg-red-50',
};

export default function NotificationCenter({ notifications }: NotificationCenterProps) {
  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Notifications</h2>
          <p className="text-gray-600 text-sm mt-1">Recent updates and alerts</p>
        </div>
        <div className="flex items-center space-x-2">
          <motion.div
            animate={{ 
              scale: [1, 1.2, 1],
              rotate: [0, 10, -10, 0] 
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity, 
              repeatDelay: 3 
            }}
          >
            <BellIcon className="w-5 h-5 text-indigo-600" />
          </motion.div>
          <Link
            href="/notifications"
            className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
          >
            View all
          </Link>
        </div>
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-8"
          >
            <BellIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">No new notifications</p>
          </motion.div>
        ) : (
          notifications.map((notification, index) => {
            const IconComponent = notificationIcons[notification.type as keyof typeof notificationIcons] || BellIcon;
            const colorClasses = notificationColors[notification.type as keyof typeof notificationColors] || notificationColors.GENERAL;
            
            return (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.01, y: -1 }}
                className={`p-4 rounded-lg border transition-all duration-200 ${
                  notification.isRead 
                    ? 'border-gray-200 bg-gray-50' 
                    : 'border-indigo-200 bg-indigo-50'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${colorClasses}`}
                  >
                    <IconComponent className="w-4 h-4" />
                  </motion.div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className={`text-sm font-medium ${
                          notification.isRead ? 'text-gray-700' : 'text-gray-900'
                        }`}>
                          {notification.title}
                        </p>
                        <p className={`text-xs mt-1 line-clamp-2 ${
                          notification.isRead ? 'text-gray-500' : 'text-gray-600'
                        }`}>
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-2">
                          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                      
                      {!notification.isRead && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="flex-shrink-0 w-2 h-2 bg-indigo-500 rounded-full ml-2 mt-1"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Action buttons for certain notification types */}
                {notification.type === 'APPOINTMENT_REMINDER' && notification.data?.sessionId && (
                  <div className="mt-3 flex space-x-2">
                    <Link
                      href={`/sessions/${notification.data.sessionId}`}
                      className="inline-flex items-center px-3 py-1 text-xs font-medium text-indigo-600 bg-indigo-100 rounded-full hover:bg-indigo-200 transition-colors"
                    >
                      View Session
                    </Link>
                    <button className="inline-flex items-center px-3 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
                      Reschedule
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>

      {/* Show More Button */}
      {notifications.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-4 pt-4 border-t border-gray-200"
        >
          <Link
            href="/notifications"
            className="block w-full text-center py-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
          >
            View all notifications
          </Link>
        </motion.div>
      )}

      {/* Floating notification indicator */}
      <motion.div
        className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [1, 0.7, 1] 
        }}
        transition={{ 
          duration: 2, 
          repeat: Infinity 
        }}
      />
    </div>
  );
}