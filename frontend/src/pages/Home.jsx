import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Star, Shield, MapPin, Users, Building2,
  Heart, ArrowRight, CheckCircle2, ChevronRight, Quote, Zap,
  BookOpen, Search, Medal, TrendingUp, Copy, Check
} from 'lucide-react';
import useAsync from '../hooks/useAsync';
import { hostelService } from '../services/api';
import { toHostel } from '../services/adapters';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

// ─── Hero Stats ───────────────────────────────────────────────────────────────
const stats = [
  { value: '10K+', label: 'Students', icon: Users },
  { value: '2K+',  label: 'Verified Hostels & PGs', icon: Shield },
  { value: '95%',  label: 'Successful Matches', icon: Heart },
];

// ─── Features ─────────────────────────────────────────────────────────────────
const features = [
  {
    icon: Heart,
    title: 'Smart Compatibility Matching',
    desc: 'Our AI-powered algorithm analyses your lifestyle, habits, and preferences to find your ideal roommate.',
    color: 'bg-pink-50 text-pink-600',
  },
  {
    icon: Shield,
    title: 'Verified Listings',
    desc: 'Every hostel and PG is manually verified for safety, amenities, and accuracy before listing.',
    color: 'bg-green-50 text-green-600',
  },
  {
    icon: Search,
    title: 'Advanced Filters',
    desc: 'Filter by budget, location, gender, food, facilities and more to find exactly what you need.',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    icon: Zap,
    title: 'Instant Connect',
    desc: 'Send match requests and chat directly with potential roommates — no middlemen needed.',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    icon: BookOpen,
    title: 'Student-First Design',
    desc: 'Built specifically for college students. Understand student needs, preferences and budgets.',
    color: 'bg-purple-50 text-purple-600',
  },
  {
    icon: MapPin,
    title: 'Campus-Proximity Search',
    desc: 'Find hostels and roommates close to your college campus, cutting commute time.',
    color: 'bg-orange-50 text-orange-600',
  },
];

// ─── How It Works ─────────────────────────────────────────────────────────────
const steps = [
  { step: '01', title: 'Create Your Profile', desc: 'Set up your profile with your college, preferences, budget and lifestyle to get personalised matches.' },
  { step: '02', title: 'Discover & Match',    desc: 'Browse compatible roommates and verified hostels. Send match requests to those who interest you.' },
  { step: '03', title: 'Connect & Chat',      desc: 'Chat with your matches, plan visits and finalise your perfect living arrangement.' },
  { step: '04', title: 'Move In & Belong',    desc: 'Move into your ideal student home and join a community of like-minded students.' },
];

// ─── Testimonials ─────────────────────────────────────────────────────────────
const testimonials = [
  {
    name: 'Ananya Verma',
    college: 'Delhi University, 2nd Year',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face',
    text: 'RoomWe found me a roommate with 94% compatibility in just 2 days! We literally have the same sleep schedule, food preferences and study habits. It\'s like magic.',
    rating: 5,
  },
  {
    name: 'Sahil Batra',
    college: 'IIT Delhi, 3rd Year',
    photo: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&h=100&fit=crop&crop=face',
    text: 'Finding a PG near IIT was a nightmare until I found RoomWe. The verified listings saved me from so many sketchy places. Moved into Scholars Den within a week!',
    rating: 5,
  },
  {
    name: 'Divya Sharma',
    college: 'Miranda House, 1st Year',
    photo: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=100&h=100&fit=crop&crop=face',
    text: 'As a first-year student new to Delhi, RoomWe was a lifesaver. The filters helped me find a girls-only PG within my budget with meals included. Highly recommend!',
    rating: 5,
  },
];

