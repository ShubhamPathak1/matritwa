import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, ArrowLeft, Image, Star, Loader2, Phone } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbConversation, DbMessage, DbProduct,
  fetchConversations, fetchMessages, sendMessage,
  findOrCreateConversation, markMessagesAsRead,
  subscribeToMessages, subscribeToConversations,
} from '@/lib/database';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProduct?: DbProduct | null;
  initialBuyerId?: string | null;
  onNeedAuth: () => void;
}

export default function ChatModal({ isOpen, onClose, initialProduct, initialBuyerId, onNeedAuth }: ChatModalProps) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<DbConversation[]>([]);
  const [activeConvo, setActiveConvo] = useState<DbConversation | null>(null);
  const [messages, setMessages] = useState<DbMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingConvos, setLoadingConvos] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations
  const loadConversations = useCallback(async () => {
    if (!user) return;
    setLoadingConvos(true);
    try {
      const data = await fetchConversations(user.id);
      setConversations(data);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setLoadingConvos(false);
    }
  }, [user]);

  useEffect(() => {
    if (isOpen && user) {
      loadConversations();
    }
  }, [isOpen, user, loadConversations]);

  // Subscribe to conversation updates
  useEffect(() => {
    if (!isOpen || !user) return;
    const unsub = subscribeToConversations(user.id, () => {
      loadConversations();
    });
    return unsub;
  }, [isOpen, user, loadConversations]);

  // Handle initial product - create/find conversation
  useEffect(() => {
    if (!initialProduct || !isOpen || !user) return;
    const sellerId = initialProduct.seller_id;

    // Seller-initiated flow: seller wants to message a specific buyer
    if (sellerId === user.id && initialBuyerId) {
      (async () => {
        try {
          const convo = await findOrCreateConversation(initialProduct.id, initialBuyerId, user.id);
          const allConvos = await fetchConversations(user.id);
          setConversations(allConvos);
          const enriched = allConvos.find((c) => c.id === convo.id);
          if (enriched) setActiveConvo(enriched);
        } catch (err) {
          console.error('Failed to create conversation:', err);
        }
      })();
      return;
    }

    if (sellerId === user.id) return; // Can't message yourself without a target buyer

    (async () => {
      try {
        const convo = await findOrCreateConversation(initialProduct.id, user.id, sellerId);
        // Reload conversations to get the enriched version
        const allConvos = await fetchConversations(user.id);
        setConversations(allConvos);
        const enriched = allConvos.find((c) => c.id === convo.id);
        if (enriched) {
          setActiveConvo(enriched);
        }
      } catch (err) {
        console.error('Failed to create conversation:', err);
      }
    })();
  }, [initialProduct, initialBuyerId, isOpen, user]);

  // Load messages when active conversation changes
  useEffect(() => {
    if (!activeConvo || !user) return;
    setLoadingMsgs(true);
    fetchMessages(activeConvo.id)
      .then((msgs) => {
        setMessages(msgs);
        markMessagesAsRead(activeConvo.id, user.id).catch(() => {});
      })
      .catch((err) => console.error('Failed to load messages:', err))
      .finally(() => setLoadingMsgs(false));
  }, [activeConvo, user]);

  // Real-time message subscription
  useEffect(() => {
    if (!activeConvo || !user) return;
    const unsub = subscribeToMessages(activeConvo.id, (newMsg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
      if (newMsg.sender_id !== user.id) {
        markMessagesAsRead(activeConvo.id, user.id).catch(() => {});
      }
    });
    return unsub;
  }, [activeConvo, user]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConvo || !user || sending) return;
    setSending(true);
    const text = newMessage.trim();
    setNewMessage('');

    try {
      const msg = await sendMessage(activeConvo.id, user.id, text);
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    } catch (err) {
      console.error('Failed to send message:', err);
      setNewMessage(text); // Restore on failure
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
        <div className="relative bg-white rounded-3xl max-w-sm w-full p-8 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="w-16 h-16 bg-[#FB9B8F]/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Send className="w-7 h-7 text-[#FB9B8F]" />
          </div>
          <h3 className="text-lg font-bold text-stone-800 mb-2">Sign in to message</h3>
          <p className="text-sm text-stone-500 mb-6">Create an account or sign in to start chatting with sellers.</p>
          <button
            onClick={() => { onClose(); onNeedAuth(); }}
            className="w-full py-3 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white font-semibold rounded-xl hover:shadow-lg transition-all"
          >
            Sign In / Sign Up
          </button>
        </div>
      </div>
    );
  }

  const getOtherUser = (convo: DbConversation) => {
    return convo.buyer_id === user.id ? convo.seller : convo.buyer;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-3xl w-full max-w-2xl h-[600px] shadow-2xl flex overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Conversations List */}
        <div className={`${activeConvo ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-80 border-r border-stone-200`}>
          <div className="flex items-center justify-between p-4 border-b border-stone-100">
            <h3 className="text-lg font-bold text-stone-800">Messages</h3>
            <button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-xl transition-colors">
              <X className="w-5 h-5 text-stone-500" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingConvos ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-6 h-6 text-[#FB9B8F] animate-spin" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-6">
                <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mb-3">
                  <Send className="w-7 h-7 text-stone-400" />
                </div>
                <p className="font-semibold text-stone-700">No messages yet</p>
                <p className="text-sm text-stone-500 mt-1">Start a conversation by messaging a seller!</p>
              </div>
            ) : (
              conversations.map((convo) => {
                const other = getOtherUser(convo);
                const lastMsg = convo.last_message;
                return (
                  <button
                    key={convo.id}
                    onClick={() => setActiveConvo(convo)}
                    className={`w-full flex items-start gap-3 p-4 hover:bg-stone-50 transition-colors border-b border-stone-50 text-left ${
                      activeConvo?.id === convo.id ? 'bg-[#FB9B8F]/5' : ''
                    }`}
                  >
                    <img
                      src={other?.avatar_url || ''}
                      alt={other?.name || ''}
                      className="w-11 h-11 rounded-full object-cover flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-stone-800">{other?.name}</span>
                        <span className="text-xs text-stone-400">
                          {lastMsg ? new Date(lastMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 truncate mt-0.5">{convo.product?.title}</p>
                      <p className="text-sm text-stone-600 truncate mt-1">{lastMsg?.text || 'Start chatting...'}</p>
                    </div>
                    {(convo.unread_count || 0) > 0 && (
                      <span className="w-5 h-5 bg-[#FB9B8F] text-[#4A4A4A] text-[10px] font-bold rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        {convo.unread_count}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat View */}
        {activeConvo ? (
          <div className="flex flex-col flex-1">
            {/* Chat Header */}
            <div className="flex items-center gap-3 p-4 border-b border-stone-100">
              <button onClick={() => setActiveConvo(null)} className="md:hidden p-1 hover:bg-stone-100 rounded-lg">
                <ArrowLeft className="w-5 h-5 text-stone-500" />
              </button>
              {activeConvo.product && (
                <img src={activeConvo.product.image_url} alt="" className="w-10 h-10 rounded-xl object-cover" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-stone-800 truncate">{activeConvo.product?.title}</p>
                <div className="flex items-center gap-2 text-xs text-stone-500">
                  <span>{getOtherUser(activeConvo)?.name}</span>
                  {getOtherUser(activeConvo)?.rating && (
                    <span className="flex items-center gap-0.5">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      {getOtherUser(activeConvo)?.rating}
                    </span>
                  )}
                  {getOtherUser(activeConvo)?.phone_number && (
                    <span className="flex items-center gap-1 text-stone-400">
                      <Phone className="w-3 h-3" />
                      {getOtherUser(activeConvo)?.phone_number}
                    </span>
                  )}
                </div>
              </div>
              {activeConvo.product && (
                <span className="text-lg font-bold text-[#F57799]">${activeConvo.product.price}</span>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50">
              {loadingMsgs ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="w-6 h-6 text-[#FB9B8F] animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-center">
                  <p className="text-sm text-stone-400">Send a message to start the conversation!</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.sender_id === user.id ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                        msg.sender_id === user.id
                          ? 'bg-[#FB9B8F] text-[#4A4A4A] rounded-br-md'
                          : 'bg-white text-stone-700 rounded-bl-md shadow-sm border border-stone-100'
                      }`}
                    >
                      <p>{msg.text}</p>
                      <p className={`text-[10px] mt-1 ${msg.sender_id === user.id ? 'text-white/60' : 'text-stone-400'}`}>
                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {msg.sender_id === user.id && (
                          <span className="ml-1">{msg.is_read ? ' Read' : ' Sent'}</span>
                        )}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="p-4 border-t border-stone-100 bg-white">
              <div className="flex items-center gap-2">
                <button type="button" className="p-2.5 hover:bg-stone-100 rounded-xl transition-colors" title="Send photo">
                  <Image className="w-5 h-5 text-stone-400" />
                </button>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 focus:border-[#FB9B8F]"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || sending}
                  className="p-2.5 bg-[#FB9B8F] text-[#4A4A4A] rounded-xl hover:bg-[#FDC3A1] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="hidden md:flex flex-col items-center justify-center flex-1 text-center px-8">
            <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center mb-4">
              <Send className="w-8 h-8 text-stone-400" />
            </div>
            <h3 className="text-lg font-semibold text-stone-700">Select a conversation</h3>
            <p className="text-sm text-stone-500 mt-1">Choose a chat from the list to start messaging</p>
          </div>
        )}
      </div>
    </div>
  );
}
