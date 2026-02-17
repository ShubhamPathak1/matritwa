import React, { useEffect, useState, useCallback } from 'react';
import {
  Heart, Baby, Calendar, Activity, Stethoscope, Bell,
  MessageCircle, TrendingUp, Sun, Moon, Cloud,
  Droplets, Thermometer, Clock, ChevronRight, Sparkles,
  Shield, Siren,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { DbHealthProfile, fetchHealthProfile, createHealthProfile, markOnboarded, updateProfile } from '@/lib/database';
import AppointmentTracker from './AppointmentTracker';
import VaccineTracker from './VaccineTracker';
import EmergencyAlert from './EmergencyAlert';
import SymptomLogger from './SymptomLogger';
import HealthRecords from './HealthRecords';
import AamaChatBot from './AamaChatBot';
import HealthQuestionnaire, { HealthAnswers } from './HealthQuestionnaire';

function getWeeksSince(dateStr: string): number {
  const diff = Date.now() - new Date(dateStr).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 7));
}

function getWeeksUntil(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24 * 7)));
}

function getAgeInMonths(dateStr: string): number {
  const diff = Date.now() - new Date(dateStr).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 30.44));
}

function getGreeting(): { text: string; icon: React.ReactNode } {
  const h = new Date().getHours();
  if (h < 12) return { text: 'Good Morning', icon: <Sun className="w-5 h-5 text-amber-400" /> };
  if (h < 17) return { text: 'Good Afternoon', icon: <Cloud className="w-5 h-5 text-sky-400" /> };
  return { text: 'Good Evening', icon: <Moon className="w-5 h-5 text-indigo-400" /> };
}

interface QuickTip {
  title: string;
  body: string;
  icon: React.ReactNode;
  color: string;
}

function getTipsForStage(stage: string, healthProfile: DbHealthProfile | null): QuickTip[] {
  const tips: QuickTip[] = [];

  if (stage === 'Expecting') {
    const weeksLeft = healthProfile?.due_date ? getWeeksUntil(healthProfile.due_date) : null;
    tips.push({
      title: weeksLeft !== null ? `${weeksLeft} weeks to go!` : 'Track your journey',
      body: 'Stay hydrated and take your prenatal vitamins daily.',
      icon: <Baby className="w-5 h-5" />,
      color: 'from-pink-500/10 to-rose-500/5 text-pink-600',
    });
    tips.push({
      title: 'Nutrition Tip',
      body: 'Include iron-rich foods like spinach and lentils in your diet.',
      icon: <Droplets className="w-5 h-5" />,
      color: 'from-aama/10 to-aama/5 text-aama',
    });
    tips.push({
      title: 'Exercise Reminder',
      body: 'Gentle walks and prenatal yoga can help with back pain.',
      icon: <Activity className="w-5 h-5" />,
      color: 'from-violet-500/10 to-purple-500/5 text-violet-600',
    });
  } else {
    const ageMonths = healthProfile?.baby_dob ? getAgeInMonths(healthProfile.baby_dob) : 0;
    tips.push({
      title: ageMonths > 0 ? `Baby is ${ageMonths} month${ageMonths > 1 ? 's' : ''} old` : 'Your little one',
      body: 'Every milestone matters — celebrate the small wins!',
      icon: <Sparkles className="w-5 h-5" />,
      color: 'from-amber-500/10 to-yellow-500/5 text-amber-600',
    });
    tips.push({
      title: 'Sleep Schedule',
      body: ageMonths < 6 ? 'Newborns need 14-17 hours of sleep per day.' : 'Aim for a consistent bedtime routine.',
      icon: <Moon className="w-5 h-5" />,
      color: 'from-indigo-500/10 to-blue-500/5 text-indigo-600',
    });
    tips.push({
      title: 'Self-Care',
      body: "Don't forget about yourself, mama. Rest when baby rests.",
      icon: <Heart className="w-5 h-5" />,
      color: 'from-rose-500/10 to-pink-500/5 text-rose-600',
    });
  }

  return tips;
}

const quickActions = [
  { id: 'appointments', label: 'Appointments', icon: <Calendar className="w-5 h-5" />, color: 'bg-sky-100 text-sky-600' },
  { id: 'vaccines', label: 'Vaccines', icon: <Shield className="w-5 h-5" />, color: 'bg-aama-100 text-aama-600' },
  { id: 'emergency', label: 'Emergency', icon: <Siren className="w-5 h-5" />, color: 'bg-red-100 text-red-600' },
  { id: 'log', label: 'Log Symptoms', icon: <Activity className="w-5 h-5" />, color: 'bg-pink-100 text-pink-600' },
  { id: 'records', label: 'Health Records', icon: <Stethoscope className="w-5 h-5" />, color: 'bg-violet-100 text-violet-600' },
];

