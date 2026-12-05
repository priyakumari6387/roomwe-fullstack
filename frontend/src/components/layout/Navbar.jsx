import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, House, LayoutDashboard } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features', hash: 'features' },
  { label: 'How It Works', to: '/#how-it-works', hash: 'how-it-works' },
  { label: 'Hostels', to: '/hostels' },
  { label: 'About', to: '/about' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';
  const dashboardPath = user?.role === 'HOSTEL_OWNER' ? '/owner' : '/dashboard';

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setMenuOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleLinkClick = (e, item) => {
    setMenuOpen(false);
    if (item.hash) {
      e.preventDefault();
      if (location.pathname === '/') {
        const el = document.getElementById(item.hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate(`/#${item.hash}`);
      }
    }
  };

  const solidHeader = scrolled || menuOpen || !isHome;

  return (
    <header
      className={clsx(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        solidHeader ? 'bg-white shadow-md' : 'bg-transparent'
      )}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="RoomWe home">
          <span className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm">
            <House className="w-5 h-5 text-white" strokeWidth={2.5} />
          </span>
          <span className={clsx('text-xl font-bold tracking-tight', solidHeader ? 'text-navy' : 'text-white')}>
            Room<span className={solidHeader ? 'text-primary' : 'text-amber-300'}>We</span>
          </span>
        </Link>

        {/* Desktop center links */}
        <ul className="hidden md:flex items-center gap-1" role="list">
          {NAV_LINKS.map((item) => (
            <li key={item.label}>
              <Link
                to={item.to}
                onClick={(e) => handleLinkClick(e, item)}
                className={clsx(
                  'px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-150',
                  solidHeader
                    ? 'text-navy/80 hover:text-primary hover:bg-secondary'
                    : 'text-white/90 hover:text-white hover:bg-white/15'
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop CTA buttons */}
        <div className="hidden md:flex items-center gap-2">
          {isAuthenticated ? (
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-2 h-9 px-4 text-xs font-semibold text-white bg-primary rounded-xl hover:bg-primary-600 transition-colors shadow-sm"
            >
              <LayoutDashboard className="w-4 h-4" />
              {user?.role === 'HOSTEL_OWNER' ? 'Owner Portal' : 'Dashboard'}
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className={clsx(
                  'inline-flex items-center justify-center h-9 px-3.5 text-xs font-semibold rounded-xl transition-colors',
                  solidHeader ? 'text-primary hover:bg-secondary' : 'text-white hover:bg-white/15'
                )}
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center h-9 px-4 text-xs font-semibold text-white bg-primary rounded-xl hover:bg-primary-600 transition-colors shadow-sm"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className={clsx(
            'md:hidden p-2 rounded-lg transition-colors',
            solidHeader ? 'text-navy hover:bg-secondary' : 'text-white hover:bg-white/15'
          )}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {/* Mobile slide-down menu */}
      <div
        className={clsx(
          'md:hidden overflow-hidden transition-all duration-300 ease-in-out bg-white border-t border-gray-100',
          menuOpen ? 'max-h-[420px] opacity-100' : 'max-h-0 opacity-0'
        )}
        aria-hidden={!menuOpen}
      >
        <div className="px-4 py-4 flex flex-col gap-1">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={(e) => handleLinkClick(e, item)}
              className="px-4 py-3 text-sm font-medium text-navy hover:text-primary hover:bg-secondary rounded-xl transition-colors"
            >
              {item.label}
            </Link>
          ))}

          <div className="flex flex-col gap-2 pt-3 border-t border-gray-100 mt-2">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                className="flex items-center justify-center gap-2 h-10 px-4 text-sm font-semibold text-white bg-primary rounded-xl hover:bg-primary-600 transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                <LayoutDashboard className="w-4 h-4" />
                {user?.role === 'HOSTEL_OWNER' ? 'Go to Owner Portal' : 'Go to Dashboard'}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="flex items-center justify-center h-10 px-4 text-sm font-semibold text-primary rounded-xl border border-primary hover:bg-secondary transition-colors"
                  onClick={() => setMenuOpen(false)}
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="flex items-center justify-center h-10 px-4 text-sm font-semibold text-white bg-primary rounded-xl hover:bg-primary-600 transition-colors"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
