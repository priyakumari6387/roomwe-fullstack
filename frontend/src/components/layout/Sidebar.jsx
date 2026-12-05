import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  Heart,
  MessageCircle,
  Bell,
  User,
  Settings,
  LogOut,
  House,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import Avatar from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';

const STUDENT_NAV_ITEMS = [
  { label: 'Dashboard',       to: '/dashboard',     icon: LayoutDashboard },
  { label: 'Find Roommates',  to: '/roommates',     icon: Users },
  { label: 'Hostels & PGs',   to: '/hostels',       icon: Building2 },
  { label: 'My Matches',      to: '/matches',       icon: Heart },
  { label: 'Chat',            to: '/chat',          icon: MessageCircle, badgeKey: 'messages' },
  { label: 'Notifications',   to: '/notifications', icon: Bell,          badgeKey: 'notifications' },
  { label: 'Profile',         to: '/profile',       icon: User },
  { label: 'Settings',        to: '/settings',      icon: Settings },
];

const OWNER_NAV_ITEMS = [
  { label: 'Owner Portal',    to: '/owner',         icon: Building2 },
  { label: 'All Hostels',     to: '/hostels',       icon: LayoutDashboard },
  { label: 'Notifications',   to: '/notifications', icon: Bell,          badgeKey: 'notifications' },
  { label: 'Settings',        to: '/settings',      icon: Settings },
];

function Badge({ count }) {
  if (!count || count < 1) return null;
  return (
    <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
      {count > 99 ? '99+' : count}
    </span>
  );
}

function navLinkClass({ isActive }) {
  return clsx(
    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 relative group',
    isActive
      ? 'bg-secondary text-primary font-semibold'
      : 'text-gray-500 hover:bg-gray-50 hover:text-navy'
  );
}

function ActiveAccent({ isActive }) {
  if (!isActive) return null;
  return (
    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-primary -ml-3" />
  );
}

export default function Sidebar({
  unreadMessages = 0,
  unreadNotifications = 0,
  currentUser = { name: 'User', photo: null },
  mobileOpen = false,
  onCloseMobile,
}) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isOwner = user?.role === 'HOSTEL_OWNER';
  const NAV_ITEMS = isOwner ? OWNER_NAV_ITEMS : STUDENT_NAV_ITEMS;
  const homePath = isOwner ? '/owner' : '/dashboard';

  const badges = {
    messages: unreadMessages,
    notifications: unreadNotifications,
  };

  const handleLogout = async () => {
    onCloseMobile?.();
    await logout();
    navigate('/login', { replace: true });
  };

  const renderSidebarInner = (isMobile = false) => (
    <>
      {/* Logo */}
      <div className="px-4 h-16 flex items-center justify-between shrink-0 border-b border-gray-100">
        <Link to={homePath} onClick={isMobile ? onCloseMobile : undefined} className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-sm">
            <House className="w-4 h-4 text-white" strokeWidth={2.5} />
          </span>
          <span className="text-lg font-bold text-navy tracking-tight">
            Room<span className="text-primary">We</span>
          </span>
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="p-1.5 rounded-lg text-gray-400 hover:text-navy hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map(({ label, to, icon: Icon, badgeKey }) => (
          <NavLink
            key={to}
            to={to}
            className={navLinkClass}
            end={to === '/dashboard' || to === '/owner'}
            onClick={isMobile ? onCloseMobile : undefined}
          >
            {({ isActive }) => (
              <>
                <ActiveAccent isActive={isActive} />
                <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.5 : 1.8} />
                <span className="truncate">{label}</span>
                {badgeKey && <Badge count={badges[badgeKey]} />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="shrink-0 px-3 py-4 border-t border-gray-100">
        <Link
          to={isOwner ? '/owner' : '/profile'}
          onClick={isMobile ? onCloseMobile : undefined}
          className="flex items-center gap-3 px-2 py-2 mb-2 rounded-xl hover:bg-gray-50 transition-colors"
        >
          <Avatar src={currentUser.photo} name={currentUser.name} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-navy truncate">{currentUser.name}</p>
            <p className="text-xs text-gray-400 truncate">{isOwner ? 'Landlord / PG Owner' : 'Student'}</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:bg-red-50 hover:text-red-500 transition-colors duration-150"
        >
          <LogOut className="w-5 h-5 shrink-0" strokeWidth={1.8} />
          <span>Log Out</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className="hidden md:flex flex-col fixed left-0 top-0 bottom-0 w-[240px] bg-white border-r border-gray-100 z-40"
        aria-label="Main navigation"
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile slide-in drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-navy/40 backdrop-blur-sm animate-fade-in"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            className="relative flex flex-col w-[260px] max-w-[82vw] bg-white h-full shadow-2xl z-10 animate-slide-right"
            aria-label="Mobile navigation drawer"
          >
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}

      {/* Mobile bottom nav */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 flex items-center justify-around px-2 h-16 safe-area-bottom"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.slice(0, 5).map(({ label, to, icon: Icon, badgeKey }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            className={({ isActive }) =>
              clsx(
                'relative flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[48px] transition-colors duration-150',
                isActive ? 'text-primary' : 'text-gray-400'
              )
            }
            aria-label={label}
          >
            {({ isActive }) => (
              <>
                <span className="relative">
                  <Icon className="w-6 h-6" strokeWidth={isActive ? 2.5 : 1.8} />
                  {badgeKey && badges[badgeKey] > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center">
                      {badges[badgeKey] > 9 ? '9+' : badges[badgeKey]}
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-medium leading-none">{label.split(' ')[0]}</span>
              </>
            )}
          </NavLink>
        ))}

        <NavLink
          to={isOwner ? '/settings' : '/profile'}
          className={({ isActive }) =>
            clsx(
              'relative flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[48px] transition-colors duration-150',
              isActive ? 'text-primary' : 'text-gray-400'
            )
          }
          aria-label={isOwner ? 'Settings' : 'Profile'}
        >
          {({ isActive }) => (
            <>
              <Avatar
                src={currentUser.photo}
                name={currentUser.name}
                size="xs"
                className={clsx(isActive && 'ring-2 ring-primary ring-offset-1')}
              />
              <span className="text-[10px] font-medium leading-none mt-0.5">Me</span>
            </>
          )}
        </NavLink>
      </nav>
    </>
  );
}
