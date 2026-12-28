import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, Bell, Heart, Users, Building2, MessageCircle,
  Star, MapPin, ChevronRight, Clock, Copy, Check
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import useAsync from '../hooks/useAsync';
import { hostelService, matchService, chatService, notificationService } from '../services/api';
import { toHostel, toRoommate, toPerson, toConversation, toNotification, avatarDataUri } from '../services/adapters';
import { useSavedHostels } from '../utils/savedHostels';

/** Everything the dashboard needs; each block fails independently so one outage never blanks the page. */
async function loadDashboard() {
  const safe = (p, fallback) => p.catch(() => fallback);
  const [hostels, recs, requests, conversations, notes] = await Promise.all([
    safe(hostelService.list({ limit: 20 }), { data: [] }),
    safe(matchService.recommendations({ limit: 20, includeAll: true }), { data: [], total: 0 }),
    safe(matchService.all(), { data: { incoming: [], outgoing: [] } }),
    safe(chatService.conversations(), { data: [] }),
    safe(notificationService.list(), { data: [] }),
  ]);
  const rows = [
    ...(requests.data?.incoming || []).map(r => ({ r, person: r.sender, dir: 'incoming' })),
    ...(requests.data?.outgoing || []).map(r => ({ r, person: r.receiver, dir: 'outgoing' })),
  ].sort((a, b) => new Date(b.r.createdAt) - new Date(a.r.createdAt));
  const recMap = {};
  (recs.data || []).forEach(x => { recMap[x.studentId] = x.compatibilityScore; });
  return {
    hostels: (hostels.data || []).map(toHostel),
    roommates: (recs.data || []).map(toRoommate),
    roommateTotal: recs.total ?? (recs.data || []).length,
    matches: rows.slice(0, 3).map(({ r, person }) => {
      const p = toPerson(person);
      return { name: p.name, photo: p.photo, status: String(r.status).toLowerCase(), compat: Math.round(recMap[p.id] || 0) };
    }),
    matchCount: rows.length,
    conversations: (conversations.data || []).map(toConversation),
    notifications: (notes.data || []).map(toNotification),
  };
}

