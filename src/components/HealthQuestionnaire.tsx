import React, { useState } from 'react';
import { ChevronRight, ChevronLeft, Baby, Heart, Calendar, MapPin, Activity, Stethoscope, Loader2, Phone } from 'lucide-react';

export interface HealthAnswers {
  due_date: string;
  baby_dob: string;
  stage: string;           // 'expecting' | 'newborn' | 'infant' | 'toddler'
  pregnancy_week: string;
  num_children: string;
  health_conditions: string[];
  blood_type: string;
  allergies: string;
  doctor_name: string;
  hospital: string;
  location: string;
  phone_number: string;
  emergency_contact: string;
}

interface Question {
  id: keyof HealthAnswers;
  question: string;
  subtitle: string;
  type: 'text' | 'date' | 'select' | 'multi-select' | 'number';
  options?: string[];
  icon: React.ReactNode;
  required?: boolean;
  condition?: (answers: HealthAnswers) => boolean;
}

const questions: Question[] = [
  {
    id: 'stage',
    question: 'Where are you in your journey?',
    subtitle: 'This helps us personalize your experience',
    type: 'select',
    options: ['Expecting', 'Newborn (0-3 months)', 'Infant (3-12 months)', 'Toddler (1-3 years)'],
    icon: <Baby className="w-6 h-6" />,
    required: true,
  },
  {
    id: 'due_date',
    question: 'When is your due date?',
    subtitle: 'We\'ll track your pregnancy milestones',
    type: 'date',
    icon: <Calendar className="w-6 h-6" />,
    condition: (a) => a.stage === 'Expecting',
  },
  {
    id: 'baby_dob',
    question: 'When was your baby born?',
    subtitle: 'This helps us show age-appropriate tips',
    type: 'date',
    icon: <Calendar className="w-6 h-6" />,
    condition: (a) => a.stage !== 'Expecting' && a.stage !== '',
  },
  {
    id: 'num_children',
    question: 'How many children do you have?',
    subtitle: 'First-time or experienced mom — we\'re here for you',
    type: 'select',
    options: ['1', '2', '3', '4+'],
    icon: <Heart className="w-6 h-6" />,
    required: true,
  },
  {
    id: 'health_conditions',
    question: 'Any health conditions we should know about?',
    subtitle: 'Select all that apply — this stays private',
    type: 'multi-select',
    options: ['Gestational Diabetes', 'Hypertension', 'Anemia', 'Thyroid Issues', 'Preeclampsia', 'None'],
    icon: <Activity className="w-6 h-6" />,
  },
  {
    id: 'blood_type',
    question: 'What is your blood type?',
    subtitle: 'Important for health tracking',
    type: 'select',
    options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Not Sure'],
    icon: <Stethoscope className="w-6 h-6" />,
  },
  {
    id: 'allergies',
    question: 'Any known allergies?',
    subtitle: 'Helps us filter care recommendations',
    type: 'text',
    icon: <Activity className="w-6 h-6" />,
  },
  {
    id: 'location',
    question: 'Where are you located?',
    subtitle: 'For local health resources and marketplace items',
    type: 'text',
    icon: <MapPin className="w-6 h-6" />,
    required: true,
  },
  {
    id: 'phone_number',
    question: 'What is your phone number?',
    subtitle: 'So buyers and sellers can reach you on the marketplace',
    type: 'text',
    icon: <Phone className="w-6 h-6" />,
  },
  {
    id: 'doctor_name',
    question: 'Who is your doctor / midwife?',
    subtitle: 'Optional — for your records',
    type: 'text',
    icon: <Stethoscope className="w-6 h-6" />,
  },
  {
    id: 'hospital',
    question: 'Which hospital / clinic do you visit?',
    subtitle: 'Optional — for your records',
    type: 'text',
    icon: <MapPin className="w-6 h-6" />,
  },
  {
    id: 'emergency_contact',
    question: 'Emergency contact number?',
    subtitle: 'In case of urgent health alerts',
    type: 'text',
    icon: <Heart className="w-6 h-6" />,
  },
];

interface HealthQuestionnaireProps {
  userName: string;
  onComplete: (answers: HealthAnswers) => void;
  loading?: boolean;
}

