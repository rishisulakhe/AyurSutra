'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import {
  CalendarDaysIcon,
  ClockIcon,
  UserIcon,
  MapPinIcon,
  DocumentTextIcon,
  ArrowLeftIcon,
} from '@heroicons/react/24/outline';
import { format, addDays } from 'date-fns';
import MainLayout from '@/components/Layout/MainLayout';
import Link from 'next/link';

interface Patient {
  id: string;
  user: {
    name: string;
    email: string;
  };
}

interface Therapist {
  id: string;
  user: {
    name: string;
    email: string;
  };
  specializations: string[];
}

interface Treatment {
  id: string;
  name: string;
  type: string;
  duration: number;
  price: number;
}

interface Room {
  id: string;
  name: string;
  type: string;
}

interface AvailableSlot {
  start: Date;
  end: Date;
  therapistId: string;
  roomId: string;
}

export default function NewSessionPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [formData, setFormData] = useState({
    patientId: user?.role === 'PATIENT' ? user.patient?.id || '' : '',
    therapistId: '',
    treatmentId: '',
    roomId: '',
    scheduledAt: '',
    duration: 60,
    notes: '',
    preInstructions: '',
    postInstructions: '',
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (formData.therapistId && formData.treatmentId) {
      fetchAvailableSlots();
    }
  }, [formData.therapistId, formData.treatmentId]);

  const fetchInitialData = async () => {
    try {
      const [patientsRes, therapistsRes, treatmentsRes, roomsRes] = await Promise.all([
        user?.role !== 'PATIENT' ? axios.get('/api/patients') : Promise.resolve({ data: { patients: [] } }),
        axios.get('/api/therapists'),
        axios.get('/api/treatments'),
        axios.get('/api/rooms'),
      ]);

      setPatients(patientsRes.data.patients || []);
      setTherapists(therapistsRes.data.therapists || []);
      setTreatments(treatmentsRes.data.treatments || []);
      setRooms(roomsRes.data.rooms || []);
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
      toast.error('Failed to load form data');
    }
  };

  const fetchAvailableSlots = async () => {
    try {
      const params = new URLSearchParams({
        therapistId: formData.therapistId,
        treatmentId: formData.treatmentId,
        smart: 'true',
      });

      const response = await axios.get(`/api/scheduling/available-slots?${params.toString()}`);
      setAvailableSlots(response.data.slots || []);
    } catch (error) {
      console.error('Failed to fetch available slots:', error);
      toast.error('Failed to load available time slots');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.patientId || !formData.therapistId || !formData.scheduledAt) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      await axios.post('/api/sessions', formData);
      toast.success('Session scheduled successfully!');
      router.push('/sessions');
    } catch (error: any) {
      console.error('Failed to create session:', error);
      toast.error(error.response?.data?.error || 'Failed to schedule session');
    } finally {
      setLoading(false);
    }
  };

  const handleTreatmentChange = (treatmentId: string) => {
    const treatment = treatments.find(t => t.id === treatmentId);
    setFormData({
      ...formData,
      treatmentId,
      duration: treatment?.duration || 60,
    });
  };

  const handleSlotSelect = (slot: AvailableSlot) => {
    setFormData({
      ...formData,
      scheduledAt: slot.start.toISOString(),
      roomId: slot.roomId,
    });
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Link
            href="/sessions"
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Schedule New Session</h1>
            <p className="mt-2 text-gray-600">
              Book a therapy session for a patient
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Basic Info */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <UserIcon className="w-5 h-5 mr-2 text-indigo-600" />
                  Session Details
                </h2>

                {/* Patient Selection */}
                {user?.role !== 'PATIENT' && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Patient *
                    </label>
                    <select
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      value={formData.patientId}
                      onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                    >
                      <option value="">Select a patient</option>
                      {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                          {patient.user.name} ({patient.user.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Treatment Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Treatment *
                  </label>
                  <select
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    value={formData.treatmentId}
                    onChange={(e) => handleTreatmentChange(e.target.value)}
                  >
                    <option value="">Select a treatment</option>
                    {treatments.map(treatment => (
                      <option key={treatment.id} value={treatment.id}>
                        {treatment.name} - {treatment.duration}min (₹{treatment.price})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Therapist Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Therapist *
                  </label>
                  <select
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    value={formData.therapistId}
                    onChange={(e) => setFormData({ ...formData, therapistId: e.target.value })}
                  >
                    <option value="">Select a therapist</option>
                    {therapists.map(therapist => (
                      <option key={therapist.id} value={therapist.id}>
                        {therapist.user.name} - {therapist.specializations.join(', ')}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Duration */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min="15"
                    max="240"
                    step="15"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Session Notes
                  </label>
                  <textarea
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Any specific notes for this session..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <DocumentTextIcon className="w-5 h-5 mr-2 text-indigo-600" />
                  Treatment Instructions
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Pre-Treatment Instructions
                    </label>
                    <textarea
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Instructions to follow before the treatment..."
                      value={formData.preInstructions}
                      onChange={(e) => setFormData({ ...formData, preInstructions: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Post-Treatment Instructions
                    </label>
                    <textarea
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Instructions to follow after the treatment..."
                      value={formData.postInstructions}
                      onChange={(e) => setFormData({ ...formData, postInstructions: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Time Slots */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <ClockIcon className="w-5 h-5 mr-2 text-indigo-600" />
                  Available Time Slots
                </h2>

                {!formData.therapistId || !formData.treatmentId ? (
                  <div className="text-center py-8 text-gray-500">
                    <CalendarDaysIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>Select a therapist and treatment to see available slots</p>
                  </div>
                ) : availableSlots.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <CalendarDaysIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No available slots found for the selected therapist</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {availableSlots.slice(0, 20).map((slot, index) => {
                      const room = rooms.find(r => r.id === slot.roomId);
                      const isSelected = formData.scheduledAt === slot.start.toISOString();
                      
                      return (
                        <motion.button
                          key={index}
                          type="button"
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleSlotSelect(slot)}
                          className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                            isSelected
                              ? 'border-indigo-500 bg-indigo-50'
                              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium text-gray-900">
                                {format(slot.start, 'MMM dd, yyyy')}
                              </div>
                              <div className="text-sm text-gray-600">
                                {format(slot.start, 'HH:mm')} - {format(slot.end, 'HH:mm')}
                              </div>
                              {room && (
                                <div className="text-sm text-gray-500 flex items-center mt-1">
                                  <MapPinIcon className="w-3 h-3 mr-1" />
                                  {room.name}
                                </div>
                              )}
                            </div>
                            {isSelected && (
                              <div className="text-indigo-600">
                                ✓
                              </div>
                            )}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-end space-x-4 bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <Link
              href="/sessions"
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </Link>
            <motion.button
              type="submit"
              disabled={loading || !formData.scheduledAt}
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
                  Scheduling...
                </div>
              ) : (
                'Schedule Session'
              )}
            </motion.button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}