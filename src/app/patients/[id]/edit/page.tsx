'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeftIcon,
  UserIcon,
  HeartIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';
import MainLayout from '@/components/Layout/MainLayout';
import Link from 'next/link';

interface PatientData {
  id: string;
  dateOfBirth: string;
  gender: string;
  doshaType?: string;
  address?: string;
  emergencyContact?: string;
  medicalHistory?: string;
  allergies?: string;
  currentMedications?: string;
  constitution?: {
    vata: number;
    pitta: number;
    kapha: number;
  };
  user: {
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
  };
}

export default function EditPatientPage() {
  const { user } = useAuth();
  const params = useParams();
  const router = useRouter();
  const [patient, setPatient] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    // User information
    name: '',
    email: '',
    phone: '',
    
    // Patient specific information
    dateOfBirth: '',
    gender: '',
    address: '',
    emergencyContact: '',
    
    // Medical information
    medicalHistory: '',
    allergies: '',
    currentMedications: '',
    
    // Ayurvedic information
    doshaType: '',
    constitution: {
      vata: 33,
      pitta: 33,
      kapha: 34,
    },
  });

  const patientId = params.id as string;

  useEffect(() => {
    fetchPatientData();
  }, [patientId]);

  const fetchPatientData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/patients?id=${patientId}`);
      const patientData = response.data.patient;
      
      setPatient(patientData);
      setFormData({
        name: patientData.user.name,
        email: patientData.user.email,
        phone: patientData.user.phone || '',
        dateOfBirth: patientData.dateOfBirth.split('T')[0], // Format for date input
        gender: patientData.gender,
        address: patientData.address || '',
        emergencyContact: patientData.emergencyContact || '',
        medicalHistory: patientData.medicalHistory || '',
        allergies: patientData.allergies || '',
        currentMedications: patientData.currentMedications || '',
        doshaType: patientData.doshaType || '',
        constitution: patientData.constitution || { vata: 33, pitta: 33, kapha: 34 },
      });
    } catch (error) {
      console.error('Failed to fetch patient data:', error);
      toast.error('Failed to load patient data');
      router.push('/patients');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.dateOfBirth || !formData.gender) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setSaving(true);
      await axios.put('/api/patients', { id: patientId, ...formData });
      toast.success('Patient updated successfully!');
      router.push(`/patients/${patientId}`);
    } catch (error: any) {
      console.error('Failed to update patient:', error);
      toast.error(error.response?.data?.error || 'Failed to update patient');
    } finally {
      setSaving(false);
    }
  };

  const handleConstitutionChange = (dosha: string, value: number) => {
    const remaining = 100 - value;
    const others = Object.keys(formData.constitution).filter(key => key !== dosha);
    const otherValue = Math.floor(remaining / others.length);
    const lastOtherValue = remaining - (otherValue * (others.length - 1));

    setFormData({
      ...formData,
      constitution: {
        ...formData.constitution,
        [dosha]: value,
        [others[0]]: otherValue,
        [others[1]]: others.length > 1 ? lastOtherValue : otherValue,
      },
    });
  };

  // Check permissions
  if (user?.role !== 'ADMIN') {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-6">
            Only administrators can edit patient profiles.
          </p>
          <Link
            href={`/patients/${patientId}`}
            className="text-indigo-600 hover:text-indigo-700 font-medium"
          >
            Back to Patient Profile
          </Link>
        </div>
      </MainLayout>
    );
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full"
          />
        </div>
      </MainLayout>
    );
  }

  if (!patient) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Patient not found</h2>
          <Link
            href="/patients"
            className="text-indigo-600 hover:text-indigo-700 font-medium"
          >
            Back to Patients
          </Link>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Link
            href={`/patients/${patientId}`}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Edit Patient Profile</h1>
            <p className="mt-2 text-gray-600">
              Update information for {patient.user.name}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Personal Information */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <UserIcon className="w-5 h-5 mr-2 text-indigo-600" />
                  Personal Information
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Date of Birth *
                      </label>
                      <input
                        type="date"
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        value={formData.dateOfBirth}
                        onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Gender *
                      </label>
                      <select
                        required
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      >
                        <option value="">Select gender</option>
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address
                    </label>
                    <textarea
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Emergency Contact
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      value={formData.emergencyContact}
                      onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Medical Information */}
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <HeartIcon className="w-5 h-5 mr-2 text-red-600" />
                  Medical Information
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Medical History
                    </label>
                    <textarea
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Previous surgeries, chronic conditions, family history..."
                      value={formData.medicalHistory}
                      onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Allergies
                    </label>
                    <textarea
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Food allergies, drug allergies, environmental allergies..."
                      value={formData.allergies}
                      onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Current Medications
                    </label>
                    <textarea
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="List current medications with dosage and frequency..."
                      value={formData.currentMedications}
                      onChange={(e) => setFormData({ ...formData, currentMedications: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Ayurvedic Profile */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <DocumentTextIcon className="w-5 h-5 mr-2 text-purple-600" />
                  Ayurvedic Profile
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Primary Dosha Type
                    </label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      value={formData.doshaType}
                      onChange={(e) => setFormData({ ...formData, doshaType: e.target.value })}
                    >
                      <option value="">Select dosha type</option>
                      <option value="VATA">Vata</option>
                      <option value="PITTA">Pitta</option>
                      <option value="KAPHA">Kapha</option>
                      <option value="VATA_PITTA">Vata-Pitta</option>
                      <option value="PITTA_KAPHA">Pitta-Kapha</option>
                      <option value="VATA_KAPHA">Vata-Kapha</option>
                      <option value="TRIDOSHIC">Tridoshic</option>
                    </select>
                  </div>

                  {/* Constitution Sliders */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-4">
                      Constitutional Balance (Prakriti)
                    </label>
                    
                    <div className="space-y-4">
                      {/* Vata Slider */}
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium text-blue-600">Vata</span>
                          <span className="text-sm text-gray-900 font-semibold">
                            {formData.constitution.vata}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={formData.constitution.vata}
                          onChange={(e) => handleConstitutionChange('vata', parseInt(e.target.value))}
                          className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer slider-vata"
                        />
                      </div>

                      {/* Pitta Slider */}
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium text-red-600">Pitta</span>
                          <span className="text-sm text-gray-900 font-semibold">
                            {formData.constitution.pitta}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={formData.constitution.pitta}
                          onChange={(e) => handleConstitutionChange('pitta', parseInt(e.target.value))}
                          className="w-full h-2 bg-red-200 rounded-lg appearance-none cursor-pointer slider-pitta"
                        />
                      </div>

                      {/* Kapha Slider */}
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium text-green-600">Kapha</span>
                          <span className="text-sm text-gray-900 font-semibold">
                            {formData.constitution.kapha}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={formData.constitution.kapha}
                          onChange={(e) => handleConstitutionChange('kapha', parseInt(e.target.value))}
                          className="w-full h-2 bg-green-200 rounded-lg appearance-none cursor-pointer slider-kapha"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Update History */}
              <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Update Information</h3>
                <div className="space-y-2 text-sm text-gray-700">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span>Patient information will be updated immediately</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span>Patient will be notified of significant changes</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                    <span>Medical history updates are logged for audit</span>
                  </div>
                </div>
              </div>

              {/* Data Privacy Note */}
              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">
                      Data Privacy
                    </h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      <p>
                        All patient data is encrypted and stored securely. Changes to medical 
                        information are logged for compliance and audit purposes.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-end space-x-4 bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <Link
              href={`/patients/${patientId}`}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </Link>
            <motion.button
              type="submit"
              disabled={saving}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <div className="flex items-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"
                  />
                  Updating...
                </div>
              ) : (
                'Update Patient'
              )}
            </motion.button>
          </div>
        </form>
      </div>

      <style jsx>{`
        .slider-vata::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
        }
        .slider-pitta::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #ef4444;
          cursor: pointer;
        }
        .slider-kapha::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #10b981;
          cursor: pointer;
        }
      `}</style>
    </MainLayout>
  );
}