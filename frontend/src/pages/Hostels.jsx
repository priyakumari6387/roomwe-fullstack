import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, LayoutGrid, List, MapPin, Star, X, Heart, Sparkles } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { hostelService, errMsg } from '../services/api';
import { toHostel } from '../services/adapters';
import { useSavedHostels } from '../utils/savedHostels';

function computeHostelFit(h, profile) {
  if (!profile || (!profile.city && !profile.gender && !profile.budget?.max && !profile.roomType)) return null;
  let score = 0;
  let total = 0;
  if (profile.city) {
    total += 30;
    if (h.location.toLowerCase().includes(profile.city.toLowerCase())) score += 30;
  }
  if (profile.gender) {
    total += 25;
    if (h.gender === 'Co-ed' || h.gender.toLowerCase() === profile.gender.toLowerCase()) score += 25;
  }
  if (profile.budget?.max) {
    total += 25;
    if (h.minRent && h.minRent <= Number(profile.budget.max)) score += 25;
  }
  if (profile.roomType) {
    total += 20;
    const rtKey = profile.roomType.split(' ')[0].toLowerCase();
    if (h.roomTypes.some(r => r.type.toLowerCase().includes(rtKey))) score += 20;
  }
  return total > 0 ? Math.round((score / total) * 100) : null;
}