// ─── Hostel Preview Card ───────────────────────────────────────────────────────
function HostelPreview({ hostel }) {
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-hover transition-all duration-300 hover:-translate-y-1 border border-gray-100">
      <div className="relative h-44 overflow-hidden">
        <img src={hostel.images[0]} alt={hostel.name} className="w-full h-full object-cover" />
        <div className="absolute top-3 left-3 flex gap-2">
          <span className="text-xs font-semibold bg-white text-navy px-2 py-1 rounded-full shadow-sm">{hostel.type}</span>
          {hostel.verified && <span className="text-xs font-semibold bg-green-500 text-white px-2 py-1 rounded-full">✓ Verified</span>}
        </div>
        <div className="absolute top-3 right-3 bg-white rounded-full px-2 py-1 flex items-center gap-1 shadow-sm">
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <span className="text-xs font-bold text-navy">{hostel.rating}</span>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-navy mb-1 truncate">{hostel.name}</h3>
        <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
          <MapPin className="w-3 h-3" />
          <span className="truncate">{hostel.location}</span>
          <span className="mx-1">·</span>
          <span>{hostel.distance}</span>
        </div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-lg font-bold text-primary">₹{hostel.minRent.toLocaleString()}</span>
            <span className="text-xs text-gray-400">/month</span>
          </div>
          <span className="text-xs text-green-600 font-medium">{hostel.availableRooms} rooms left</span>
        </div>
        <div className="flex gap-1 flex-wrap mb-3">
          {hostel.facilities.slice(0, 4).map(f => (
            <span key={f} className="text-xs bg-gray-50 text-gray-600 px-2 py-0.5 rounded-md border border-gray-100">{f}</span>
          ))}
        </div>
        <Link to={`/hostels/${hostel.id}`}
          className="block text-center text-sm font-semibold text-white bg-primary rounded-xl py-2.5 hover:bg-primary-600 transition-colors">
          View Details
        </Link>
      </div>
    </div>
  );
}

