'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  SparklesIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { format, isSameDay, parseISO } from 'date-fns';

interface TimeSlot {
  start: string;
  end: string;
  therapistId: string;
  roomId: string;
  therapist?: {
    user: {
      name: string;
    };
  };
  room?: {
    name: string;
  };
}

interface TimeSlotPickerProps {
  slots: TimeSlot[];
  onSelect: (slot: TimeSlot) => void;
  onClose: () => void;
}

export default function TimeSlotPicker({ slots, onSelect, onClose }: TimeSlotPickerProps) {
  const [selectedDate, setSelectedDate] = useState<string>('');

  // Group slots by date
  const slotsByDate = slots.reduce((acc, slot) => {
    const date = format(parseISO(slot.start), 'yyyy-MM-dd');
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(slot);
    return acc;
  }, {} as Record<string, TimeSlot[]>);

  const dates = Object.keys(slotsByDate).sort();
  const displayDate = selectedDate || dates[0];
  const currentSlots = slotsByDate[displayDate] || [];

  const handleSlotSelect = (slot: TimeSlot) => {
    onSelect(slot);
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-4xl max-h-[80vh] overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-indigo-50 to-purple-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <SparklesIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Available Time Slots</h2>
                  <p className="text-sm text-gray-600">Choose the perfect time for your session</p>
                </div>
              </div>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onClose}
                className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
              >
                <XMarkIcon className="w-6 h-6" />
              </motion.button>
            </div>
          </div>

          <div className="flex h-96">
            {/* Date Selector */}
            <div className="w-1/3 border-r border-gray-200 p-4 overflow-y-auto">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Select Date</h3>
              <div className="space-y-2">
                {dates.map((date) => {
                  const dateObj = parseISO(date);
                  const isSelected = date === displayDate;
                  const slotCount = slotsByDate[date].length;
                  
                  return (
                    <motion.button
                      key={date}
                      onClick={() => setSelectedDate(date)}
                      whileHover={{ scale: 1.02, x: 4 }}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full text-left p-3 rounded-lg border transition-all ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">
                            {format(dateObj, 'EEE, MMM dd')}
                          </p>
                          <p className="text-xs text-gray-500">
                            {format(dateObj, 'yyyy')}
                          </p>
                        </div>
                        <div className={`text-xs px-2 py-1 rounded-full ${
                          isSelected 
                            ? 'bg-indigo-200 text-indigo-800' 
                            : 'bg-gray-200 text-gray-600'
                        }`}>
                          {slotCount} slots
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Time Slots */}
            <div className="flex-1 p-4 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-700">
                  Available Times - {displayDate ? format(parseISO(displayDate), 'EEEE, MMMM dd, yyyy') : 'Select a date'}
                </h3>
                <span className="text-xs text-gray-500">
                  {currentSlots.length} slots available
                </span>
              </div>

              {currentSlots.length === 0 ? (
                <div className="text-center py-8">
                  <CalendarIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500">No available slots for this date</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentSlots.map((slot, index) => {
                    const startTime = parseISO(slot.start);
                    const endTime = parseISO(slot.end);
                    
                    return (
                      <motion.button
                        key={`${slot.start}-${slot.therapistId}-${slot.roomId}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSlotSelect(slot)}
                        className="p-4 border border-gray-200 rounded-lg hover:border-indigo-300 hover:bg-indigo-50 transition-all text-left group"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <ClockIcon className="w-4 h-4 text-gray-400 group-hover:text-indigo-500" />
                            <span className="font-medium text-gray-900">
                              {format(startTime, 'HH:mm')} - {format(endTime, 'HH:mm')}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500">
                            {Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60))}m
                          </span>
                        </div>
                        
                        <div className="space-y-1 text-xs text-gray-600">
                          {slot.therapist && (
                            <div className="flex items-center">
                              <UserIcon className="w-3 h-3 mr-1" />
                              {slot.therapist.user.name}
                            </div>
                          )}
                          {slot.room && (
                            <div className="flex items-center">
                              <MapPinIcon className="w-3 h-3 mr-1" />
                              {slot.room.name}
                            </div>
                          )}
                        </div>

                        {/* Hover effect indicator */}
                        <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="text-xs text-indigo-600 font-medium">
                            Click to select this slot
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                💡 <strong>Tip:</strong> Times shown are based on therapist availability and your treatment requirements
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Close
              </motion.button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}