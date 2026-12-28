import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, Users, IndianRupee, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { lifestyleTagColors } from '../data/tagColors';
import DashboardLayout from '../components/layout/DashboardLayout';
import useAsync from '../hooks/useAsync';
import { matchService, errMsg } from '../services/api';
import { toRoommate } from '../services/adapters';

async function loadRoommates() {
  const [recs, outgoing, mutual] = await Promise.all([
    matchService.recommendations({ limit: 100, includeAll: true }),
    matchService.outgoing().catch(() => ({ data: [] })),
    matchService.mutual().catch(() => ({ data: [] })),
  ]);
  return {
    roommates: (recs.data || []).map(toRoommate),
    needsOwnPreferences: Boolean(recs.needsOwnPreferences),
    requested: (outgoing.data || []).map((r) => r.receiver?.id).filter(Boolean),
    matched: (mutual.data || []).map((m) => m.roommate?.id).filter(Boolean),
  };
}

export default function FindRoommates() {
  const [searchParams] = useSearchParams();
  const [search,    setSearch]    = useState(searchParams.get('q') || '');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearch(q);
  }, [searchParams]);
  const [filters,   setFilters]   = useState({ gender: 'All', roomType: 'All', sleep: 'All', food: 'All', matchStatus: 'all', sortBy: 'compatibility', budgetMax: null });
  const { data, loading, error, reload } = useAsync(loadRoommates, []);
  const [sentNow,   setSentNow]   = useState(new Set());
  const [busyId,    setBusyId]    = useState(null);
  const [toast,     setToast]     = useState(null);
  const [expanded,  setExpanded]  = useState(null);
  const [showDrawer, setShowDrawer] = useState(false);

  const roommates = useMemo(() => data?.roommates || [], [data]);
  const sliderMax = useMemo(
    () => Math.max(30000, ...roommates.map(r => Math.ceil((r.budget.max || 0) / 5000) * 5000)),
    [roommates]
  );
  const effectiveBudgetMax = filters.budgetMax ?? sliderMax;
  const requested = useMemo(() => new Set([...(data?.requested || []), ...sentNow]), [data, sentNow]);
  const matched = useMemo(() => new Set(data?.matched || []), [data]);
  const needsProfile = error?.response?.status === 400;
  const needsOwnPreferences = Boolean(data?.needsOwnPreferences);

  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]: v }));

  const filtered = useMemo(() => {
    let list = roommates.filter(r => {
      const q = search.toLowerCase();
      if (q && !r.name.toLowerCase().includes(q) && !r.college.toLowerCase().includes(q) && !r.course.toLowerCase().includes(q)) return false;
      if (filters.matchStatus === 'compatible' && (!r.hardFilterPassed || r.profileIncomplete)) return false;
      if (filters.matchStatus === 'notMatched' && r.hardFilterPassed && !r.profileIncomplete) return false;
      if (filters.gender !== 'All'   && r.gender          !== filters.gender)         return false;
      if (filters.roomType !== 'All' && !r.roomType.includes(filters.roomType))       return false;
      if (filters.sleep !== 'All'    && r.sleepSchedule   !== filters.sleep)          return false;
      if (filters.food !== 'All'     && r.foodPref        !== filters.food)           return false;
      if (filters.budgetMax !== null && r.budget.max && r.budget.max > filters.budgetMax) return false;
      return true;
    });
    if (filters.sortBy === 'compatibility') {
      list.sort((a, b) => {
        if (Boolean(b.hardFilterPassed) !== Boolean(a.hardFilterPassed)) {
          return Number(Boolean(b.hardFilterPassed)) - Number(Boolean(a.hardFilterPassed));
        }
        return b.compatibility - a.compatibility;
      });
    }
    if (filters.sortBy === 'name')          list.sort((a, b) => a.name.localeCompare(b.name));
    if (filters.sortBy === 'budget')        list.sort((a, b) => a.budget.min - b.budget.min);
    return list;
  }, [search, filters, roommates]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2800); };

  const sendRequest = async (id) => {
    setBusyId(id);
    try {
      await matchService.sendRequest(id);
      setSentNow(prev => new Set(prev).add(id));
      showToast('Match request sent! 🎉');
    } catch (err) {
      showToast(errMsg(err));
    } finally {
      setBusyId(null);
    }
  };

  const FilterPanel = () => (
    <div className="space-y-6">
      {/* Budget */}
      <div>
        <h3 className="text-sm font-semibold text-navy mb-3">Max Budget</h3>
        <input type="range" min={3000} max={sliderMax} step={1000} value={effectiveBudgetMax}
          onChange={e => setFilter('budgetMax', +e.target.value >= sliderMax ? null : +e.target.value)}
          className="w-full accent-primary h-1.5 rounded-full" />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>₹3,000</span>
          <span className="font-semibold text-primary">
            {filters.budgetMax === null ? 'Any' : `₹${effectiveBudgetMax.toLocaleString()}`}
          </span>
          <span>₹{sliderMax.toLocaleString()}</span>
        </div>
      </div>
      {/* Gender */}
      {[
        { key: 'gender',   label: 'Gender',         opts: ['All','Male','Female'] },
        { key: 'roomType', label: 'Room Type',       opts: ['All','Single','Double','Triple'] },
        { key: 'sleep',    label: 'Sleep Schedule',  opts: ['All','Early Bird','Night Owl'] },
        { key: 'food',     label: 'Food Preference', opts: ['All','Vegetarian','Non-Vegetarian'] },
        { key: 'sortBy',   label: 'Sort By',         opts: ['compatibility','name','budget'] },
      ].map(({ key, label, opts }) => (
        <div key={key}>
          <h3 className="text-sm font-semibold text-navy mb-2">{label}</h3>
          <div className="flex flex-wrap gap-2">
            {opts.map(opt => (
              <button key={opt} onClick={() => setFilter(key, opt)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all font-medium capitalize
                  ${filters[key] === opt ? 'bg-primary text-white border-primary' : 'bg-white text-gray-600 border-gray-200 hover:border-primary hover:text-primary'}`}>
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        {toast && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-primary text-white px-6 py-3 rounded-xl shadow-xl animate-slide-up">{toast}</div>
        )}
        {/* ── Header ────────────────────────────── */}
        <div className="mb-6">
          <h1 className="text-2xl font-black text-navy mb-1">Find Compatible Roommates</h1>
          <p className="text-gray-500 text-sm">See real registered students, check whether you match, and send a request</p>
        </div>

        {needsOwnPreferences && (
          <div className="mb-5 bg-secondary border border-primary/20 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-navy">
              <strong className="text-primary">Complete your profile &amp; room preferences</strong> so our AI can calculate your exact compatibility % with these students.
            </p>
            <Link to="/profile" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-600 transition-colors shrink-0">
              Complete Profile
            </Link>
          </div>
        )}

        {/* ── Match status tabs ─────────────────── */}
        <div className="flex gap-2 mb-5 overflow-x-auto hide-scrollbar">
          {[
            { id: 'all', label: 'All Registered', count: roommates.length },
            { id: 'compatible', label: 'Compatible Matches', count: roommates.filter(r => r.hardFilterPassed && !r.profileIncomplete).length },
            { id: 'notMatched', label: 'Not Matched', count: roommates.filter(r => !r.hardFilterPassed || r.profileIncomplete).length },
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter('matchStatus', t.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                filters.matchStatus === t.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-white text-gray-500 border border-gray-200 hover:border-primary hover:text-primary'
              }`}
            >
              {t.label}
              <span className={`text-[11px] rounded-full px-1.5 py-0.5 ${filters.matchStatus === t.id ? 'bg-white/20' : 'bg-gray-100'}`}>
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {/* ── Search + Filter bar ───────────────── */}
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, college, course..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 bg-white" />
          </div>
          <button onClick={() => setShowDrawer(true)}
            className="lg:hidden flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:border-primary hover:text-primary transition-colors">
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
        </div>

        {/* ── Results count ─────────────────────── */}
        <p className="text-sm text-gray-500 mb-5">
          Showing <span className="font-semibold text-navy">{filtered.length}</span> roommates
        </p>

        <div className="flex gap-6">
          {/* ── Desktop Sidebar ──────────────────── */}
          <aside className="hidden lg:block w-60 shrink-0">
            <div className="bg-white rounded-2xl p-5 shadow-card border border-gray-50 sticky top-4">
              <h2 className="font-semibold text-navy mb-4 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" /> Filters
              </h2>
              {FilterPanel()}
            </div>
          </aside>

          {/* ── Cards Grid ───────────────────────── */}
          <div className="flex-1">
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
              </div>
            ) : needsProfile ? (
              <div className="text-center py-20">
                <Users className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <h3 className="font-semibold text-navy text-lg mb-2">Complete your profile first</h3>
                <p className="text-gray-400 text-sm mb-4 max-w-sm mx-auto">We need your profile and room preferences (budget, room type, sleep, food…) to find compatible roommates.</p>
                <Link to="/profile" className="inline-block bg-primary text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-primary-600">Complete Profile</Link>
              </div>
            ) : error ? (
              <div className="text-center py-20">
                <p className="text-red-500 text-sm mb-4">{errMsg(error)}</p>
                <button onClick={reload} className="bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-semibold">Try again</button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-20">
                <Users className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <h3 className="font-semibold text-navy text-lg mb-2">No roommates found</h3>
                <p className="text-gray-400 text-sm">Try adjusting your filters or search term</p>
                <button onClick={() => { setSearch(''); setFilters({ gender:'All', roomType:'All', sleep:'All', food:'All', matchStatus:'all', sortBy:'compatibility', budgetMax:null }); }}
                  className="mt-4 text-primary font-medium text-sm border border-primary px-4 py-2 rounded-xl hover:bg-secondary transition-colors">
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filtered.map(r => (
                  <div key={r.id} className="bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-hover transition-all duration-300 hover:-translate-y-1 border border-gray-50">
                    {/* Photo */}
                    <div className="relative h-48 overflow-hidden">
                      <img src={r.photo} alt={r.name} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-navy/60 to-transparent" />
                      <div className={`absolute top-3 right-3 text-white text-xs font-black px-2.5 py-1 rounded-full flex items-center gap-1 ${
                        r.profileIncomplete ? 'bg-gray-600' : r.hardFilterPassed ? 'bg-primary' : 'bg-amber-600'
                      }`}>
                        {!r.profileIncomplete && <Sparkles className="w-3 h-3" />}
                        {r.profileIncomplete ? 'Pending Prefs' : `${r.isMlScored ? 'AI ' : ''}${r.compatibility}% Match`}
                      </div>
                      {r.hardFilterPassed && !r.profileIncomplete ? (
                        <div className="absolute top-3 left-3 bg-green-500 text-white text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Compatible
                        </div>
                      ) : (
                        <div className="absolute top-3 left-3 bg-red-500/90 text-white text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> {r.profileIncomplete ? 'Incomplete' : 'Not Matched'}
                        </div>
                      )}
                      <div className="absolute bottom-3 left-3">
                        <h3 className="font-bold text-white text-base">{r.name}</h3>
                        <p className="text-white/80 text-xs">{r.college}</p>
                      </div>
                    </div>

                    <div className="p-4">
                      <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                        <span>{r.course}</span>
                        <span>·</span>
                        <span>{r.year}</span>
                        <span>·</span>
                        <span>{r.gender}</span>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2 mb-3">{r.bio}</p>

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {r.tags.slice(0,4).map(tag => (
                          <span key={tag} className={`text-xs px-2 py-0.5 rounded-full font-medium ${lifestyleTagColors[tag] || 'bg-purple-100 text-purple-700'}`}>{tag}</span>
                        ))}
                      </div>

                      {/* Interests */}
                      <div className="flex flex-wrap gap-1 mb-3">
                        {r.interests.slice(0,3).map(i => (
                          <span key={i} className="text-xs text-gray-500 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">{i}</span>
                        ))}
                      </div>

                      {/* Budget */}
                      <div className="flex items-center gap-1 text-sm text-gray-600 mb-3">
                        <IndianRupee className="w-3.5 h-3.5" />
                        <span className="font-medium">
                          {r.budget.max > 0 ? `₹${r.budget.min.toLocaleString()} – ₹${r.budget.max.toLocaleString()}/mo` : 'Budget not specified'}
                        </span>
                      </div>

                      {!r.profileIncomplete && (
                        <div className="mb-3 bg-secondary/40 rounded-xl p-2.5">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-navy flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5 text-primary" />
                              {r.isMlScored ? 'AI Match Prediction' : 'Compatibility Score'}
                            </span>
                            <span className="font-black text-primary">{r.compatibility}%</span>
                          </div>
                          <div className="h-1.5 bg-white rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${r.hardFilterPassed ? 'bg-primary' : 'bg-amber-500'}`}
                              style={{ width: `${Math.min(100, Math.max(0, r.compatibility))}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {!r.hardFilterPassed && r.mismatchReasons.length > 0 && (
                        <p className="text-xs text-red-600 bg-red-50 rounded-lg px-2.5 py-1.5 mb-3 line-clamp-2">
                          {r.mismatchReasons[0]}
                        </p>
                      )}
                      {r.hardFilterPassed && r.matchedReasons.length > 0 && (
                        <p className="text-xs text-green-700 bg-green-50 rounded-lg px-2.5 py-1.5 mb-3 line-clamp-1">
                          ✓ {r.matchedReasons[0]}
                        </p>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2">
                        <button onClick={() => setExpanded(expanded === r.id ? null : r.id)} className="flex-1 text-center text-xs font-semibold text-primary border-2 border-primary rounded-xl py-2 hover:bg-secondary transition-colors">
                          {expanded === r.id ? 'Hide Details' : 'View Details'}
                        </button>
                        <button
                          onClick={() => sendRequest(r.id)}
                          disabled={busyId === r.id || requested.has(r.id) || matched.has(r.id)}
                          className={`flex-1 text-xs font-semibold rounded-xl py-2 transition-all disabled:cursor-default ${
                            matched.has(r.id) || requested.has(r.id)
                              ? 'bg-green-500 text-white'
                              : 'bg-primary text-white hover:bg-primary-600 disabled:opacity-60'
                          }`}>
                          {matched.has(r.id) ? '✓ Matched' : requested.has(r.id) ? '✓ Requested' : busyId === r.id ? 'Sending…' : 'Send Request'}
                        </button>
                      </div>

                      {expanded === r.id && (
                        <div className="mt-4 pt-4 border-t border-gray-100 space-y-3 text-xs">
                          <div className="grid grid-cols-2 gap-2 text-gray-600">
                            <p><span className="text-gray-400">Room:</span> {r.roomType || '—'}</p>
                            <p><span className="text-gray-400">Location:</span> {r.location}</p>
                            <p><span className="text-gray-400">Sleep:</span> {r.sleepSchedule || '—'}</p>
                            <p><span className="text-gray-400">Food:</span> {r.foodPref || '—'}</p>
                            <p><span className="text-gray-400">Cleanliness:</span> {r.cleanliness || '—'}</p>
                            <p><span className="text-gray-400">Social:</span> {r.socialLevel || '—'}</p>
                          </div>
                          {r.breakdown && Object.keys(r.breakdown).length > 0 && (
                            <div className="bg-gray-50 rounded-xl p-2.5 space-y-1.5">
                              <p className="font-semibold text-navy text-[11px]">AI Score Breakdown</p>
                              {[
                                ['Room Type', r.breakdown.roomPreference, 20],
                                ['Sleep Schedule', r.breakdown.sleepSchedule, 15],
                                ['Food', r.breakdown.foodPreference, 10],
                                ['Location', r.breakdown.location, 10],
                                ['Budget', r.breakdown.budget, 10],
                                ['Lifestyle', r.breakdown.lifestyle, 10],
                                ['Cleanliness', r.breakdown.cleanliness, 10],
                                ['Interests', r.breakdown.interests, 5],
                              ].map(([label, val, max]) => (
                                <div key={label} className="flex items-center justify-between text-[11px] text-gray-600">
                                  <span>{label}</span>
                                  <span className="font-semibold text-navy">{val ?? 0}/{max}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {r.matchedReasons.length > 0 && (
                            <ul className="space-y-1 text-green-600">
                              {r.matchedReasons.map(m => <li key={m}>✓ {m}</li>)}
                            </ul>
                          )}
                          {r.mismatchReasons.length > 0 && (
                            <ul className="space-y-1 text-red-500">
                              {r.mismatchReasons.map(m => <li key={m}>✗ {m}</li>)}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Mobile Filter Drawer ─────────────────── */}
      {showDrawer && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowDrawer(false)} />
          <div className="relative ml-auto w-80 bg-white h-full overflow-y-auto p-6 animate-slide-right">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-bold text-navy text-lg">Filters</h2>
              <button onClick={() => setShowDrawer(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel()}
            <button onClick={() => setShowDrawer(false)}
              className="w-full mt-6 bg-primary text-white font-semibold py-3 rounded-xl hover:bg-primary-600 transition-colors">
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
