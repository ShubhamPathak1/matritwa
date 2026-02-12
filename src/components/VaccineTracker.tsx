import React, { useState, useEffect } from 'react';
import {
  Syringe, Plus, X, Check, ChevronDown, ChevronUp,
  AlertCircle, Calendar, Baby, Loader2, Shield,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbVaccineRecord, fetchVaccineRecords, createVaccineRecord, updateVaccineRecord,
} from '@/lib/database';

// ─── Standard vaccine schedule (Nepal NIP + WHO) ────────────────────
const vaccineSchedule = [
  { name: 'BCG', age: 'At birth', ageMonths: 0, description: 'Tuberculosis protection' },
  { name: 'OPV-0', age: 'At birth', ageMonths: 0, description: 'Oral Polio Vaccine (zero dose)' },
  { name: 'Hepatitis B (Birth)', age: 'At birth', ageMonths: 0, description: 'Hepatitis B birth dose' },
  { name: 'DPT-HepB-Hib 1', age: '6 weeks', ageMonths: 1.5, description: 'Pentavalent vaccine – dose 1' },
  { name: 'OPV-1', age: '6 weeks', ageMonths: 1.5, description: 'Oral Polio – dose 1' },
  { name: 'PCV-1', age: '6 weeks', ageMonths: 1.5, description: 'Pneumococcal – dose 1' },
  { name: 'Rotavirus-1', age: '6 weeks', ageMonths: 1.5, description: 'Rotavirus – dose 1' },
  { name: 'DPT-HepB-Hib 2', age: '10 weeks', ageMonths: 2.5, description: 'Pentavalent vaccine – dose 2' },
  { name: 'OPV-2', age: '10 weeks', ageMonths: 2.5, description: 'Oral Polio – dose 2' },
  { name: 'Rotavirus-2', age: '10 weeks', ageMonths: 2.5, description: 'Rotavirus – dose 2' },
  { name: 'DPT-HepB-Hib 3', age: '14 weeks', ageMonths: 3.5, description: 'Pentavalent vaccine – dose 3' },
  { name: 'OPV-3', age: '14 weeks', ageMonths: 3.5, description: 'Oral Polio – dose 3' },
  { name: 'PCV-2', age: '14 weeks', ageMonths: 3.5, description: 'Pneumococcal – dose 2' },
  { name: 'IPV', age: '14 weeks', ageMonths: 3.5, description: 'Inactivated Polio Vaccine' },
  { name: 'Measles-Rubella 1', age: '9 months', ageMonths: 9, description: 'MR vaccine – dose 1' },
  { name: 'JE', age: '12 months', ageMonths: 12, description: 'Japanese Encephalitis' },
  { name: 'PCV Booster', age: '12 months', ageMonths: 12, description: 'Pneumococcal booster' },
  { name: 'Measles-Rubella 2', age: '15 months', ageMonths: 15, description: 'MR vaccine – dose 2' },
  { name: 'DPT Booster', age: '16-24 months', ageMonths: 18, description: 'DPT booster dose' },
  { name: 'OPV Booster', age: '16-24 months', ageMonths: 18, description: 'OPV booster dose' },
];

interface VaccineGroup {
  label: string;
  vaccines: typeof vaccineSchedule;
}

function groupByAge(): VaccineGroup[] {
  const groups: Record<string, typeof vaccineSchedule> = {};
  vaccineSchedule.forEach((v) => {
    if (!groups[v.age]) groups[v.age] = [];
    groups[v.age].push(v);
  });
  return Object.entries(groups).map(([label, vaccines]) => ({ label, vaccines }));
}

