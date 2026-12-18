import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Send,
  MessageSquare,
  Search,
  ShieldCheck,
  ExternalLink,
  Wifi,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { chatService } from '../services/chatService';
import EmptyState from '../components/common/EmptyState';

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function ChatPage() {
  const {
    currentUser,
    conversations,
    sendMessage,
    appendRealtimeMessage,
    isSupabaseConfigured,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filterText, setFilterText] = useState('');
  const [draft, setDraft] = useState('');
  const messagesEndRef = useRef(null);

  const userConversations = useMemo(() => {
    if (!currentUser) return [];
    return conversations.filter((c) => c.participants.includes(currentUser.id));
  }, [conversations, currentUser]);

  const filteredConversations = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return userConversations;
    return userConversations.filter((c) => {
      const otherId = c.participants.find((id) => id !== currentUser?.id);
      const otherName = c.participantNames?.[otherId] || '';
      return (
        otherName.toLowerCase().includes(q) ||
        (c.productTitle || '').toLowerCase().includes(q)
      );
    });
  }, [userConversations, filterText, currentUser]);

  const selectedId =
    searchParams.get('conversation') || filteredConversations[0]?.id || null;

  const activeConversation = userConversations.find((c) => c.id === selectedId) || null;

  // Subscribe to Supabase Realtime messages for active conversation
  useEffect(() => {
    if (!activeConversation?.id || !isSupabaseConfigured) return undefined;
    const unsubscribe = chatService.subscribeToConversation(
      activeConversation.id,
      (incomingMsg) => {
        appendRealtimeMessage(activeConversation.id, incomingMsg);
      }
    );
    return unsubscribe;
  }, [activeConversation?.id, isSupabaseConfigured, appendRealtimeMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages?.length]);

  if (!currentUser) {
    return (
      <div className="campus-container py-14">
        <EmptyState
          icon={MessageSquare}
          title="Sign in to view Student Chat"
          description="Message verified campus sellers, coordinate library pickups, and discuss money-free swaps."
          action={
            <Link to="/login" className="btn-primary">
              Student Login
            </Link>
          }
        />
      </div>
    );
  }

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeConversation || !draft.trim()) return;
    await sendMessage(activeConversation.id, draft);
    setDraft('');
  };

  const getOtherParticipant = (conv) => {
    const otherId = conv.participants.find((id) => id !== currentUser.id);
    return {
      id: otherId,
      name: conv.participantNames?.[otherId] || 'Campus Student',
      college: conv.participantColleges?.[otherId] || 'Verified Campus',
    };
  };

  return (
    <div className="campus-container py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">Student Chat</h1>
          <p className="text-xs text-charcoal-muted">
            Coordinate on-campus handoffs and swap agreements safely.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy shadow-sm">
          <Wifi className={`h-3.5 w-3.5 ${isSupabaseConfigured ? 'text-mint' : 'text-skyaccent'}`} />
          {isSupabaseConfigured
            ? 'Supabase Realtime Connected'
            : 'Demo Chat Mode (Supabase Realtime Ready)'}
        </span>
      </div>

      <div className="campus-card grid min-h-[560px] overflow-hidden lg:grid-cols-12">
        {/* Conversations Sidebar */}
        <aside className="border-b border-slate-200 bg-slate-50/70 lg:col-span-4 lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-200 p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Search students or listings..."
                className="input-field pl-9 py-2 text-xs"
              />
            </div>
          </div>

          <div className="max-h-[490px] overflow-y-auto divide-y divide-slate-100">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No conversations yet. Open any product and click{' '}
                <strong>Contact Seller</strong> to start chatting.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const other = getOtherParticipant(conv);
                const lastMsg = conv.messages[conv.messages.length - 1];
                const isSelected = activeConversation?.id === conv.id;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSearchParams({ conversation: conv.id })}
                    className={`w-full p-4 text-left transition-colors ${
                      isSelected ? 'bg-white border-l-4 border-l-skyaccent' : 'hover:bg-white/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-sm text-navy truncate">{other.name}</p>
                      {lastMsg && (
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatTime(lastMsg.createdAt)}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-skyaccent-600">
                      {conv.productTitle}
                    </p>
                    <p className="mt-1 truncate text-xs text-charcoal-muted">
                      {lastMsg ? lastMsg.content : 'Start your conversation...'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Chat Window */}
        <section className="flex flex-col lg:col-span-8">
          {!activeConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-50 text-skyaccent">
                <MessageSquare className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-navy">No Conversation Selected</h2>
              <p className="mt-1.5 max-w-sm text-sm text-charcoal-muted">
                Choose a conversation from the left panel or browse listings to message a
                student seller.
              </p>
              <Link to="/marketplace" className="btn-primary mt-5">
                Browse Marketplace
              </Link>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              {(() => {
                const other = getOtherParticipant(activeConversation);
                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-bold text-navy">{other.name}</h2>
                        <span className="inline-flex items-center gap-1 rounded-full bg-mint-50 px-2 py-0.5 text-[11px] font-semibold text-mint-700">
                          <ShieldCheck className="h-3 w-3" />
                          {other.college}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-charcoal-muted">
                        Regarding: <strong className="text-navy">{activeConversation.productTitle}</strong>
                      </p>
                    </div>
                    {activeConversation.productId && (
                      <Link
                        to={`/product/${activeConversation.productId}`}
                        className="btn-outline py-1.5 px-3 text-xs"
                      >
                        View Item
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                );
              })()}

              {/* Messages Feed */}
              <div className="flex-1 space-y-4 overflow-y-auto bg-campusbg/60 p-5 max-h-[410px]">
                {activeConversation.messages.length === 0 ? (
                  <div className="py-16 text-center text-xs text-slate-500">
                    Say hello! Ask about textbook edition, item condition, or a campus meetup spot.
                  </div>
                ) : (
                  activeConversation.messages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 shadow-sm ${
                            isMine
                              ? 'rounded-br-sm bg-navy text-white'
                              : 'rounded-bl-sm border border-slate-200 bg-white text-charcoal'
                          }`}
                        >
                          <p className="text-sm leading-relaxed">{msg.content}</p>
                          <p
                            className={`mt-1 text-right text-[10px] ${
                              isMine ? 'text-slate-300' : 'text-slate-400'
                            }`}
                          >
                            {formatTime(msg.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-3 border-t border-slate-200 bg-white p-4"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message about pickup time or swap details..."
                  className="input-field flex-1"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="btn-primary px-5 py-2.5"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
