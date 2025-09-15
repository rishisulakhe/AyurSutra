'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import LoadingSpinner, { PageLoader } from '../Layout/LoadingSpinner';
import { 
  ShieldExclamationIcon,
  ArrowRightIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRoles?: string[];
  fallbackUrl?: string;
  showUnauthorized?: boolean;
}

export default function ProtectedRoute({ 
  children, 
  requiredRoles = [],
  fallbackUrl = '/login',
  showUnauthorized = true,
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      // Wait a bit to allow auth context to initialize
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (!loading) {
        setIsChecking(false);
        
        // If user is not authenticated, redirect to login
        if (!user) {
          // Store the attempted URL for redirect after login
          sessionStorage.setItem('redirectUrl', pathname);
          router.push(fallbackUrl);
          return;
        }

        // If specific roles are required, check user role
        if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
          // User is authenticated but doesn't have required role
          if (!showUnauthorized) {
            router.push('/dashboard'); // Redirect to dashboard if unauthorized
          }
          return;
        }
      }
    };

    checkAuth();
  }, [user, loading, router, pathname, requiredRoles, fallbackUrl, showUnauthorized]);

  // Show loading while checking authentication
  if (loading || isChecking) {
    return <PageLoader />;
  }

  // User is not authenticated
  if (!user) {
    return null; // Will be redirected
  }

  // User is authenticated but doesn't have required role
  if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
    if (!showUnauthorized) {
      return null; // Will be redirected
    }

    return <UnauthorizedAccess requiredRoles={requiredRoles} userRole={user.role} />;
  }

  // User is authenticated and authorized
  return <>{children}</>;
}

// Unauthorized access component
function UnauthorizedAccess({ requiredRoles, userRole }: { requiredRoles: string[]; userRole: string }) {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full"
      >
        <div className="bg-white rounded-2xl shadow-xl border border-red-200 p-8 text-center">
          {/* Icon */}
          <motion.div
            animate={{ 
              rotate: [0, -5, 5, -5, 0],
              scale: [1, 1.1, 1] 
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity, 
              repeatDelay: 3 
            }}
            className="w-16 h-16 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center"
          >
            <ShieldExclamationIcon className="w-8 h-8 text-red-600" />
          </motion.div>

          {/* Content */}
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Access Restricted
            </h1>
            <p className="text-gray-600 mb-4">
              You don't have permission to access this area.
            </p>
            
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-center space-x-2 text-sm">
                <LockClosedIcon className="w-4 h-4 text-red-500" />
                <span className="text-red-700">
                  <strong>Your role:</strong> {userRole}
                </span>
              </div>
              <div className="mt-2 text-sm text-red-600">
                <strong>Required roles:</strong> {requiredRoles.join(', ')}
              </div>
            </div>
          </motion.div>

          {/* Actions */}
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="space-y-3"
          >
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => router.push('/dashboard')}
              className="w-full flex items-center justify-center px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg font-medium hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
            >
              Go to Dashboard
              <ArrowRightIcon className="w-4 h-4 ml-2" />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => router.back()}
              className="w-full px-6 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-all shadow-sm hover:shadow-md"
            >
              Go Back
            </motion.button>
          </motion.div>

          {/* Contact Support */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-6 pt-6 border-t border-gray-200"
          >
            <p className="text-sm text-gray-500">
              Need access? Contact your administrator or support team.
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

// Hook for easier usage in components
export function useRequireAuth(requiredRoles?: string[]) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/login');
        return;
      }

      if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
        router.push('/dashboard');
        return;
      }
    }
  }, [user, loading, router, requiredRoles]);

  return { user, loading, isAuthenticated: !!user };
}

// Higher-order component for protecting pages
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  requiredRoles?: string[]
) {
  const AuthenticatedComponent = (props: P) => (
    <ProtectedRoute requiredRoles={requiredRoles}>
      <Component {...props} />
    </ProtectedRoute>
  );

  AuthenticatedComponent.displayName = `withAuth(${Component.displayName || Component.name})`;

  return AuthenticatedComponent;
}

// Specific role-based protection components
export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute requiredRoles={['ADMIN']}>
    {children}
  </ProtectedRoute>
);

export const TherapistRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute requiredRoles={['ADMIN', 'THERAPIST']}>
    {children}
  </ProtectedRoute>
);

export const PatientRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute requiredRoles={['PATIENT']}>
    {children}
  </ProtectedRoute>
);