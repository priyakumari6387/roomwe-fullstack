import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, X, Check, MessageCircle, Clock, ChevronRight } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import useAsync from '../hooks/useAsync';
import { matchService, chatService, errMsg } from '../services/api';
import { toPerson, timeAgo } from '../services/adapters';

/** Loads incoming + outgoing requests, mutual matches and (best effort) compatibility info. */
async function loadMatches() {
  const [all, mutual, recs] = await Promise.all([
    matchService.all(),
    matchService.mutual().catch(() => ({ data: [] })),
    matchService.recommendations({ limit: 100, includeAll: true }).catch(() => ({ data: [] })),
  ]);
  const recMap = {};
  (recs.data || []).forEach((r) => { recMap[r.studentId] = r; });
  const matchByUser = {};
  (mutual.data || []).forEach((m) => { if (m.roommate?.id) matchByUser[m.roommate.id] = m; });

  const build = (r, direction) => {
    const person = toPerson(direction === 'incoming' ? r.sender : r.receiver);
    const rec = recMap[person.id];
    const mm = matchByUser[person.id];
    return {
      id: r.id,
      status: String(r.status).toLowerCase(),
      direction,
      date: timeAgo(r.createdAt),
      createdAt: r.createdAt,
      person,
      compatibility: Math.round(rec?.compatibilityScore ?? mm?.score ?? 0),
      matched: (rec?.matchedReasons || []).slice(0, 2),
      mismatched: (rec?.mismatchReasons || []).slice(0, 1),
      matchId: mm?.id || null,
    };
  };
  const rows = [
    ...(all.data?.incoming || []).map((r) => build(r, 'incoming')),
    ...(all.data?.outgoing || []).map((r) => build(r, 'outgoing')),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return rows;
}

export default function Matches() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(loadMatches, [], { initial: [] });
  const matches = data || [];
  const [activeTab, setTab]  = useState('all');
  const [toast,    setToast] = useState(null);
  const [busyId,   setBusyId] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const tabs = [
    { id:'all',      label:'All',      count: matches.length },
    { id:'pending',  label:'Pending',  count: matches.filter(m=>m.status==='pending').length  },
    { id:'accepted', label:'Accepted', count: matches.filter(m=>m.status==='accepted').length },
    { id:'rejected', label:'Rejected', count: matches.filter(m=>m.status==='rejected').length },
  ];

  const filtered = useMemo(() =>
    activeTab === 'all' ? matches : matches.filter(m => m.status === activeTab),
    [matches, activeTab]
  );

  const updateStatus = async (id, newStatus) => {
    setBusyId(id);
    try {
      if (newStatus === 'accepted') await matchService.accept(id);
      else await matchService.reject(id);
      showToast(newStatus === 'accepted' ? '🎉 Match Accepted!' : 'Request Declined');
      window.dispatchEvent(new Event('roomwe:notifications-changed'));
      await reload();
    } catch (err) {
      showToast(errMsg(err));
    } finally {
      setBusyId(null);
    }
  };

  const startChat = async (match) => {
    setBusyId(match.id);
    try {
      let matchId = match.matchId;
      if (!matchId) {
        const mutual = await matchService.mutual();
        matchId = (mutual.data || []).find((m) => m.roommate?.id === match.person.id)?.id;
      }
      if (!matchId) throw new Error('Match not found yet. Please refresh.');
      const conv = await chatService.open(matchId);
      navigate(`/chat?c=${conv.data.id}`);
    } catch (err) {
      showToast(errMsg(err));
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        {/* Toast */}
        {toast && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-primary text-white px-6 py-3 rounded-xl shadow-xl animate-slide-up">
            {toast}
          </div>
        )}

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-navy mb-1">My Matches</h1>
            <p className="text-gray-500 text-sm">Manage your roommate match requests</p>
          </div>
          <div className="flex gap-2">
            <span className="bg-amber-100 text-amber-700 text-xs font-bold px-3 py-1.5 rounded-full">{matches.filter(m=>m.status==='pending').length} Pending</span>
            <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1.5 rounded-full">{matches.filter(m=>m.status==='accepted').length} Accepted</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto hide-scrollbar">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab===t.id ? 'bg-primary text-white shadow-sm' : 'bg-white text-gray-500 border border-gray-200 hover:border-primary hover:text-primary'}`}>
              {t.label}
              {t.count > 0 && (
                <span className={`text-xs rounded-full w-5 h-5 flex items-center justify-center ${activeTab===t.id ? 'bg-white/20' : 'bg-gray-100'}`}>{t.count}</span>
              )}
            </button>
          ))}
        </div>

        {/* Match Cards */}
        {loading && matches.length === 0 ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-red-500 text-sm mb-4">{errMsg(error)}</p>
            <button onClick={reload} className="bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-semibold">Try again</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Heart className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h3 className="font-semibold text-navy text-lg mb-2">No matches here</h3>
            <p className="text-gray-400 text-sm mb-4">Start connecting with compatible roommates!</p>
            <Link to="/roommates" className="inline-flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-primary-600">
              Find Roommates <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map(match => {
              const roommate = { ...match.person, compatibility: match.compatibility };
              return (
                <div key={match.id} className="bg-white rounded-2xl p-5 shadow-card hover:shadow-hover transition-all border border-gray-50">
                  {/* Profile */}
                  <div className="flex items-start gap-3 mb-4">
                    <img src={roommate.photo} alt={roommate.name} className="w-14 h-14 rounded-full object-cover ring-2 ring-secondary" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-navy truncate">{roommate.name}</h3>
                      <p className="text-xs text-gray-500">{roommate.course} · {roommate.year}</p>
                      <p className="text-xs text-gray-400 truncate">{roommate.college}</p>
                    </div>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      match.status==='accepted' ? 'bg-green-100 text-green-700'
                      : match.status==='rejected' ? 'bg-red-100 text-red-600'
                      : 'bg-amber-100 text-amber-700'}`}>
                      {match.status.charAt(0).toUpperCase()+match.status.slice(1)}
                    </span>
                  </div>

                  {/* Compatibility bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-500">Compatibility</span>
                      <span className="font-bold text-primary">{roommate.compatibility}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full">
                      <div className={`h-2 rounded-full transition-all ${roommate.compatibility>=85?'bg-green-500':roommate.compatibility>=70?'bg-primary':'bg-orange-400'}`}
                        style={{ width: `${roommate.compatibility}%` }} />
                    </div>
                  </div>

                  {/* Why you match */}
                  {(match.matched.length > 0 || match.mismatched.length > 0) && (
                    <div className="space-y-1.5 mb-4">
                      {match.matched.map(r => (
                        <div key={r} className="flex items-center gap-2 text-xs text-green-600">
                          <Check className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{r}</span>
                        </div>
                      ))}
                      {match.mismatched.map(r => (
                        <div key={r} className="flex items-center gap-2 text-xs text-red-500">
                          <X className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{r}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Direction + date */}
                  <div className="flex items-center gap-2 mb-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${match.direction==='incoming' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                      {match.direction==='incoming' ? 'They sent' : 'You sent'}
                    </span>
                    <span className="text-xs text-gray-400 flex items-center gap-1"><Clock className="w-3 h-3" />{match.date}</span>
                  </div>

                  {/* Action buttons */}
                  {match.status==='pending' && match.direction==='incoming' && (
                    <div className="flex gap-2">
                      <button disabled={busyId===match.id} onClick={() => updateStatus(match.id,'rejected')}
                        className="flex-1 flex items-center justify-center gap-1 border-2 border-red-400 text-red-500 rounded-xl py-2.5 text-xs font-bold hover:bg-red-50 transition-colors">
                        <X className="w-4 h-4" /> Decline
                      </button>
                      <button disabled={busyId===match.id} onClick={() => updateStatus(match.id,'accepted')}
                        className="flex-1 flex items-center justify-center gap-1 bg-green-500 text-white rounded-xl py-2.5 text-xs font-bold hover:bg-green-600 transition-colors">
                        <Check className="w-4 h-4" /> Accept
                      </button>
                    </div>
                  )}
                  {match.status==='pending' && match.direction==='outgoing' && (
                    <p className="text-center text-xs text-gray-500 bg-gray-50 rounded-xl py-2 px-3">
                      Waiting for {roommate.name} to accept in their account
                    </p>
                  )}
                  {match.status==='accepted' && (
                    <button disabled={busyId===match.id} onClick={() => startChat(match)} className="flex items-center justify-center gap-2 bg-primary text-white rounded-xl py-2.5 text-xs font-bold hover:bg-primary-600 transition-colors w-full disabled:opacity-60">
                      <MessageCircle className="w-4 h-4" /> Start Chat
                    </button>
                  )}
                  {match.status==='rejected' && (
                    <Link to="/roommates" className="flex items-center justify-center gap-2 border border-gray-300 text-gray-500 rounded-xl py-2.5 text-xs font-medium hover:bg-gray-50 transition-colors w-full">
                      Find More Roommates
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
