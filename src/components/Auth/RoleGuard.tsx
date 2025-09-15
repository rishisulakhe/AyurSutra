'use client';

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import {
  EyeSlashIcon,
  ShieldCheckIcon,
  UserIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: string[];
  fallback?: React.ReactNode;
  hideContent?: boolean;
  showMessage?: boolean;
}

export default function RoleGuard({
  children,
  allowedRoles,
  fallback,
  hideContent = false,
  showMessage = true,
}: RoleGuardProps) {
  const { user } = useAuth();

  // If user is not loaded yet, show nothing
  if (!user) {
    return null;
  }

  // Check if user has required role
  const hasRequiredRole = allowedRoles.includes(user.role);

  if (hasRequiredRole) {
    return <>{children}</>;
  }

  // User doesn't have required role
  if (hideContent) {
    return null;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!showMessage) {
    return null;
  }

  // Default unauthorized message
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
    >
      <div className="flex items-start space-x-3">
        <EyeSlashIcon className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
        <div className="flex-1">
          <h3 className="text-sm font-medium text-yellow-800">
            Access Restricted
          </h3>
          <p className="text-sm text-yellow-700 mt-1">
            You don't have permission to view this content. Required roles: {allowedRoles.join(', ')}
          </p>
          <p className="text-xs text-yellow-600 mt-2">
            Your current role: <span className="font-medium">{user.role}</span>
          </p>
        </div>
      </div>
    </motion.div>
  );
}

// Specific role guard components for common use cases
export const AdminOnly: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ 
  children, 
  fallback 
}) => (
  <RoleGuard allowedRoles={['ADMIN']} fallback={fallback}>
    {children}
  </RoleGuard>
);

export const TherapistOnly: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ 
  children, 
  fallback 
}) => (
  <RoleGuard allowedRoles={['THERAPIST']} fallback={fallback}>
    {children}
  </RoleGuard>
);

export const AdminOrTherapist: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ 
  children, 
  fallback 
}) => (
  <RoleGuard allowedRoles={['ADMIN', 'THERAPIST']} fallback={fallback}>
    {children}
  </RoleGuard>
);

export const PatientOnly: React.FC<{ children: React.ReactNode; fallback?: React.ReactNode }> = ({ 
  children, 
  fallback 
}) => (
  <RoleGuard allowedRoles={['PATIENT']} fallback={fallback}>
    {children}
  </RoleGuard>
);

// Hook for checking roles in components
export function useRoleCheck() {
  const { user } = useAuth();

  const hasRole = (roles: string | string[]): boolean => {
    if (!user) return false;
    const rolesArray = Array.isArray(roles) ? roles : [roles];
    return rolesArray.includes(user.role);
  };

  const isAdmin = (): boolean => hasRole('ADMIN');
  const isTherapist = (): boolean => hasRole('THERAPIST');
  const isPatient = (): boolean => hasRole('PATIENT');
  const isAdminOrTherapist = (): boolean => hasRole(['ADMIN', 'THERAPIST']);

  return {
    user,
    hasRole,
    isAdmin,
    isTherapist,
    isPatient,
    isAdminOrTherapist,
  };
}

// Component for conditionally rendering based on role with inline check
export const ConditionalRender: React.FC<{
  condition: boolean;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}> = ({ condition, children, fallback = null }) => {
  return condition ? <>{children}</> : <>{fallback}</>;
};

// Advanced role guard with feature flags
interface FeatureGuardProps {
  children: React.ReactNode;
  feature: string;
  fallback?: React.ReactNode;
}

const FEATURE_PERMISSIONS = {
  'create_patient': ['ADMIN'],
  'edit_patient': ['ADMIN', 'THERAPIST'],
  'view_analytics': ['ADMIN', 'THERAPIST'],
  'manage_sessions': ['ADMIN', 'THERAPIST', 'PATIENT'],
  'manage_treatments': ['ADMIN', 'THERAPIST'],
  'send_notifications': ['ADMIN', 'THERAPIST'],
  'view_all_patients': ['ADMIN', 'THERAPIST'],
  'delete_sessions': ['ADMIN'],
  'manage_users': ['ADMIN'],
};

export const FeatureGuard: React.FC<FeatureGuardProps> = ({ 
  children, 
  feature, 
  fallback 
}) => {
  const allowedRoles = FEATURE_PERMISSIONS[feature as keyof typeof FEATURE_PERMISSIONS] || [];
  
  return (
    <RoleGuard allowedRoles={allowedRoles} fallback={fallback} hideContent={!fallback}>
      {children}
    </RoleGuard>
  );
};

// Utility component for role-based styling
export const RoleBasedStyle: React.FC<{
  children: React.ReactNode;
  adminClass?: string;
  therapistClass?: string;
  patientClass?: string;
  defaultClass?: string;
}> = ({ 
  children, 
  adminClass = '', 
  therapistClass = '', 
  patientClass = '', 
  defaultClass = '' 
}) => {
  const { user } = useAuth();
  
  const getClassName = () => {
    if (!user) return defaultClass;
    
    switch (user.role) {
      case 'ADMIN':
        return adminClass;
      case 'THERAPIST':
        return therapistClass;
      case 'PATIENT':
        return patientClass;
      default:
        return defaultClass;
    }
  };

  return (
    <div className={getClassName()}>
      {children}
    </div>
  );
};