export default function VaccineTracker() {
  const { user } = useAuth();
  const [records, setRecords] = useState<DbVaccineRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [customForm, setCustomForm] = useState({ vaccine_name: '', given_date: '', notes: '' });
  const [customSaving, setCustomSaving] = useState(false);

  useEffect(() => {
    if (user) {
      fetchVaccineRecords(user.id)
        .then(setRecords)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [user]);

  const isGiven = (vaccineName: string) =>
    records.some((r) => r.vaccine_name === vaccineName && r.status === 'given');

  const toggleVaccine = async (vaccineName: string, scheduledAge: string) => {
    if (!user) return;
    const existing = records.find((r) => r.vaccine_name === vaccineName);

    setSaving(vaccineName);
    try {
      if (existing && existing.status === 'given') {
        // Mark as pending
        await updateVaccineRecord(existing.id, { status: 'pending', given_date: null });
        setRecords((prev) =>
          prev.map((r) => r.id === existing.id ? { ...r, status: 'pending', given_date: null } : r)
        );
      } else if (existing) {
        // Mark as given
        await updateVaccineRecord(existing.id, {
          status: 'given',
          given_date: new Date().toISOString().split('T')[0],
        });
        setRecords((prev) =>
          prev.map((r) => r.id === existing.id ? { ...r, status: 'given', given_date: new Date().toISOString() } : r)
        );
      } else {
        // Create new record as given
        const rec = await createVaccineRecord({
          user_id: user.id,
          vaccine_name: vaccineName,
          scheduled_age: scheduledAge,
          status: 'given',
          given_date: new Date().toISOString().split('T')[0],
        });
        setRecords((prev) => [...prev, rec]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(null);
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !customForm.vaccine_name) return;

    setCustomSaving(true);
    try {
      const rec = await createVaccineRecord({
        user_id: user.id,
        vaccine_name: customForm.vaccine_name,
        scheduled_age: 'Custom',
        status: customForm.given_date ? 'given' : 'pending',
        given_date: customForm.given_date || null,
        notes: customForm.notes,
      });
      setRecords((prev) => [...prev, rec]);
      setCustomForm({ vaccine_name: '', given_date: '', notes: '' });
      setShowAddCustom(false);
    } catch (err) {
      console.error(err);
    } finally {
      setCustomSaving(false);
    }
  };

  const groups = groupByAge();
  const totalVaccines = vaccineSchedule.length;
  const givenCount = vaccineSchedule.filter((v) => isGiven(v.name)).length;
  const percentage = Math.round((givenCount / totalVaccines) * 100);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-6 h-6 border-2 border-[#7BAE7F] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-stone-800 flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#7BAE7F]" />
          Vaccine Tracker
        </h2>
        <button
          onClick={() => setShowAddCustom(!showAddCustom)}
          className="flex items-center gap-1.5 px-3 py-2 bg-[#7BAE7F] text-white text-xs font-semibold rounded-xl hover:bg-[#5a9060] transition-colors"
        >
          {showAddCustom ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showAddCustom ? 'Cancel' : 'Custom'}
        </button>
      </div>

      {/* Progress */}
      <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-2xl border border-emerald-100 p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-bold text-emerald-800">Immunization Progress</p>
            <p className="text-xs text-emerald-600">{givenCount} of {totalVaccines} vaccines given</p>
          </div>
          <div className="w-14 h-14 rounded-full border-4 border-emerald-200 flex items-center justify-center bg-white">
            <span className="text-sm font-bold text-emerald-700">{percentage}%</span>
          </div>
        </div>
        <div className="h-2.5 bg-emerald-200/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-green-500 rounded-full transition-all duration-700"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Custom vaccine form */}
      {showAddCustom && (
        <form onSubmit={handleAddCustom} className="bg-white rounded-2xl border border-stone-200 p-5 mb-6 animate-slide-down">
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Vaccine Name *</label>
              <input
                type="text"
                value={customForm.vaccine_name}
                onChange={(e) => setCustomForm({ ...customForm, vaccine_name: e.target.value })}
                placeholder="e.g., Flu Shot"
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Date Given</label>
              <input
                type="date"
                value={customForm.given_date}
                onChange={(e) => setCustomForm({ ...customForm, given_date: e.target.value })}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-xs font-medium text-stone-600 mb-1">Notes</label>
            <input
              type="text"
              value={customForm.notes}
              onChange={(e) => setCustomForm({ ...customForm, notes: e.target.value })}
              placeholder="Optional notes"
              className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40"
            />
          </div>
          <button
            type="submit"
            disabled={customSaving}
            className="w-full py-2.5 bg-gradient-to-r from-[#7BAE7F] to-[#5a9060] text-white font-semibold rounded-xl disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
          >
            {customSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            Add Vaccine Record
          </button>
        </form>
      )}

      {/* Vaccine Schedule */}
      <div className="space-y-3">
        {groups.map((group) => {
          const expanded = expandedGroup === group.label;
          const groupCompleted = group.vaccines.every((v) => isGiven(v.name));
          const groupCount = group.vaccines.filter((v) => isGiven(v.name)).length;

          return (
            <div key={group.label} className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
              <button
                onClick={() => setExpandedGroup(expanded ? null : group.label)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-stone-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    groupCompleted ? 'bg-emerald-500 text-white' : 'bg-stone-100 text-stone-400'
                  }`}>
                    {groupCompleted ? <Check className="w-4 h-4" /> : <Baby className="w-4 h-4" />}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-stone-800">{group.label}</p>
                    <p className="text-xs text-stone-400">
                      {groupCount}/{group.vaccines.length} completed
                    </p>
                  </div>
                </div>
                {expanded ? (
                  <ChevronUp className="w-4 h-4 text-stone-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-400" />
                )}
              </button>

              {expanded && (
                <div className="border-t border-stone-100">
                  {group.vaccines.map((vaccine) => {
                    const given = isGiven(vaccine.name);
                    const isSaving = saving === vaccine.name;
                    const record = records.find((r) => r.vaccine_name === vaccine.name);

                    return (
                      <div
                        key={vaccine.name}
                        className="flex items-center gap-4 px-5 py-3 border-b border-stone-50 last:border-b-0"
                      >
                        <button
                          onClick={() => toggleVaccine(vaccine.name, vaccine.age)}
                          disabled={isSaving}
                          className={`w-6 h-6 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                            given
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-stone-300 hover:border-[#7BAE7F] text-transparent'
                          }`}
                        >
                          {isSaving ? (
                            <Loader2 className="w-3 h-3 animate-spin text-stone-400" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${given ? 'text-stone-400 line-through' : 'text-stone-700'}`}>
                            {vaccine.name}
                          </p>
                          <p className="text-xs text-stone-400">{vaccine.description}</p>
                        </div>
                        {given && record?.given_date && (
                          <span className="text-[10px] text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded-full flex-shrink-0">
                            {new Date(record.given_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes slide-down { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
      `}</style>
    </div>
  );
}
