import React, { useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { MapPin, Star, Shield, Wifi, UtensilsCrossed, Wind, ArrowLeft, Phone, Calendar, Check, X, Users, Building2, Bath, Zap, Shirt, Dumbbell, Camera, Car, BookOpen, Heart } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import Modal from '../components/ui/Modal';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { hostelService, errMsg } from '../services/api';
import { toHostel } from '../services/adapters';
import { useSavedHostels } from '../utils/savedHostels';

const ICON_MAP = { WiFi:Wifi, Meals:UtensilsCrossed, AC:Wind, Security:Shield, CCTV:Camera, Housekeeping:Check, 'Power Backup':Zap, Laundry:Shirt, Gym:Dumbbell, 'Study Room':BookOpen, Rooftop:Building2, 'Common Room':Users, Parking:Car, 'Attached Bathroom':Bath };

export default function HostelDetails() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(async () => {
    const [one, list] = await Promise.all([
      hostelService.get(id),
      hostelService.list({ limit: 6 }).catch(() => ({ data: [] })),
    ]);
    return {
      hostel: toHostel(one.data),
      similar: (list.data || []).filter(h => h.id !== id).slice(0, 2).map(toHostel),
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex justify-center pt-40">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      </div>
    );
  }
  if (error || !data) {
    const notFound = error?.response?.status === 404 || error?.response?.status === 500;
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-xl mx-auto text-center pt-40 px-4">
          <h1 className="text-2xl font-black text-navy mb-2">{notFound ? 'Hostel not found' : 'Could not load hostel'}</h1>
          <p className="text-gray-500 text-sm mb-6">{notFound ? 'This listing does not exist or was removed.' : errMsg(error)}</p>
          <Link to="/hostels" className="inline-block bg-primary text-white px-6 py-3 rounded-xl font-semibold text-sm">Browse Hostels</Link>
        </div>
      </div>
    );
  }
  return <HostelView key={id} hostel={data.hostel} similar={data.similar} onReload={reload} />;
}

