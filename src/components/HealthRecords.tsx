import React, { useState, useEffect, useRef } from 'react';
import {
  Stethoscope, Plus, X, FileText, Trash2, Loader2, Calendar,
  User, MapPin, ClipboardList, Download, ExternalLink, Search,
  Edit2, Upload, Image, File,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbHealthRecord, fetchHealthRecords, createHealthRecord, updateHealthRecord, deleteHealthRecord,
  uploadHealthFile,
} from '@/lib/database';

const recordTypes = [
  { value: 'report', label: 'Medical Report', icon: '📋', color: 'bg-sky-100 text-sky-700 border-sky-200' },
  { value: 'prescription', label: 'Prescription', icon: '💊', color: 'bg-violet-100 text-violet-700 border-violet-200' },
  { value: 'lab_result', label: 'Lab Result', icon: '🧪', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { value: 'ultrasound', label: 'Ultrasound', icon: '📸', color: 'bg-pink-100 text-pink-700 border-pink-200' },
  { value: 'discharge', label: 'Discharge Summary', icon: '🏥', color: 'bg-aama-100 text-aama-700 border-aama-200' },
  { value: 'other', label: 'Other', icon: '📄', color: 'bg-stone-100 text-stone-700 border-stone-200' },
];

function getTypeStyle(type: string) {
  return recordTypes.find((t) => t.value === type)?.color || 'bg-stone-100 text-stone-700 border-stone-200';
}

function getTypeLabel(type: string) {
  return recordTypes.find((t) => t.value === type)?.label || type;
}

function getTypeIcon(type: string) {
  return recordTypes.find((t) => t.value === type)?.icon || '📄';
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

export default function HealthRecords() {
  const { user } = useAuth();
  const [records, setRecords] = useState<DbHealthRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: '',
    record_type: 'report',
    record_date: new Date().toISOString().split('T')[0],
    doctor_name: '',
    hospital: '',
    file_url: '',
    notes: '',
  });

  useEffect(() => {
    if (user) {
      fetchHealthRecords(user.id)
        .then(setRecords)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [user]);

  const emptyForm = {
    title: '', record_type: 'report',
    record_date: new Date().toISOString().split('T')[0],
    doctor_name: '', hospital: '', file_url: '', notes: '',
  };

  const startEdit = (rec: DbHealthRecord) => {
    setForm({
      title: rec.title,
      record_type: rec.record_type,
      record_date: rec.record_date,
      doctor_name: rec.doctor_name,
      hospital: rec.hospital,
      file_url: rec.file_url,
      notes: rec.notes,
    });
    setEditingId(rec.id);
    setSelectedFile(null);
    setShowForm(true);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setSelectedFile(null);
    setForm(emptyForm);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert('File size must be under 10 MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.title || !form.record_date) return;

    setSaving(true);
    try {
      let fileUrl = form.file_url;

      // Upload file if selected
      if (selectedFile) {
        setUploading(true);
        try {
          fileUrl = await uploadHealthFile(user.id, selectedFile);
        } catch (uploadErr) {
          console.error('File upload failed:', uploadErr);
          alert('File upload failed. The record will be saved without the file.');
        }
        setUploading(false);
      }

      if (editingId) {
        const updates = {
          title: form.title,
          record_type: form.record_type,
          record_date: form.record_date,
          doctor_name: form.doctor_name,
          hospital: form.hospital,
          file_url: fileUrl,
          notes: form.notes,
        };
        await updateHealthRecord(editingId, updates);
        setRecords((prev) => prev.map((r) =>
          r.id === editingId ? { ...r, ...updates } : r
        ));
      } else {
        const rec = await createHealthRecord({
          user_id: user.id,
          title: form.title,
          record_type: form.record_type,
          record_date: form.record_date,
          doctor_name: form.doctor_name,
          hospital: form.hospital,
          file_url: fileUrl,
          notes: form.notes,
        });
        setRecords((prev) => [rec, ...prev]);
      }
      setForm(emptyForm);
      setShowForm(false);
      setEditingId(null);
      setSelectedFile(null);
    } catch (err) {
      console.error('Failed to save health record:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteHealthRecord(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = records.filter((r) => {
    const matchesType = filterType === 'all' || r.record_type === filterType;
    const matchesSearch = !searchTerm
      || r.title.toLowerCase().includes(searchTerm.toLowerCase())
      || r.doctor_name.toLowerCase().includes(searchTerm.toLowerCase())
      || r.hospital.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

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
          Health Records
        </h2>
        <button
          onClick={() => showForm ? cancelForm() : setShowForm(true)}
          className="flex items-center gap-1.5 px-3 py-2 bg-[#FB9B8F] text-[#4A4A4A] text-xs font-semibold rounded-xl hover:bg-[#F57799] transition-colors"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showForm ? 'Cancel' : 'Add Record'}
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
                placeholder="e.g., Blood Test Report"
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Type</label>
              <select
                value={form.record_type}
                onChange={(e) => setForm({ ...form, record_type: e.target.value })}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 bg-white"
              >
                {recordTypes.map((t) => (
                  <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Date *</label>
              <input
                type="date"
                value={form.record_date}
                onChange={(e) => setForm({ ...form, record_date: e.target.value })}
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
                required
              />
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
                placeholder="Hospital name"
                className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Attach File / Image</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-2 px-3 py-2.5 border border-dashed border-stone-300 rounded-xl text-sm text-stone-500 hover:border-[#FB9B8F] hover:text-[#FB9B8F] transition-colors bg-stone-50"
              >
                <Upload className="w-4 h-4" />
                {selectedFile
                  ? selectedFile.name
                  : form.file_url
                    ? 'File attached — click to replace'
                    : 'Choose file (max 10 MB)'
                }
              </button>
              {form.file_url && !selectedFile && (
                <a
                  href={form.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] text-sky-500 hover:underline mt-1"
                >
                  <ExternalLink className="w-3 h-3" /> View current file
                </a>
              )}
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-xs font-medium text-stone-600 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Key findings, instructions, follow-up..."
              rows={2}
              className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving || uploading}
            className="w-full py-2.5 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
          >
            {(saving || uploading) && <Loader2 className="w-4 h-4 animate-spin" />}
            {uploading ? 'Uploading file...' : editingId ? 'Update Record' : 'Save Record'}
          </button>
        </form>
      )}

      {/* Search & Filter */}
      {records.length > 0 && !showForm && (
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search records..."
              className="w-full pl-9 pr-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 bg-white"
          >
            <option value="all">All Types</option>
            {recordTypes.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
      )}

      {/* Records List */}
      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="bg-white rounded-2xl border border-stone-100 p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1">
                  <div className="text-2xl flex-shrink-0 mt-0.5">{getTypeIcon(rec.record_type)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${getTypeStyle(rec.record_type)}`}>
                        {getTypeLabel(rec.record_type)}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm text-stone-800 truncate">{rec.title}</h3>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-stone-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(rec.record_date)}
                      </span>
                      {rec.doctor_name && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5" />
                          {rec.doctor_name}
                        </span>
                      )}
                      {rec.hospital && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {rec.hospital}
                        </span>
                      )}
                    </div>
                    {rec.notes && (
                      <p className="text-xs text-stone-400 mt-2 line-clamp-2">{rec.notes}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {rec.file_url && (
                    <a
                      href={rec.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg hover:bg-sky-50 text-stone-400 hover:text-sky-600 transition-colors"
                      title="Open file"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    onClick={() => startEdit(rec)}
                    className="p-2 rounded-lg hover:bg-sky-50 text-stone-400 hover:text-sky-600 transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(rec.id)}
                    className="p-2 rounded-lg hover:bg-red-50 text-stone-400 hover:text-red-500 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : records.length > 0 ? (
        <div className="bg-white rounded-2xl border border-stone-100 p-8 text-center">
          <Search className="w-10 h-10 text-stone-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-500">No matching records</p>
          <p className="text-xs text-stone-400 mt-1">Try a different search or filter</p>
        </div>
      ) : !showForm ? (
        <div className="bg-white rounded-2xl border border-stone-100 p-8 text-center">
          <ClipboardList className="w-10 h-10 text-stone-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-500">No health records yet</p>
          <p className="text-xs text-stone-400 mt-1">Keep your medical documents organized</p>
        </div>
      ) : null}

      <style>{`
        @keyframes slide-down { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
      `}</style>
    </div>
  );
}
