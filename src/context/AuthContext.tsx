'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'THERAPIST' | 'PATIENT' | 'RECEPTIONIST';
  avatar?: string;
  patient?: {
    id: string;
    dateOfBirth: string;
    gender: string;
    doshaType?: string;
    constitution?: any;
    currentState?: any;
  };
  therapist?: {
    id: string;
    licenseNumber: string;
    specializations: string[];
    experience: number;
    rating?: number;
    bio?: string;
    availability?: any;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
  updateUser: (userData: Partial<User>) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Check for existing auth on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        const savedToken = localStorage.getItem('auth_token');
        const savedUser = localStorage.getItem('auth_user');

        if (savedToken && savedUser) {
          const userData = JSON.parse(savedUser);
          setToken(savedToken);
          setUser(userData);
          
          // Set axios default header
          axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
          
          // Verify token is still valid by making a test request
          try {
            await axios.get('/api/auth/verify');
          } catch (error) {
            // Token is invalid, clear auth
            localStorage.removeItem('auth_token');
            localStorage.removeItem('auth_user');
            setToken(null);
            setUser(null);
            delete axios.defaults.headers.common['Authorization'];
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        // Clear invalid stored data
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // Set up axios interceptor for handling 401 responses
  useEffect(() => {
    const responseInterceptor = axios.interceptors.response.use(
      (response:any) => response,
      (error:any) => {
        if (error.response?.status === 401 && token) {
          logout();
          toast.error('Session expired. Please login again.');
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, [token]);

  const login = async (email: string, password: string) => {
    try {
      setLoading(true);
      
      const response = await axios.post('/api/auth/login', {
        email: email.toLowerCase().trim(),
        password,
      });

      const { user: userData, token: authToken } = response.data;

      if (!userData || !authToken) {
        throw new Error('Invalid response from server');
      }

      // Update state
      setUser(userData);
      setToken(authToken);

      // Save to localStorage
      localStorage.setItem('auth_token', authToken);
      localStorage.setItem('auth_user', JSON.stringify(userData));

      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

      toast.success(`Welcome back, ${userData.name}!`);
    } catch (error: any) {
      console.error('Login error:', error);
      
      // Clear any partial state
      setUser(null);
      setToken(null);
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      delete axios.defaults.headers.common['Authorization'];

      const message = error.response?.data?.error || 'Login failed. Please try again.';
      toast.error(message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    // Clear state
    setUser(null);
    setToken(null);
    
    // Clear localStorage
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    
    // Clear axios header
    delete axios.defaults.headers.common['Authorization'];
    
    toast.success('Logged out successfully');
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('auth_user', JSON.stringify(updatedUser));
    }
  };

  const value: AuthContextType = {
    user,
    token,
    login,
    logout,
    loading,
    updateUser,
    isAuthenticated: !!user && !!token,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Custom hook for protecting routes
export function useRequireAuth() {
  const { user, loading } = useAuth();
  
  useEffect(() => {
    if (!loading && !user) {
      // Redirect to login if not authenticated
      window.location.href = '/login';
    }
  }, [user, loading]);

  return { user, loading };
}

// Custom hook for role-based access
export function useRequireRole(allowedRoles: string[]) {
  const { user, loading } = useAuth();
  const hasPermission = user && allowedRoles.includes(user.role);
  
  useEffect(() => {
    if (!loading && !user) {
      window.location.href = '/login';
    } else if (!loading && user && !hasPermission) {
      toast.error('You do not have permission to access this page');
      window.location.href = '/dashboard';
    }
  }, [user, loading, hasPermission]);

  return { user, loading, hasPermission };
}