'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  UserGroupIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  EyeIcon,
  PencilIcon,
  CalendarDaysIcon,
  HeartIcon,
} from '@heroicons/react/24/outline';
import { format} from 'date-fns';
import MainLayout from '@/components/Layout/MainLayout';

interface Patient {
  id: string;
  dateOfBirth: string;
  gender: string;
  doshaType?: string;
  address?: string;
  emergencyContact?: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
    isActive: boolean;
  };
  assessments: Array<{
    id: string;
    createdAt: string;
    vataScore: number;
    pittaScore: number;
    kaphaScore: number;
  }>;
  _count: {
    sessions: number;
  };
}

const doshaColors = {
  VATA: 'bg-blue-100 text-blue-800 border-blue-200',
  PITTA: 'bg-red-100 text-red-800 border-red-200',
  KAPHA: 'bg-green-100 text-green-800 border-green-200',
  VATA_PITTA: 'bg-purple-100 text-purple-800 border-purple-200',
  PITTA_KAPHA: 'bg-orange-100 text-orange-800 border-orange-200',
  VATA_KAPHA: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  TRIDOSHIC: 'bg-gray-100 text-gray-800 border-gray-200',
};

export default function PatientsPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [doshaFilter, setDoshaFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const itemsPerPage = 12;

  useEffect(() => {
    fetchPatients();
  }, [currentPage, doshaFilter, genderFilter]);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', itemsPerPage.toString());
      if (doshaFilter) params.append('doshaType', doshaFilter);
      if (searchTerm) params.append('search', searchTerm);

      const response = await axios.get(`/api/patients?${params.toString()}`);
      setPatients(response.data.patients || []);
      setTotalPages(response.data.pagination?.pages || 1);
    } catch (error) {
      console.error('Failed to fetch patients:', error);
      toast.error('Failed to load patients');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setCurrentPage(1);
    fetchPatients();
  };

  const filteredPatients = patients.filter(patient => {
    const searchMatch = 
      patient.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.user.phone?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const genderMatch = !genderFilter || patient.gender === genderFilter;
    
    return searchMatch && genderMatch;
  });

  if (user?.role === 'PATIENT') {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <UserGroupIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Restricted</h2>
          <p className="text-gray-600">
            Patients cannot view other patient profiles.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Patients</h1>
            <p className="mt-2 text-gray-600">
              Manage patient profiles and medical records
            </p>
          </div>
          {user?.role === 'ADMIN' && (
            <div className="mt-4 sm:mt-0">
              <Link
                href="/patients/new"
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                Add Patient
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
                placeholder="Search patients by name, email, or phone..."
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>

            {/* Dosha Filter */}
            <div>
              <select
                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={doshaFilter}
                onChange={(e) => setDoshaFilter(e.target.value)}
              >
                <option value="">All Dosha Types</option>
                <option value="VATA">Vata</option>
                <option value="PITTA">Pitta</option>
                <option value="KAPHA">Kapha</option>
                <option value="VATA_PITTA">Vata-Pitta</option>
                <option value="PITTA_KAPHA">Pitta-Kapha</option>
                <option value="VATA_KAPHA">Vata-Kapha</option>
                <option value="TRIDOSHIC">Tridoshic</option>
              </select>
            </div>

            {/* Gender Filter */}
            <div>
              <select
                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value)}
              >
                <option value="">All Genders</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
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
                setDoshaFilter('');
                setGenderFilter('');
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
            { label: 'Total Patients', value: patients.length, icon: UserGroupIcon, color: 'blue' },
            { label: 'Active Today', value: patients.filter(p => p.user.isActive).length, icon: HeartIcon, color: 'green' },
            { label: 'New This Month', value: patients.filter(p => {
              const oneMonthAgo = new Date();
              oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
              return new Date(p.user.id || '') > oneMonthAgo;
            }).length, icon: PlusIcon, color: 'purple' },
            { label: 'Total Sessions', value: patients.reduce((sum, p) => sum + p._count.sessions, 0), icon: CalendarDaysIcon, color: 'indigo' },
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

        {/* Patients Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full"
            />
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
            <UserGroupIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No patients found</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || doshaFilter || genderFilter
                ? 'Try adjusting your search criteria'
                : 'Get started by adding your first patient'
              }
            </p>
            {user?.role === 'ADMIN' && (
              <Link
                href="/patients/new"
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <PlusIcon className="w-4 h-4 mr-2" />
                Add Patient
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPatients.map((patient, index) => (
              <motion.div
                key={patient.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 hover:shadow-xl transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-semibold text-lg">
                        {patient.user.name.charAt(0)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-semibold text-gray-900 truncate">
                        {patient.user.name}
                      </h3>
                      <p className="text-sm text-gray-600 truncate">
                        {patient.user.email}
                      </p>
                    </div>
                  </div>
                  <div className={`inline-flex items-center w-3 h-3 rounded-full ${
                    patient.user.isActive ? 'bg-green-400' : 'bg-gray-300'
                  }`} />
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Age:</span>
                  
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Gender:</span>
                    <span className="font-medium text-gray-900 capitalize">
                      {patient.gender.toLowerCase()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Sessions:</span>
                    <span className="font-medium text-gray-900">
                      {patient._count.sessions}
                    </span>
                  </div>
                  {patient.user.phone && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Phone:</span>
                      <span className="font-medium text-gray-900">
                        {patient.user.phone}
                      </span>
                    </div>
                  )}
                </div>

                {patient.doshaType && (
                  <div className="mb-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        doshaColors[patient.doshaType as keyof typeof doshaColors] ||
                        doshaColors.TRIDOSHIC
                      }`}
                    >
                      {patient.doshaType.replace('_', '-')}
                    </span>
                  </div>
                )}

                {patient.assessments.length > 0 && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600 mb-2">Latest Assessment</p>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="text-center">
                        <div className="text-xs text-blue-600 font-medium">Vata</div>
                        <div className="text-sm font-bold text-gray-900">
                          {patient.assessments[0].vataScore}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-red-600 font-medium">Pitta</div>
                        <div className="text-sm font-bold text-gray-900">
                          {patient.assessments[0].pittaScore}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-green-600 font-medium">Kapha</div>
                        <div className="text-sm font-bold text-gray-900">
                          {patient.assessments[0].kaphaScore}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <Link
                    href={`/patients/${patient.id}`}
                    className="flex-1 inline-flex items-center justify-center px-3 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                  >
                    <EyeIcon className="w-4 h-4 mr-1" />
                    View
                  </Link>
                  {user?.role === 'ADMIN' && (
                    <Link
                      href={`/patients/${patient.id}/edit`}
                      className="flex-1 inline-flex items-center justify-center px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <PencilIcon className="w-4 h-4 mr-1" />
                      Edit
                    </Link>
                  )}
                  <Link
                    href={`/patients/${patient.id}/sessions`}
                    className="flex-1 inline-flex items-center justify-center px-3 py-2 text-sm font-medium text-green-600 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                  >
                    <CalendarDaysIcon className="w-4 h-4 mr-1" />
                    Sessions
                  </Link>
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
      </div>
    </MainLayout>
  );
}