// ─── Main Home Page ────────────────────────────────────────────────────────────
export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [location.hash]);
  // Hostels come from the backend; the landing page degrades gracefully if it is offline.
  const { data: hostelList } = useAsync(
    async () => (await hostelService.list({ limit: 20 })).data.map(toHostel), []
  );
  const allHostels = hostelList || [];
  const featuredHostels = (allHostels.filter(h => h.featured).length ? allHostels.filter(h => h.featured) : allHostels).slice(0, 3);

  const copyInviteLink = async () => {
    const url = `${window.location.origin}/register`;
    try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* ── Hero Section ─────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center overflow-hidden pt-16">
        {/* background gradient */}
        <div className="absolute inset-0 bg-gradient-hero" />
        <div className="absolute inset-0 opacity-20"
          style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, #7C5BF0 0%, transparent 60%), radial-gradient(circle at 80% 20%, #A78BFA 0%, transparent 50%)' }} />

        {/* floating shapes */}
        <div className="absolute top-24 right-16 w-72 h-72 bg-white/5 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-24 left-16 w-56 h-56 bg-purple-300/10 rounded-full blur-2xl animate-pulse-slow" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid lg:grid-cols-2 gap-12 items-center">
          {/* Left content */}
          <div className="text-white animate-fade-in">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2 text-sm font-medium mb-6">
              <Medal className="w-4 h-4 text-amber-400" />
              <span>#1 Student Roommate Platform in India</span>
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-tight mb-6">
              Match.<br />
              <span className="text-amber-400">Move In.</span><br />
              Belong.
            </h1>
            <p className="text-xl text-white/80 mb-8 leading-relaxed max-w-lg">
              Find your perfect roommate and ideal student accommodation near your college.
              Safe. Smart. Student-Friendly.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 mb-10">
              <button onClick={() => navigate('/register')}
                className="inline-flex items-center justify-center gap-2 bg-white text-primary font-bold px-8 py-4 rounded-xl text-lg hover:bg-gray-50 transition-all duration-200 shadow-xl hover:shadow-2xl hover:-translate-y-0.5">
                Find Your Roommate
                <ArrowRight className="w-5 h-5" />
              </button>
              <button onClick={() => navigate('/hostels')}
                className="inline-flex items-center justify-center gap-2 border-2 border-white/50 text-white font-bold px-8 py-4 rounded-xl text-lg hover:bg-white/10 transition-all duration-200">
                Explore Hostels
                <Building2 className="w-5 h-5" />
              </button>
            </div>
            {/* Stats */}
            <div className="flex gap-8">
              {stats.map((s) => (
                <div key={s.label}>
                  <div className="text-3xl font-black text-white">{s.value}</div>
                  <div className="text-sm text-white/60">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Hero visual */}
          <div className="hidden lg:block relative animate-slide-up">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=700&h=600&fit=crop"
                alt="Students finding roommates together"
                className="w-full h-[520px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/30 to-transparent" />
            </div>
            {/* Floating cards */}
            <div className="absolute -bottom-4 -left-8 glassmorphism rounded-2xl p-4 shadow-xl animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-navy">New Match Found!</p>
                  <p className="text-xs text-gray-500">92% compatibility</p>
                </div>
              </div>
            </div>
            <div className="absolute -top-4 -right-4 glassmorphism rounded-2xl p-4 shadow-xl">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-xs font-semibold text-navy">Verified PG</p>
                  <p className="text-xs text-gray-500">₹8,000/month</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 60L1440 60L1440 30C1200 60 960 0 720 30C480 60 240 0 0 30L0 60Z" fill="#FAF9FF"/>
          </svg>
        </div>
      </section>

      {/* ── Features Section ─────────────────────────────────── */}
      <section id="features" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-16">
        <div className="text-center mb-16">
          <span className="text-primary font-semibold text-sm uppercase tracking-wider">Why RoomWe</span>
          <h2 className="text-4xl font-bold text-navy mt-2 mb-4">Everything You Need to Find Your Perfect Home</h2>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto">From smart matching to verified listings, RoomWe has all the tools to make student living effortless.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="bg-white rounded-2xl p-6 shadow-card hover:shadow-hover transition-all duration-300 hover:-translate-y-1 border border-gray-50">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${f.color}`}>
                <f.icon className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-navy text-lg mb-2">{f.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────── */}
      <section id="how-it-works" className="py-24 bg-gradient-soft scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">Simple Process</span>
            <h2 className="text-4xl font-bold text-navy mt-2 mb-4">How RoomWe Works</h2>
            <p className="text-gray-500 text-lg">Four easy steps to find your perfect student accommodation.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <div key={s.step} className="relative text-center animate-fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <span className="text-2xl font-black text-white">{s.step}</span>
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-[calc(50%+40px)] right-0 h-0.5 bg-primary/20" />
                )}
                <h3 className="font-semibold text-navy text-lg mb-2">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured Hostels ─────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex items-end justify-between mb-12">
          <div>
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">Top Picks</span>
            <h2 className="text-4xl font-bold text-navy mt-2">Featured Hostels & PGs</h2>
          </div>
          <Link to="/hostels" className="hidden sm:flex items-center gap-1 text-primary font-medium hover:gap-2 transition-all">
            View All <ChevronRight className="w-5 h-5" />
          </Link>
        </div>
        {featuredHostels.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-10">Hostel listings will appear here.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredHostels.map(h => <HostelPreview key={h.id} hostel={h} />)}
          </div>
        )}
        <div className="text-center mt-8 sm:hidden">
          <Link to="/hostels" className="inline-flex items-center gap-2 text-primary font-medium border border-primary px-6 py-3 rounded-xl hover:bg-secondary">
            View All Hostels <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ── Invite Friends & Landlord Portal ─────────────────── */}
      <section className="py-24 bg-gradient-soft">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8">
          <div className="bg-white rounded-3xl p-8 shadow-card border border-gray-100 flex flex-col justify-between">
            <div>
              <span className="text-primary font-semibold text-xs uppercase tracking-wider">Real Student Matching</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-navy mt-2 mb-3">Invite Friends &amp; Check Compatibility</h2>
              <p className="text-gray-500 text-sm leading-relaxed mb-6">
                No fake profiles — only real students who register and submit their room preferences appear in Find Roommates. Share the link with your friends, fill in your preferences, check if you match, send a request, and start chatting once accepted.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 bg-primary text-white font-semibold px-5 py-3 rounded-xl text-sm hover:bg-primary-600 transition-colors">
                Register as Student <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={copyInviteLink}
                className="inline-flex items-center gap-2 border border-primary text-primary font-semibold px-5 py-3 rounded-xl text-sm hover:bg-secondary transition-colors"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Link Copied!' : 'Copy Invite Link'}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-card border border-gray-100 flex flex-col justify-between">
            <div>
              <span className="text-primary font-semibold text-xs uppercase tracking-wider">For Landlords &amp; PG Owners</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-navy mt-2 mb-3">List Your PG or Hostel</h2>
              <p className="text-gray-500 text-sm leading-relaxed mb-6">
                Own a hostel or PG? Register as a Landlord / PG Owner and list your full property details — exact location, total rooms, floor numbers, monthly rent per room type, available beds, and all facilities (WiFi, AC, Meals, Security, Laundry, and more).
              </p>
            </div>
            <div>
              <Link to="/register" className="inline-flex items-center gap-2 bg-navy text-white font-semibold px-6 py-3 rounded-xl text-sm hover:bg-navy/90 transition-colors">
                <Building2 className="w-4 h-4" /> Register Your PG / Hostel
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust Section ────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="bg-gradient-brand rounded-3xl p-12 text-white text-center">
          <Shield className="w-16 h-16 mx-auto mb-6 opacity-80" />
          <h2 className="text-4xl font-bold mb-4">Your Safety is Our Priority</h2>
          <p className="text-white/80 text-lg max-w-2xl mx-auto mb-8">
            Every hostel is physically verified. Every profile is college email-verified.
            We ensure a secure and trustworthy experience for every student.
          </p>
          <div className="grid sm:grid-cols-3 gap-6 mt-8">
            {[
              { icon: Shield, title: 'Verified Listings', desc: 'All hostels physically inspected' },
              { icon: CheckCircle2, title: 'College Verified', desc: 'Users verified via college email' },
              { icon: TrendingUp, title: '95% Match Rate', desc: 'High-quality compatible matches' },
            ].map(t => (
              <div key={t.title} className="bg-white/10 backdrop-blur-sm rounded-2xl p-6">
                <t.icon className="w-8 h-8 mb-3 mx-auto" />
                <h3 className="font-semibold text-lg mb-1">{t.title}</h3>
                <p className="text-white/70 text-sm">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ─────────────────────────────────────── */}
      <section className="py-24 bg-gradient-soft">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-primary font-semibold text-sm uppercase tracking-wider">Student Stories</span>
            <h2 className="text-4xl font-bold text-navy mt-2">Loved by Students Across India</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.name} className="bg-white rounded-2xl p-6 shadow-card hover:shadow-hover transition-all duration-300 border border-gray-50">
                <Quote className="w-8 h-8 text-secondary mb-4" />
                <p className="text-gray-600 text-sm leading-relaxed mb-6">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <img src={t.photo} alt={t.name} className="w-12 h-12 rounded-full object-cover" />
                  <div>
                    <p className="font-semibold text-navy text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.college}</p>
                  </div>
                  <div className="ml-auto flex">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Section ──────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center">
          <h2 className="text-5xl font-black text-navy mb-4">Ready to Find Your<br /><span className="text-gradient">Perfect Match?</span></h2>
          <p className="text-gray-500 text-lg mb-8">Join 10,000+ students already using RoomWe to find their ideal home.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => navigate('/register')}
              className="inline-flex items-center justify-center gap-2 bg-primary text-white font-bold px-10 py-4 rounded-xl text-lg hover:bg-primary-600 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5">
              Get Started Free <ArrowRight className="w-5 h-5" />
            </button>
            <button onClick={() => navigate('/hostels')}
              className="inline-flex items-center justify-center gap-2 border-2 border-primary text-primary font-bold px-10 py-4 rounded-xl text-lg hover:bg-secondary transition-all">
              Browse Hostels <Building2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