export default function HealthQuestionnaire({ userName, onComplete, loading }: HealthQuestionnaireProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<HealthAnswers>({
    due_date: '',
    baby_dob: '',
    stage: '',
    pregnancy_week: '',
    num_children: '',
    health_conditions: [],
    blood_type: '',
    allergies: '',
    doctor_name: '',
    hospital: '',
    location: '',
    phone_number: '',
    emergency_contact: '',
  });

  // Filter questions based on conditions
  const activeQuestions = questions.filter(
    (q) => !q.condition || q.condition(answers)
  );

  const current = activeQuestions[currentIndex];
  const isLast = currentIndex === activeQuestions.length - 1;
  const progress = ((currentIndex + 1) / activeQuestions.length) * 100;

  const canProceed = () => {
    if (!current.required) return true;
    const val = answers[current.id];
    if (Array.isArray(val)) return val.length > 0;
    return !!val;
  };

  const handleNext = () => {
    if (isLast) {
      onComplete(answers);
    } else {
      setCurrentIndex((i) => Math.min(i + 1, activeQuestions.length - 1));
    }
  };

  const handleBack = () => {
    setCurrentIndex((i) => Math.max(i - 1, 0));
  };

  const setValue = (value: string) => {
    setAnswers((prev) => ({ ...prev, [current.id]: value }));
  };

  const toggleMulti = (value: string) => {
    setAnswers((prev) => {
      const arr = prev[current.id] as string[];
      if (value === 'None') return { ...prev, [current.id]: ['None'] };
      const filtered = arr.filter((v) => v !== 'None');
      if (filtered.includes(value)) {
        return { ...prev, [current.id]: filtered.filter((v) => v !== value) };
      }
      return { ...prev, [current.id]: [...filtered, value] };
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-[#FFF7CD] via-white to-[#fdf2f8]">
      <div className="w-full max-w-lg mx-4">
        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-stone-500">
              Question {currentIndex + 1} of {activeQuestions.length}
            </span>
            <span className="text-sm font-medium text-[#FB9B8F]">
              {Math.round(progress)}%
            </span>
          </div>
          <div className="h-2 bg-stone-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#FB9B8F] to-[#F57799] rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Welcome header on first question */}
        {currentIndex === 0 && (
          <div className="text-center mb-6 animate-fade-in">
            <h1 className="text-2xl font-bold text-stone-800">
              Welcome, {userName}! 🎉
            </h1>
            <p className="text-stone-500 mt-1">
              Let's set up your care profile in a few quick questions
            </p>
          </div>
        )}

        {/* Question Card */}
        <div
          key={current.id}
          className="bg-white rounded-3xl shadow-xl shadow-stone-200/50 border border-stone-100 p-8 animate-slide-up"
        >
          {/* Icon */}
          <div className="w-14 h-14 bg-gradient-to-br from-[#FB9B8F]/20 to-[#FB9B8F]/5 rounded-2xl flex items-center justify-center text-[#F57799] mb-5">
            {current.icon}
          </div>

          {/* Question text */}
          <h2 className="text-xl font-bold text-stone-800 mb-1">{current.question}</h2>
          <p className="text-sm text-stone-400 mb-6">{current.subtitle}</p>

          {/* Input area */}
          {current.type === 'text' && (
            <input
              type="text"
              value={(answers[current.id] as string) || ''}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Type your answer..."
              className="w-full px-4 py-3.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 focus:border-[#FB9B8F] transition-all"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && canProceed() && handleNext()}
            />
          )}

          {current.type === 'date' && (
            <input
              type="date"
              value={(answers[current.id] as string) || ''}
              onChange={(e) => setValue(e.target.value)}
              className="w-full px-4 py-3.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 focus:border-[#FB9B8F] transition-all"
              autoFocus
            />
          )}

          {current.type === 'number' && (
            <input
              type="number"
              value={(answers[current.id] as string) || ''}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Enter number..."
              className="w-full px-4 py-3.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 focus:border-[#FB9B8F] transition-all"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && canProceed() && handleNext()}
            />
          )}

          {current.type === 'select' && (
            <div className="grid grid-cols-2 gap-3">
              {current.options?.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setValue(opt)}
                  className={`px-4 py-3 rounded-xl text-sm font-medium border-2 transition-all ${
                    answers[current.id] === opt
                      ? 'border-[#FB9B8F] bg-[#FB9B8F]/10 text-[#F57799]'
                      : 'border-stone-200 text-stone-600 hover:border-stone-300 hover:bg-stone-50'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {current.type === 'multi-select' && (
            <div className="grid grid-cols-2 gap-3">
              {current.options?.map((opt) => {
                const selected = (answers[current.id] as string[]).includes(opt);
                return (
                  <button
                    key={opt}
                    onClick={() => toggleMulti(opt)}
                    className={`px-4 py-3 rounded-xl text-sm font-medium border-2 transition-all ${
                      selected
                        ? 'border-[#FB9B8F] bg-[#FB9B8F]/10 text-[#F57799]'
                        : 'border-stone-200 text-stone-600 hover:border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
          <button
            onClick={handleBack}
            disabled={currentIndex === 0}
            className="flex items-center gap-1 px-4 py-2.5 text-sm font-medium text-stone-500 hover:text-stone-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          <button
            onClick={handleNext}
            disabled={!canProceed() || loading}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-[#FB9B8F]/25 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {isLast ? 'Complete Setup' : 'Continue'}
            {!isLast && <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        {/* Skip option */}
        {!current.required && (
          <div className="text-center mt-3">
            <button
              onClick={handleNext}
              className="text-xs text-stone-400 hover:text-stone-600 transition-colors underline"
            >
              Skip this question
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fade-in { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slide-up { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.5s ease-out; }
        .animate-slide-up { animation: slide-up 0.4s ease-out; }
      `}</style>
    </div>
  );
}
