import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Bell, Menu } from 'lucide-react';
import clsx from 'clsx';
import Sidebar from './Sidebar';
import Avatar from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';
import { notificationService, chatService } from '../../services/api';
import { getSocket } from '../../services/socket';

function useUnreadNotifications() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await notificationService.list();
        if (alive) setCount((res.data || []).filter((n) => !n.isRead).length);
      } catch { /* badge is non-critical */ }
    };
    load();
    const t = setInterval(load, 30000);
    window.addEventListener('roomwe:notifications-changed', load);
    return () => { alive = false; clearInterval(t); window.removeEventListener('roomwe:notifications-changed', load); };
  }, []);
  return count;
}

function useUnreadMessages(enabled) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) { setCount(0); return undefined; }
    let alive = true;
    const load = async () => {
      try {
        const res = await chatService.conversations();
        if (alive) {
          const total = (res.data || []).reduce((sum, c) => sum + (c.unreadCount || 0), 0);
          setCount(total);
        }
      } catch { /* badge is non-critical */ }
    };
    load();
    const t = setInterval(load, 30000);
    window.addEventListener('roomwe:messages-changed', load);
    const socket = getSocket();
    const onNewMsg = () => load();
    socket?.on('new_message', onNewMsg);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener('roomwe:messages-changed', load);
      socket?.off('new_message', onNewMsg);
    };
  }, [enabled]);
  return count;
}

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const UNREAD_NOTIFICATIONS = useUnreadNotifications();
  const UNREAD_MESSAGES = useUnreadMessages(user?.role === 'STUDENT');
  const currentUser = { name: profile?.name || (user?.role === 'HOSTEL_OWNER' ? 'Landlord' : 'Student'), photo: profile?.photo || null };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    const target = location.pathname === '/roommates' ? '/roommates' : '/hostels';
    navigate(q ? `${target}?q=${encodeURIComponent(q)}` : target);
  };

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar
        unreadMessages={UNREAD_MESSAGES}
        unreadNotifications={UNREAD_NOTIFICATIONS}
        currentUser={currentUser}
        mobileOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
      />

      <div
        className={clsx(
          'flex-1 flex flex-col min-h-screen',
          'md:ml-[240px]',
          'pb-16 md:pb-0'
        )}
      >
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-gray-100 flex items-center px-4 sm:px-6 gap-3">
          <button
            type="button"
            className="md:hidden p-2 -ml-1 rounded-lg text-gray-500 hover:bg-secondary hover:text-primary transition-colors"
            aria-label="Open navigation"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>

          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative">
            <button
              type="submit"
              aria-label="Search"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
            >
              <Search className="w-4 h-4" strokeWidth={2} />
            </button>
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search roommates, hostels…"
              className={clsx(
                'w-full pl-9 pr-4 py-2 rounded-xl text-sm',
                'bg-gray-50 border border-gray-200',
                'text-navy placeholder-gray-400',
                'focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary',
                'transition-all duration-200'
              )}
            />
          </form>

          <div className="flex-1" />

          <Link
            to="/notifications"
            className="relative p-2 rounded-xl text-gray-500 hover:bg-secondary hover:text-primary transition-colors"
            aria-label={`Notifications${UNREAD_NOTIFICATIONS > 0 ? `, ${UNREAD_NOTIFICATIONS} unread` : ''}`}
          >
            <Bell className="w-5 h-5" strokeWidth={1.8} />
            {UNREAD_NOTIFICATIONS > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center">
                {UNREAD_NOTIFICATIONS > 9 ? '9+' : UNREAD_NOTIFICATIONS}
              </span>
            )}
          </Link>

          <Link
            to={user?.role === 'HOSTEL_OWNER' ? '/owner' : '/profile'}
            className="shrink-0 rounded-full focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={user?.role === 'HOSTEL_OWNER' ? 'Owner Portal' : 'View profile'}
          >
            <Avatar
              src={currentUser.photo}
              name={currentUser.name}
              size="sm"
              className="ring-2 ring-white hover:ring-primary transition-all duration-200"
            />
          </Link>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