function HostelView({ hostel, similar, onReload }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { savedIds, toggleSaved } = useSavedHostels();

  const [mainImg,     setMainImg]     = useState(0);
  const [selectedRoom, setRoom]       = useState(hostel.roomTypes[0]?.type);
  const [visitDone,   setVisitDone]   = useState(false);
  const [visitModal,  setVisitModal]  = useState(false);
  const [visitDate,   setVisitDate]   = useState('');
  const [visitNote,   setVisitNote]   = useState('');
  const [visitBusy,   setVisitBusy]   = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [toast,       setToast]       = useState('');
  const [rating,      setRating]      = useState(5);
  const [comment,     setComment]     = useState('');
  const [reviewBusy,  setReviewBusy]  = useState(false);

  const selectedRoomData = hostel.roomTypes.find(r => r.type === selectedRoom);
  const minRent = hostel.minRent;
  const isSaved = savedIds.has(hostel.id);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const openVisitModal = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setVisitModal(true);
  };

  const submitVisit = async (e) => {
    e.preventDefault();
    setVisitBusy(true);
    try {
      await hostelService.requestVisit(hostel.id, {
        preferredDate: visitDate || undefined,
        note: visitNote.trim() || undefined,
      });
      setVisitDone(true);
      setVisitModal(false);
      window.dispatchEvent(new Event('roomwe:notifications-changed'));
      showToast('Visit request sent to owner!');
    } catch (err) {
      showToast(errMsg(err));
    } finally {
      setVisitBusy(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setReviewBusy(true);
    try {
      await hostelService.addReview(hostel.id, { rating, comment });
      setComment('');
      showToast('Thank you! Your review has been posted.');
      onReload?.();
    } catch (err) {
      showToast(errMsg(err));
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-primary text-white text-xs font-semibold px-5 py-3 rounded-xl shadow-xl animate-slide-up">
          {toast}
        </div>
      )}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {/* Back link + Save */}
        <div className="flex items-center justify-between mb-6">
          <Link to="/hostels" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Hostels
          </Link>
          <button
            type="button"
            onClick={() => {
              const added = toggleSaved(hostel.id);
              showToast(added ? 'Saved to favorites' : 'Removed from favorites');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-navy hover:border-primary transition-colors"
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
            {isSaved ? 'Saved' : 'Save'}
          </button>
        </div>

        {/* ── Image Gallery ──────────────────────── */}
        <div className="mb-8">
          <div className="rounded-2xl overflow-hidden h-72 sm:h-96 mb-3">
            <img src={hostel.images[mainImg]} alt={hostel.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar">
            {hostel.images.map((img, i) => (
              <button key={i} onClick={() => setMainImg(i)}
                className={`shrink-0 w-20 h-16 rounded-xl overflow-hidden border-2 transition-all ${mainImg===i ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* ── Left Content ───────────────────────── */}
          <div className="flex-1 space-y-8">
            {/* Name + badges */}
            <div>
              <div className="flex flex-wrap gap-2 mb-3">
                {hostel.verified && <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">✓ Verified</span>}
                <span className="bg-secondary text-primary text-xs font-semibold px-3 py-1 rounded-full">{hostel.type}</span>
                <span className="bg-gray-100 text-gray-600 text-xs font-semibold px-3 py-1 rounded-full">{hostel.gender}</span>
              </div>
              <h1 className="text-3xl font-black text-navy mb-2">{hostel.name}</h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{hostel.location}</span>
                <span className="flex items-center gap-1 font-medium text-navy">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />{hostel.rating} ({hostel.reviewCount} reviews)
                </span>
                {hostel.distance && hostel.nearestCollege && <span>{hostel.distance} from {hostel.nearestCollege}</span>}
              </div>
            </div>

            {/* About */}
            <div>
              <h2 className="text-lg font-bold text-navy mb-2">About</h2>
              <p className="text-gray-600 leading-relaxed">{hostel.about}</p>
            </div>

            {/* Facilities */}
            <div>
              <h2 className="text-lg font-bold text-navy mb-4">Facilities & Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {hostel.facilities.map(f => {
                  const Icon = ICON_MAP[f] || Check;
                  return (
                    <div key={f} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-100 shadow-sm">
                      <div className="w-8 h-8 bg-secondary rounded-lg flex items-center justify-center">
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      <span className="text-sm text-navy font-medium">{f}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Room Types */}
            <div>
              <h2 className="text-lg font-bold text-navy mb-4">Room Types & Availability</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-secondary/50 text-navy">
                      {['Room Type','Rent/Month','Floor','Bathroom','Availability'].map(h => (
                        <th key={h} className="text-left px-4 py-3 font-semibold first:rounded-l-xl last:rounded-r-xl">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {hostel.roomTypes.map(rt => (
                      <tr key={rt.type} className="bg-white hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-navy">{rt.type}</td>
                        <td className="px-4 py-3 font-bold text-primary">₹{rt.rent.toLocaleString()}</td>
                        <td className="px-4 py-3 text-gray-500">{rt.floor}</td>
                        <td className="px-4 py-3 text-gray-500">{rt.bathroom}</td>
                        <td className="px-4 py-3">
                          {rt.available > 0
                            ? <span className="text-green-600 font-semibold">{rt.available} available</span>
                            : <span className="text-red-500 font-semibold">Full</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mess Details */}
            <div>
              <h2 className="text-lg font-bold text-navy mb-3">Mess / Food</h2>
              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
                <div className="flex flex-wrap gap-4">
                  {[['Breakfast',hostel.messMenu.breakfast],['Lunch',hostel.messMenu.lunch],['Dinner',hostel.messMenu.dinner]].map(([m,v]) => (
                    <div key={m} className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${v ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                      {v ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />} {m}
                    </div>
                  ))}
                </div>
                <p className="text-sm text-gray-500 mt-3">{hostel.messMenu.type}</p>
              </div>
            </div>

            {/* House Rules */}
            <div>
              <h2 className="text-lg font-bold text-navy mb-3">House Rules</h2>
              <ul className="space-y-2">
                {hostel.houseRules.map(rule => (
                  <li key={rule} className="flex items-center gap-3 text-sm text-gray-600">
                    <span className="w-2 h-2 bg-primary rounded-full shrink-0" />{rule}
                  </li>
                ))}
              </ul>
            </div>

            {/* Reviews */}
            <div>
              <h2 className="text-lg font-bold text-navy mb-4">Reviews</h2>
              <div className="flex items-center gap-4 mb-5">
                <div className="text-5xl font-black text-navy">{hostel.rating}</div>
                <div>
                  <div className="flex mb-1">
                    {Array.from({length:5}).map((_,i)=>(
                      <Star key={i} className={`w-5 h-5 ${i<Math.round(hostel.rating)?'fill-amber-400 text-amber-400':'text-gray-200'}`} />
                    ))}
                  </div>
                  <p className="text-sm text-gray-500">{hostel.reviewCount} reviews</p>
                </div>
              </div>
              {hostel.reviews.length === 0 && <p className="text-sm text-gray-400">No reviews yet.</p>}
              <div className="space-y-4">
                {hostel.reviews.map((rev,i) => (
                  <div key={i} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">{rev.user[0]}</div>
                      <div className="flex-1">
                        <p className="font-semibold text-navy text-sm">{rev.user}</p>
                        <div className="flex items-center gap-1">
                          {Array.from({length:rev.rating}).map((_,j)=><Star key={j} className="w-3 h-3 fill-amber-400 text-amber-400" />)}
                        </div>
                      </div>
                      <span className="text-xs text-gray-400">{rev.date}</span>
                    </div>
                    <p className="text-sm text-gray-600">{rev.comment}</p>
                  </div>
                ))}
              </div>

              {/* Write a review */}
              <form onSubmit={submitReview} className="mt-6 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-navy">Leave a Review</h3>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        aria-label={`Rate ${n} stars`}
                        className="p-0.5"
                      >
                        <Star className={`w-5 h-5 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={isAuthenticated ? 'Share your experience about this hostel...' : 'Log in to write a review...'}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
                />
                <button
                  type="submit"
                  disabled={reviewBusy}
                  className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-600 transition-colors disabled:opacity-60"
                >
                  {reviewBusy ? 'Submitting…' : isAuthenticated ? 'Post Review' : 'Log In to Review'}
                </button>
              </form>
            </div>

            {/* Similar Properties */}
            <div>
              <h2 className="text-lg font-bold text-navy mb-4">Similar Properties</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {similar.map(h => (
                  <Link key={h.id} to={`/hostels/${h.id}`}
                    className="bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-hover transition-all hover:-translate-y-1 border border-gray-50">
                    <img src={h.images[0]} alt={h.name} className="w-full h-32 object-cover" />
                    <div className="p-3">
                      <h3 className="font-semibold text-navy text-sm truncate">{h.name}</h3>
                      <p className="text-xs text-gray-400 mb-1">{h.location} · {h.distance}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-primary">₹{h.minRent.toLocaleString()}/mo</span>
                        <div className="flex items-center gap-1 text-xs"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{h.rating}</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Write a review */}
              <form onSubmit={submitReview} className="mt-6 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-navy">Leave a Review</h3>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        aria-label={`Rate ${n} stars`}
                        className="p-0.5"
                      >
                        <Star className={`w-5 h-5 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={isAuthenticated ? 'Share your experience about this hostel...' : 'Log in to write a review...'}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
                />
                <button
                  type="submit"
                  disabled={reviewBusy}
                  className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-600 transition-colors disabled:opacity-60"
                >
                  {reviewBusy ? 'Submitting…' : isAuthenticated ? 'Post Review' : 'Log In to Review'}
                </button>
              </form>
            </div>
          </div>

          {/* ── Right Sticky Sidebar ───────────── */}
          <div className="lg:w-80 shrink-0">
            <div className="bg-white rounded-2xl p-6 shadow-card border border-gray-100 sticky top-24">
              <div className="mb-5">
                <span className="text-3xl font-black text-primary">₹{(selectedRoomData?.rent ?? minRent).toLocaleString()}</span>
                <span className="text-gray-400 text-sm">/month</span>
              </div>

              {/* Room selector */}
              <div className="mb-4">
                <p className="text-sm font-semibold text-navy mb-2">Select Room Type</p>
                <div className="space-y-2">
                  {hostel.roomTypes.map(rt => (
                    <button key={rt.type} onClick={() => setRoom(rt.type)}
                      disabled={rt.available === 0}
                      className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm transition-all ${
                        selectedRoom===rt.type ? 'border-primary bg-secondary text-primary font-semibold'
                        : rt.available===0 ? 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed'
                        : 'border-gray-200 text-gray-600 hover:border-primary'}`}>
                      <div className="flex justify-between">
                        <span>{rt.type}</span>
                        <span className="font-bold">₹{rt.rent.toLocaleString()}</span>
                      </div>
                      <span className="text-xs">{rt.available > 0 ? `${rt.available} available` : 'Full'}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div className="flex items-center gap-2 mb-5 text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full" />
                <span>{hostel.availableRooms} rooms available</span>
              </div>

              {/* Visit button */}
              <button onClick={openVisitModal} disabled={visitDone}
                className={`w-full py-3.5 rounded-xl font-bold text-sm mb-3 transition-all flex items-center justify-center gap-2 ${
                  visitDone ? 'bg-green-500 text-white' : 'bg-primary text-white hover:bg-primary-600 shadow-sm hover:shadow-md'}`}>
                <Calendar className="w-4 h-4" />
                {visitDone ? '✓ Visit Requested!' : 'Request a Visit'}
              </button>

              {/* Contact */}
              <button onClick={() => setShowContact(s => !s)}
                className="w-full py-3 rounded-xl font-semibold text-sm border-2 border-primary text-primary hover:bg-secondary transition-colors mb-4">
                {showContact ? 'Hide Contact' : 'Contact Owner'}
              </button>

              {showContact && (
                <div className="bg-secondary/50 rounded-xl p-4 text-sm animate-fade-in">
                  <p className="font-semibold text-navy">{hostel.ownerName}</p>
                  {hostel.ownerPhone
                    ? <a href={`tel:${hostel.ownerPhone}`} className="text-primary flex items-center gap-2 mt-1 hover:underline">
                        <Phone className="w-4 h-4" />{hostel.ownerPhone}
                      </a>
                    : hostel.ownerEmail && <a href={`mailto:${hostel.ownerEmail}`} className="text-primary mt-1 block hover:underline">{hostel.ownerEmail}</a>}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile bottom bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 flex gap-3">
        <div className="flex-1">
          <span className="text-lg font-black text-primary">₹{minRent.toLocaleString()}</span>
          <span className="text-xs text-gray-400">/mo</span>
        </div>
        <button onClick={openVisitModal} disabled={visitDone}
          className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-colors ${visitDone ? 'bg-green-500 text-white' : 'bg-primary text-white hover:bg-primary-600'}`}>
          {visitDone ? '✓ Requested' : 'Request Visit'}
        </button>
      </div>

      <Modal isOpen={visitModal} onClose={() => setVisitModal(false)} title={`Request a Visit — ${hostel.name}`} size="sm">
        <form onSubmit={submitVisit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Preferred Visit Date</label>
            <input
              type="date"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Note for Owner (optional)</label>
            <textarea
              rows={3}
              value={visitNote}
              onChange={(e) => setVisitNote(e.target.value)}
              placeholder="e.g. Interested in double sharing room, visiting around 4 PM"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary resize-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setVisitModal(false)}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={visitBusy}
              className="flex-1 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-600 disabled:opacity-60"
            >
              {visitBusy ? 'Sending…' : 'Send Request'}
            </button>
          </div>
        </form>
      </Modal>

      <div className="pb-20 lg:pb-0"><Footer /></div>
    </div>
  );
}
