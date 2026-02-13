import React, { useState, useEffect } from 'react';
import {
  Calendar, Plus, X, Clock, MapPin, User, Trash2,
  ChevronRight, Stethoscope, Edit2, Check, AlertCircle, Loader2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbAppointment, fetchAppointments, createAppointment, updateAppointment, deleteAppointment,
} from '@/lib/database';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

function isUpcoming(dateStr: string): boolean {
  return new Date(dateStr).getTime() > Date.now();
}

function daysUntil(dateStr: string): number {
  const now = new Date();
  const target = new Date(dateStr);
  // Compare calendar dates only (strip time)
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetMid = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  return Math.round((targetMid - todayMid) / (1000 * 60 * 60 * 24));
}

/** Return the local timezone offset as a string like "+05:45" or "-04:00" */
function getLocalTZOffset(): string {
  const offsetMin = new Date().getTimezoneOffset(); // negative for east of UTC
  const sign = offsetMin <= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
}

const appointmentTypes = [
  { value: 'checkup', label: 'Regular Checkup', color: 'bg-sky-100 text-sky-700 border-sky-200' },
  { value: 'ultrasound', label: 'Ultrasound', color: 'bg-violet-100 text-violet-700 border-violet-200' },
  { value: 'lab_test', label: 'Lab Test', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { value: 'vaccination', label: 'Vaccination', color: 'bg-aama-100 text-aama-700 border-aama-200' },
  { value: 'dental', label: 'Dental', color: 'bg-pink-100 text-pink-700 border-pink-200' },
  { value: 'other', label: 'Other', color: 'bg-stone-100 text-stone-700 border-stone-200' },
];

function getTypeStyle(type: string): string {
  return appointmentTypes.find((t) => t.value === type)?.color || 'bg-stone-100 text-stone-700 border-stone-200';
}

function getTypeLabel(type: string): string {
  return appointmentTypes.find((t) => t.value === type)?.label || type;
}

export default function AppointmentTracker() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<DbAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    doctor_name: '',
    hospital: '',
    appointment_type: 'checkup',
    appointment_date: '',
    appointment_time: '',
    notes: '',
  });

  useEffect(() => {
    if (user) {
      fetchAppointments(user.id)
        .then(setAppointments)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.title || !form.appointment_date || !form.appointment_time) return;

    setSaving(true);
    try {
      const dateTime = `${form.appointment_date}T${form.appointment_time}:00${getLocalTZOffset()}`;
      const appt = await createAppointment({
        user_id: user.id,
        title: form.title,
        doctor_name: form.doctor_name,
        hospital: form.hospital,
        appointment_type: form.appointment_type,
        appointment_date: dateTime,
        notes: form.notes,
      });
      setAppointments((prev) => [appt, ...prev].sort(
        (a, b) => new Date(a.appointment_date).getTime() - new Date(b.appointment_date).getTime()
      ));
      setForm({ title: '', doctor_name: '', hospital: '', appointment_type: 'checkup', appointment_date: '', appointment_time: '', notes: '' });
      setShowForm(false);
    } catch (err) {
      console.error('Failed to create appointment:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await updateAppointment(id, { is_completed: true });
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, is_completed: true } : a))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAppointment(id);
      setAppointments((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const upcoming = appointments.filter((a) => !a.is_completed && isUpcoming(a.appointment_date));
  const past = appointments.filter((a) => a.is_completed || !isUpcoming(a.appointment_date));

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-6 h-6 border-2 border-[#FB9B8F] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-stone-800 flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-[#FB9B8F]" />
          Doctor Appointments
        </h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-3 py-2 bg-[#FB9B8F] text-[#4A4A4A] text-xs font-semibold rounded-xl hover:bg-[#F57799] transition-colors"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showForm ? 'Cancel' : 'Add'}
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-200 p-5 mb-6 animate-slide-down">
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Monthly checkup"
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Type</label>
              <select
                value={form.appointment_type}
                onChange={(e) => setForm({ ...form, appointment_type: e.target.value })}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 bg-white"
              >
                {appointmentTypes.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Doctor</label>
              <input
                type="text"
                value={form.doctor_name}
                onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
                placeholder="Dr. name"
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Hospital / Clinic</label>
              <input
                type="text"
                value={form.hospital}
                onChange={(e) => setForm({ ...form, hospital: e.target.value })}
                placeholder="Location"
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Date *</label>
              <input
                type="date"
                value={form.appointment_date}
                onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Time *</label>
              <input
                type="time"
                value={form.appointment_time}
                onChange={(e) => setForm({ ...form, appointment_time: e.target.value })}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
                required
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-xs font-medium text-stone-600 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Any notes..."
              rows={2}
              className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Appointment
          </button>
        </form>
      )}

      {/* Upcoming */}
      {upcoming.length > 0 ? (
        <div className="space-y-3 mb-6">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Upcoming</p>
          {upcoming.map((appt) => {
            const days = daysUntil(appt.appointment_date);
            return (
              <div key={appt.id} className="bg-white rounded-2xl border border-stone-100 p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${getTypeStyle(appt.appointment_type)}`}>
                        {getTypeLabel(appt.appointment_type)}
                      </span>
                      {days <= 3 && days >= 0 && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-red-100 text-red-600 border border-red-200 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-sm text-stone-800">{appt.title}</h3>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-stone-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(appt.appointment_date)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatTime(appt.appointment_date)}
                      </span>
                      {appt.doctor_name && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5" />
                          {appt.doctor_name}
                        </span>
                      )}
                      {appt.hospital && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {appt.hospital}
                        </span>
                      )}
                    </div>
                    {appt.notes && (
                      <p className="text-xs text-stone-400 mt-2 italic">{appt.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => handleComplete(appt.id)}
                      className="p-2 rounded-lg hover:bg-aama-50 text-stone-400 hover:text-aama-600 transition-colors"
                      title="Mark as done"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(appt.id)}
                      className="p-2 rounded-lg hover:bg-red-50 text-stone-400 hover:text-red-500 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-100 p-8 text-center mb-6">
          <Calendar className="w-10 h-10 text-stone-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-500">No upcoming appointments</p>
          <p className="text-xs text-stone-400 mt-1">Schedule your next checkup</p>
        </div>
      )}

      {/* Past */}
      {past.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">Past / Completed</p>
          <div className="space-y-2">
            {past.slice(0, 5).map((appt) => (
              <div key={appt.id} className="bg-stone-50 rounded-xl border border-stone-100 p-3 flex items-center justify-between opacity-60">
                <div>
                  <p className="text-sm font-medium text-stone-600 line-through">{appt.title}</p>
                  <p className="text-xs text-stone-400">{formatDate(appt.appointment_date)}</p>
                </div>
                <span className="text-xs text-aama-600 font-medium">✓ Done</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes slide-down { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
      `}</style>
    </div>
  );
}
