'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { HeroIcon } from '@heroicons/react/24/outline';

interface StatsCardProps {
  title: string;
  value: number;
  icon: HeroIcon;
  color: 'blue' | 'green' | 'purple' | 'indigo' | 'yellow' | 'red';
  trend?: string;
}

const colorClasses = {
  blue: {
    bg: 'from-blue-500 to-blue-600',
    text: 'text-blue-600',
    light: 'bg-blue-50',
    border: 'border-blue-200',
  },
  green: {
    bg: 'from-green-500 to-green-600',
    text: 'text-green-600',
    light: 'bg-green-50',
    border: 'border-green-200',
  },
  purple: {
    bg: 'from-purple-500 to-purple-600',
    text: 'text-purple-600',
    light: 'bg-purple-50',
    border: 'border-purple-200',
  },
  indigo: {
    bg: 'from-indigo-500 to-indigo-600',
    text: 'text-indigo-600',
    light: 'bg-indigo-50',
    border: 'border-indigo-200',
  },
  yellow: {
    bg: 'from-yellow-500 to-yellow-600',
    text: 'text-yellow-600',
    light: 'bg-yellow-50',
    border: 'border-yellow-200',
  },
  red: {
    bg: 'from-red-500 to-red-600',
    text: 'text-red-600',
    light: 'bg-red-50',
    border: 'border-red-200',
  },
};

export default function StatsCard({ title, value, icon: Icon, color, trend }: StatsCardProps) {
  const colors = colorClasses[color];

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={`bg-white rounded-2xl shadow-lg border ${colors.border} overflow-hidden`}
    >
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-600 truncate">{title}</p>
            <div className="flex items-baseline mt-2">
              <motion.p
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, delay: 0.1 }}
                className="text-3xl font-bold text-gray-900"
              >
                {value.toLocaleString()}
              </motion.p>
              {trend && (
                <motion.span
                  initial={{ x: -10, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className={`ml-2 text-sm font-medium ${
                    trend.startsWith('+') ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {trend}
                </motion.span>
              )}
            </div>
          </div>
          <motion.div
            whileHover={{ rotate: 5, scale: 1.1 }}
            className={`flex-shrink-0 w-16 h-16 ${colors.light} rounded-xl flex items-center justify-center ml-4`}
          >
            <Icon className={`w-8 h-8 ${colors.text}`} />
          </motion.div>
        </div>
      </div>
      
      {/* Animated bottom border */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1, delay: 0.3 }}
        className={`h-1 bg-gradient-to-r ${colors.bg} origin-left`}
      />
    </motion.div>
  );
}