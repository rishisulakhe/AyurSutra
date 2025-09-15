'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  UserIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  StarIcon,
  CalendarDaysIcon,
  AcademicCapIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import MainLayout from '@/components/Layout/MainLayout';

interface Therapist {
  id: string;
  licenseNumber: string;
  specializations: string[];
  experience: number;
  rating?: number;
  bio?: string;
  availability?: any;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
    isActive: boolean;
  };
  reviews: Array<{
    id: string;
    rating: number;
    comment?: string;
  }>;
  _count: {
    sessions: number;
    reviews: number;
  };
}

const specializationColors = {
  PANCHAKARMA: 'bg-purple-100 text-purple-800',
  ABHYANGA: 'bg-blue-100 text-blue-800',
  SHIRODHARA: 'bg-green-100 text-green-800',
  UDVARTANA: 'bg-yellow-100 text-yellow-800',
  KIZHI: 'bg-red-100 text-red-800',
  CONSULTATION: 'bg-indigo-100 text-indigo-800',
  YOGA_THERAPY: 'bg-pink-100 text-pink-800',
  MEDITATION: 'bg-gray-100 text-gray-800',
};

export default function TherapistsPage() {
  const { user } = useAuth();
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [specializationFilter, setSpecializationFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const itemsPerPage = 9;

  useEffect(() => {
    fetchTherapists();
  }, [currentPage, specializationFilter, availabilityFilter]);

  const fetchTherapists = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', itemsPerPage.toString());
      if (specializationFilter) params.append('specialization', specializationFilter);
      if (availabilityFilter) params.append('available', 'true');
      if (searchTerm) params.append('search', searchTerm);

      const response = await axios.get(`/api/therapists?${params.toString()}`);
      setTherapists(response.data.therapists || []);
      setTotalPages(response.data.pagination?.pages || 1);
    } catch (error) {
      console.error('Failed to fetch therapists:', error);
      toast.error('Failed to load therapists');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setCurrentPage(1);
    fetchTherapists();
  };

  const filteredTherapists = therapists.filter(therapist =>
    therapist.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    therapist.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    therapist.licenseNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderStars = (rating: number, size: 'sm' | 'md' = 'sm') => {
    const stars = [];
    const sizeClass = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
    
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i}>
          {i <= rating ? (
            <StarIconSolid className={`${sizeClass} text-yellow-400`} />
          ) : (
            <StarIcon className={`${sizeClass} text-gray-300`} />
          )}
        </span>
      );
    }
    return <div className="flex items-center space-x-1">{stars}</div>;
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Therapists</h1>
            <p className="mt-2 text-gray-600">
              Find and connect with qualified Ayurvedic practitioners
            </p>
          </div>
          {user?.role === 'ADMIN' && (
            <div className="mt-4 sm:mt-0">
              <Link
                href="/therapists/new"
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                Add Therapist
              </Link>
            </div>
          )}
        </div>

        {/* Filters and Search */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="md:col-span-2 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search by name, email, or license..."
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>

            {/* Specialization Filter */}
            <div>
              <select
                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={specializationFilter}
                onChange={(e) => setSpecializationFilter(e.target.value)}
              >
                <option value="">All Specializations</option>
                <option value="PANCHAKARMA">Panchakarma</option>
                <option value="ABHYANGA">Abhyanga</option>
                <option value="SHIRODHARA">Shirodhara</option>
                <option value="UDVARTANA">Udvartana</option>
                <option value="KIZHI">Kizhi</option>
                <option value="CONSULTATION">Consultation</option>
                <option value="YOGA_THERAPY">Yoga Therapy</option>
                <option value="MEDITATION">Meditation</option>
              </select>
            </div>

            {/* Availability Filter */}
            <div className="flex items-center">
              <input
                type="checkbox"
                id="available"
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                checked={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.checked)}
              />
              <label htmlFor="available" className="ml-2 text-sm text-gray-700">
                Available only
              </label>
            </div>
          </div>

          <div className="mt-4 flex justify-between items-center">
            <button
              onClick={handleSearch}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Search
            </button>
            <button
              onClick={() => {
                setSearchTerm('');
                setSpecializationFilter('');
                setAvailabilityFilter(false);
                setCurrentPage(1);
              }}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Total Therapists', value: therapists.length, icon: UserIcon, color: 'blue' },
            { 
              label: 'Average Rating', 
              value: therapists.length > 0 ? 
                (therapists.reduce((sum, t) => sum + (t.rating || 0), 0) / therapists.length).toFixed(1) : '0.0',
              icon: StarIcon, 
              color: 'yellow' 
            },
            { 
              label: 'Average Experience', 
              value: therapists.length > 0 ? 
                Math.round(therapists.reduce((sum, t) => sum + t.experience, 0) / therapists.length) + ' yrs' : '0 yrs',
              icon: AcademicCapIcon, 
              color: 'green' 
            },
            { 
              label: 'Total Sessions', 
              value: therapists.reduce((sum, t) => sum + t._count.sessions, 0), 
              icon: CalendarDaysIcon, 
              color: 'purple' 
            },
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
                  <stat.icon className={`w-6 h-6 text-${stat.color}-600`} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Therapists Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full"
            />
          </div>
        ) : filteredTherapists.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
            <UserIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No therapists found</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || specializationFilter || availabilityFilter
                ? 'Try adjusting your search criteria'
                : 'No therapists have been added yet'
              }
            </p>
            {user?.role === 'ADMIN' && (
              <Link
                href="/therapists/new"
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                Add Therapist
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTherapists.map((therapist, index) => (
              <motion.div
                key={therapist.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 hover:shadow-xl transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-semibold text-lg">
                        {therapist.user.name.charAt(0)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-gray-900 truncate">
                        {therapist.user.name}
                      </h3>
                      <p className="text-sm text-gray-600 truncate">
                        {therapist.licenseNumber}
                      </p>
                    </div>
                  </div>
                  <div className={`inline-flex items-center w-3 h-3 rounded-full ${
                    therapist.user.isActive ? 'bg-green-400' : 'bg-gray-300'
                  }`} />
                </div>

                <div className="space-y-3 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Experience:</span>
                    <span className="font-medium text-gray-900">{therapist.experience} years</span>
                  </div>
                  
                  <div className="flex justify-between text-sm items-center">
                    <span className="text-gray-600">Rating:</span>
                    <div className="flex items-center space-x-2">
                      {renderStars(Math.round(therapist.rating || 0))}
                      <span className="text-sm font-medium text-gray-900">
                        {(therapist.rating || 0).toFixed(1)}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Sessions:</span>
                    <span className="font-medium text-gray-900">{therapist._count.sessions}</span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Reviews:</span>
                    <span className="font-medium text-gray-900">{therapist._count.reviews}</span>
                  </div>
                </div>

                {/* Specializations */}
                <div className="mb-4">
                  <div className="flex flex-wrap gap-1">
                    {therapist.specializations.slice(0, 3).map((spec, index) => (
                      <span
                        key={index}
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          specializationColors[spec as keyof typeof specializationColors] ||
                          'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {spec.replace('_', ' ')}
                      </span>
                    ))}
                    {therapist.specializations.length > 3 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        +{therapist.specializations.length - 3} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Bio Preview */}
                {therapist.bio && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-700 line-clamp-2">
                      {therapist.bio}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center space-x-2">
                  <Link
                    href={`/therapists/${therapist.id}`}
                    className="flex-1 inline-flex items-center justify-center px-3 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                  >
                    <EyeIcon className="w-4 h-4 mr-1" />
                    View Profile
                  </Link>
                  {user?.role === 'PATIENT' && (
                    <Link
                      href={`/sessions/new?therapistId=${therapist.id}`}
                      className="flex-1 inline-flex items-center justify-center px-3 py-2 text-sm font-medium text-green-600 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                    >
                      <CalendarDaysIcon className="w-4 h-4 mr-1" />
                      Book Session
                    </Link>
                  )}
                </div>

                {/* Availability Indicator */}
                <div className="mt-3 flex items-center justify-center">
                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                    <div className={`w-2 h-2 rounded-full ${
                      therapist.user.isActive ? 'bg-green-400' : 'bg-gray-300'
                    }`} />
                    <span>
                      {therapist.user.isActive ? 'Available for bookings' : 'Currently unavailable'}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between bg-white px-6 py-4 rounded-lg border border-gray-200">
            <div className="text-sm text-gray-700">
              Page {currentPage} of {totalPages}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 text-gray-600 hover:text-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 text-gray-600 hover:text-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Featured Therapists Section */}
        {therapists.length > 0 && (
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-8 border border-indigo-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
              Top Rated Therapists
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {therapists
                .filter(t => t.rating && t.rating >= 4.5)
                .slice(0, 3)
                .map((therapist, index) => (
                  <motion.div
                    key={therapist.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/50"
                  >
                    <div className="text-center">
                      <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <span className="text-white font-bold text-xl">
                          {therapist.user.name.charAt(0)}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {therapist.user.name}
                      </h3>
                      <div className="flex items-center justify-center mb-2">
                        {renderStars(Math.round(therapist.rating || 0))}
                        <span className="ml-2 text-sm font-medium text-gray-700">
                          {(therapist.rating || 0).toFixed(1)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        {therapist.experience} years experience
                      </p>
                      <div className="flex flex-wrap justify-center gap-1 mb-4">
                        {therapist.specializations.slice(0, 2).map((spec, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
                          >
                            {spec.replace('_', ' ')}
                          </span>
                        ))}
                      </div>
                      <Link
                        href={`/therapists/${therapist.id}`}
                        className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
                      >
                        View Profile
                      </Link>
                    </div>
                  </motion.div>
                ))}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}