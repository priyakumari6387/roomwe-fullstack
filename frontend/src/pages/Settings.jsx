import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User, Sliders, Lock, Bell, LogOut, CheckCircle2,
  Shield, ChevronRight, Heart, Building2, Users
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { authService, notificationService, errMsg } from '../services/api';
import { useSavedHostels } from '../utils/savedHostels';

export default function Settings() {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const { savedIds } = useSavedHostels();

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [notifMsg, setNotifMsg] = useState('');

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (!passwords.currentPassword || !passwords.newPassword) {
      setPwMsg({ type: 'error', text: 'Please fill in both current and new password.' });
      return;
    }
    if (passwords.newPassword.length < 6) {
      setPwMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPwMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setSavingPw(true);
    try {
      const res = await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPwMsg({ type: 'success', text: res.message || 'Password updated successfully!' });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwMsg({ type: 'error', text: errMsg(err) });
    } finally {
      setSavingPw(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.readAll();
      window.dispatchEvent(new Event('roomwe:notifications-changed'));
      setNotifMsg('All notifications marked as read.');
      setTimeout(() => setNotifMsg(''), 3000);
    } catch (err) {
      setNotifMsg(errMsg(err));
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-black text-navy mb-1">Settings</h1>
          <p className="text-sm text-gray-500">Manage your account, security, and preferences</p>
        </div>

        {/* Account Overview */}
        <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-50">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-100">
            <div className="w-9 h-9 rounded-xl bg-secondary text-primary flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-navy text-base">Account Overview</h2>
              <p className="text-xs text-gray-400">Signed in as {user?.email}</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-gray-400">Display Name</p>
              <p className="font-semibold text-navy">{profile?.name || 'Student'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Account Role</p>
              <p className="font-semibold text-navy capitalize">{String(user?.role || 'STUDENT').toLowerCase()}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Profile Completion</p>
              <p className="font-semibold text-primary">{profile?.profileCompletion ?? 0}% complete</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Saved Hostels</p>
              <p className="font-semibold text-navy flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" /> {savedIds.size} saved
              </p>
            </div>
          </div>
        </div>

        {/* Quick Shortcuts */}
        <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-50 space-y-3">
          <h2 className="font-bold text-navy text-base mb-2">Quick Actions</h2>
          {(user?.role === 'HOSTEL_OWNER'
            ? [
                { to: '/owner', icon: Building2, title: 'Owner Portal (Register & Manage PG / Hostels)', desc: 'Add location, rooms by floor, rent, and facilities' },
                { to: '/hostels', icon: Users, title: 'Browse All Public Listings', desc: 'See how your PG or hostel appears to students' },
              ]
            : [
                { to: '/profile', icon: Sliders, title: 'Edit Profile & Room Preferences', desc: 'Update budget, sleep schedule, food & interests' },
                { to: '/roommates', icon: Users, title: 'Roommate Recommendations', desc: 'Browse compatible matches near your college' },
                { to: '/hostels', icon: Building2, title: 'Saved & Featured Hostels', desc: 'Explore verified PGs and hostels' },
              ]
          ).map(({ to, icon: Icon, title, desc }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-4 p-3 rounded-xl border border-gray-100 hover:border-primary/40 hover:bg-secondary/30 transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-secondary text-primary flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-navy">{title}</p>
                <p className="text-xs text-gray-400">{desc}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
            </Link>
          ))}
        </div>

        {/* Notifications */}
        <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-50 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-navy text-base">Notifications</h2>
              <p className="text-xs text-gray-400">{notifMsg || 'Clear unread notification badges across the app'}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-4 py-2 rounded-xl border border-primary text-primary text-xs font-semibold hover:bg-secondary transition-colors"
            >
              Mark All Read
            </button>
            <Link
              to="/notifications"
              className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-600 transition-colors"
            >
              View All
            </Link>
          </div>
        </div>

        {/* Security / Change Password */}
        <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-50">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-100">
            <div className="w-9 h-9 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-navy text-base">Security &amp; Password</h2>
              <p className="text-xs text-gray-400">Update your login password</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {pwMsg.text && (
              <div
                role="alert"
                className={`flex items-center gap-2 text-xs rounded-xl px-4 py-3 ${
                  pwMsg.type === 'success'
                    ? 'bg-green-50 text-green-700 border border-green-200'
                    : 'bg-red-50 text-red-600 border border-red-200'
                }`}
              >
                {pwMsg.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{pwMsg.text}</span>
              </div>
            )}

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Current Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={passwords.currentPassword}
                    onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                    placeholder="Min 6 characters"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Confirm New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={passwords.confirmPassword}
                    onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                    placeholder="Repeat new password"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPw}
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-600 transition-colors disabled:opacity-60"
            >
              {savingPw ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Sign Out */}
        <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-50 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-navy text-base">Sign Out</h2>
            <p className="text-xs text-gray-400">End your current session on this device</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-50 text-red-600 font-semibold text-xs hover:bg-red-100 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