export default function Hostels() {
  const [searchParams] = useSearchParams();
  const { user, profile } = useAuth();
  const { data, loading, error, reload } = useAsync(
    async () => (await hostelService.list({ limit: 100 })).data.map(toHostel), []
  );
  const hostels = useMemo(() => data || [], [data]);
  const rentSliderMax = useMemo(
    () => Math.max(20000, ...hostels.map(h => Math.ceil((h.minRent || 0) / 5000) * 5000)),
    [hostels]
  );
  const [search,      setSearch]      = useState(searchParams.get('q') || '');
  const [viewMode,    setViewMode]    = useState('grid');
  const [showDrawer,  setShowDrawer]  = useState(false);
  const [visibleCount, setVisible]    = useState(24);
  const { savedIds, toggleSaved } = useSavedHostels();

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearch(q);
  }, [searchParams]);
  const [filters, setFilters] = useState({
    gender: 'All', type: 'All', maxRent: null,
    roomTypes: [], facilities: [], sortBy: 'rating',
  });
  const effectiveMaxRent = filters.maxRent ?? rentSliderMax;

  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]: v }));
  const toggleArr = (k, v) => setFilters(f => ({
    ...f, [k]: f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v],
  }));

  const filtered = useMemo(() => {
    let list = hostels.filter(h => {
      const q = search.toLowerCase();
      if (q && !h.name.toLowerCase().includes(q) && !h.location.toLowerCase().includes(q) && !(h.nearestCollege || '').toLowerCase().includes(q)) return false;
      if (filters.gender !== 'All' && h.gender !== filters.gender) return false;
      if (filters.type   !== 'All' && h.type   !== filters.type)   return false;
      if (filters.maxRent !== null && h.minRent && h.minRent > filters.maxRent) return false;
      if (filters.roomTypes.length && !filters.roomTypes.some(rt => h.roomTypes.some(r => r.type.includes(rt)))) return false;
      if (filters.facilities.length && !filters.facilities.every(f => h.facilities.includes(f))) return false;
      return true;
    });
    if (filters.sortBy === 'rating')    list.sort((a,b) => b.rating - a.rating);
    if (filters.sortBy === 'priceLow')  list.sort((a,b) => a.minRent - b.minRent);
    if (filters.sortBy === 'priceHigh') list.sort((a,b) => b.minRent - a.minRent);
    return list;
  }, [search, filters, hostels]);

  const visible = filtered.slice(0, visibleCount);

  const FilterPanel = () => (
    <div className="space-y-5">
      {[
        { key:'gender', label:'Gender',   opts:['All','Female','Male','Co-ed'] },
        { key:'type',   label:'Type',     opts:['All','PG','Hostel'] },
        { key:'sortBy', label:'Sort By',  opts:['rating','priceLow','priceHigh'] },
      ].map(({key,label,opts}) => (
        <div key={key}>
          <h3 className="text-sm font-semibold text-navy mb-2">{label}</h3>
          <div className="flex flex-wrap gap-2">
            {opts.map(opt => (
              <button key={opt} onClick={() => setFilter(key,opt)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all font-medium capitalize ${filters[key]===opt ? 'bg-primary text-white border-primary' : 'bg-white text-gray-600 border-gray-200 hover:border-primary hover:text-primary'}`}>
                {opt === 'priceLow' ? 'Price: Low→High' : opt === 'priceHigh' ? 'Price: High→Low' : opt}
              </button>
            ))}
          </div>
        </div>
      ))}
      {/* Rent slider */}
      <div>
        <h3 className="text-sm font-semibold text-navy mb-2">Max Rent</h3>
        <input type="range" min={3000} max={rentSliderMax} step={1000} value={effectiveMaxRent}
          onChange={e => setFilter('maxRent', +e.target.value >= rentSliderMax ? null : +e.target.value)} className="w-full accent-primary" />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>₹3k</span><span className="font-semibold text-primary">{filters.maxRent === null ? 'Any' : `₹${effectiveMaxRent.toLocaleString()}`}</span><span>₹{Math.round(rentSliderMax / 1000)}k</span>
        </div>
      </div>
      {/* Room types */}
      <div>
        <h3 className="text-sm font-semibold text-navy mb-2">Room Type</h3>
        <div className="space-y-2">
          {['Single','Double','Triple'].map(rt => (
            <label key={rt} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={filters.roomTypes.includes(rt)} onChange={() => toggleArr('roomTypes',rt)} className="accent-primary w-4 h-4" />
              <span className="text-sm text-gray-600">{rt} Sharing</span>
            </label>
          ))}
        </div>
      </div>
      {/* Facilities */}
      <div>
        <h3 className="text-sm font-semibold text-navy mb-2">Facilities</h3>
        <div className="space-y-2">
          {['WiFi','Meals','AC','Gym','Laundry','Attached Bathroom'].map(f => (
            <label key={f} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={filters.facilities.includes(f)} onChange={() => toggleArr('facilities',f)} className="accent-primary w-4 h-4" />
              <span className="text-sm text-gray-600">{f}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-black text-navy mb-1">Hostels & PGs</h1>
          <p className="text-gray-500 text-sm">Find the best accommodations near your campus</p>
        </div>

        {/* Search + toolbar */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, location, college..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 bg-white" />
          </div>
          {/* View toggle */}
          <div className="flex border border-gray-200 rounded-xl overflow-hidden bg-white">
            {[{m:'grid',Icon:LayoutGrid},{m:'list',Icon:List}].map(({m,Icon}) => (
              <button key={m} onClick={() => setViewMode(m)}
                className={`px-4 py-2.5 transition-colors ${viewMode===m ? 'bg-primary text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
          <button onClick={() => setShowDrawer(true)}
            className="lg:hidden flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-600">
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
        </div>
        <p className="text-sm text-gray-500 mb-5">Showing <span className="font-semibold text-navy">{filtered.length}</span> properties</p>

        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="hidden lg:block w-56 shrink-0">
            <div className="bg-white rounded-2xl p-5 shadow-card border border-gray-50 sticky top-4">
              <h2 className="font-semibold text-navy mb-4 flex items-center gap-2"><SlidersHorizontal className="w-4 h-4" />Filters</h2>
              {FilterPanel()}
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1">
            {loading ? (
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
                <MapPin className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <h3 className="font-semibold text-navy text-lg mb-2">No hostels found</h3>
                <p className="text-gray-400 text-sm">Try different filters or search terms</p>
                <button onClick={() => { setSearch(''); setFilters({gender:'All',type:'All',maxRent:null,roomTypes:[],facilities:[],sortBy:'rating'}); }}
                  className="mt-4 text-primary font-medium text-sm border border-primary px-4 py-2 rounded-xl hover:bg-secondary">Reset</button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {visible.map(h => (
                  <HostelGridCard
                    key={h.id}
                    hostel={h}
                    fit={user?.role === 'STUDENT' ? computeHostelFit(h, profile) : null}
                    saved={savedIds.has(h.id)}
                    onToggleSave={() => toggleSaved(h.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {visible.map(h => (
                  <HostelListCard
                    key={h.id}
                    hostel={h}
                    fit={user?.role === 'STUDENT' ? computeHostelFit(h, profile) : null}
                    saved={savedIds.has(h.id)}
                    onToggleSave={() => toggleSaved(h.id)}
                  />
                ))}
              </div>
            )}

            {visibleCount < filtered.length && (
              <div className="text-center mt-8">
                <button onClick={() => setVisible(v => v+3)}
                  className="px-8 py-3 rounded-xl border-2 border-primary text-primary font-semibold text-sm hover:bg-secondary transition-colors">
                  Load More ({filtered.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {showDrawer && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowDrawer(false)} />
          <div className="relative ml-auto w-80 bg-white h-full overflow-y-auto p-6 animate-slide-right">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-bold text-navy text-lg">Filters</h2>
              <button onClick={() => setShowDrawer(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            {FilterPanel()}
            <button onClick={() => setShowDrawer(false)} className="w-full mt-6 bg-primary text-white font-semibold py-3 rounded-xl hover:bg-primary-600">Apply</button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

function HostelGridCard({ hostel: h, fit, saved, onToggleSave }) {
  const minRent = h.minRent;
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-hover transition-all duration-300 hover:-translate-y-1 border border-gray-50">
      <div className="relative h-48">
        <img src={h.images[0]} alt={h.name} className="w-full h-full object-cover" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="text-xs font-semibold bg-white text-navy px-2 py-1 rounded-full shadow-sm">{h.type}</span>
          {h.verified && <span className="text-xs font-semibold bg-green-500 text-white px-2 py-1 rounded-full">✓ Verified</span>}
          {fit !== null && (
            <span className="text-xs font-bold bg-primary text-white px-2 py-1 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> {fit}% Fit
            </span>
          )}
        </div>
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <div className="bg-white rounded-full px-2 py-1 flex items-center gap-1 shadow-sm">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span className="text-xs font-bold">{h.rating}</span>
          </div>
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={saved ? `Unsave ${h.name}` : `Save ${h.name}`}
            className="w-7 h-7 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-sm transition-colors"
          >
            <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-red-500 text-red-500' : 'text-gray-400 hover:text-red-500'}`} />
          </button>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-navy mb-1 truncate">{h.name}</h3>
        <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
          <MapPin className="w-3 h-3" /><span className="truncate">{h.location}</span>
          <span className="mx-1">·</span><span>{h.distance}</span>
        </div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-lg font-bold text-primary">₹{minRent.toLocaleString()}<span className="text-xs font-normal text-gray-400">/mo</span></span>
          <span className="text-xs text-green-600 font-medium">{h.availableRooms} left</span>
        </div>
        <div className="flex gap-1 flex-wrap mb-3">
          {h.facilities.slice(0,4).map(f => <span key={f} className="text-xs bg-gray-50 text-gray-500 px-2 py-0.5 rounded border border-gray-100">{f}</span>)}
        </div>
        <Link to={`/hostels/${h.id}`} className="block text-center text-sm font-semibold text-white bg-primary rounded-xl py-2.5 hover:bg-primary-600 transition-colors">View Details</Link>
      </div>
    </div>
  );
}

function HostelListCard({ hostel: h, fit, saved, onToggleSave }) {
  const minRent = h.minRent;
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-hover transition-all duration-300 border border-gray-50 flex">
      <div className="relative w-44 shrink-0">
        <img src={h.images[0]} alt={h.name} className="w-full h-full object-cover" />
        {h.verified && <span className="absolute top-2 left-2 text-xs font-semibold bg-green-500 text-white px-2 py-0.5 rounded-full">✓ Verified</span>}
        {fit !== null && (
          <span className="absolute bottom-2 left-2 text-[11px] font-bold bg-primary text-white px-2 py-0.5 rounded-full flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> {fit}% Fit
          </span>
        )}
        <button
          type="button"
          onClick={onToggleSave}
          aria-label={saved ? `Unsave ${h.name}` : `Save ${h.name}`}
          className="absolute top-2 right-2 w-7 h-7 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-sm transition-colors"
        >
          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-red-500 text-red-500' : 'text-gray-400 hover:text-red-500'}`} />
        </button>
      </div>
      <div className="p-4 flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-semibold text-navy truncate">{h.name}</h3>
            <div className="flex items-center gap-1 shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /><span className="text-xs font-bold">{h.rating} ({h.reviewCount})</span>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
            <MapPin className="w-3 h-3" />{h.location} · {h.distance}
          </div>
          <div className="flex gap-1 flex-wrap mb-2">
            {h.facilities.slice(0,5).map(f => <span key={f} className="text-xs bg-gray-50 text-gray-500 px-2 py-0.5 rounded border border-gray-100">{f}</span>)}
          </div>
          <div className="flex gap-1">
            <span className="text-xs bg-secondary text-primary px-2 py-0.5 rounded-full font-medium">{h.gender}</span>
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{h.type}</span>
          </div>
        </div>
        <div className="flex items-center justify-between mt-3">
          <div>
            <span className="text-xl font-bold text-primary">₹{minRent.toLocaleString()}</span>
            <span className="text-xs text-gray-400">/month</span>
          </div>
          <Link to={`/hostels/${h.id}`} className="text-sm font-semibold text-white bg-primary px-5 py-2 rounded-xl hover:bg-primary-600 transition-colors">View Details</Link>
        </div>
      </div>
    </div>
  );
}
