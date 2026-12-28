import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Building2, Plus, MapPin, BedDouble, Layers, IndianRupee,
  Check, Trash2, Edit3, Eye, Upload, X, Phone
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Modal from '../components/ui/Modal';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { hostelService, errMsg } from '../services/api';

const FACILITY_OPTIONS = [
  'WiFi', 'Meals', 'AC', 'Gym', 'Laundry', 'Security', 'CCTV',
  'Housekeeping', 'Power Backup', 'Study Room', 'Parking',
  'Attached Bathroom', 'Geyser', 'TV', 'Refrigerator', 'Common Room',
  'RO Water', 'Lift',
];

const EMPTY_ROOM = () => ({
  roomNumber: '',
  roomType: 'double',
  price: '',
  floor: '1',
  totalBeds: '2',
  availableBeds: '2',
  bathroom: 'common',
  facilities: '',
});

const EMPTY_FORM = () => ({
  name: '',
  type: 'PG',
  gender: 'Co-ed',
  address: '',
  locality: '',
  city: '',
  state: '',
  nearestCollege: '',
  distance: '',
  securityDeposit: '',
  foodAvailability: true,
  ownerName: '',
  ownerPhone: '',
  description: '',
  rules: '',
  amenities: ['WiFi', 'Security', 'Power Backup'],
  images: [],
  rooms: [EMPTY_ROOM()],
});

