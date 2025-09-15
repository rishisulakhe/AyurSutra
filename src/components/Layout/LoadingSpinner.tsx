'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'primary' | 'secondary' | 'white';
  fullScreen?: boolean;
  text?: string;
  overlay?: boolean;
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
  xl: 'h-12 w-12',
};

const colorClasses = {
  primary: 'border-indigo-500',
  secondary: 'border-gray-500',
  white: 'border-white',
};

export default function LoadingSpinner({ 
  size = 'md', 
  color = 'primary',
  fullScreen = false,
  text,
  overlay = false
}: LoadingSpinnerProps) {
  const SpinnerComponent = () => (
    <div className="flex flex-col items-center justify-center space-y-3">
      {/* Main spinner */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className={`${sizeClasses[size]} border-4 ${colorClasses[color]} border-t-transparent rounded-full`}
      />
      
      {/* Text */}
      {text && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className={`text-sm font-medium ${
            color === 'white' ? 'text-white' : 'text-gray-600'
          }`}
        >
          {text}
        </motion.p>
      )}

      {/* Floating dots */}
      <div className="flex space-x-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            animate={{
              y: [0, -8, 0],
              opacity: [0.4, 1, 0.4],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              delay: i * 0.2,
            }}
            className={`w-2 h-2 rounded-full ${
              color === 'white' 
                ? 'bg-white' 
                : color === 'primary' 
                  ? 'bg-indigo-500' 
                  : 'bg-gray-500'
            }`}
          />
        ))}
      </div>
    </div>
  );

  // Ayurveda-themed loader
  const AyurvedaSpinner = () => (
    <div className="flex flex-col items-center justify-center space-y-4">
      {/* Lotus-inspired loader */}
      <div className="relative">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          className="w-16 h-16"
        >
          <svg viewBox="0 0 64 64" className="w-full h-full">
            <defs>
              <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
            {/* Lotus petals */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((rotation, i) => (
              <motion.ellipse
                key={i}
                cx="32"
                cy="16"
                rx="3"
                ry="12"
                fill="url(#gradient1)"
                opacity={0.7}
                transform={`rotate(${rotation} 32 32)`}
                animate={{ 
                  opacity: [0.3, 1, 0.3],
                  scale: [0.8, 1.2, 0.8] 
                }}
                transition={{ 
                  duration: 2, 
                  repeat: Infinity, 
                  delay: i * 0.1 
                }}
              />
            ))}
            {/* Center circle */}
            <motion.circle
              cx="32"
              cy="32"
              r="4"
              fill="url(#gradient1)"
              animate={{ 
                scale: [1, 1.3, 1],
                opacity: [0.8, 1, 0.8] 
              }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </svg>
        </motion.div>
      </div>

      {/* Sacred geometry pattern */}
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        className="w-8 h-8 opacity-30"
      >
        <svg viewBox="0 0 32 32" className="w-full h-full">
          <circle cx="16" cy="16" r="1" fill="#6366f1" />
          <circle cx="16" cy="8" r="1" fill="#8b5cf6" />
          <circle cx="16" cy="24" r="1" fill="#8b5cf6" />
          <circle cx="8" cy="16" r="1" fill="#8b5cf6" />
          <circle cx="24" cy="16" r="1" fill="#8b5cf6" />
          <circle cx="11.76" cy="11.76" r="0.5" fill="#a855f7" />
          <circle cx="20.24" cy="20.24" r="0.5" fill="#a855f7" />
          <circle cx="20.24" cy="11.76" r="0.5" fill="#a855f7" />
          <circle cx="11.76" cy="20.24" r="0.5" fill="#a855f7" />
        </svg>
      </motion.div>

      {text && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-sm font-medium text-gray-600 text-center max-w-xs"
        >
          {text}
        </motion.p>
      )}
    </div>
  );

  const content = size === 'xl' ? <AyurvedaSpinner /> : <SpinnerComponent />;

  if (fullScreen) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={`fixed inset-0 z-50 flex items-center justify-center ${
          overlay 
            ? 'bg-white/80 backdrop-blur-sm' 
            : 'bg-gradient-to-br from-indigo-50 via-white to-purple-50'
        }`}
      >
        {content}
      </motion.div>
    );
  }

  if (overlay) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-40 flex items-center justify-center bg-white/80 backdrop-blur-sm rounded-lg"
      >
        {content}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="flex items-center justify-center"
    >
      {content}
    </motion.div>
  );
}

// Preset loading states
export const PageLoader = () => (
  <LoadingSpinner 
    size="xl" 
    fullScreen 
    text="Loading your wellness journey..." 
  />
);

export const ComponentLoader = ({ text }: { text?: string }) => (
  <LoadingSpinner 
    size="lg" 
    text={text || "Loading..."} 
    overlay 
  />
);

export const ButtonLoader = () => (
  <LoadingSpinner size="sm" color="white" />
);

export const InlineLoader = ({ text }: { text?: string }) => (
  <div className="flex items-center space-x-2">
    <LoadingSpinner size="sm" />
    {text && <span className="text-sm text-gray-600">{text}</span>}
  </div>
);