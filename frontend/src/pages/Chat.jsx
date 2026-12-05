import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Send, Search, Phone, Video, MoreVertical, ArrowLeft, MessageCircle } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { chatService, errMsg } from '../services/api';
import { getSocket } from '../services/socket';
import { toConversation, toMessage, fmtTime } from '../services/adapters';

export default function Chat() {
  const { user } = useAuth();
  const myId = user?.id;
  const [params] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [activeId,      setActiveId]      = useState(params.get('c') || null);
  const [input,         setInput]         = useState('');
  const [isTyping,      setIsTyping]      = useState(false);
  const [mobileView,    setMobileView]    = useState(params.get('c') ? 'chat' : 'list'); // 'list' | 'chat'
  const [search,        setSearch]        = useState('');
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [sendError,     setSendError]     = useState('');
  const [callModal,     setCallModal]     = useState(null); // null | { type: 'voice' | 'video' }
  const [menuOpen,      setMenuOpen]      = useState(false);
  const messagesEnd = useRef(null);
  const typingTimer = useRef(null);
  const activeRef = useRef(activeId);

  useEffect(() => {
    activeRef.current = activeId;
  }, [activeId]);

  const activeConv = conversations.find(c => c.id === activeId);

  const patchConv = useCallback((id, fn) => {
    setConversations(prev => prev.map(c => (c.id === id ? fn(c) : c)));
  }, []);

  // ── Load conversation list ────────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await chatService.conversations();
        if (!alive) return;
        const list = (res.data || []).map(toConversation);
        setConversations(list);
        setActiveId(cur => cur || (window.innerWidth >= 1024 ? list[0]?.id : null) || null);
      } catch (err) {
        if (alive) setError(errMsg(err));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  // ── Load messages of the active conversation (once) ───────────────────────
  useEffect(() => {
    if (!activeId || !myId) return;
    const conv = conversations.find(c => c.id === activeId);
    if (!conv || conv.loaded) return;
    let alive = true;
    (async () => {
      try {
        const res = await chatService.messages(activeId, { limit: 100 });
        if (!alive) return;
        const msgs = (res.data || []).slice().reverse().map(m => toMessage(m, myId));
        patchConv(activeId, c => ({ ...c, messages: msgs, loaded: true, unread: 0 }));
        chatService.markRead(activeId)
          .then(() => window.dispatchEvent(new Event('roomwe:messages-changed')))
          .catch(() => {});
      } catch (err) {
        if (alive) setError(errMsg(err));
      }
    })();
    return () => { alive = false; };
  }, [activeId, myId, conversations, patchConv]);

  // ── Realtime via socket.io ────────────────────────────────────────────────
  const convIds = conversations.map(c => c.id).join(',');
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !myId) return undefined;

    const joinAll = () => convIds.split(',').filter(Boolean).forEach(id => socket.emit('join_conversation', { conversationId: id }, () => {}));
    joinAll();
    socket.on('connect', joinAll);

    const onNew = (m) => {
      const msg = toMessage(m, myId);
      setConversations(prev => prev.map(c => {
        if (c.id !== m.conversationId) return c;
        if (c.messages.some(x => x.id === msg.id)) return c;
        return { ...c, messages: [...c.messages, msg], lastMessage: msg.text, lastTime: msg.time,
          unread: m.senderId !== myId && activeRef.current !== c.id ? c.unread + 1 : c.unread };
      }));
    };
    const onTypingStart = ({ conversationId, userId }) => { if (userId !== myId && conversationId === activeRef.current) setIsTyping(true); };
    const onTypingStop  = ({ conversationId }) => { if (conversationId === activeRef.current) setIsTyping(false); };

    socket.on('new_message', onNew);
    socket.on('typing_start', onTypingStart);
    socket.on('typing_stop', onTypingStop);
    return () => {
      socket.off('connect', joinAll);
      socket.off('new_message', onNew);
      socket.off('typing_start', onTypingStart);
      socket.off('typing_stop', onTypingStop);
    };
  }, [convIds, myId]);

  // ── Fallback polling when the socket is not connected ─────────────────────
  useEffect(() => {
    if (!activeId || !myId) return undefined;
    const t = setInterval(async () => {
      const socket = getSocket();
      if (socket?.connected) return;
      try {
        const res = await chatService.messages(activeId, { limit: 100 });
        const msgs = (res.data || []).slice().reverse().map(m => toMessage(m, myId));
        patchConv(activeId, c => (msgs.length === c.messages.length ? c : { ...c, messages: msgs, loaded: true }));
      } catch { /* ignore polling errors */ }
    }, 5000);
    return () => clearInterval(t);
  }, [activeId, myId, patchConv]);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages?.length, isTyping, activeId]);

  const openChat = (id) => {
    setActiveId(id);
    setIsTyping(false);
    setMobileView('chat');
    setMenuOpen(false);
    patchConv(id, c => ({ ...c, unread: 0 }));
    chatService.markRead(id)
      .then(() => window.dispatchEvent(new Event('roomwe:messages-changed')))
      .catch(() => {});
  };

  const refreshActiveMessages = async () => {
    if (!activeId || !myId) return;
    setMenuOpen(false);
    try {
      const res = await chatService.messages(activeId, { limit: 100 });
      const msgs = (res.data || []).slice().reverse().map(m => toMessage(m, myId));
      patchConv(activeId, c => ({ ...c, messages: msgs, loaded: true, unread: 0 }));
    } catch (err) {
      setSendError(errMsg(err));
    }
  };

  const sendQuickMessage = async (text) => {
    if (!activeId || !text) return;
    const convId = activeId;
    setCallModal(null);
    const socket = getSocket();
    try {
      if (socket?.connected) {
        await new Promise((resolve, reject) => {
          socket.timeout(5000).emit('send_message', { conversationId: convId, content: text }, (err, ack) => {
            if (err) return reject(new Error('Message timed out'));
            if (!ack?.success) return reject(new Error(ack?.message || 'Could not send message'));
            appendMine(convId, ack.data);
            resolve();
          });
        });
      } else {
        const res = await chatService.send(convId, text);
        appendMine(convId, res.data);
      }
    } catch (err) {
      setSendError(errMsg(err));
    }
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    const socket = getSocket();
    if (!socket?.connected || !activeId) return;
    socket.emit('typing_start', { conversationId: activeId });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket.emit('typing_stop', { conversationId: activeId }), 1500);
  };

  const appendMine = (id, m) => {
    const msg = toMessage(m, myId);
    patchConv(id, c => (c.messages.some(x => x.id === msg.id)
      ? c
      : { ...c, messages: [...c.messages, msg], lastMessage: msg.text, lastTime: fmtTime(m.createdAt) }));
  };

  const sendMessage = async () => {
    if (!input.trim() || !activeId) return;
    const text = input.trim();
    const convId = activeId;
    setInput('');
    setSendError('');
    const socket = getSocket();
    try {
      if (socket?.connected) {
        await new Promise((resolve, reject) => {
          socket.timeout(5000).emit('send_message', { conversationId: convId, content: text }, (err, ack) => {
            if (err) return reject(new Error('Message timed out'));
            if (!ack?.success) return reject(new Error(ack?.message || 'Could not send message'));
            appendMine(convId, ack.data);
            resolve();
          });
        });
      } else {
        const res = await chatService.send(convId, text);
        appendMine(convId, res.data);
      }
    } catch (err) {
      setInput(text);
      setSendError(errMsg(err));
    }
  };

  const filteredConvs = conversations.filter(c =>
    c.participant.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-64px)] flex overflow-hidden">
        {/* ── Conversation List ──────────────── */}
        <div className={`${mobileView==='chat' ? 'hidden' : 'flex'} lg:flex flex-col w-full lg:w-80 shrink-0 border-r border-gray-100 bg-white`}>
          <div className="p-4 border-b border-gray-100">
            <h2 className="text-lg font-bold text-navy mb-3">Chats</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search conversations..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading && (
              <div className="flex justify-center py-10">
                <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
              </div>
            )}
            {!loading && error && <p className="p-4 text-sm text-red-500">{error}</p>}
            {!loading && !error && filteredConvs.length === 0 && (
              <div className="p-6 text-center text-sm text-gray-400">
                <p className="mb-3">No conversations yet.</p>
                <Link to="/matches" className="text-primary font-semibold">Go to My Matches</Link>
                <p className="mt-2 text-xs">Accept a match request, then tap “Start Chat”.</p>
              </div>
            )}
            {filteredConvs.map(c => (
              <button key={c.id} onClick={() => openChat(c.id)} className={`w-full flex items-center gap-3 p-4 text-left transition-colors border-b border-gray-50 ${activeId===c.id ? 'bg-secondary/60' : 'hover:bg-gray-50'}`}>
                <div className="relative shrink-0">
                  {c.participant.photo
                    ? <img src={c.participant.photo} alt={c.participant.name} className="w-12 h-12 rounded-full object-cover" />
                    : <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">{c.participant.name[0]}</div>
                  }
                  {c.participant.online && <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between mb-0.5">
                    <span className="font-semibold text-sm text-navy truncate">{c.participant.name}</span>
                    <span className="text-xs text-gray-400 shrink-0 ml-2">{c.lastTime}</span>
                  </div>
                  <p className="text-xs text-gray-500 truncate">{c.lastMessage}</p>
                </div>
                {c.unread > 0 && (
                  <span className="w-5 h-5 bg-primary text-white rounded-full text-xs font-bold flex items-center justify-center shrink-0">{c.unread}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Chat Window ────────────────────── */}
        <div className={`${mobileView==='list' ? 'hidden' : 'flex'} lg:flex flex-col flex-1 bg-background`}>
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
              <MessageCircle className="w-16 h-16 mb-4 opacity-30" />
              <p className="font-medium">Select a conversation</p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center gap-3 px-5 py-4 bg-white border-b border-gray-100 shadow-sm">
                <button className="lg:hidden text-gray-400 hover:text-gray-600 mr-1" onClick={() => setMobileView('list')}>
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="relative shrink-0">
                  {activeConv.participant.photo
                    ? <img src={activeConv.participant.photo} alt="" className="w-10 h-10 rounded-full object-cover" />
                    : <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">{activeConv.participant.name[0]}</div>
                  }
                  {activeConv.participant.online && <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-navy text-sm">{activeConv.participant.name}</p>
                  <p className="text-xs text-gray-400">{activeConv.participant.online ? '● Online' : activeConv.participant.college}</p>
                </div>
                <div className="relative flex items-center gap-2 text-gray-400">
                  <button
                    type="button"
                    aria-label="Voice call"
                    onClick={() => { setMenuOpen(false); setCallModal({ type: 'voice' }); }}
                    className="hover:text-primary p-2 rounded-xl hover:bg-secondary transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Video call"
                    onClick={() => { setMenuOpen(false); setCallModal({ type: 'video' }); }}
                    className="hover:text-primary p-2 rounded-xl hover:bg-secondary transition-colors"
                  >
                    <Video className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Chat options"
                    onClick={() => setMenuOpen(o => !o)}
                    className="hover:text-primary p-2 rounded-xl hover:bg-secondary transition-colors"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {menuOpen && (
                    <div className="absolute right-0 top-11 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-30 text-xs">
                      <button
                        type="button"
                        onClick={refreshActiveMessages}
                        className="w-full text-left px-4 py-2 text-navy hover:bg-secondary hover:text-primary font-medium"
                      >
                        Refresh messages
                      </button>
                      <Link
                        to="/matches"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2 text-navy hover:bg-secondary hover:text-primary font-medium"
                      >
                        View My Matches
                      </Link>
                      <Link
                        to="/hostels"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2 text-navy hover:bg-secondary hover:text-primary font-medium"
                      >
                        Browse Hostels Together
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {(() => {
                  let lastDate = null;
                  return activeConv.messages.map(msg => {
                    const isMe = msg.senderId === 'me';
                    const showDate = msg.date !== lastDate;
                    lastDate = msg.date;
                    return (
                      <React.Fragment key={msg.id}>
                        {showDate && (
                          <div className="text-center my-2">
                            <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{msg.date}</span>
                          </div>
                        )}
                        <div className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                          {!isMe && (
                            activeConv.participant.photo
                              ? <img src={activeConv.participant.photo} alt="" className="w-7 h-7 rounded-full object-cover shrink-0 mb-1" />
                              : <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0 mb-1">{activeConv.participant.name[0]}</div>
                          )}
                          <div className={`max-w-[72%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                            <div className={`px-4 py-2.5 text-sm leading-relaxed ${isMe ? 'bubble-sent' : 'bubble-recv'}`}>
                              {msg.text}
                            </div>
                            <span className="text-xs text-gray-400 mt-1 px-1">{msg.time}</span>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  });
                })()}

                {/* Typing indicator */}
                {isTyping && (
                  <div className="flex items-end gap-2 justify-start">
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">{activeConv.participant.name[0]}</div>
                    <div className="bubble-recv px-4 py-3">
                      <div className="flex gap-1">
                        {[0,1,2].map(i => (
                          <div key={i} className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {activeConv.loaded && activeConv.messages.length === 0 && (
                  <p className="text-center text-sm text-gray-400 py-10">No messages yet — say hi to {activeConv.participant.name}! 👋</p>
                )}
                <div ref={messagesEnd} />
              </div>

              {/* Input bar */}
              <div className="p-4 bg-white border-t border-gray-100">
                {sendError && <p className="text-xs text-red-500 mb-2">{sendError}</p>}
                <div className="flex items-center gap-3">
                  <input
                    value={input} onChange={handleInput}
                    onKeyDown={e => e.key==='Enter' && !e.shiftKey && sendMessage()}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 bg-gray-50"
                  />
                  <button onClick={sendMessage} disabled={!input.trim()}
                    className="w-12 h-12 bg-primary text-white rounded-xl flex items-center justify-center hover:bg-primary-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0">
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <Modal
        isOpen={Boolean(callModal && activeConv)}
        onClose={() => setCallModal(null)}
        title={callModal?.type === 'video' ? `Video Call — ${activeConv?.participant?.name}` : `Voice Call — ${activeConv?.participant?.name}`}
        size="sm"
      >
        <div className="space-y-4 text-center">
          <div className="w-16 h-16 rounded-full bg-secondary text-primary flex items-center justify-center mx-auto">
            {callModal?.type === 'video' ? <Video className="w-7 h-7" /> : <Phone className="w-7 h-7" />}
          </div>
          <p className="text-sm text-gray-600">
            In-app WebRTC calling is not enabled yet. Send a quick message to{' '}
            <strong className="text-navy">{activeConv?.participant?.name}</strong> to coordinate a call!
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCallModal(null)}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() =>
                sendQuickMessage(
                  callModal?.type === 'video'
                    ? 'Hey! Can we hop on a quick video call to discuss roommate plans?'
                    : 'Hey! Are you free for a quick phone call?'
                )
              }
              className="flex-1 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-600"
            >
              Send Call Request
            </button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