export default function Dashboard() {
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { savedIds, toggleSaved } = useSavedHostels();
  const { data, loading } = useAsync(loadDashboard, []);
  const d = data || { hostels: [], roommates: [], roommateTotal: 0, matches: [], matchCount: 0, conversations: [], notifications: [] };
  const hostels = d.hostels;
  const roommates = d.roommates;
  const matchSummary = d.matches;
  const conversations = d.conversations;
  const unread = d.notifications.filter(n => !n.read);
  const completion = profile?.profileCompletion ?? 0;
  const firstName = (profile?.name || 'there').split(' ')[0];

  const quickStats = [
    { label: 'Find Roommates', value: d.roommateTotal,       icon: Users,          color: 'bg-purple-50 text-primary',  link: '/roommates' },
    { label: 'Explore Hostels',value: d.hostels.length,      icon: Building2,      color: 'bg-blue-50 text-blue-600',   link: '/hostels'   },
    { label: 'My Matches',     value: d.matchCount,          icon: Heart,          color: 'bg-pink-50 text-pink-600',   link: '/matches'   },
    { label: 'Messages',       value: d.conversations.length,icon: MessageCircle,  color: 'bg-green-50 text-green-600', link: '/chat'      },
  ];

  const onSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/hostels?q=${encodeURIComponent(q)}` : '/hostels');
  };

  const handleToggleSave = (e, hostel) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleSaved(hostel.id);
    setToast(added ? `Saved ${hostel.name} to favorites` : `Removed ${hostel.name} from favorites`);
    setTimeout(() => setToast(''), 2200);
  };

  const copyInvite = async () => {
    const url = `${window.location.origin}/register`;
    try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
    setCopied(true);
    setToast('Sign-up invite link copied! Share it with your friends.');
    setTimeout(() => { setCopied(false); setToast(''); }, 2500);
  };

  return (
    <DashboardLayout>
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-primary text-white text-xs font-semibold px-5 py-2.5 rounded-xl shadow-xl animate-slide-up">
          {toast}
        </div>
      )}
      <div className="p-4 sm:p-6 lg:p-8 space-y-8 animate-fade-in">

        {/* ── Welcome Banner ────────────────────────────── */}
        <div className="bg-gradient-brand rounded-2xl p-6 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <h1 className="text-2xl font-black mb-1">Welcome back, {firstName}! 👋</h1>
              <p className="text-white/75 text-sm">Let's find your comfortable new home.</p>
            </div>
            <form onSubmit={onSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search hostels, locations..."
                className="pl-9 pr-4 py-2.5 rounded-xl bg-white/15 border border-white/20 text-white placeholder-white/50 text-sm outline-none focus:bg-white/25 transition-all w-full sm:w-64" />
            </form>
          </div>
          {/* Profile completion */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-white/70">Profile {completion}% complete</span>
              <Link to="/profile" className="text-white underline">Complete now</Link>
            </div>
            <div className="h-2 bg-white/20 rounded-full">
              <div className="h-2 bg-white rounded-full transition-all" style={{ width: `${completion}%` }} />
            </div>
          </div>
        </div>

        {/* ── Quick Stats ───────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {quickStats.map(s => (
            <Link key={s.label} to={s.link}
              className="bg-white rounded-2xl p-5 shadow-card hover:shadow-hover transition-all duration-300 hover:-translate-y-0.5 border border-gray-50 group">
              <div className={`w-10 h-10 ${s.color} rounded-xl flex items-center justify-center mb-3`}>
                <s.icon className="w-5 h-5" />
              </div>
              <div className="text-2xl font-black text-navy mb-0.5">{s.value}</div>
              <div className="text-xs text-gray-500 flex items-center gap-1">
                {s.label}
                <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>

        {/* ── Recommended Hostels ───────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-navy">Recommended for You</h2>
            <Link to="/hostels" className="text-sm text-primary font-medium flex items-center gap-1 hover:gap-2 transition-all">
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          {!loading && hostels.length === 0 && <p className="text-sm text-gray-400">No hostels listed yet.</p>}
          <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
            {hostels.slice(0, 10).map(h => (
              <Link key={h.id} to={`/hostels/${h.id}`}
                className="bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-hover transition-all duration-300 hover:-translate-y-1 border border-gray-50 min-w-[220px] shrink-0">
                <div className="relative h-32">
                  <img src={h.images[0]} alt={h.name} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    aria-label={savedIds.has(h.id) ? `Unsave ${h.name}` : `Save ${h.name}`}
                    onClick={(e) => handleToggleSave(e, h)}
                    className="absolute top-2 right-2 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center hover:bg-white transition-colors shadow-sm"
                  >
                    <Heart className={`w-3.5 h-3.5 transition-colors ${savedIds.has(h.id) ? 'fill-red-500 text-red-500' : 'text-gray-400 hover:text-red-500'}`} />
                  </button>
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-navy text-sm truncate mb-1">{h.name}</h3>
                  <div className="flex items-center gap-1 text-xs text-gray-400 mb-2">
                    <MapPin className="w-3 h-3" />
                    <span className="truncate">{h.distance ? `${h.distance} away` : h.location}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-primary">₹{h.minRent.toLocaleString()}<span className="text-xs font-normal text-gray-400">/mo</span></span>
                    <div className="flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span className="text-xs font-medium">{h.rating}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {h.facilities.slice(0,2).map(f => (
                      <span key={f} className="text-xs bg-gray-50 text-gray-500 px-1.5 py-0.5 rounded border border-gray-100">{f}</span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ── Registered Roommates ───────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-navy">Registered Roommates</h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={copyInvite}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-secondary px-3 py-1.5 rounded-lg hover:bg-primary hover:text-white transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Link Copied' : 'Invite Friends'}
              </button>
              <Link to="/roommates" className="text-sm text-primary font-medium flex items-center gap-1 hover:gap-2 transition-all">
                View All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          {!loading && roommates.length === 0 && (
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-card text-center">
              <p className="text-sm text-gray-500 mb-2">
                No registered friends matched yet. First{' '}
                <Link to="/profile" className="text-primary font-semibold underline">complete your profile &amp; preferences</Link>, then share the invite link with your friends!
              </p>
            </div>
          )}
          <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
            {roommates.slice(0, 5).map(r => (
              <Link key={r.id} to="/roommates"
                className="bg-white rounded-2xl p-4 shadow-card hover:shadow-hover transition-all duration-300 hover:-translate-y-1 border border-gray-50 min-w-[160px] shrink-0 text-center">
                <div className="relative inline-block mb-3">
                  <img src={r.photo} alt={r.name} className="w-14 h-14 rounded-full object-cover mx-auto" />
                  <span className={`absolute -bottom-1 -right-1 text-xs font-bold text-white rounded-full px-1.5 py-0.5 ${r.hardFilterPassed ? 'bg-primary' : 'bg-gray-500'}`}>
                    {r.compatibility}%
                  </span>
                </div>
                <p className="font-semibold text-navy text-sm truncate">{r.name}</p>
                <p className="text-xs text-gray-400 truncate">{r.college}</p>
                <p className={`text-[11px] font-semibold mt-0.5 ${r.hardFilterPassed ? 'text-green-600' : 'text-amber-600'}`}>
                  {r.profileIncomplete ? 'Incomplete' : r.hardFilterPassed ? 'Matched' : 'Check details'}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* ── Bottom Grid: Matches + Messages ──────────── */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* My Matches */}
          <div className="bg-white rounded-2xl p-5 shadow-card border border-gray-50">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-navy">My Matches</h2>
              <Link to="/matches" className="text-xs text-primary font-medium flex items-center gap-1">View All <ChevronRight className="w-3 h-3" /></Link>
            </div>
            <div className="space-y-3">
              {!loading && matchSummary.length === 0 && <p className="text-sm text-gray-400 px-2">No match requests yet.</p>}
              {matchSummary.map((m, i) => (
                <div key={m.name + i} className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors">
                  <img src={m.photo || avatarDataUri(m.name)} alt={m.name} className="w-10 h-10 rounded-full object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-navy truncate">{m.name}</p>
                    <p className="text-xs text-gray-400">{m.compat}% match</p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                    m.status === 'accepted' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                  }`}>{m.status === 'accepted' ? 'Accepted' : 'Pending'}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Messages */}
          <div className="bg-white rounded-2xl p-5 shadow-card border border-gray-50">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-navy">Recent Messages</h2>
              <Link to="/chat" className="text-xs text-primary font-medium flex items-center gap-1">Open Chat <ChevronRight className="w-3 h-3" /></Link>
            </div>
            <div className="space-y-3">
              {!loading && conversations.length === 0 && <p className="text-sm text-gray-400 px-2">No conversations yet.</p>}
              {conversations.slice(0,3).map(c => (
                <Link key={c.id} to="/chat"
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors">
                  {c.participant.photo
                    ? <img src={c.participant.photo} alt={c.participant.name} className="w-10 h-10 rounded-full object-cover" />
                    : <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">{c.participant.name[0]}</div>
                  }
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-navy truncate">{c.participant.name}</p>
                    <p className="text-xs text-gray-400 truncate">{c.lastMessage}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-gray-400">{c.lastTime}</p>
                    {c.unread > 0 && (
                      <span className="inline-flex items-center justify-center w-5 h-5 bg-primary text-white rounded-full text-xs font-bold mt-1">{c.unread}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* ── Pending Notifications ────────────────────── */}
        {unread.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-navy flex items-center gap-2">
                <Bell className="w-5 h-5 text-primary" />
                Notifications
                <span className="bg-primary text-white text-xs font-bold rounded-full px-2 py-0.5">{unread.length}</span>
              </h2>
              <Link to="/notifications" className="text-sm text-primary font-medium flex items-center gap-1">See All <ChevronRight className="w-4 h-4" /></Link>
            </div>
            <div className="space-y-3">
              {unread.slice(0,2).map(n => (
                <div key={n.id} className="bg-white rounded-xl p-4 shadow-card border border-primary/10 flex items-start gap-3">
                  <div className="w-2 h-2 bg-primary rounded-full mt-2 shrink-0" />
                  {n.avatar
                    ? <img src={n.avatar} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
                    : <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                        <Bell className="w-5 h-5 text-primary" />
                      </div>
                  }
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-navy">{n.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1"><Clock className="w-3 h-3" />{n.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
