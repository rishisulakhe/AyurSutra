'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  ClockIcon,
  CurrencyDollarIcon,
  DocumentTextIcon,
  PencilIcon,
  TrashIcon,
  HeartIcon,
} from '@heroicons/react/24/outline';
import MainLayout from '@/components/Layout/MainLayout';

interface Treatment {
  id: string;
  name: string;
  type: string;
  description?: string;
  duration: number;
  price: number;
  preparationTime: number;
  recoveryTime: number;
  createdAt: string;
  _count: {
    sessions: number;
  };
}

const treatmentTypeColors = {
  PANCHAKARMA: 'bg-purple-100 text-purple-800 border-purple-200',
  ABHYANGA: 'bg-blue-100 text-blue-800 border-blue-200',
  SHIRODHARA: 'bg-green-100 text-green-800 border-green-200',
  UDVARTANA: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  KIZHI: 'bg-red-100 text-red-800 border-red-200',
  CONSULTATION: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  YOGA_THERAPY: 'bg-pink-100 text-pink-800 border-pink-200',
  MEDITATION: 'bg-gray-100 text-gray-800 border-gray-200',
};

export default function TreatmentsPage() {
  const { user } = useAuth();
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchTreatments();
  }, []);

  const fetchTreatments = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (typeFilter) params.append('type', typeFilter);

      const response = await axios.get(`/api/treatments?${params.toString()}`);
      setTreatments(response.data.treatments || []);
    } catch (error) {
      console.error('Failed to fetch treatments:', error);
      toast.error('Failed to load treatments');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchTreatments();
  };

  const handleDelete = async (treatmentId: string) => {
    if (!confirm('Are you sure you want to delete this treatment? This action cannot be undone.')) {
      return;
    }

    try {
      setDeleteLoading(treatmentId);
      await axios.delete('/api/treatments', { data: { id: treatmentId } });
      setTreatments(treatments.filter(t => t.id !== treatmentId));
      toast.success('Treatment deleted successfully');
    } catch (error: any) {
      console.error('Failed to delete treatment:', error);
      toast.error(error.response?.data?.error || 'Failed to delete treatment');
    } finally {
      setDeleteLoading(null);
    }
  };

  const filteredTreatments = treatments.filter(treatment =>
    treatment.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    treatment.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    treatment.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Treatments</h1>
            <p className="mt-2 text-gray-600">
              Manage Ayurvedic treatments and therapy options
            </p>
          </div>
          {(user?.role === 'ADMIN' || user?.role === 'THERAPIST') && (
            <div className="mt-4 sm:mt-0">
              <Link
                href="/treatments/new"
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                Add Treatment
              </Link>
            </div>
          )}
        </div>

        {/* Filters and Search */}
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="md:col-span-2 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search treatments by name, type, or description..."
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>

            {/* Type Filter */}
            <div>
              <select
                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="">All Types</option>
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
                setTypeFilter('');
                fetchTreatments();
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
            { 
              label: 'Total Treatments', 
              value: treatments.length, 
              icon: HeartIcon, 
              color: 'purple' 
            },
            { 
              label: 'Average Duration', 
              value: treatments.length > 0 ? 
                Math.round(treatments.reduce((sum, t) => sum + t.duration, 0) / treatments.length) + ' min' : '0 min',
              icon: ClockIcon, 
              color: 'blue' 
            },
            { 
              label: 'Average Price', 
              value: treatments.length > 0 ? 
                '₹' + Math.round(treatments.reduce((sum, t) => sum + t.price, 0) / treatments.length) : '₹0',
              icon: CurrencyDollarIcon, 
              color: 'green' 
            },
            { 
              label: 'Total Sessions', 
              value: treatments.reduce((sum, t) => sum + t._count.sessions, 0), 
              icon: DocumentTextIcon, 
              color: 'indigo' 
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

        {/* Treatments Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full"
            />
          </div>
        ) : filteredTreatments.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
            <HeartIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No treatments found</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || typeFilter
                ? 'Try adjusting your search criteria'
                : 'Get started by adding your first treatment'
              }
            </p>
            {(user?.role === 'ADMIN' || user?.role === 'THERAPIST') && (
              <Link
                href="/treatments/new"
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                Add Treatment
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTreatments.map((treatment, index) => (
              <motion.div
                key={treatment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 hover:shadow-xl transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {treatment.name}
                    </h3>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        treatmentTypeColors[treatment.type as keyof typeof treatmentTypeColors] ||
                        'bg-gray-100 text-gray-800 border-gray-200'
                      }`}
                    >
                      {treatment.type.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    {(user?.role === 'ADMIN' || user?.role === 'THERAPIST') && (
                      <>
                        <button
                          onClick={() => {/* Edit functionality */}}
                          className="p-2 text-gray-400 hover:text-indigo-600 transition-colors"
                        >
                          <PencilIcon className="w-4 h-4" />
                        </button>
                        {user?.role === 'ADMIN' && (
                          <button
                            onClick={() => handleDelete(treatment.id)}
                            disabled={deleteLoading === treatment.id}
                            className="p-2 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
                          >
                            {deleteLoading === treatment.id ? (
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full"
                              />
                            ) : (
                              <TrashIcon className="w-4 h-4" />
                            )}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {treatment.description && (
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                    {treatment.description}
                  </p>
                )}

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Duration:</span>
                    <span className="font-medium text-gray-900">{treatment.duration} minutes</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Price:</span>
                    <span className="font-semibold text-green-600">₹{treatment.price}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Preparation:</span>
                    <span className="font-medium text-gray-900">{treatment.preparationTime} min</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Recovery:</span>
                    <span className="font-medium text-gray-900">{treatment.recoveryTime} min</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Sessions:</span>
                    <span className="font-medium text-gray-900">{treatment._count.sessions}</span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-200">
                  <Link
                    href={`/sessions/new?treatmentId=${treatment.id}`}
                    className="w-full inline-flex items-center justify-center px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors font-medium"
                  >
                    Book This Treatment
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Treatment Categories Section */}
        <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-8 border border-purple-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Ayurvedic Treatment Categories
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                type: 'PANCHAKARMA',
                name: 'Panchakarma',
                description: 'Complete detoxification and rejuvenation therapy',
                icon: '🌿',
                count: treatments.filter(t => t.type === 'PANCHAKARMA').length
              },
              {
                type: 'ABHYANGA',
                name: 'Abhyanga',
                description: 'Full body oil massage with herbal oils',
                icon: '💆',
                count: treatments.filter(t => t.type === 'ABHYANGA').length
              },
              {
                type: 'SHIRODHARA',
                name: 'Shirodhara',
                description: 'Continuous oil pouring on forehead',
                icon: '🧘',
                count: treatments.filter(t => t.type === 'SHIRODHARA').length
              },
              {
                type: 'CONSULTATION',
                name: 'Consultation',
                description: 'Expert Ayurvedic consultation and diagnosis',
                icon: '👨‍⚕️',
                count: treatments.filter(t => t.type === 'CONSULTATION').length
              },
            ].map((category, index) => (
              <motion.div
                key={category.type}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white/70 backdrop-blur-sm rounded-xl p-6 border border-white/50 text-center"
              >
                <div className="text-3xl mb-3">{category.icon}</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {category.name}
                </h3>
                <p className="text-sm text-gray-600 mb-3">
                  {category.description}
                </p>
                <div className="text-2xl font-bold text-indigo-600">
                  {category.count}
                </div>
                <div className="text-xs text-gray-500">
                  Available treatments
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}