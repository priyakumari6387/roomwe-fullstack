import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import {
  User, Mail, Lock, Eye, EyeOff, ArrowRight,
  GraduationCap, Building2, Home, CheckCircle2
} from 'lucide-react';

function getStrength(pw) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8)              s++;
  if (/[A-Z]/.test(pw))            s++;
  if (/[0-9]/.test(pw))            s++;
  if (/[^A-Za-z0-9]/.test(pw))    s++;
  return s;
}
const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const strengthColor = ['', 'bg-red-400', 'bg-yellow-400', 'bg-blue-400', 'bg-green-500'];

function Field({ id, label, type = 'text', icon: Icon, value, onChange, error, placeholder, rightEl }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy mb-1.5">{label}</label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input id={id} type={type} value={value} onChange={onChange} placeholder={placeholder}
          className={`w-full pl-10 ${rightEl ? 'pr-11' : 'pr-4'} py-3 rounded-xl border text-sm outline-none transition-all
            ${error
              ? 'border-red-400 bg-red-50 focus:ring-2 focus:ring-red-200'
              : 'border-gray-200 bg-white focus:border-primary focus:ring-2 focus:ring-primary/20'}`}
        />
        {rightEl && <div className="absolute right-3.5 top-1/2 -translate-y-1/2">{rightEl}</div>}
      </div>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [apiError, setApiError] = useState('');
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirm: '', role: 'student', terms: false,
  });
  const [showPass,    setShowPass]    = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [errors,      setErrors]      = useState({});

  const strength = getStrength(form.password);

  const validate = () => {
    const e = {};
    if (!form.name.trim())    e.name    = 'Full name is required';
    if (!form.email.trim())   e.email   = 'Email is required';
    if (form.password.length < 6) e.password = 'Password must be at least 6 characters';
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match';
    if (!form.terms) e.terms = 'Please accept the terms and conditions';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setApiError('');
    setLoading(true);
    const apiRole = form.role === 'owner' ? 'HOSTEL_OWNER' : 'STUDENT';
    try {
      await register({ name: form.name, email: form.email, password: form.password, role: apiRole });
      if (apiRole === 'HOSTEL_OWNER') {
        navigate('/owner', { replace: true, state: { welcome: true } });
      } else {
        navigate('/profile', { replace: true, state: { welcome: true } });
      }
    } catch (err) {
      const msg = errMsg(err);
      if (err?.response?.status === 400 && /already exists/i.test(msg)) {
        setApiError('This email is already registered. Only one account per email is allowed — please log in instead.');
      } else {
        setApiError(msg);
      }
      setLoading(false);
    }
  };

  const set = (k) => (ev) => setForm(f => ({ ...f, [k]: ev.target.value }));

  return (
    <div className="min-h-screen flex">
      {/* ── Left Brand Panel ─────────────────── */}
      <div className="hidden lg:flex lg:w-[45%] bg-gradient-brand flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 80%, #fff 0%, transparent 50%)' }} />
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <Home className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-black text-white">RoomWe</span>
        </div>
        <div className="relative z-10">
          <h2 className="text-4xl font-black text-white mb-4 leading-tight">
            Join Thousands<br />of Students<br />Finding Home.
          </h2>
          <p className="text-white/70 mb-8">Match. Move In. Belong.</p>
          {['Create your free profile in 2 minutes', 'Get matched with compatible roommates', 'Browse 2,000+ verified hostels & PGs', 'Safe, smart and student-friendly'].map(t => (
            <div key={t} className="flex items-center gap-3 mb-3">
              <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
              <span className="text-white/80 text-sm">{t}</span>
            </div>
          ))}
        </div>
        <div className="relative z-10 bg-white/10 rounded-2xl p-4 border border-white/20">
          <p className="text-white/80 text-xs">🎉 <strong className="text-white">250+ students</strong> joined RoomWe this week</p>
        </div>
      </div>

      {/* ── Right Form Panel ─────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6 bg-background overflow-y-auto">
        <div className="w-full max-w-md py-8 animate-fade-in">
          <div className="flex items-center gap-2 mb-6 lg:hidden">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Home className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-black text-navy">RoomWe</span>
          </div>

          <h1 className="text-3xl font-black text-navy mb-1">Create Account</h1>
          <p className="text-gray-500 mb-6">Join thousands of students on RoomWe</p>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {apiError && (
              <div role="alert" className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-4 py-3">{apiError}</div>
            )}
            <Field id="name" label="Full Name" icon={User}
              value={form.name} onChange={set('name')} error={errors.name} placeholder="Your full name" />
            <Field id="email" label="Email" type="email" icon={Mail}
              value={form.email} onChange={set('email')} error={errors.email} placeholder="your@college.edu" />
            <Field id="password" label="Password" type={showPass ? 'text' : 'password'} icon={Lock}
              value={form.password} onChange={set('password')} error={errors.password} placeholder="Create a password"
              rightEl={
                <button type="button" onClick={() => setShowPass(s => !s)} className="text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              } />
            {/* Strength meter */}
            {form.password && (
              <div className="space-y-1 -mt-1">
                <div className="flex gap-1">
                  {[1,2,3,4].map(i => (
                    <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= strength ? strengthColor[strength] : 'bg-gray-200'}`} />
                  ))}
                </div>
                <p className="text-xs text-gray-500">Strength: <span className="font-medium">{strengthLabel[strength]}</span></p>
              </div>
            )}
            <Field id="confirm" label="Confirm Password" type={showConfirm ? 'text' : 'password'} icon={Lock}
              value={form.confirm} onChange={set('confirm')} error={errors.confirm} placeholder="Repeat your password"
              rightEl={
                <button type="button" onClick={() => setShowConfirm(s => !s)} className="text-gray-400 hover:text-gray-600">
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              } />

            {/* Role Selection */}
            <div>
              <p className="text-sm font-medium text-navy mb-2">I am a</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'student', label: 'Student', Icon: GraduationCap },
                  { value: 'owner',   label: 'Landlord / PG Owner', Icon: Building2 },
                ].map(({ value, label, Icon }) => (
                  <button key={value} type="button"
                    onClick={() => setForm(f => ({ ...f, role: value }))}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all font-medium text-sm
                      ${form.role === value
                        ? 'border-primary bg-secondary text-primary'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'}`}>
                    <Icon className="w-6 h-6" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {errors.role && <p className="text-xs text-red-500 -mt-2">{errors.role}</p>}

            {/* Terms */}
            <div>
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" checked={form.terms}
                  onChange={e => setForm(f => ({ ...f, terms: e.target.checked }))}
                  className="w-4 h-4 mt-0.5 accent-primary rounded shrink-0" />
                <span className="text-sm text-gray-600">
                  I agree to the{' '}
                  <Link to="/terms" className="text-primary font-medium hover:underline">Terms of Service</Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-primary font-medium hover:underline">Privacy Policy</Link>
                </span>
              </label>
              {errors.terms && <p className="text-xs text-red-500 mt-1">{errors.terms}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-primary text-white font-bold py-3.5 rounded-xl text-sm hover:bg-primary-600 transition-all shadow-sm hover:shadow-md disabled:opacity-60">
              {loading
                ? <><svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg> Creating account...</>
                : <>Sign Up <ArrowRight className="w-4 h-4" /></>
              }
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">Log In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
