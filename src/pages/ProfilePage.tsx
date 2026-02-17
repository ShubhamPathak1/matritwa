import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbHealthProfile,
  fetchHealthProfile,
  updateHealthProfile,
  updateProfile,
} from '@/lib/database';
import {
  ArrowLeft,
  User,
  Baby,
  Calendar,
  MapPin,
  Heart,
  Activity,
  Stethoscope,
  Phone,
  Save,
  Pencil,
  X,
  Check,
  Loader2,
  Shield,
} from 'lucide-react';


/* ────────────────────────── helpers ────────────────────────── */
const STAGES = ['Expecting', 'Newborn (0-3 months)', 'Infant (3-12 months)', 'Toddler (1-3 years)'];
const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Not Sure'];
const HEALTH_CONDITIONS = ['Gestational Diabetes', 'Hypertension', 'Anemia', 'Thyroid Issues', 'Preeclampsia', 'None'];

/* ────────────────────────── component ─────────────────────── */
export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [healthProfile, setHealthProfile] = useState<DbHealthProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editSection, setEditSection] = useState<string | null>(null); // which section is being edited

  /* editable copies */
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  const [stage, setStage] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [babyDob, setBabyDob] = useState('');
  const [numChildren, setNumChildren] = useState('');
  const [healthConditions, setHealthConditions] = useState<string[]>([]);
  const [bloodType, setBloodType] = useState('');
  const [allergies, setAllergies] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [hospital, setHospital] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');

  /* load data */
  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setLocation(user.location || '');
    setPhoneNumber(user.phone_number || '');
    fetchHealthProfile(user.id)
      .then((hp) => {
        setHealthProfile(hp);
        if (hp) {
          setStage(hp.stage);
          setDueDate(hp.due_date || '');
          setBabyDob(hp.baby_dob || '');
          setNumChildren(hp.num_children);
          setHealthConditions(hp.health_conditions || []);
          setBloodType(hp.blood_type);
          setAllergies(hp.allergies);
          setDoctorName(hp.doctor_name);
          setHospital(hp.hospital);
          setEmergencyContact(hp.emergency_contact);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    navigate('/');
    return null;
  }

  /* ── save handlers ─────────────────────────────────────────── */
  const saveAccount = async () => {
    setSaving(true);
    try {
      await updateProfile(user.id, { name, location, phone_number: phoneNumber });
      await refreshUser();
      setEditSection(null);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const saveHealth = async () => {
    setSaving(true);
    try {
      const updated = await updateHealthProfile(user.id, {
        stage,
        due_date: dueDate || null,
        baby_dob: babyDob || null,
        num_children: numChildren,
        health_conditions: healthConditions,
        blood_type: bloodType,
        allergies,
        doctor_name: doctorName,
        hospital,
        emergency_contact: emergencyContact,
      });
      setHealthProfile(updated);
      // Also sync location to profiles table
      await updateProfile(user.id, { location });
      await refreshUser();
      setEditSection(null);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    // reset to stored values
    setName(user.name);
    setLocation(user.location || '');
    setPhoneNumber(user.phone_number || '');
    if (healthProfile) {
      setStage(healthProfile.stage);
      setDueDate(healthProfile.due_date || '');
      setBabyDob(healthProfile.baby_dob || '');
      setNumChildren(healthProfile.num_children);
      setHealthConditions(healthProfile.health_conditions || []);
      setBloodType(healthProfile.blood_type);
      setAllergies(healthProfile.allergies);
      setDoctorName(healthProfile.doctor_name);
      setHospital(healthProfile.hospital);
      setEmergencyContact(healthProfile.emergency_contact);
    }
    setEditSection(null);
  };

  const toggleCondition = (c: string) => {
    if (c === 'None') {
      setHealthConditions(['None']);
    } else {
      setHealthConditions((prev) => {
        const without = prev.filter((v) => v !== 'None');
        return without.includes(c) ? without.filter((v) => v !== c) : [...without, c];
      });
    }
  };

  /* ────────────────────────── UI ───────────────────────────── */
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF7CD] via-white to-[#fdf2f8]">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-xl hover:bg-stone-100 transition-colors">
            <ArrowLeft className="w-5 h-5 text-stone-600" />
          </button>
          <h1 className="text-lg font-bold text-stone-800">My Profile</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#FB9B8F]" />
          </div>
        ) : (
          <>
            {/* ─── Avatar + Name card ─── */}
            <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
              <div className="h-24 bg-gradient-to-r from-[#FB9B8F] to-[#F57799]" />
              <div className="px-6 pb-6 -mt-10">
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="w-20 h-20 rounded-2xl border-4 border-white shadow-md object-cover"
                />
                <div className="mt-3">
                  <h2 className="text-xl font-bold text-stone-800">{user.name}</h2>
                  <p className="text-sm text-stone-500">{user.email}</p>
                  {user.location && (
                    <p className="text-sm text-stone-400 flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5" /> {user.location}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* ─── Account Details ─── */}
            <Section
              title="Account Details"
              icon={<User className="w-4 h-4" />}
              editing={editSection === 'account'}
              onEdit={() => setEditSection('account')}
              onCancel={cancelEdit}
              onSave={saveAccount}
              saving={saving}
            >
              {editSection === 'account' ? (
                <div className="space-y-4">
                  <Field label="Full Name">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-field"
                    />
                  </Field>
                  <Field label="Location">
                    <input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="input-field"
                    />
                  </Field>
                  <Field label="Phone Number">
                    <input
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="input-field"
                      placeholder="e.g. 98XXXXXXXX"
                      type="tel"
                    />
                  </Field>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ReadOnly label="Full Name" value={user.name} />
                  <ReadOnly label="Email" value={user.email} />
                  <ReadOnly label="Phone Number" value={user.phone_number || '—'} icon={<Phone className="w-3.5 h-3.5 text-[#FB9B8F]" />} />
                  <ReadOnly label="Location" value={user.location || '—'} />
                  <ReadOnly label="Member since" value={new Date(user.created_at).toLocaleDateString()} />
                </div>
              )}
            </Section>

            {/* ─── Health Profile ─── */}
            {healthProfile ? (
              <Section
                title="Health Profile"
                icon={<Heart className="w-4 h-4" />}
                editing={editSection === 'health'}
                onEdit={() => setEditSection('health')}
                onCancel={cancelEdit}
                onSave={saveHealth}
                saving={saving}
              >
                {editSection === 'health' ? (
                  <div className="space-y-5">
                    {/* Stage */}
                    <Field label="Journey Stage">
                      <div className="grid grid-cols-2 gap-2">
                        {STAGES.map((s) => (
                          <button
                            key={s}
                            onClick={() => setStage(s)}
                            className={`px-3 py-2 rounded-xl text-xs font-medium border-2 transition-all ${
                              stage === s
                                ? 'border-[#FB9B8F] bg-[#FB9B8F]/10 text-[#F57799]'
                                : 'border-stone-200 text-stone-500 hover:border-stone-300'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </Field>

                    {/* Dates */}
                    {stage === 'Expecting' && (
                      <Field label="Due Date">
                        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="input-field" />
                      </Field>
                    )}
                    {stage !== 'Expecting' && stage !== '' && (
                      <Field label="Baby's Date of Birth">
                        <input type="date" value={babyDob} onChange={(e) => setBabyDob(e.target.value)} className="input-field" />
                      </Field>
                    )}

                    {/* Children */}
                    <Field label="Number of Children">
                      <div className="flex gap-2">
                        {['1', '2', '3', '4+'].map((n) => (
                          <button
                            key={n}
                            onClick={() => setNumChildren(n)}
                            className={`w-12 h-10 rounded-xl text-sm font-semibold border-2 transition-all ${
                              numChildren === n
                                ? 'border-[#FB9B8F] bg-[#FB9B8F]/10 text-[#F57799]'
                                : 'border-stone-200 text-stone-500 hover:border-stone-300'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </Field>

                    {/* Blood Type */}
                    <Field label="Blood Type">
                      <div className="flex flex-wrap gap-2">
                        {BLOOD_TYPES.map((b) => (
                          <button
                            key={b}
                            onClick={() => setBloodType(b)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border-2 transition-all ${
                              bloodType === b
                                ? 'border-[#FB9B8F] bg-[#FB9B8F]/10 text-[#F57799]'
                                : 'border-stone-200 text-stone-500 hover:border-stone-300'
                            }`}
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                    </Field>

                    {/* Health Conditions */}
                    <Field label="Health Conditions">
                      <div className="flex flex-wrap gap-2">
                        {HEALTH_CONDITIONS.map((c) => (
                          <button
                            key={c}
                            onClick={() => toggleCondition(c)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border-2 transition-all ${
                              healthConditions.includes(c)
                                ? 'border-[#FB9B8F] bg-[#FB9B8F]/10 text-[#F57799]'
                                : 'border-stone-200 text-stone-500 hover:border-stone-300'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </Field>

                    {/* Text fields */}
                    <Field label="Allergies">
                      <input value={allergies} onChange={(e) => setAllergies(e.target.value)} className="input-field" placeholder="None" />
                    </Field>
                    <Field label="Doctor / Midwife">
                      <input value={doctorName} onChange={(e) => setDoctorName(e.target.value)} className="input-field" />
                    </Field>
                    <Field label="Hospital / Clinic">
                      <input value={hospital} onChange={(e) => setHospital(e.target.value)} className="input-field" />
                    </Field>
                    <Field label="Emergency Contact">
                      <input value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} className="input-field" />
                    </Field>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <ReadOnly label="Journey Stage" value={healthProfile.stage} icon={<Baby className="w-3.5 h-3.5 text-[#FB9B8F]" />} />
                    {healthProfile.due_date && <ReadOnly label="Due Date" value={new Date(healthProfile.due_date).toLocaleDateString()} icon={<Calendar className="w-3.5 h-3.5 text-[#FB9B8F]" />} />}
                    {healthProfile.baby_dob && <ReadOnly label="Baby's DOB" value={new Date(healthProfile.baby_dob).toLocaleDateString()} icon={<Calendar className="w-3.5 h-3.5 text-[#FB9B8F]" />} />}
                    <ReadOnly label="Children" value={healthProfile.num_children} icon={<Heart className="w-3.5 h-3.5 text-rose-400" />} />
                    <ReadOnly label="Blood Type" value={healthProfile.blood_type || '—'} icon={<Activity className="w-3.5 h-3.5 text-red-400" />} />
                    <ReadOnly label="Health Conditions" value={healthProfile.health_conditions?.length ? healthProfile.health_conditions.join(', ') : '—'} icon={<Shield className="w-3.5 h-3.5 text-amber-500" />} />
                    <ReadOnly label="Allergies" value={healthProfile.allergies || '—'} icon={<Activity className="w-3.5 h-3.5 text-orange-400" />} />
                    <ReadOnly label="Doctor / Midwife" value={healthProfile.doctor_name || '—'} icon={<Stethoscope className="w-3.5 h-3.5 text-blue-400" />} />
                    <ReadOnly label="Hospital / Clinic" value={healthProfile.hospital || '—'} icon={<MapPin className="w-3.5 h-3.5 text-purple-400" />} />
                    <ReadOnly label="Emergency Contact" value={healthProfile.emergency_contact || '—'} icon={<Phone className="w-3.5 h-3.5 text-rose-400" />} />
                  </div>
                )}
              </Section>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm border border-stone-100 p-8 text-center">
                <Heart className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                <p className="text-stone-500 text-sm">No health profile yet.</p>
                <p className="text-stone-400 text-xs mt-1">Your health profile will appear here once you complete the setup questionnaire.</p>
              </div>
            )}


          </>
        )}
      </div>

      {/* Shared styles */}
      <style>{`
        .input-field {
          width: 100%;
          padding: 0.625rem 0.875rem;
          border: 1.5px solid #e7e5e4;
          border-radius: 0.75rem;
          font-size: 0.875rem;
          transition: all 0.15s;
          outline: none;
        }
        .input-field:focus {
          border-color: #FB9B8F;
          box-shadow: 0 0 0 3px rgba(251, 155, 143, 0.15);
        }
      `}</style>


    </div>
  );
}

/* ────────────────────── sub-components ─────────────────────── */

function Section({
  title,
  icon,
  editing,
  onEdit,
  onCancel,
  onSave,
  saving,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  editing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  saving: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100">
        <div className="flex items-center gap-2 text-stone-800 font-semibold text-sm">
          <span className="text-[#FB9B8F]">{icon}</span>
          {title}
        </div>
        {editing ? (
          <div className="flex items-center gap-2">
            <button
              onClick={onCancel}
              disabled={saving}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-stone-500 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
            <button
              onClick={onSave}
              disabled={saving}
              className="flex items-center gap-1 px-4 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#FB9B8F] to-[#F57799] rounded-lg hover:shadow-md transition-all disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              Save
            </button>
          </div>
        ) : (
          <button
            onClick={onEdit}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#F57799] hover:bg-[#FB9B8F]/10 rounded-lg transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-stone-500 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function ReadOnly({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      {icon && <span className="mt-0.5">{icon}</span>}
      <div>
        <p className="text-xs font-medium text-stone-400">{label}</p>
        <p className="text-sm font-medium text-stone-700">{value}</p>
      </div>
    </div>
  );
}
