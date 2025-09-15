'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeftIcon,
  UserIcon,
  HeartIcon,
  DocumentTextIcon,
  PhoneIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline';
import MainLayout from '@/components/Layout/MainLayout';
import Link from 'next/link';

export default function NewPatientPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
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

  // Check permissions
  if (user?.role !== 'ADMIN') {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-6">
            Only administrators can add new patients.
          </p>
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.dateOfBirth || !formData.gender) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      await axios.post('/api/patients', formData);
      toast.success('Patient added successfully!');
      router.push('/patients');
    } catch (error: any) {
      console.error('Failed to create patient:', error);
      toast.error(error.response?.data?.error || 'Failed to add patient');
    } finally {
      setLoading(false);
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

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Link
            href="/patients"
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Add New Patient</h1>
            <p className="mt-2 text-gray-600">
              Create a comprehensive patient profile
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Personal Information */}
            <div className="space-y-6">
              {/* Basic Information */}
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
                      placeholder="Enter patient's full name"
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
                      placeholder="patient@example.com"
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
                      placeholder="+91 98765 43210"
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
                      placeholder="Full address including city, state, and postal code"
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
                      placeholder="Emergency contact name and phone number"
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
              {/* Dosha Information */}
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
                    <p className="mt-1 text-xs text-gray-500">
                      This can be updated later based on detailed assessment
                    </p>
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
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Low</span>
                          <span>High</span>
                        </div>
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
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Low</span>
                          <span>High</span>
                        </div>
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
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Low</span>
                          <span>High</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 p-3 bg-purple-50 rounded-lg">
                      <p className="text-xs text-purple-700">
                        <strong>Note:</strong> This is an initial estimate. A comprehensive dosha assessment 
                        should be conducted for accurate constitutional analysis.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dosha Characteristics Reference */}
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 p-6 rounded-2xl border border-purple-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Dosha Characteristics</h3>
                
                <div className="space-y-4">
                  <div className="p-3 bg-white/70 rounded-lg">
                    <h4 className="font-medium text-blue-700 mb-2">Vata (Air + Space)</h4>
                    <p className="text-sm text-gray-700">
                      Movement, creativity, quick thinking, dry skin, variable digestion, 
                      tendency towards anxiety and insomnia.
                    </p>
                  </div>

                  <div className="p-3 bg-white/70 rounded-lg">
                    <h4 className="font-medium text-red-700 mb-2">Pitta (Fire + Water)</h4>
                    <p className="text-sm text-gray-700">
                      Metabolism, intelligence, leadership, warm body, strong digestion, 
                      tendency towards anger and inflammation.
                    </p>
                  </div>

                  <div className="p-3 bg-white/70 rounded-lg">
                    <h4 className="font-medium text-green-700 mb-2">Kapha (Water + Earth)</h4>
                    <p className="text-sm text-gray-700">
                      Structure, stability, calmness, oily skin, slow digestion, 
                      tendency towards weight gain and lethargy.
                    </p>
                  </div>
                </div>
              </div>

              {/* Next Steps */}
              <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">After Registration</h3>
                <div className="space-y-2 text-sm text-gray-700">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                    <span>Schedule comprehensive dosha assessment</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                    <span>Create personalized treatment plan</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                    <span>Set up appointment reminders</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                    <span>Begin treatment sessions</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-end space-x-4 bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <Link
              href="/patients"
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </Link>
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="flex items-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"
                  />
                  Creating Patient...
                </div>
              ) : (
                'Add Patient'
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