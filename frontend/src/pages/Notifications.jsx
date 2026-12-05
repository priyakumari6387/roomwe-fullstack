import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Building2, Bell, Check, CheckCheck } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import useAsync from '../hooks/useAsync';
import { notificationService, errMsg } from '../services/api';
import { toNotification } from '../services/adapters';

const typeIcons = {
  match_request: { Icon: Heart,          bg: 'bg-pink-100',   ic: 'text-pink-600'  },
  match_accepted:{ Icon: Check,          bg: 'bg-green-100',  ic: 'text-green-600' },
  match_rejected:{ Icon: Heart,          bg: 'bg-gray-100',   ic: 'text-gray-400'  },
  message:       { Icon: MessageCircle,  bg: 'bg-blue-100',   ic: 'text-blue-600'  },
  hostel:        { Icon: Building2,      bg: 'bg-purple-100', ic: 'text-purple-600'},
  system:        { Icon: Bell,           bg: 'bg-amber-100',  ic: 'text-amber-600' },
};

const TABS = [
  { id:'all',     label:'All'      },
  { id:'matches', label:'Matches'  },
  { id:'messages',label:'Messages' },
  { id:'system',  label:'System'   },
];

function matchesTab(type, tab) {
  if (tab === 'all') return true;
  if (tab === 'matches') return ['match_request','match_accepted','match_rejected'].includes(type);
  if (tab === 'messages') return type === 'message';
  if (tab === 'system') return ['system','hostel'].includes(type);
  return true;
}

export default function Notifications() {
  const navigate = useNavigate();
  const { data, loading, error, reload, setData } = useAsync(
    async () => (await notificationService.list()).data.map(toNotification), []
  );
  const notes = data || [];
  const [tab, setTab] = useState('all');

  const filtered = notes.filter(n => matchesTab(n.type, tab));
  const unreadCount = notes.filter(n => !n.read).length;
  const ping = () => window.dispatchEvent(new Event('roomwe:notifications-changed'));

  const open = async (n) => {
    if (!n.read) {
      setData(prev => (prev || []).map(x => x.id === n.id ? { ...x, read: true } : x));
      try { await notificationService.readOne(n.id); ping(); } catch { reload(); }
    }
    if (n.type === 'message') navigate(n.conversationId ? `/chat?c=${n.conversationId}` : '/chat');
    else if (n.type.startsWith('match')) navigate('/matches');
  };
  const markAllRead = async () => {
    setData(prev => (prev || []).map(n => ({ ...n, read: true })));
    try { await notificationService.readAll(); ping(); } catch { reload(); }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-navy mb-1 flex items-center gap-2">
              Notifications
              {unreadCount > 0 && <span className="text-sm font-bold bg-primary text-white rounded-full px-2.5 py-0.5">{unreadCount}</span>}
            </h1>
            <p className="text-gray-500 text-sm">Stay updated on your matches and messages</p>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead}
              className="flex items-center gap-2 text-sm text-primary font-medium border border-primary px-4 py-2 rounded-xl hover:bg-secondary transition-colors">
              <CheckCheck className="w-4 h-4" /> Mark all read
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto hide-scrollbar">
          {TABS.map(t => {
            const cnt = t.id==='all' ? notes.filter(n=>!n.read).length : notes.filter(n=>!n.read && matchesTab(n.type,t.id)).length;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${tab===t.id ? 'bg-primary text-white' : 'bg-white text-gray-500 border border-gray-200 hover:border-primary hover:text-primary'}`}>
                {t.label}
                {cnt>0 && <span className={`text-xs rounded-full w-5 h-5 flex items-center justify-center ${tab===t.id ? 'bg-white/20':'bg-gray-100'}`}>{cnt}</span>}
              </button>
            );
          })}
        </div>

        {/* List */}
        {loading && notes.length === 0 ? (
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
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCheck className="w-10 h-10 text-green-500" />
            </div>
            <h3 className="font-semibold text-navy text-lg mb-2">All caught up!</h3>
            <p className="text-gray-400 text-sm">No notifications in this category.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(n => {
              const { Icon, bg, ic } = typeIcons[n.type] || typeIcons.system;
              return (
                <div key={n.id} onClick={() => open(n)}
                  className={`flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition-all hover:shadow-card ${
                    n.read ? 'bg-white border-gray-100' : 'bg-secondary/30 border-primary/10'}`}>
                  {/* Avatar or type icon */}
                  {n.avatar
                    ? <div className="relative shrink-0">
                        <img src={n.avatar} alt="" className="w-11 h-11 rounded-full object-cover" />
                        <div className={`absolute -bottom-1 -right-1 w-6 h-6 ${bg} rounded-full flex items-center justify-center`}>
                          <Icon className={`w-3 h-3 ${ic}`} />
                        </div>
                      </div>
                    : <div className={`w-11 h-11 ${bg} rounded-full flex items-center justify-center shrink-0`}>
                        <Icon className={`w-5 h-5 ${ic}`} />
                      </div>
                  }
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-semibold ${n.read ? 'text-navy' : 'text-navy'}`}>{n.title}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-gray-400">{n.time}</span>
                        {!n.read && <div className="w-2 h-2 bg-primary rounded-full" />}
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{n.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
