import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

const FOOTER_COLUMNS = [
  {
    heading: 'Platform',
    links: [
      { label: 'Find Roommates', to: '/roommates' },
      { label: 'Hostels & PGs',  to: '/hostels' },
      { label: 'My Matches',     to: '/matches' },
      { label: 'Chat',           to: '/chat' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About',    to: '/about' },
      { label: 'Careers',  to: '/careers' },
      { label: 'Blog',     to: '/blog' },
      { label: 'Press',    to: '/press' },
    ],
  },
  {
    heading: 'Support',
    links: [
      { label: 'Help Center', to: '/help' },
      { label: 'Safety',      to: '/safety' },
      { label: 'Contact',     to: '/contact' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms',          to: '/terms' },
      { label: 'Cookie Policy',  to: '/cookies' },
    ],
  },
];

const SOCIAL_LINKS = [
  {
    label: 'X (Twitter)',
    href: 'https://x.com',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
      </svg>
    ),
  },
  {
    label: 'Instagram',
    href: 'https://instagram.com',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
        <rect x="2" y="9" width="4" height="12"/>
        <circle cx="4" cy="4" r="2"/>
      </svg>
    ),
  },
  {
    label: 'Facebook',
    href: 'https://facebook.com',
    svg: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
      </svg>
    ),
  },
];

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="bg-navy text-white" aria-label="Site footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-1 flex flex-col gap-5">
            <Link to="/" className="flex items-center gap-2 w-fit" aria-label="RoomWe home">
              <span className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-md">
                <Home className="w-5 h-5 text-white" strokeWidth={2.5} />
              </span>
              <span className="text-xl font-bold tracking-tight">
                Room<span className="text-purple-mid">We</span>
              </span>
            </Link>

            <p className="text-sm text-white/60 leading-relaxed max-w-[220px]">
              India's smartest platform for finding student roommates and verified PGs.
            </p>

            <div className="flex items-center gap-3 mt-1">
              {SOCIAL_LINKS.map(({ label, href, svg }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-9 h-9 rounded-full flex items-center justify-center bg-white/10 text-white hover:bg-primary hover:scale-110 transition-all duration-200"
                >
                  {svg}
                </a>
              ))}
            </div>
          </div>

          {FOOTER_COLUMNS.map(({ heading, links }) => (
            <div key={heading} className="flex flex-col gap-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">
                {heading}
              </h3>
              <ul className="flex flex-col gap-2.5" role="list">
                {links.map(({ label, to }) => (
                  <li key={label}>
                    <Link
                      to={to}
                      className="text-sm text-white/70 hover:text-white transition-colors duration-150"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/40">
            © {CURRENT_YEAR} RoomWe Technologies Pvt. Ltd. All rights reserved.
          </p>
          <p className="text-xs text-white/40 flex items-center gap-1">
            Made with{' '}
            <span aria-label="love" role="img" className="text-red-400">
              ❤️
            </span>{' '}
            for students
          </p>
        </div>
      </div>
    </footer>
  );
}
