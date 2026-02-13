import React, { useState, useEffect } from 'react';
import {
  Activity, Plus, X, Smile, Frown, Meh, Zap, Moon,
  Droplets, Heart, Trash2, Loader2, ChevronDown, ChevronUp,
  Thermometer, TrendingUp, Edit2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbHealthLog, fetchHealthLogs, createHealthLog, updateHealthLog, deleteHealthLog,
} from '@/lib/database';

const moodOptions = [
  { value: 'great', label: 'Great', emoji: '😄', color: 'bg-green-100 text-green-700 border-green-200' },
  { value: 'good', label: 'Good', emoji: '🙂', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  { value: 'okay', label: 'Okay', emoji: '😐', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { value: 'bad', label: 'Bad', emoji: '😔', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  { value: 'terrible', label: 'Terrible', emoji: '😢', color: 'bg-red-100 text-red-700 border-red-200' },
];

const energyOptions = [
  { value: 'high', label: 'High', color: 'bg-green-100 text-green-700 border-green-200' },
  { value: 'normal', label: 'Normal', color: 'bg-sky-100 text-sky-700 border-sky-200' },
  { value: 'low', label: 'Low', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { value: 'very_low', label: 'Very Low', color: 'bg-red-100 text-red-700 border-red-200' },
];

const symptomsList = [
  'Nausea', 'Headache', 'Back Pain', 'Cramps', 'Fatigue',
  'Swelling', 'Dizziness', 'Heartburn', 'Insomnia', 'Anxiety',
  'Breast Tenderness', 'Constipation', 'Shortness of Breath', 'Mood Swings',
];

function getMoodStyle(mood: string) {
  return moodOptions.find((m) => m.value === mood)?.color || 'bg-stone-100 text-stone-700 border-stone-200';
}

function getMoodEmoji(mood: string) {
  return moodOptions.find((m) => m.value === mood)?.emoji || '😐';
}

function getEnergyStyle(energy: string) {
  return energyOptions.find((e) => e.value === energy)?.color || 'bg-stone-100 text-stone-700 border-stone-200';
}

function getEnergyLabel(energy: string) {
  return energyOptions.find((e) => e.value === energy)?.label || energy;
}

function formatLogDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  if (dateStr === todayStr) return 'Today';
  if (dateStr === yesterdayStr) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

export default function SymptomLogger() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<DbHealthLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedLog, setExpandedLog] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    log_date: getTodayStr(),
    mood: '',
    energy: '',
    symptoms: [] as string[],
    weight_kg: '',
    bp_systolic: '',
    bp_diastolic: '',
    sleep_hours: '',
    water_glasses: '',
    notes: '',
  });

  useEffect(() => {
    if (user) {
      fetchHealthLogs(user.id)
        .then(setLogs)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [user]);

  const toggleSymptom = (symptom: string) => {
    setForm((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(symptom)
        ? prev.symptoms.filter((s) => s !== symptom)
        : [...prev.symptoms, symptom],
    }));
  };

  const emptyForm = {
    log_date: getTodayStr(), mood: '', energy: '', symptoms: [] as string[],
    weight_kg: '', bp_systolic: '', bp_diastolic: '',
    sleep_hours: '', water_glasses: '', notes: '',
  };

  const startEdit = (log: DbHealthLog) => {
    setForm({
      log_date: log.log_date,
      mood: log.mood,
      energy: log.energy,
      symptoms: [...log.symptoms],
      weight_kg: log.weight_kg != null ? String(log.weight_kg) : '',
      bp_systolic: log.bp_systolic != null ? String(log.bp_systolic) : '',
      bp_diastolic: log.bp_diastolic != null ? String(log.bp_diastolic) : '',
      sleep_hours: log.sleep_hours != null ? String(log.sleep_hours) : '',
      water_glasses: log.water_glasses ? String(log.water_glasses) : '',
      notes: log.notes || '',
    });
    setEditingId(log.id);
    setShowForm(true);
    setExpandedLog(null);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.mood) return;

    setSaving(true);
    try {
      const payload = {
        mood: form.mood,
        energy: form.energy,
        symptoms: form.symptoms,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : null,
        bp_systolic: form.bp_systolic ? parseInt(form.bp_systolic) : null,
        bp_diastolic: form.bp_diastolic ? parseInt(form.bp_diastolic) : null,
        sleep_hours: form.sleep_hours ? parseFloat(form.sleep_hours) : null,
        water_glasses: form.water_glasses ? parseInt(form.water_glasses) : 0,
        notes: form.notes,
      };

      if (editingId) {
        await updateHealthLog(editingId, { ...payload, log_date: form.log_date });
        setLogs((prev) => prev.map((l) =>
          l.id === editingId ? { ...l, ...payload, log_date: form.log_date } : l
        ));
      } else {
        const log = await createHealthLog({ user_id: user.id, log_date: form.log_date, ...payload });
        setLogs((prev) => [log, ...prev]);
      }
      setForm(emptyForm);
      setShowForm(false);
      setEditingId(null);
    } catch (err: any) {
      if (err?.code === '23505') {
        alert('You already have a log for this date. Please edit the existing one or choose a different date.');
      } else {
        console.error('Failed to save health log:', err);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteHealthLog(id);
      setLogs((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const todayLog = logs.find((l) => l.log_date === getTodayStr());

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
          <Activity className="w-5 h-5 text-[#FB9B8F]" />
          Daily Health Log
        </h2>
        <button
          onClick={() => showForm ? cancelForm() : setShowForm(true)}
          className="flex items-center gap-1.5 px-3 py-2 bg-[#FB9B8F] text-[#4A4A4A] text-xs font-semibold rounded-xl hover:bg-[#F57799] transition-colors"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showForm ? 'Cancel' : todayLog ? 'New Log' : "Log Today"}
        </button>
      </div>

      {/* Today's Quick Status */}
      {todayLog && !showForm && (
        <div className="bg-gradient-to-br from-[#FB9B8F]/10 via-white to-pink-50 rounded-2xl border border-[#FB9B8F]/20 p-4 mb-5">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Today's Status</p>
          <div className="flex flex-wrap gap-3">
            <span className="text-2xl">{getMoodEmoji(todayLog.mood)}</span>
            {todayLog.energy && (
              <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${getEnergyStyle(todayLog.energy)}`}>
                ⚡ {getEnergyLabel(todayLog.energy)}
              </span>
            )}
            {todayLog.sleep_hours && (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200">
                🌙 {todayLog.sleep_hours}h sleep
              </span>
            )}
            {todayLog.water_glasses > 0 && (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-sky-100 text-sky-700 border border-sky-200">
                💧 {todayLog.water_glasses} glasses
              </span>
            )}
            {todayLog.symptoms.length > 0 && (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-700 border border-amber-200">
                {todayLog.symptoms.length} symptom{todayLog.symptoms.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Add Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-200 p-5 mb-6 animate-slide-down">
          {/* Date */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-stone-600 mb-1">Date</label>
            <input
              type="date"
              value={form.log_date}
              onChange={(e) => setForm({ ...form, log_date: e.target.value })}
              max={getTodayStr()}
              className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
            />
          </div>

          {/* Mood */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-stone-600 mb-2">How are you feeling? *</label>
            <div className="flex flex-wrap gap-2">
              {moodOptions.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setForm({ ...form, mood: m.value })}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                    form.mood === m.value
                      ? `${m.color} ring-2 ring-offset-1 ring-current scale-105`
                      : 'bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <span className="text-lg">{m.emoji}</span>
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Energy */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-stone-600 mb-2">Energy Level</label>
            <div className="flex flex-wrap gap-2">
              {energyOptions.map((e) => (
                <button
                  key={e.value}
                  type="button"
                  onClick={() => setForm({ ...form, energy: e.value })}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                    form.energy === e.value
                      ? `${e.color} ring-2 ring-offset-1 ring-current scale-105`
                      : 'bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  {e.label}
                </button>
              ))}
            </div>
          </div>

          {/* Symptoms */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-stone-600 mb-2">Symptoms</label>
            <div className="flex flex-wrap gap-2">
              {symptomsList.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSymptom(s)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    form.symptoms.includes(s)
                      ? 'bg-pink-100 text-pink-700 border-pink-300 ring-1 ring-pink-300'
                      : 'bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Vitals Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={form.weight_kg}
                onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                placeholder="e.g. 65.5"
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Blood Pressure</label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  value={form.bp_systolic}
                  onChange={(e) => setForm({ ...form, bp_systolic: e.target.value })}
                  placeholder="120"
                  className="w-full px-2 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
                />
                <span className="text-stone-400">/</span>
                <input
                  type="number"
                  value={form.bp_diastolic}
                  onChange={(e) => setForm({ ...form, bp_diastolic: e.target.value })}
                  placeholder="80"
                  className="w-full px-2 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Sleep (hrs)</label>
              <input
                type="number"
                step="0.5"
                value={form.sleep_hours}
                onChange={(e) => setForm({ ...form, sleep_hours: e.target.value })}
                placeholder="7.5"
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Water (glasses)</label>
              <input
                type="number"
                value={form.water_glasses}
                onChange={(e) => setForm({ ...form, water_glasses: e.target.value })}
                placeholder="8"
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-stone-600 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="How was your day? Anything to note..."
              rows={2}
              className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving || !form.mood}
            className="w-full py-2.5 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {editingId ? 'Update Log' : 'Save Log'}
          </button>
        </form>
      )}

      {/* Log History */}
      {logs.length > 0 ? (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">History</p>
          {logs.slice(0, 14).map((log) => (
            <div
              key={log.id}
              className="bg-white rounded-2xl border border-stone-100 overflow-hidden hover:shadow-md transition-shadow"
            >
              {/* Summary Row */}
              <button
                onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                className="w-full flex items-center justify-between p-4 text-left"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{getMoodEmoji(log.mood)}</span>
                  <div>
                    <p className="text-sm font-semibold text-stone-800">{formatLogDate(log.log_date)}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {log.energy && (
                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${getEnergyStyle(log.energy)}`}>
                          ⚡ {getEnergyLabel(log.energy)}
                        </span>
                      )}
                      {log.symptoms.length > 0 && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-pink-100 text-pink-600 border border-pink-200">
                          {log.symptoms.length} symptom{log.symptoms.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {expandedLog === log.id ? (
                  <ChevronUp className="w-4 h-4 text-stone-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-400" />
                )}
              </button>

              {/* Expanded Details */}
              {expandedLog === log.id && (
                <div className="px-4 pb-4 border-t border-stone-100 pt-3 animate-slide-down">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                    {log.weight_kg && (
                      <div className="bg-stone-50 rounded-xl p-2.5">
                        <p className="text-[10px] text-stone-400 mb-0.5">Weight</p>
                        <p className="text-sm font-bold text-stone-700">{log.weight_kg} kg</p>
                      </div>
                    )}
                    {log.bp_systolic && log.bp_diastolic && (
                      <div className="bg-stone-50 rounded-xl p-2.5">
                        <p className="text-[10px] text-stone-400 mb-0.5">Blood Pressure</p>
                        <p className="text-sm font-bold text-stone-700">{log.bp_systolic}/{log.bp_diastolic}</p>
                      </div>
                    )}
                    {log.sleep_hours && (
                      <div className="bg-stone-50 rounded-xl p-2.5">
                        <p className="text-[10px] text-stone-400 mb-0.5">Sleep</p>
                        <p className="text-sm font-bold text-stone-700">{log.sleep_hours} hrs</p>
                      </div>
                    )}
                    {log.water_glasses > 0 && (
                      <div className="bg-stone-50 rounded-xl p-2.5">
                        <p className="text-[10px] text-stone-400 mb-0.5">Water</p>
                        <p className="text-sm font-bold text-stone-700">{log.water_glasses} glasses</p>
                      </div>
                    )}
                  </div>

                  {log.symptoms.length > 0 && (
                    <div className="mb-3">
                      <p className="text-[10px] text-stone-400 mb-1.5">Symptoms</p>
                      <div className="flex flex-wrap gap-1.5">
                        {log.symptoms.map((s) => (
                          <span key={s} className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-pink-50 text-pink-600 border border-pink-200">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {log.notes && (
                    <p className="text-xs text-stone-500 italic mb-3">{log.notes}</p>
                  )}

                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => startEdit(log)}
                      className="flex items-center gap-1 text-xs text-sky-500 hover:text-sky-700 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(log.id)}
                      className="flex items-center gap-1 text-xs text-red-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : !showForm ? (
        <div className="bg-white rounded-2xl border border-stone-100 p-8 text-center">
          <Activity className="w-10 h-10 text-stone-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-500">No health logs yet</p>
          <p className="text-xs text-stone-400 mt-1">Start tracking your daily wellness</p>
        </div>
      ) : null}

      <style>{`
        @keyframes slide-down { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
      `}</style>
    </div>
  );
}