export default function OwnerDashboard() {
  const location = useLocation();
  const { user, profile } = useAuth();
  const defaultOwnerName = user?.name || profile?.name || '';
  const { data, loading, error, reload } = useAsync(async () => (await hostelService.mine()).data || [], []);
  const myHostels = data || [];

  const [showForm, setShowForm] = useState(Boolean(location.state?.welcome));
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM(), ownerName: defaultOwnerName }));
  const [customFacility, setCustomFacility] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  // Quick Add / Edit Room modal for an existing property
  const [roomModalHostel, setRoomModalHostel] = useState(null);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [newRoom, setNewRoom] = useState(EMPTY_ROOM);
  const [roomBusy, setRoomBusy] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleFacility = (fac) => {
    setForm((f) => {
      const lower = fac.toLowerCase();
      const exists = f.amenities.some((a) => a.toLowerCase() === lower);
      return {
        ...f,
        amenities: exists
          ? f.amenities.filter((a) => a.toLowerCase() !== lower)
          : [...f.amenities, fac],
      };
    });
  };

  const addCustomFacility = () => {
    const val = customFacility.trim();
    if (!val) return;
    if (!form.amenities.some((a) => a.toLowerCase() === val.toLowerCase())) {
      setField('amenities', [...form.amenities, val]);
    }
    setCustomFacility('');
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    setFormError('');
    try {
      const res = await hostelService.uploadPhoto(file);
      if (res.data?.url) setField('images', [...form.images, res.data.url]);
    } catch (err) {
      setFormError(errMsg(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const addImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    setField('images', [...form.images, url]);
    setImageUrlInput('');
  };

  const updateFormRoom = (idx, key, val) => {
    setForm((f) => ({
      ...f,
      rooms: f.rooms.map((r, i) => (i === idx ? { ...r, [key]: val } : r)),
    }));
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM(), ownerName: defaultOwnerName });
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (h) => {
    setEditingId(h.id);
    setForm({
      name: h.name || '',
      type: h.type || 'PG',
      gender: h.gender || 'Co-ed',
      address: h.address || '',
      locality: h.locality || '',
      city: h.city || '',
      state: h.state || '',
      nearestCollege: h.nearestCollege || '',
      distance: h.distance || '',
      securityDeposit: h.securityDeposit ?? '',
      foodAvailability: Boolean(h.foodAvailability),
      ownerName: h.ownerName || '',
      ownerPhone: h.ownerPhone || '',
      description: h.description || '',
      rules: h.rules || '',
      amenities: h.amenities || [],
      images: h.images || [],
      rooms: [],
    });
    setFormError('');
    setShowForm(true);
  };

  const handleSaveProperty = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.name.trim() || !form.address.trim() || !form.city.trim() || !form.state.trim()) {
      setFormError('Please fill Property Name, Address, City, and State.');
      return;
    }

    if (!editingId) {
      if (!form.rooms.length) {
        setFormError('Please add at least one room with floor and rent.');
        return;
      }
      for (const r of form.rooms) {
        if (!r.roomNumber.trim() || r.price === '' || Number(r.price) < 0 || Number(r.totalBeds) < 1) {
          setFormError('Each room needs a Room Number, valid monthly Rent, and at least 1 total bed.');
          return;
        }
        if (Number(r.availableBeds) > Number(r.totalBeds) || Number(r.availableBeds) < 0) {
          setFormError(`Room ${r.roomNumber}: Available beds cannot exceed total beds.`);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        gender: form.gender,
        address: form.address.trim(),
        locality: form.locality.trim() || undefined,
        city: form.city.trim(),
        state: form.state.trim(),
        nearestCollege: form.nearestCollege.trim() || undefined,
        distance: form.distance.trim() || undefined,
        securityDeposit: form.securityDeposit !== '' ? Number(form.securityDeposit) : undefined,
        foodAvailability: Boolean(form.foodAvailability),
        ownerName: form.ownerName.trim() || undefined,
        ownerPhone: form.ownerPhone.trim() || undefined,
        description: form.description.trim() || undefined,
        rules: form.rules.trim() || undefined,
        amenities: form.amenities,
        images: form.images,
      };

      if (editingId) {
        await hostelService.update(editingId, payload);
        showToast('Property updated!');
      } else {
        payload.rooms = form.rooms.map((r) => ({
          roomNumber: r.roomNumber.trim(),
          roomType: r.roomType,
          price: Number(r.price),
          floor: r.floor !== '' ? Number(r.floor) : 0,
          totalBeds: Number(r.totalBeds),
          availableBeds: Number(r.availableBeds),
          bathroom: r.bathroom,
          facilities: r.facilities.trim() || undefined,
        }));
        payload.rent = Math.min(...payload.rooms.map((r) => r.price));
        await hostelService.create(payload);
        showToast('PG / Hostel registered and now live for students!');
      }

      setShowForm(false);
      setEditingId(null);
      await reload();
    } catch (err) {
      setFormError(errMsg(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddRoomSubmit = async (e) => {
    e.preventDefault();
    if (!roomModalHostel) return;
    setRoomBusy(true);
    const roomPayload = {
      roomNumber: newRoom.roomNumber.trim(),
      roomType: newRoom.roomType,
      price: Number(newRoom.price),
      floor: newRoom.floor !== '' ? Number(newRoom.floor) : 0,
      totalBeds: Number(newRoom.totalBeds),
      availableBeds: Number(newRoom.availableBeds),
      bathroom: newRoom.bathroom,
      facilities: newRoom.facilities.trim() || undefined,
    };
    try {
      if (editingRoomId) {
        await hostelService.updateRoom(roomModalHostel.id, editingRoomId, roomPayload);
        showToast('Room updated!');
      } else {
        await hostelService.addRoom(roomModalHostel.id, roomPayload);
        showToast('Room added!');
      }
      setRoomModalHostel(null);
      setEditingRoomId(null);
      setNewRoom(EMPTY_ROOM());
      await reload();
    } catch (err) {
      showToast(errMsg(err));
    } finally {
      setRoomBusy(false);
    }
  };

  const handleDeleteRoom = async (hostelId, roomId) => {
    try {
      await hostelService.deleteRoom(hostelId, roomId);
      showToast('Room removed');
      await reload();
    } catch (err) {
      showToast(errMsg(err));
    }
  };

  const handleDeleteHostel = async (hostelId, name) => {
    if (!window.confirm(`Delete "${name}" and all its rooms?`)) return;
    try {
      await hostelService.remove(hostelId);
      showToast('Property deleted');
      await reload();
    } catch (err) {
      showToast(errMsg(err));
    }
  };

  const totalRooms = myHostels.reduce((sum, h) => sum + (h.rooms?.length || 0), 0);
  const totalAvailableBeds = myHostels.reduce(
    (sum, h) => sum + (h.rooms || []).reduce((s, r) => s + (r.availableBeds || 0), 0),
    0
  );

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 animate-fade-in">
        {toast && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-primary text-white text-xs font-semibold px-5 py-3 rounded-xl shadow-xl animate-slide-up">
            {toast}
          </div>
        )}

        {/* Header */}
        <div className="bg-gradient-brand rounded-2xl p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-white/70">Landlord &amp; PG Owner Portal</span>
            <h1 className="text-2xl font-black mt-1">Manage Your PGs &amp; Hostels</h1>
            <p className="text-white/75 text-sm mt-1">
              Add your property location, rooms by floor &amp; rent, and available facilities — students can discover it right away.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 bg-white text-primary font-bold px-5 py-3 rounded-xl text-sm hover:bg-gray-50 transition-colors shadow-lg shrink-0"
          >
            <Plus className="w-4 h-4" /> Register PG / Hostel
          </button>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-4 shadow-card border border-gray-50">
            <p className="text-xs text-gray-400">Your Properties</p>
            <p className="text-2xl font-black text-navy mt-1">{myHostels.length}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-card border border-gray-50">
            <p className="text-xs text-gray-400">Total Rooms Listed</p>
            <p className="text-2xl font-black text-primary mt-1">{totalRooms}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-card border border-gray-50">
            <p className="text-xs text-gray-400">Available Beds</p>
            <p className="text-2xl font-black text-green-600 mt-1">{totalAvailableBeds}</p>
          </div>
        </div>

        {/* Registration / Edit Form */}
        {showForm && (
          <form onSubmit={handleSaveProperty} className="bg-white rounded-2xl p-6 sm:p-8 shadow-card border border-primary/15 space-y-6 animate-fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-black text-navy">
                  {editingId ? 'Edit PG / Hostel Details' : 'Register New PG / Hostel'}
                </h2>
                <p className="text-xs text-gray-400">Fill in location, rooms (floor &amp; rent), and facilities</p>
              </div>
              <button type="button" onClick={() => setShowForm(false)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl px-4 py-3">
                {formError}
              </div>
            )}

            {/* 1. Basic & Location */}
            <div>
              <h3 className="text-sm font-bold text-navy mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" /> 1. Property &amp; Location (Kaha par hai)
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">PG / Hostel Name *</label>
                  <input required value={form.name} onChange={(e) => setField('name', e.target.value)}
                    placeholder="e.g. Sunshine Boys PG"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Property Type</label>
                  <select value={form.type} onChange={(e) => setField('type', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white outline-none focus:border-primary">
                    <option value="PG">PG</option>
                    <option value="Hostel">Hostel</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">For Gender</label>
                  <select value={form.gender} onChange={(e) => setField('gender', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white outline-none focus:border-primary">
                    <option value="Co-ed">Co-ed</option>
                    <option value="Male">Male / Boys</option>
                    <option value="Female">Female / Girls</option>
                  </select>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Full Address *</label>
                  <input required value={form.address} onChange={(e) => setField('address', e.target.value)}
                    placeholder="House/Plot No, Street, Landmark"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Locality / Area</label>
                  <input value={form.locality} onChange={(e) => setField('locality', e.target.value)}
                    placeholder="e.g. Kamla Nagar"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">City *</label>
                  <input required value={form.city} onChange={(e) => setField('city', e.target.value)}
                    placeholder="e.g. Delhi"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">State *</label>
                  <input required value={form.state} onChange={(e) => setField('state', e.target.value)}
                    placeholder="e.g. Delhi"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Nearest College</label>
                  <input value={form.nearestCollege} onChange={(e) => setField('nearestCollege', e.target.value)}
                    placeholder="e.g. Delhi University"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Distance from College</label>
                  <input value={form.distance} onChange={(e) => setField('distance', e.target.value)}
                    placeholder="e.g. 800 m or 1.5 km"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Security Deposit (₹)</label>
                  <input type="number" min="0" value={form.securityDeposit} onChange={(e) => setField('securityDeposit', e.target.value)}
                    placeholder="e.g. 5000"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Owner / Contact Name</label>
                  <input value={form.ownerName} onChange={(e) => setField('ownerName', e.target.value)}
                    placeholder="e.g. Mr. Sharma"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Owner Phone Number</label>
                  <input value={form.ownerPhone} onChange={(e) => setField('ownerPhone', e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer text-sm text-navy font-medium">
                    <input type="checkbox" checked={form.foodAvailability} onChange={(e) => setField('foodAvailability', e.target.checked)} className="w-4 h-4 accent-primary" />
                    Meals / Mess Available
                  </label>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Property Description</label>
                  <textarea rows={2} value={form.description} onChange={(e) => setField('description', e.target.value)}
                    placeholder="Describe your PG/hostel, neighborhood, safety, and vibe..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary resize-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">House Rules (one per line)</label>
                  <textarea rows={2} value={form.rules} onChange={(e) => setField('rules', e.target.value)}
                    placeholder="No smoking&#10;Gate closes at 11 PM"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary resize-none" />
                </div>
              </div>
            </div>

            {/* 2. Rooms & Floors (on creation) */}
            {!editingId && (
              <div className="pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-navy flex items-center gap-2">
                    <BedDouble className="w-4 h-4 text-primary" /> 2. Rooms, Floor &amp; Price (Kitne room, kis floor par, rent kya hai)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setField('rooms', [...form.rooms, EMPTY_ROOM()])}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary bg-secondary px-3 py-1.5 rounded-lg hover:bg-primary hover:text-white transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Another Room
                  </button>
                </div>

                <div className="space-y-3">
                  {form.rooms.map((room, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-gray-50 border border-gray-100 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 items-end">
                      <div>
                        <label className="block text-[11px] font-medium text-gray-500 mb-1">Room No *</label>
                        <input required value={room.roomNumber} onChange={(e) => updateFormRoom(idx, 'roomNumber', e.target.value)}
                          placeholder="101"
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-primary" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-500 mb-1">Room Type *</label>
                        <select value={room.roomType} onChange={(e) => updateFormRoom(idx, 'roomType', e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-primary">
                          <option value="single">Single</option>
                          <option value="double">Double Sharing</option>
                          <option value="triple">Triple Sharing</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-500 mb-1">Floor *</label>
                        <input type="number" value={room.floor} onChange={(e) => updateFormRoom(idx, 'floor', e.target.value)}
                          placeholder="1"
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-primary" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-500 mb-1">Rent / Mo (₹) *</label>
                        <input required type="number" min="0" value={room.price} onChange={(e) => updateFormRoom(idx, 'price', e.target.value)}
                          placeholder="7500"
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-primary" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-500 mb-1">Total Beds *</label>
                        <input required type="number" min="1" value={room.totalBeds} onChange={(e) => updateFormRoom(idx, 'totalBeds', e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-primary" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-500 mb-1">Available Beds *</label>
                        <input required type="number" min="0" value={room.availableBeds} onChange={(e) => updateFormRoom(idx, 'availableBeds', e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-primary" />
                      </div>
                      <div className="flex gap-2 items-center">
                        <div className="flex-1">
                          <label className="block text-[11px] font-medium text-gray-500 mb-1">Bathroom</label>
                          <select value={room.bathroom} onChange={(e) => updateFormRoom(idx, 'bathroom', e.target.value)}
                            className="w-full px-2 py-2 rounded-lg border border-gray-200 bg-white text-xs outline-none focus:border-primary">
                            <option value="common">Common</option>
                            <option value="attached">Attached</option>
                          </select>
                        </div>
                        {form.rooms.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setField('rooms', form.rooms.filter((_, i) => i !== idx))}
                            aria-label="Remove room"
                            className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Facilities */}
            <div className="pt-4 border-t border-gray-100">
              <h3 className="text-sm font-bold text-navy mb-3 flex items-center gap-2">
                <Check className="w-4 h-4 text-primary" /> 3. Facilities &amp; Amenities (Kon-kon si facilities hain)
              </h3>
              <div className="flex flex-wrap gap-2 mb-3">
                {FACILITY_OPTIONS.map((fac) => {
                  const active = form.amenities.some((a) => a.toLowerCase() === fac.toLowerCase());
                  return (
                    <button
                      key={fac}
                      type="button"
                      onClick={() => toggleFacility(fac)}
                      className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
                        active ? 'bg-primary text-white border-primary' : 'bg-white text-gray-600 border-gray-200 hover:border-primary'
                      }`}
                    >
                      {active ? '✓ ' : ''}{fac}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 max-w-sm">
                <input
                  value={customFacility}
                  onChange={(e) => setCustomFacility(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomFacility())}
                  placeholder="Add custom facility (e.g. Biometric)"
                  className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-primary"
                />
                <button type="button" onClick={addCustomFacility} className="px-3 py-2 rounded-xl bg-secondary text-primary text-xs font-semibold">
                  Add
                </button>
              </div>
            </div>

            {/* 4. Photos */}
            <div className="pt-4 border-t border-gray-100">
              <h3 className="text-sm font-bold text-navy mb-3 flex items-center gap-2">
                <Upload className="w-4 h-4 text-primary" /> 4. Property Photos (Optional)
              </h3>
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-primary text-primary text-xs font-semibold cursor-pointer hover:bg-secondary transition-colors">
                  <Upload className="w-4 h-4" />
                  {uploadingPhoto ? 'Uploading…' : 'Upload Photo'}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhotoUpload} disabled={uploadingPhoto} />
                </label>
                <div className="flex gap-2 flex-1 min-w-[220px] max-w-md">
                  <input
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste image URL..."
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-primary"
                  />
                  <button type="button" onClick={addImageUrl} className="px-3 py-2 rounded-xl bg-gray-100 text-navy text-xs font-semibold hover:bg-gray-200">
                    Add URL
                  </button>
                </div>
              </div>
              {form.images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.images.map((img, i) => (
                    <div key={i} className="relative w-20 h-16 rounded-xl overflow-hidden border border-gray-200">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setField('images', form.images.filter((_, idx) => idx !== i))}
                        aria-label="Remove image"
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-6 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="px-8 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-600 transition-colors disabled:opacity-60">
                {submitting ? 'Saving…' : editingId ? 'Save Changes' : 'Publish PG / Hostel'}
              </button>
            </div>
          </form>
        )}

        {/* Existing Listings */}
        <div>
          <h2 className="text-lg font-bold text-navy mb-4">Your Listed PGs &amp; Hostels</h2>
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            </div>
          ) : error ? (
            <div className="bg-red-50 text-red-600 text-sm p-4 rounded-xl">{errMsg(error)}</div>
          ) : myHostels.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-card">
              <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="font-bold text-navy text-base mb-1">No PG or Hostel registered yet</h3>
              <p className="text-sm text-gray-400 mb-4">Click "Register PG / Hostel" above to add your location, rooms, floors, rent, and facilities.</p>
              <button type="button" onClick={openCreate} className="px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-600">
                Register Your First Property
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {myHostels.map((h) => (
                <div key={h.id} className="bg-white rounded-2xl p-6 shadow-card border border-gray-100">
                  <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold bg-secondary text-primary px-2.5 py-0.5 rounded-full">{h.type || 'PG'}</span>
                        <span className="text-xs font-semibold bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full">{h.gender || 'Co-ed'}</span>
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${h.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {h.status}
                        </span>
                      </div>
                      <h3 className="text-xl font-black text-navy">{h.name}</h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        {[h.address, h.locality, h.city, h.state].filter(Boolean).join(', ')}
                        {h.nearestCollege ? ` · Near ${h.nearestCollege} (${h.distance || 'nearby'})` : ''}
                      </p>
                      {h.ownerPhone && (
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                          <Phone className="w-3 h-3" /> {h.ownerName || 'Owner'} · {h.ownerPhone}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link to={`/hostels/${h.id}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-navy hover:border-primary">
                        <Eye className="w-3.5 h-3.5" /> View Live
                      </Link>
                      <button type="button" onClick={() => openEdit(h)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-navy hover:border-primary">
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => { setEditingRoomId(null); setRoomModalHostel(h); setNewRoom(EMPTY_ROOM()); }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-secondary text-primary text-xs font-bold hover:bg-primary hover:text-white transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Room
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHostel(h.id, h.name)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 text-red-500 text-xs font-semibold hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Facilities */}
                  {h.amenities?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {h.amenities.map((a) => (
                        <span key={a} className="text-xs bg-gray-50 text-gray-600 px-2.5 py-0.5 rounded-md border border-gray-100 capitalize">
                          {a}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Rooms table */}
                  {h.rooms?.length > 0 ? (
                    <div className="overflow-x-auto border border-gray-100 rounded-xl">
                      <table className="w-full text-xs">
                        <thead className="bg-secondary/40 text-navy">
                          <tr>
                            <th className="text-left px-3 py-2 font-semibold">Room</th>
                            <th className="text-left px-3 py-2 font-semibold">Type</th>
                            <th className="text-left px-3 py-2 font-semibold">Floor</th>
                            <th className="text-left px-3 py-2 font-semibold">Rent/Mo</th>
                            <th className="text-left px-3 py-2 font-semibold">Beds (Avail/Total)</th>
                            <th className="text-left px-3 py-2 font-semibold">Bathroom</th>
                            <th className="text-right px-3 py-2 font-semibold">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {h.rooms.map((r) => (
                            <tr key={r.id}>
                              <td className="px-3 py-2 font-semibold text-navy">#{r.roomNumber}</td>
                              <td className="px-3 py-2 capitalize">{r.roomType}</td>
                              <td className="px-3 py-2 flex items-center gap-1"><Layers className="w-3 h-3 text-gray-400" /> Floor {r.floor ?? 0}</td>
                              <td className="px-3 py-2 font-bold text-primary"><span className="inline-flex items-center"><IndianRupee className="w-3 h-3" />{r.price.toLocaleString()}</span></td>
                              <td className="px-3 py-2">{r.availableBeds} / {r.totalBeds}</td>
                              <td className="px-3 py-2 capitalize">{r.bathroom || 'common'}</td>
                              <td className="px-3 py-2 text-right space-x-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRoomId(r.id);
                                    setRoomModalHostel(h);
                                    setNewRoom({
                                      roomNumber: r.roomNumber || '',
                                      roomType: r.roomType || 'double',
                                      price: String(r.price ?? ''),
                                      floor: String(r.floor ?? 0),
                                      totalBeds: String(r.totalBeds ?? 1),
                                      availableBeds: String(r.availableBeds ?? 0),
                                      bathroom: r.bathroom || 'common',
                                      facilities: r.facilities || '',
                                    });
                                  }}
                                  className="text-primary hover:underline font-medium"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRoom(h.id, r.id)}
                                  className="text-red-500 hover:underline font-medium"
                                >
                                  Remove
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No rooms added yet. Click "Add Room" to add floor &amp; rent info.</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Room Modal */}
      <Modal
        isOpen={Boolean(roomModalHostel)}
        onClose={() => { setRoomModalHostel(null); setEditingRoomId(null); }}
        title={`${editingRoomId ? 'Edit Room' : 'Add Room'} — ${roomModalHostel?.name || ''}`}
        size="sm"
      >
        <form onSubmit={handleAddRoomSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Room Number *</label>
              <input required value={newRoom.roomNumber} onChange={(e) => setNewRoom((r) => ({ ...r, roomNumber: e.target.value }))}
                placeholder="204" className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Room Type *</label>
              <select value={newRoom.roomType} onChange={(e) => setNewRoom((r) => ({ ...r, roomType: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white outline-none focus:border-primary">
                <option value="single">Single</option>
                <option value="double">Double</option>
                <option value="triple">Triple</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Floor *</label>
              <input required type="number" value={newRoom.floor} onChange={(e) => setNewRoom((r) => ({ ...r, floor: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Rent / Month (₹) *</label>
              <input required type="number" min="0" value={newRoom.price} onChange={(e) => setNewRoom((r) => ({ ...r, price: e.target.value }))}
                placeholder="8000" className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Total Beds *</label>
              <input required type="number" min="1" value={newRoom.totalBeds} onChange={(e) => setNewRoom((r) => ({ ...r, totalBeds: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Available Beds *</label>
              <input required type="number" min="0" value={newRoom.availableBeds} onChange={(e) => setNewRoom((r) => ({ ...r, availableBeds: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Bathroom</label>
            <select value={newRoom.bathroom} onChange={(e) => setNewRoom((r) => ({ ...r, bathroom: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white outline-none focus:border-primary">
              <option value="common">Common</option>
              <option value="attached">Attached</option>
            </select>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => { setRoomModalHostel(null); setEditingRoomId(null); }} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600">
              Cancel
            </button>
            <button type="submit" disabled={roomBusy} className="flex-1 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-600 disabled:opacity-60">
              {roomBusy ? 'Saving…' : editingRoomId ? 'Save Room' : 'Add Room'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
