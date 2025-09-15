'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useRoleCheck } from '../Auth/RoleGuard';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  CalendarIcon,
  ClockIcon,
  UserIcon,
  MapPinIcon,
  DocumentTextIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../Layout/LoadingSpinner';
import TimeSlotPicker from './TimeSlotPicker';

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
  description?: string;
}

interface Room {
  id: string;
  name: string;
  type: string;
}

interface SessionFormProps {
  sessionId?: string;
  initialData?: any;
  onSuccess?: () => void;
}

interface FormData {
  patientId: string;
  therapistId: string;
  treatmentId: string;
  roomId: string;
  scheduledAt: string;
  duration: number;
  notes: string;
  preInstructions: string;
  postInstructions: string;
}

export default function SessionForm({ sessionId, initialData, onSuccess }: SessionFormProps) {
  const { user } = useAuth();
  const { isAdminOrTherapist } = useRoleCheck();
  const router = useRouter();
  
  const [formData, setFormData] = useState<FormData>({
    patientId: user?.role === 'PATIENT' ? user.patient?.id || '' : '',
    therapistId: user?.role === 'THERAPIST' ? user.therapist?.id || '' : '',
    treatmentId: '',
    roomId: '',
    scheduledAt: '',
    duration: 60,
    notes: '',
    preInstructions: '',
    postInstructions: '',
  });

  const [patients, setPatients] = useState<Patient[]>([]);
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [showTimeSlots, setShowTimeSlots] = useState(false);

  useEffect(() => {
    fetchFormData();
    if (initialData) {
      setFormData({
        ...initialData,
        scheduledAt: initialData.scheduledAt ? new Date(initialData.scheduledAt).toISOString().slice(0, 16) : '',
      });
    }
  }, [initialData]);

  const fetchFormData = async () => {
    try {
      setDataLoading(true);
      const requests = [
        axios.get('/api/treatments'),
        axios.get('/api/rooms'),
        axios.get('/api/therapists'),
      ];

      // Only fetch patients if user is admin or therapist
      if (isAdminOrTherapist!) {
        requests.push(axios.get('/api/patients'));
      }

      const responses = await Promise.all(requests);
      
      setTreatments(responses[0].data.treatments || []);
      setRooms(responses[1].data.rooms || []);
      setTherapists(responses[2].data.therapists || []);
      
      if (isAdminOrTherapist! && responses[3]) {
        setPatients(responses[3].data.patients || []);
      }
    } catch (error) {
      console.error('Error fetching form data:', error);
      toast.error('Failed to load form data');
    } finally {
      setDataLoading(false);
    }
  };

  const fetchAvailableSlots = async () => {
    if (!formData.therapistId || !formData.treatmentId) return;

    try {
      const response = await axios.get('/api/scheduling/available-slots', {
        params: {
          therapistId: formData.therapistId,
          treatmentId: formData.treatmentId,
          smart: user?.role === 'PATIENT',
        },
      });
      setAvailableSlots(response.data.slots || []);
      setShowTimeSlots(true);
    } catch (error) {
      console.error('Error fetching available slots:', error);
      toast.error('Failed to load available time slots');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Auto-update duration when treatment changes
    if (name === 'treatmentId') {
      const selectedTreatment = treatments.find(t => t.id === value);
      if (selectedTreatment) {
        setFormData(prev => ({ 
          ...prev, 
          duration: selectedTreatment.duration,
          preInstructions: `Please arrive ${selectedTreatment.duration > 90 ? '20' : '15'} minutes early for preparation.`,
          postInstructions: 'Please rest for 30 minutes after the treatment and stay hydrated.',
        }));
      }
    }
  };

  const handleTimeSlotSelect = (slot: any) => {
    setFormData(prev => ({
      ...prev,
      scheduledAt: slot.start,
      roomId: slot.roomId,
    }));
    setShowTimeSlots(false);
  };

  const validateForm = (): boolean => {
    if (!formData.patientId) {
      toast.error('Please select a patient');
      return false;
    }
    if (!formData.therapistId) {
      toast.error('Please select a therapist');
      return false;
    }
    if (!formData.treatmentId) {
      toast.error('Please select a treatment');
      return false;
    }
    if (!formData.scheduledAt) {
      toast.error('Please select a date and time');
      return false;
    }
    if (!formData.roomId) {
      toast.error('Please select a room');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    try {
      setLoading(true);
      
      const submitData = {
        ...formData,
        scheduledAt: new Date(formData.scheduledAt).toISOString(),
      };

      let response;
      if (sessionId) {
        response = await axios.put(`/api/sessions/${sessionId}`, submitData);
        toast.success('Session updated successfully');
      } else {
        response = await axios.post('/api/sessions', submitData);
        toast.success('Session scheduled successfully');
      }

      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/sessions');
      }
    } catch (error: any) {
      console.error('Error saving session:', error);
      const message = error.response?.data?.error || 'Failed to save session';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (dataLoading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" text="Loading form data..." />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-indigo-50 to-purple-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
              <CalendarIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {sessionId ? 'Edit Session' : 'Schedule New Session'}
              </h1>
              <p className="text-sm text-gray-600">
                {sessionId ? 'Update session details' : 'Book a therapy session for better wellness'}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Patient Selection */}
          {isAdminOrTherapist! && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <UserIcon className="w-4 h-4 inline mr-1" />
                Patient *
              </label>
              <select
                name="patientId"
                value={formData.patientId}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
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
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <SparklesIcon className="w-4 h-4 inline mr-1" />
              Treatment *
            </label>
            <select
              name="treatmentId"
              value={formData.treatmentId}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">Select a treatment</option>
              {treatments.map(treatment => (
                <option key={treatment.id} value={treatment.id}>
                  {treatment.name} ({treatment.duration} min) - ₹{treatment.price}
                </option>
              ))}
            </select>
            {formData.treatmentId && (
              <div className="mt-2 p-3 bg-blue-50 rounded-lg">
                {treatments.find(t => t.id === formData.treatmentId)?.description && (
                  <p className="text-sm text-blue-700">
                    {treatments.find(t => t.id === formData.treatmentId)?.description}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Therapist Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <UserIcon className="w-4 h-4 inline mr-1" />
              Therapist *
            </label>
            <select
              name="therapistId"
              value={formData.therapistId}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">Select a therapist</option>
              {therapists.map(therapist => (
                <option key={therapist.id} value={therapist.id}>
                  {therapist.user.name} - {therapist.specializations.join(', ')}
                </option>
              ))}
            </select>
          </div>

          {/* Date and Time Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <CalendarIcon className="w-4 h-4 inline mr-1" />
                Date & Time *
              </label>
              <input
                type="datetime-local"
                name="scheduledAt"
                value={formData.scheduledAt}
                onChange={handleInputChange}
                required
                min={new Date().toISOString().slice(0, 16)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <ClockIcon className="w-4 h-4 inline mr-1" />
                Duration (minutes)
              </label>
              <input
                type="number"
                name="duration"
                value={formData.duration}
                onChange={handleInputChange}
                min="15"
                max="240"
                step="15"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Smart Time Slot Picker */}
          {formData.therapistId && formData.treatmentId && (
            <div>
              <motion.button
                type="button"
                onClick={fetchAvailableSlots}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-medium hover:from-green-600 hover:to-green-700 transition-all"
              >
                <SparklesIcon className="w-4 h-4 mr-2" />
                Find Available Time Slots
              </motion.button>
            </div>
          )}

          {/* Room Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <MapPinIcon className="w-4 h-4 inline mr-1" />
              Room *
            </label>
            <select
              name="roomId"
              value={formData.roomId}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">Select a room</option>
              {rooms.map(room => (
                <option key={room.id} value={room.id}>
                  {room.name} ({room.type})
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <DocumentTextIcon className="w-4 h-4 inline mr-1" />
              Session Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleInputChange}
              rows={3}
              placeholder="Any special requirements or notes for this session..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
            />
          </div>

          {/* Instructions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pre-treatment Instructions
              </label>
              <textarea
                name="preInstructions"
                value={formData.preInstructions}
                onChange={handleInputChange}
                rows={3}
                placeholder="Instructions for patient before the session..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Post-treatment Instructions
              </label>
              <textarea
                name="postInstructions"
                value={formData.postInstructions}
                onChange={handleInputChange}
                rows={3}
                placeholder="Instructions for patient after the session..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
            <motion.button
              type="button"
              onClick={() => router.back()}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </motion.button>
            
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              className="flex items-center px-6 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg font-medium hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <LoadingSpinner size="sm" color="white" />
              ) : (
                <>
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {sessionId ? 'Update Session' : 'Schedule Session'}
                </>
              )}
            </motion.button>
          </div>
        </form>
      </motion.div>

      {/* Time Slot Picker Modal */}
      {showTimeSlots && (
        <TimeSlotPicker
          slots={availableSlots}
          onSelect={handleTimeSlotSelect}
          onClose={() => setShowTimeSlots(false)}
        />
      )}
    </div>
  );
}