const milestones = [
  { week: 'Week 12', title: 'First Trimester Complete', done: true },
  { week: 'Week 20', title: 'Anatomy Scan', done: false },
  { week: 'Week 28', title: 'Third Trimester Begins', done: false },
  { week: 'Week 36', title: 'Hospital Bag Ready', done: false },
  { week: 'Week 40', title: 'Due Date', done: false },
];

export default function CareDashboard() {
  const { user, refreshUser } = useAuth();
  const [healthProfile, setHealthProfile] = useState<DbHealthProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [onboardingLoading, setOnboardingLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchHealthProfile(user.id)
        .then(setHealthProfile)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [user]);

  const handleOnboardingComplete = useCallback(async (answers: HealthAnswers) => {
    if (!user) return;
    setOnboardingLoading(true);
    try {
      const hp = await createHealthProfile(user.id, {
        stage: answers.stage,
        due_date: answers.due_date || undefined,
        baby_dob: answers.baby_dob || undefined,
        num_children: answers.num_children,
        health_conditions: answers.health_conditions,
        blood_type: answers.blood_type,
        allergies: answers.allergies,
        doctor_name: answers.doctor_name,
        hospital: answers.hospital,
        emergency_contact: answers.emergency_contact,
        location: answers.location,
      });
      setHealthProfile(hp);
      // Save phone number to profile if provided
      if (answers.phone_number) {
        await updateProfile(user.id, { phone_number: answers.phone_number });
      }
      await refreshUser();
    } catch (err) {
      console.error('Health profile creation error:', err);
    } finally {
      setOnboardingLoading(false);
    }
  }, [user, refreshUser]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-[#FB9B8F] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Show health questionnaire if no health profile exists yet
  if (!healthProfile) {
    return (
      <HealthQuestionnaire
        userName={user?.name || 'Mom'}
        onComplete={handleOnboardingComplete}
        loading={onboardingLoading}
      />
    );
  }

  const greeting = getGreeting();
  const tips = getTipsForStage(healthProfile?.stage || 'Expecting', healthProfile);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Greeting */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          {greeting.icon}
          <span className="text-sm font-medium text-stone-500">{greeting.text}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-stone-800">
          {user?.name?.split(' ')[0]} 💛
        </h1>
        <p className="text-stone-500 mt-1">
          {healthProfile?.stage === 'Expecting'
            ? "Here's your pregnancy care overview"
            : "Here's your care dashboard for today"
          }
        </p>
      </div>

      {/* Quick Actions — PRIMARY FEATURE */}
      <div className="mb-8">
        <h2 className="text-lg font-bold text-stone-800 mb-4 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#FB9B8F]" />
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={() => setActiveSection(activeSection === action.id ? null : action.id)}
              className={`flex flex-col items-center gap-3 p-5 rounded-2xl border-2 transition-all group ${
                activeSection === action.id
                  ? 'bg-[#FB9B8F]/10 border-[#FB9B8F]/40 shadow-lg shadow-[#FB9B8F]/10 scale-[1.02]'
                  : 'bg-white border-stone-100 hover:border-[#FB9B8F]/30 hover:shadow-lg hover:shadow-[#FB9B8F]/10 hover:scale-[1.02]'
              }`}
            >
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${action.color} group-hover:scale-110 transition-transform`}>
                {React.cloneElement(action.icon as React.ReactElement, { className: 'w-6 h-6' })}
              </div>
              <span className="text-sm font-semibold text-stone-700">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Active Sections */}
      {activeSection === 'appointments' && (
        <div className="mb-8 animate-fade-in">
          <AppointmentTracker />
        </div>
      )}
      {activeSection === 'vaccines' && (
        <div className="mb-8 animate-fade-in">
          <VaccineTracker />
        </div>
      )}
      {activeSection === 'emergency' && (
        <div className="mb-8 animate-fade-in">
          <EmergencyAlert />
        </div>
      )}
      {activeSection === 'log' && (
        <div className="mb-8 animate-fade-in">
          <SymptomLogger />
        </div>
      )}
      {activeSection === 'records' && (
        <div className="mb-8 animate-fade-in">
          <HealthRecords />
        </div>
      )}

      {/* Health Summary Card */}
      <div className="bg-gradient-to-br from-[#FB9B8F]/10 via-white to-pink-50 rounded-3xl border border-[#FB9B8F]/20 p-6 mb-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-stone-800 flex items-center gap-2">
              <Heart className="w-5 h-5 text-[#FB9B8F]" />
              Health Overview
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">Your care profile summary</p>
          </div>
          <span className="px-3 py-1 bg-[#FB9B8F]/10 text-[#F57799] text-xs font-semibold rounded-full">
            {healthProfile?.stage || 'Active'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {healthProfile?.blood_type && healthProfile.blood_type !== 'Not Sure' && (
            <div className="bg-white rounded-xl p-3 border border-stone-100">
              <Droplets className="w-4 h-4 text-red-400 mb-1" />
              <p className="text-xs text-stone-400">Blood Type</p>
              <p className="text-sm font-bold text-stone-700">{healthProfile.blood_type}</p>
            </div>
          )}
          {healthProfile?.num_children && (
            <div className="bg-white rounded-xl p-3 border border-stone-100">
              <Baby className="w-4 h-4 text-pink-400 mb-1" />
              <p className="text-xs text-stone-400">Children</p>
              <p className="text-sm font-bold text-stone-700">{healthProfile.num_children}</p>
            </div>
          )}
          {healthProfile?.doctor_name && (
            <div className="bg-white rounded-xl p-3 border border-stone-100">
              <Stethoscope className="w-4 h-4 text-sky-400 mb-1" />
              <p className="text-xs text-stone-400">Doctor</p>
              <p className="text-sm font-bold text-stone-700 truncate">{healthProfile.doctor_name}</p>
            </div>
          )}
          {healthProfile?.hospital && (
            <div className="bg-white rounded-xl p-3 border border-stone-100">
              <Thermometer className="w-4 h-4 text-aama-400 mb-1" />
              <p className="text-xs text-stone-400">Hospital</p>
              <p className="text-sm font-bold text-stone-700 truncate">{healthProfile.hospital}</p>
            </div>
          )}
        </div>

        {healthProfile?.health_conditions && healthProfile.health_conditions.length > 0 && !healthProfile.health_conditions.includes('None') && (
          <div className="mt-4 pt-4 border-t border-stone-100">
            <p className="text-xs text-stone-400 mb-2">Conditions to monitor</p>
            <div className="flex flex-wrap gap-2">
              {healthProfile.health_conditions.map((c) => (
                <span key={c} className="px-2.5 py-1 bg-amber-50 text-amber-700 text-xs font-medium rounded-full border border-amber-200">
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick Tips */}
      <div className="mb-8">
        <h2 className="text-lg font-bold text-stone-800 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#FB9B8F]" />
          Today's Tips
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {tips.map((tip, i) => (
            <div
              key={i}
              className={`bg-gradient-to-br ${tip.color} rounded-2xl p-5 border border-stone-100`}
            >
              <div className="mb-3">{tip.icon}</div>
              <h3 className="font-bold text-sm mb-1">{tip.title}</h3>
              <p className="text-xs opacity-80 leading-relaxed">{tip.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Milestones (for expecting moms) */}
      {healthProfile?.stage === 'Expecting' && (
        <div className="mb-8">
          <h2 className="text-lg font-bold text-stone-800 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#FB9B8F]" />
            Pregnancy Milestones
          </h2>
          <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
            {milestones.map((m, i) => (
              <div
                key={m.week}
                className={`flex items-center gap-4 px-5 py-4 ${i < milestones.length - 1 ? 'border-b border-stone-100' : ''}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${m.done ? 'bg-[#FB9B8F] text-[#4A4A4A]' : 'bg-stone-100 text-stone-400'}`}>
                  {m.done ? '✓' : (i + 1)}
                </div>
                <div className="flex-1">
                  <p className={`text-sm font-semibold ${m.done ? 'text-stone-800' : 'text-stone-500'}`}>{m.title}</p>
                  <p className="text-xs text-stone-400">{m.week}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-300" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Emergency Alert (always visible) */}
      {activeSection !== 'emergency' && (
        <div className="mb-8">
          <EmergencyAlert />
        </div>
      )}

      {/* Aama AI Chatbot */}
      <AamaChatBot />

      <style>{`
        @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.3s ease-out; }
      `}</style>
    </div>
  );
}
