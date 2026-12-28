import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2, Edit3, Save, X, Camera } from 'lucide-react';
import { lifestyleTagColors } from '../data/tagColors';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { studentService, errMsg } from '../services/api';
import { fromProfile } from '../services/adapters';

const INTERESTS_LIST = ['Coding','Gaming','Music','Reading','Gym','Travel','Cooking','Photography','Sports','Art','Movies','Dance','Yoga','Cricket','Football'];

export default function Profile() {
  const location = useLocation();
  const { profile: authProfile, refreshProfile } = useAuth();
  const isIncomplete = Boolean(
    authProfile && (!authProfile.gender || !authProfile.college || !authProfile.roomType)
  );
  const [editMode, setEditMode] = useState(Boolean(location.state?.welcome) || isIncomplete);
  const [profile,  setProfile]  = useState(authProfile);
  const [draft,    setDraft]    = useState(authProfile);
  const [saved,    setSaved]    = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState('');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const initializedRef = useRef(false);

  // Keep the page in sync with the account profile whenever we are not editing.
  useEffect(() => {
    if (!authProfile) return;
    if (!initializedRef.current) {
      initializedRef.current = true;
      setProfile(authProfile);
      setDraft(authProfile);
      if (!authProfile.gender || !authProfile.college || !authProfile.roomType) {
        setEditMode(true);
      }
      return;
    }
    if (!editMode) {
      setProfile(authProfile);
      setDraft(authProfile);
    }
  }, [authProfile, editMode]);

  const setD = (k, v) => setDraft(d => ({ ...d, [k]: v }));
  const setDN = (k) => (e) => setD(k, e.target.value);

  const handleSave = async () => {
    setError('');
    if (draft?.age && (Number(draft.age) < 16 || Number(draft.age) > 100)) {
      setError('Age must be between 16 and 100.');
      return;
    }
    if (draft?.budget?.min && draft?.budget?.max && Number(draft.budget.min) > Number(draft.budget.max)) {
      setError('Min Budget cannot be greater than Max Budget.');
      return;
    }

    setSaving(true);
    try {
      const { profile: profilePayload, prefs } = fromProfile(draft);
      await studentService.updateProfile(profilePayload);
      await studentService.updatePreferences(prefs);
      await refreshProfile();
      setEditMode(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setDraft({ ...profile });
    setEditMode(false);
    setError('');
  };

  const toggleInterest = (i) => {
    const cur = draft?.interests || [];
    const list = cur.includes(i) ? cur.filter(x => x !== i) : [...cur, i];
    setD('interests', list);
  };

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Photo must be smaller than 5 MB.'); return; }
    setUploading(true);
    setError('');
    try {
      const res = await studentService.uploadPhoto(file);
      await refreshProfile();
      if (res?.data?.photo) {
        setDraft(prev => prev ? { ...prev, photo: res.data.photo } : prev);
        setProfile(prev => prev ? { ...prev, photo: res.data.photo } : prev);
      }
    } catch (err) {
      setError(typeof err === 'string' ? err : errMsg(err, 'Could not upload photo (use JPG, PNG or WebP).'));
    } finally {
      setUploading(false);
    }
  };

  const d = (editMode ? draft : profile) || { budget: {}, interests: [] };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in max-w-3xl mx-auto">

        {/* ── Success toast ─────────────────────── */}
        {saved && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-green-500 text-white px-6 py-3 rounded-xl shadow-xl flex items-center gap-2 animate-slide-up">
            <CheckCircle2 className="w-5 h-5" /> Profile saved!
          </div>
        )}

        {(location.state?.welcome || isIncomplete) && !error && (
          <div className="mb-5 bg-secondary border border-primary/20 text-primary text-sm rounded-xl px-4 py-3">
            🎉 Fill in your details, room preferences, and lifestyle below, then click <strong>Save Changes</strong> to start matching on <strong>Find Roommates</strong>.
          </div>
        )}
        {error && (
          <div role="alert" className="mb-5 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-4 py-3">{error}</div>
        )}

        {/* ── Profile Header ────────────────────── */}
        <div className="bg-gradient-brand rounded-2xl p-6 text-white mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="relative">
              <img src={d.photo} alt={d.name || 'Profile'} className="w-20 h-20 rounded-full object-cover border-4 border-white/30" />
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhoto} />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} aria-label="Change photo"
                className="absolute bottom-0 right-0 w-7 h-7 bg-white rounded-full flex items-center justify-center shadow disabled:opacity-60">
                {uploading ? <span className="w-3 h-3 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /> : <Camera className="w-3.5 h-3.5 text-primary" />}
              </button>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-xl font-black">{d.name}</h1>
                {d.verified && <CheckCircle2 className="w-5 h-5 text-green-400" />}
              </div>
              <p className="text-white/75 text-sm">{[d.course, d.year].filter(Boolean).join(' · ') || 'Add course & year'}</p>
              <p className="text-white/60 text-xs">{d.college || 'Add your college'}</p>
            </div>
            {!editMode && (
              <button type="button" onClick={() => setEditMode(true)}
                className="flex items-center gap-2 bg-white/15 border border-white/30 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-white/25 transition-colors">
                <Edit3 className="w-4 h-4" /> Edit Profile
              </button>
            )}
          </div>
          {/* Completion bar */}
          <div className="mt-5">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-white/70">Profile {d.profileCompletion ?? 0}% complete</span>
              <span className="text-white/70">{d.profileCompletion ?? 0}/100</span>
            </div>
            <div className="h-2 bg-white/20 rounded-full">
              <div className="h-2 bg-white rounded-full transition-all" style={{ width: `${d.profileCompletion ?? 0}%` }} />
            </div>
          </div>
        </div>

        {/* ── Personal Info ─────────────────────── */}
        <Section title="Personal Information" editMode={editMode} onEdit={() => setEditMode(true)}>
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { key:'name',   label:'Full Name',   type:'text', placeholder:'Your full name' },
              { key:'email',  label:'Email',        type:'email', readOnly: true },
              { key:'college',label:'College',      type:'text', placeholder:'e.g. Delhi University' },
              { key:'course', label:'Course',       type:'text', placeholder:'e.g. B.Tech CSE' },
              { key:'year',   label:'Year (e.g. 2nd Year)', type:'text', placeholder:'e.g. 2nd Year' },
              { key:'age',    label:'Age',          type:'number', placeholder:'e.g. 20' },
              { key:'city',   label:'City',         type:'text', placeholder:'e.g. Delhi' },
            ].map(({ key, label, type, readOnly, placeholder }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                {editMode && !readOnly
                  ? <input type={type} value={d[key] || ''} onChange={setDN(key)} placeholder={placeholder}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
                  : <p onClick={() => !readOnly && setEditMode(true)}
                      className={`text-sm font-medium py-2 ${d[key] ? 'text-navy' : 'text-gray-400 cursor-pointer hover:text-primary'}`}>
                      {d[key] || 'Click to add'}
                    </p>
                }
              </div>
            ))}
            {/* Gender */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">Gender</label>
              {editMode
                ? <div className="flex flex-wrap gap-2">
                    {['Male','Female','Other'].map(g => (
                      <button key={g} type="button" onClick={() => setD('gender', g)}
                        className={`text-xs px-3 py-1.5 rounded-full border transition-all ${d.gender===g ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 hover:border-primary'}`}>{g}</button>
                    ))}
                  </div>
                : <p onClick={() => setEditMode(true)} className={`text-sm font-medium py-1 ${d.gender ? 'text-navy' : 'text-gray-400 cursor-pointer hover:text-primary'}`}>
                    {d.gender || 'Click to select'}
                  </p>}
            </div>
            {/* Bio full width */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-500 mb-1">Bio / Goals</label>
              {editMode
                ? <textarea rows={3} value={d.bio || ''} onChange={setDN('bio')} placeholder="Tell potential roommates about your study/living habits..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none" />
                : <p onClick={() => setEditMode(true)} className={`text-sm leading-relaxed py-2 ${d.bio ? 'text-gray-600' : 'text-gray-400 cursor-pointer hover:text-primary'}`}>
                    {d.bio || 'Click to add bio'}
                  </p>
              }
            </div>
          </div>
        </Section>

        {/* ── Preferences ───────────────────────── */}
        <Section title="Room Preferences" editMode={editMode} onEdit={() => setEditMode(true)}>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Min Budget (₹/month)</label>
              {editMode
                ? <input type="number" value={d.budget?.min || ''} onChange={e => setD('budget', { ...d.budget, min: e.target.value === '' ? '' : +e.target.value })}
                    placeholder="e.g. 5000"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                : <p onClick={() => setEditMode(true)} className={`text-sm font-medium py-2 ${d.budget?.min ? 'text-navy' : 'text-gray-400 cursor-pointer hover:text-primary'}`}>
                    {d.budget?.min ? `₹${Number(d.budget.min).toLocaleString()}` : 'Click to add'}
                  </p>
              }
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Max Budget (₹/month)</label>
              {editMode
                ? <input type="number" value={d.budget?.max || ''} onChange={e => setD('budget', { ...d.budget, max: e.target.value === '' ? '' : +e.target.value })}
                    placeholder="e.g. 10000"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                : <p onClick={() => setEditMode(true)} className={`text-sm font-medium py-2 ${d.budget?.max ? 'text-navy' : 'text-gray-400 cursor-pointer hover:text-primary'}`}>
                    {d.budget?.max ? `₹${Number(d.budget.max).toLocaleString()}` : 'Click to add'}
                  </p>
              }
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Preferred Area / Locality</label>
              {editMode
                ? <input type="text" value={d.area || ''} onChange={setDN('area')}
                    placeholder="e.g. North Campus, Kamla Nagar"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                : <p onClick={() => setEditMode(true)} className={`text-sm font-medium py-2 ${d.area ? 'text-navy' : 'text-gray-400 cursor-pointer hover:text-primary'}`}>
                    {d.area || 'Click to add area'}
                  </p>
              }
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">Preferred Floor</label>
              <div className="flex flex-wrap gap-2">
                {editMode ? (
                  ['Any Floor', 'Ground', '1st Floor', '2nd Floor', '3rd+ Floor'].map(fl => (
                    <button key={fl} type="button" onClick={() => setD('floor', fl)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all ${d.floor===fl ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 hover:border-primary'}`}>{fl}</button>
                  ))
                ) : d.floor ? (
                  <span className="text-xs px-3 py-1.5 rounded-full bg-secondary text-primary border border-primary/20">{d.floor}</span>
                ) : (
                  <button type="button" onClick={() => setEditMode(true)} className="text-xs text-gray-400 hover:text-primary">Click to choose floor</button>
                )}
              </div>
            </div>
            {/* Room Type */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-500 mb-2">Preferred Room Type</label>
              <div className="flex flex-wrap gap-2">
                {editMode ? (
                  ['Single','Double Sharing','Triple Sharing'].map(rt => (
                    <button key={rt} type="button" onClick={() => setD('roomType', rt)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all ${d.roomType===rt ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 hover:border-primary'}`}>{rt}</button>
                  ))
                ) : d.roomType ? (
                  <span className="text-xs px-3 py-1.5 rounded-full bg-secondary text-primary border border-primary/20">{d.roomType}</span>
                ) : (
                  <button type="button" onClick={() => setEditMode(true)} className="text-xs text-gray-400 hover:text-primary">Click to choose room type</button>
                )}
              </div>
            </div>
          </div>
        </Section>

        {/* ── Lifestyle ─────────────────────────── */}
        <Section title="Lifestyle" editMode={editMode} onEdit={() => setEditMode(true)}>
          <div className="grid sm:grid-cols-2 gap-5">
            {[
              { key:'sleepSchedule', label:'Sleep Schedule', opts:['Early Bird','Night Owl'] },
              { key:'foodPref',      label:'Food Preference', opts:['Vegetarian','Non-Vegetarian','Eggetarian'] },
              { key:'socialLevel',   label:'Social Level',    opts:['Introvert','Ambivert','Extrovert'] },
              { key:'cleanliness',   label:'Cleanliness',     opts:['Moderate','Clean','Very Clean'] },
            ].map(({ key, label, opts }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-500 mb-2">{label}</label>
                {editMode
                  ? <div className="flex flex-wrap gap-2">
                      {opts.map(o => (
                        <button key={o} type="button" onClick={() => setD(key, o)}
                          className={`text-xs px-3 py-1.5 rounded-full border transition-all ${d[key]===o ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 hover:border-primary'}`}>{o}</button>
                      ))}
                    </div>
                  : <button type="button" onClick={() => setEditMode(true)}
                      className={`text-xs px-3 py-1.5 rounded-full ${d[key] ? (lifestyleTagColors[d[key]] || 'bg-secondary text-primary') : 'bg-gray-100 text-gray-400 hover:text-primary'}`}>
                      {d[key] || 'Click to select'}
                    </button>
                }
              </div>
            ))}
          </div>
        </Section>

        {/* ── Interests ─────────────────────────── */}
        <Section title="Interests & Hobbies" editMode={editMode} onEdit={() => setEditMode(true)}>
          {editMode ? (
            <div className="flex flex-wrap gap-2">
              {INTERESTS_LIST.map(i => (
                <button key={i} type="button" onClick={() => toggleInterest(i)}
                  className={`text-sm px-4 py-2 rounded-full border-2 transition-all font-medium ${(draft?.interests || []).includes(i) ? 'bg-primary text-white border-primary' : 'border-gray-200 text-gray-600 hover:border-primary'}`}>
                  {i}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(d.interests || []).length === 0 && (
                <button type="button" onClick={() => setEditMode(true)} className="text-sm text-gray-400 hover:text-primary">
                  No interests added yet — click to add.
                </button>
              )}
              {(d.interests || []).map(i => (
                <span key={i} className="text-sm bg-secondary text-primary px-4 py-1.5 rounded-full font-medium">{i}</span>
              ))}
            </div>
          )}
        </Section>

        {/* ── Save / Cancel ─────────────────────── */}
        {editMode && (
          <div className="sticky bottom-6 space-y-2">
            {error && (
              <div role="alert" className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl px-4 py-2.5 shadow-sm">
                {error}
              </div>
            )}
            <div className="flex gap-3 bg-background/90 backdrop-blur-sm p-2 rounded-2xl border border-gray-100 shadow-lg">
              <button type="button" onClick={handleCancel}
                className="flex-1 flex items-center justify-center gap-2 border-2 border-gray-300 bg-white text-gray-600 font-semibold py-3 rounded-xl hover:bg-gray-50 transition-colors">
                <X className="w-4 h-4" /> Cancel
              </button>
              <button type="button" onClick={handleSave} disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 bg-green-500 text-white font-semibold py-3 rounded-xl hover:bg-green-600 transition-colors shadow-sm disabled:opacity-60">
                <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function Section({ title, editMode, onEdit, children }) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-50 mb-5">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
        <h2 className="text-base font-bold text-navy">{title}</h2>
        {!editMode && (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
