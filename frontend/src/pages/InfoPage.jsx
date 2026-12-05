import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, Users, Building2, Mail, HelpCircle, FileText } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

const PAGES = {
  about: {
    badge: 'Company',
    title: 'About RoomWe',
    subtitle: 'Helping college students across India find compatible roommates and safe, verified PGs.',
    icon: Users,
    sections: [
      {
        heading: 'Our Mission',
        body: 'Moving to a new city for college is exciting, but finding the right roommate and trustworthy accommodation can be stressful. RoomWe combines lifestyle-based compatibility scoring with verified hostel listings so students feel at home from day one.',
      },
      {
        heading: 'How Compatibility Works',
        body: 'We match students across sleep schedule, cleanliness, food preferences, study habits, budget overlap, and shared hobbies — giving every potential match a transparent compatibility breakdown.',
      },
    ],
  },
  careers: {
    badge: 'Company',
    title: 'Careers at RoomWe',
    subtitle: 'Join us in building better student housing experiences across India.',
    icon: Building2,
    sections: [
      {
        heading: 'Open Roles',
        body: 'We are looking for campus ambassadors, full-stack engineers, and city operations leads across Delhi NCR, Bengaluru, Pune, and Mumbai.',
      },
    ],
  },
  blog: {
    badge: 'Company',
    title: 'RoomWe Student Blog',
    subtitle: 'Guides on hostel life, roommate etiquette, budgeting, and settling into campus.',
    icon: FileText,
    sections: [
      {
        heading: 'Popular Guides',
        body: '• How to split shared room expenses fairly\n• 10 questions to ask before picking a roommate\n• North Campus vs South Campus PG checklist',
      },
    ],
  },
  press: {
    badge: 'Company',
    title: 'Press & Media',
    subtitle: 'Brand resources and media inquiries for RoomWe Technologies.',
    icon: FileText,
    sections: [
      {
        heading: 'Media Contact',
        body: 'For press kits, founder interviews, and university partnership announcements, reach out to press@roomwe.com.',
      },
    ],
  },
  help: {
    badge: 'Support',
    title: 'Help Center',
    subtitle: 'Quick answers to common questions about profiles, matching, and hostel visits.',
    icon: HelpCircle,
    sections: [
      {
        heading: 'Getting Started',
        body: 'Sign up as a student, fill out your Profile and Room Preferences (budget, room type, sleep & food habits), and visit Find Roommates to see your top compatibility matches.',
      },
      {
        heading: 'Messaging Matches',
        body: 'Once a roommate match request is accepted in My Matches, click "Start Chat" to open a real-time conversation.',
      },
    ],
  },
  safety: {
    badge: 'Support',
    title: 'Student Safety',
    subtitle: 'How RoomWe protects your privacy and verifies student listings.',
    icon: Shield,
    sections: [
      {
        heading: 'Privacy First',
        body: 'Your email and personal contact details are never exposed to unmatched users. Contact details only unlock after a mutual match.',
      },
      {
        heading: 'Verified Listings',
        body: 'Verified PGs and hostels undergo physical inspection, safety checks (CCTV, warden availability, entry rules), and transparent pricing review.',
      },
    ],
  },
  contact: {
    badge: 'Support',
    title: 'Contact Us',
    subtitle: 'Questions or feedback? Our student support team is here to help.',
    icon: Mail,
    sections: [
      {
        heading: 'Reach Out',
        body: 'Email: support@roomwe.com\nStudent Helpline: Mon–Sat, 9 AM – 7 PM IST\nHeadquarters: North Campus, New Delhi',
      },
    ],
  },
  privacy: {
    badge: 'Legal',
    title: 'Privacy Policy',
    subtitle: 'How RoomWe collects, stores, and protects your account information.',
    icon: Shield,
    sections: [
      {
        heading: 'Data Usage',
        body: 'Your profile details, room preferences, and messages are used strictly to power roommate compatibility matching, hostel discovery, and in-app chat.',
      },
    ],
  },
  terms: {
    badge: 'Legal',
    title: 'Terms of Service',
    subtitle: 'Guidelines for respectful and safe participation in the RoomWe community.',
    icon: FileText,
    sections: [
      {
        heading: 'Community Standards',
        body: 'Students and hostel owners agree to provide accurate profile and listing details, communicate respectfully, and never misuse personal data shared via mutual matches.',
      },
    ],
  },
  cookies: {
    badge: 'Legal',
    title: 'Cookie Policy',
    subtitle: 'Details on local storage and session tokens used by RoomWe.',
    icon: FileText,
    sections: [
      {
        heading: 'Authentication & Preferences',
        body: 'RoomWe uses browser local storage for your login session token and saved hostel bookmarks so your experience stays seamless.',
      },
    ],
  },
};

export default function InfoPage({ pageKey = 'about' }) {
  const info = PAGES[pageKey] || PAGES.about;
  const Icon = info.icon;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-card border border-gray-100">
          <div className="inline-flex items-center gap-2 bg-secondary text-primary text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
            <Icon className="w-3.5 h-3.5" />
            {info.badge}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-navy mb-3">{info.title}</h1>
          <p className="text-gray-500 text-base mb-8">{info.subtitle}</p>

          <div className="space-y-6">
            {info.sections.map((s) => (
              <section key={s.heading} className="pt-6 border-t border-gray-100">
                <h2 className="text-lg font-bold text-navy mb-2">{s.heading}</h2>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{s.body}</p>
              </section>
            ))}
          </div>

          <div className="mt-10 pt-6 border-t border-gray-100 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-600 transition-colors"
            >
              Get Started
            </Link>
            <Link
              to="/hostels"
              className="px-6 py-3 rounded-xl border border-primary text-primary text-sm font-semibold hover:bg-secondary transition-colors"
            >
              Browse Hostels
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
