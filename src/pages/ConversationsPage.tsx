import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Send,
  Paperclip,
  Smile,
  Zap,
  MoreVertical,
  Check,
  CheckCheck,
  Clock,
  AlertTriangle,
  UserCheck,
  Tag,
  FileText,
  Image,
  Lock,
  Plus,
  ArrowRight,
  ShieldAlert,
  ChevronDown,
  Sparkles,
  Phone,
  Mail,
  Building,
  Calendar,
  X,
  MessageSquare,
} from 'lucide-react';
import { Badge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.js';
import { useSocket } from '../context/SocketContext.js';
import { useToast } from '../context/ToastContext.js';
import {
  Conversation,
  Message,
  Contact,
  QuickReply,
  WhatsAppTemplate,
  Ticket,
  User,
} from '../types/index.js';

interface ConversationsPageProps {
  initialConversationId?: string | null;
  onOpenSimulator: () => void;
}

export const ConversationsPage: React.FC<ConversationsPageProps> = ({
  initialConversationId,
  onOpenSimulator,
}) => {
  const { currentUser, users, canResolveConversations } = useAuth();
  const { subscribe } = useSocket();
  const { success, error, info } = useToast();

  // State
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(initialConversationId || null);
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Composer State
  const [messageText, setMessageText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [selectedMediaUrl, setSelectedMediaUrl] = useState('');
  const [selectedMediaType, setSelectedMediaType] = useState<'text' | 'image' | 'document'>('text');
  const [showQuickReplyMenu, setShowQuickReplyMenu] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [showNewConvModal, setShowNewConvModal] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);

  // Modals forms
  const [escalateTitle, setEscalateTitle] = useState('');
  const [escalatePriority, setEscalatePriority] = useState('urgent');
  const [newConvContactId, setNewConvContactId] = useState('');
  const [newConvSubject, setNewConvSubject] = useState('');
  const [newConvMessage, setNewConvMessage] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations
  const fetchConversations = async (selectFirst = false) => {
    try {
      const res = await api.getConversations({
        status: statusFilter,
        search: searchQuery,
      });
      if (res.success) {
        setConversations(res.conversations);
        if (selectFirst && res.conversations.length > 0 && !selectedConvId) {
          setSelectedConvId(res.conversations[0].id);
        }
      }
    } catch (err) {
      console.error('[Conversations] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load active conversation details & messages
  const fetchActiveConversation = async (convId: string) => {
    try {
      const res = await api.getConversation(convId);
      if (res.success) {
        setSelectedConv(res.conversation);
        setMessages(res.messages);
        // Scroll to bottom
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } catch (err) {
      console.error('[Conversations] Detail fetch error:', err);
    }
  };

  // Initial loads
  useEffect(() => {
    fetchConversations(true);
    api.getQuickReplies().then((res) => {
      if (res.success) setQuickReplies(res.quick_replies);
    });
    api.getWhatsAppTemplates().then((res) => {
      if (res.success) setTemplates(res.templates);
    });
    api.getContacts().then((res) => {
      if (res.success) setContacts(res.contacts);
    });
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    if (selectedConvId) {
      fetchActiveConversation(selectedConvId);
    }
  }, [selectedConvId]);

  // Real-time socket events
  useEffect(() => {
    const unsubMsg = subscribe('NEW_MESSAGE', (data: any) => {
      if (data?.message?.conversation_id === selectedConvId) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
      fetchConversations(false);
    });

    const unsubConv = subscribe('CONVERSATION_UPDATED', (conv: Conversation) => {
      if (conv.id === selectedConvId) {
        setSelectedConv(conv);
      }
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, ...conv } : c))
      );
    });

    return () => {
      unsubMsg();
      unsubConv();
    };
  }, [selectedConvId, subscribe]);

  // Handle Send Message / Note
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedConvId || (!messageText.trim() && !selectedMediaUrl)) return;

    const textToSend = messageText;
    setMessageText('');
    const mediaUrlToSend = selectedMediaUrl;
    setSelectedMediaUrl('');
    const mediaTypeToSend = selectedMediaType;
    setSelectedMediaType('text');

    try {
      if (isInternalNote) {
        await api.sendInternalNote(selectedConvId, {
          content: textToSend,
          sender_id: currentUser?.id,
          sender_name: currentUser?.name,
        });
        success('Internal Note Added', 'Visible only to support team');
      } else {
        await api.sendMessage(selectedConvId, {
          content: textToSend || (mediaUrlToSend ? 'Attachment' : ''),
          sender_id: currentUser?.id,
          sender_name: currentUser?.name,
          message_type: mediaTypeToSend,
          media_url: mediaUrlToSend || undefined,
        });
      }
    } catch (err: any) {
      error('Failed to send message', err.message);
    }
  };

  // Insert Quick Reply with dynamic variable replacement
  const handleInsertQuickReply = (qr: QuickReply) => {
    let text = qr.content;
    const contactName = selectedConv?.contact?.name || 'Customer';
    const agentName = currentUser?.name || 'Support Agent';
    const companyName = selectedConv?.contact?.company || 'African Ideas';
    const dateStr = new Date().toLocaleDateString('en-ZA');

    text = text.replace(/\{\{customer_name\}\}/g, contactName);
    text = text.replace(/\{\{agent_name\}\}/g, agentName);
    text = text.replace(/\{\{company_name\}\}/g, companyName);
    text = text.replace(/\{\{ticket_number\}\}/g, selectedConv?.id || 'TICK-1023');
    text = text.replace(/\{\{date\}\}/g, dateStr);

    setMessageText(text);
    setShowQuickReplyMenu(false);
  };

  // Reassign conversation
  const handleAssign = async (agentId: string) => {
    if (!selectedConvId) return;
    try {
      const agent = users.find((u) => u.id === agentId);
      await api.assignConversation(selectedConvId, {
        agent_id: agentId,
        agent_name: agent?.name,
        assigner_name: currentUser?.name,
      });
      success('Agent Assigned', `Assigned to ${agent?.name || 'Agent'}`);
    } catch (err: any) {
      error('Assignment failed', err.message);
    }
  };

  // Change Status
  const handleStatusChange = async (newStatus: Conversation['status']) => {
    if (!selectedConvId) return;
    try {
      if (newStatus === 'resolved') {
        await api.resolveConversation(selectedConvId, currentUser?.name);
        success('Conversation Resolved', 'Marked as resolved successfully');
      } else {
        await api.updateConversation(selectedConvId, { status: newStatus });
        success('Status Updated', `Status changed to ${newStatus.toUpperCase()}`);
      }
    } catch (err: any) {
      error('Status update failed', err.message);
    }
  };

  // Escalate to Ticket
  const handleEscalate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConvId) return;
    try {
      await api.escalateConversation(selectedConvId, {
        title: escalateTitle || `Escalated Ticket: ${selectedConv?.subject}`,
        priority: escalatePriority,
        category: selectedConv?.category,
        assigned_agent_id: selectedConv?.assigned_agent_id || currentUser?.id,
        user_name: currentUser?.name,
      });
      setShowEscalateModal(false);
      setEscalateTitle('');
      success('Ticket Logged & Escalated', 'High priority ticket created with SLA tracking');
    } catch (err: any) {
      error('Escalation failed', err.message);
    }
  };

  // Create new conversation
  const handleCreateNewConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConvContactId) return;
    try {
      const res = await api.createConversation({
        contact_id: newConvContactId,
        subject: newConvSubject || 'Direct WhatsApp Conversation',
        initial_message: newConvMessage,
        assigned_agent_id: currentUser?.id,
      });
      if (res.success) {
        setShowNewConvModal(false);
        setNewConvSubject('');
        setNewConvMessage('');
        setSelectedConvId(res.conversation.id);
        success('Conversation Created', 'Ready to chat with customer');
        fetchConversations();
      }
    } catch (err: any) {
      error('Failed to create conversation', err.message);
    }
  };

  const statusVariantMap: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
    new: 'info',
    open: 'success',
    pending: 'warning',
    waiting_for_customer: 'warning',
    resolved: 'neutral',
    closed: 'neutral',
    escalated: 'danger',
  };

  return (
    <div className="flex-1 flex overflow-hidden h-[calc(100vh-4rem)] bg-slate-100">
      {/* ========================================================================= */}
      {/* COLUMN 1: CONVERSATIONS LIST & FILTERS                                    */}
      {/* ========================================================================= */}
      <div className="w-80 sm:w-96 bg-white border-r border-slate-200 flex flex-col flex-shrink-0 z-10">
        {/* Search & Actions */}
        <div className="p-3.5 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Conversations</h2>
            <div className="flex items-center gap-1.5">
              <button
                onClick={onOpenSimulator}
                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                title="Simulate incoming WhatsApp message"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowNewConvModal(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>
          </div>

          {/* Search box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations, numbers..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 outline-none"
            />
          </div>

          {/* Filter Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
            {[
              { id: 'all', label: 'All' },
              { id: 'new', label: 'New' },
              { id: 'open', label: 'Open' },
              { id: 'pending', label: 'Pending' },
              { id: 'resolved', label: 'Resolved' },
              { id: 'escalated', label: 'Escalated' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No conversations found.
            </div>
          ) : (
            conversations.map((conv) => {
              const isSelected = selectedConvId === conv.id;
              const d = new Date(conv.last_message_at);
              const timeStr = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;

              return (
                <div
                  key={conv.id}
                  onClick={() => setSelectedConvId(conv.id)}
                  className={`p-3.5 cursor-pointer transition flex items-start gap-3 relative ${
                    isSelected
                      ? 'bg-emerald-50/70 border-l-4 border-emerald-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <img
                    src={
                      conv.contact?.avatar_url ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                    }
                    alt={conv.contact?.name || 'Customer'}
                    className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200 flex-shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {conv.contact?.name || 'WhatsApp Contact'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">{timeStr}</span>
                    </div>

                    <div className="text-[11px] text-slate-500 truncate mb-1">
                      {conv.last_message_content || conv.subject}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Badge variant={statusVariantMap[conv.status] || 'neutral'} size="sm">
                          {conv.status.toUpperCase()}
                        </Badge>
                        <span className="text-[10px] text-slate-400 truncate max-w-[80px]">
                          {conv.category}
                        </span>
                      </div>

                      {conv.unread_count > 0 && (
                        <span className="bg-emerald-500 text-slate-950 font-black text-[10px] px-1.5 py-0.2 rounded-full">
                          {conv.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* COLUMN 2: CHAT MESSAGE THREAD & MESSAGE COMPOSER                          */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col bg-slate-50 border-r border-slate-200 min-w-0">
        {selectedConv ? (
          <>
            {/* Chat Thread Header */}
            <div className="h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 shadow-sm z-10">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={
                    selectedConv.contact?.avatar_url ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                  }
                  alt={selectedConv.contact?.name}
                  className="w-10 h-10 rounded-full object-cover ring-1 ring-slate-200"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {selectedConv.contact?.name || 'Customer'}
                    </h3>
                    <Badge variant={statusVariantMap[selectedConv.status] || 'neutral'} size="sm">
                      {selectedConv.status.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span className="font-mono">{selectedConv.contact?.phone}</span>
                    <span>•</span>
                    <span>{selectedConv.contact?.company || 'African Ideas Account'}</span>
                  </div>
                </div>
              </div>

              {/* Quick Header Actions */}
              <div className="flex items-center gap-2">
                {/* Agent Assignment Selector */}
                <select
                  value={selectedConv.assigned_agent_id || ''}
                  onChange={(e) => handleAssign(e.target.value)}
                  className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 outline-none focus:border-emerald-500"
                >
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>

                {/* Escalate button */}
                <button
                  onClick={() => {
                    setEscalateTitle(`Escalation: ${selectedConv.subject}`);
                    setShowEscalateModal(true);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                  <span>Escalate</span>
                </button>

                {/* Resolve / Reopen button */}
                {canResolveConversations && (
                  <button
                    onClick={() =>
                      handleStatusChange(selectedConv.status === 'resolved' ? 'open' : 'resolved')
                    }
                    className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl border transition ${
                      selectedConv.status === 'resolved'
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-300'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{selectedConv.status === 'resolved' ? 'Reopen' : 'Resolve'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Messages Thread (WhatsApp Patterned Wallpaper Background) */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 whatsapp-chat-bg">
              {/* Encrypted Session Pill */}
              <div className="flex justify-center">
                <div className="bg-slate-200/90 text-slate-700 text-[11px] font-medium px-3 py-1 rounded-full shadow-sm flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-slate-600" />
                  <span>WhatsApp Cloud API end-to-end connected session</span>
                </div>
              </div>

              {messages.map((msg) => {
                const isCustomer = msg.sender_type === 'customer';
                const isNote = msg.is_internal_note || msg.message_type === 'internal_note';
                const d = new Date(msg.created_at);
                const timeStr = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;

                if (isNote) {
                  return (
                    <div key={msg.id} className="flex justify-center my-2">
                      <div className="max-w-lg w-full bg-amber-50/95 border border-amber-300/80 rounded-2xl p-3.5 shadow-sm">
                        <div className="flex items-center justify-between text-[11px] font-bold text-amber-900 mb-1">
                          <span className="flex items-center gap-1">
                            <Lock className="w-3 h-3 text-amber-700" /> Internal Note (Team Only)
                          </span>
                          <span>
                            {msg.sender_name} • {timeStr}
                          </span>
                        </div>
                        <p className="text-xs text-amber-950 leading-relaxed font-sans">{msg.content}</p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex ${isCustomer ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-md rounded-2xl p-3.5 shadow-sm relative space-y-1.5 ${
                        isCustomer
                          ? 'bg-white text-slate-900 rounded-tl-sm border border-slate-200/70'
                          : 'bg-whatsapp-bubble text-slate-950 rounded-tr-sm border border-emerald-300/50'
                      }`}
                    >
                      {/* Sender name for agent */}
                      {!isCustomer && (
                        <div className="text-[10px] font-bold text-emerald-900 uppercase tracking-wider">
                          {msg.sender_name || 'African Ideas Agent'}
                        </div>
                      )}

                      {/* Media Image preview if present */}
                      {msg.media_url && (
                        <div className="rounded-xl overflow-hidden border border-slate-200/60 my-1">
                          <img
                            src={msg.media_url}
                            alt="Attachment"
                            className="max-h-60 w-full object-cover hover:scale-105 transition"
                          />
                        </div>
                      )}

                      {/* Message Content */}
                      <p className="text-xs leading-relaxed break-words whitespace-pre-wrap">
                        {msg.content}
                      </p>

                      {/* Footer: Timestamp and Delivery checkmarks */}
                      <div className="flex items-center justify-end gap-1 text-[10px] text-slate-500 pt-0.5">
                        <span>{timeStr}</span>
                        {!isCustomer && (
                          <span>
                            {msg.delivery_status === 'read' ? (
                              <CheckCheck className="w-3.5 h-3.5 text-sky-600" />
                            ) : msg.delivery_status === 'delivered' ? (
                              <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Composer Area */}
            <div className="bg-white border-t border-slate-200 p-4 relative z-10">
              {/* Internal Note Banner Toggle */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsInternalNote(false)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                      !isInternalNote
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    💬 WhatsApp Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsInternalNote(true)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                      isInternalNote
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    <Lock className="w-3 h-3" /> Internal Note
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Quick Replies Shortcut Picker */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowQuickReplyMenu(!showQuickReplyMenu)}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition"
                    >
                      <Zap className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Quick Replies (/)</span>
                    </button>

                    {showQuickReplyMenu && (
                      <div className="absolute bottom-full right-0 mb-2 w-80 bg-white rounded-2xl shadow-floating border border-slate-200 p-2 z-50">
                        <div className="px-2 py-1.5 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-100">
                          Saved Quick Replies
                        </div>
                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-50">
                          {quickReplies.map((qr) => (
                            <button
                              key={qr.id}
                              type="button"
                              onClick={() => handleInsertQuickReply(qr)}
                              className="w-full text-left p-2 hover:bg-slate-50 rounded-xl transition"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-900">{qr.name}</span>
                                <span className="text-[10px] text-emerald-600 font-mono">/{qr.shortcut}</span>
                              </div>
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">{qr.content}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Template Picker */}
                  <button
                    type="button"
                    onClick={() => setShowTemplateModal(true)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition"
                  >
                    <FileText className="w-3.5 h-3.5 text-sky-600" />
                    <span>Templates</span>
                  </button>
                </div>
              </div>

              {/* Composer Form */}
              <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                <div className="flex-1 relative">
                  <textarea
                    rows={2}
                    value={messageText}
                    onChange={(e) => {
                      setMessageText(e.target.value);
                      if (e.target.value === '/') {
                        setShowQuickReplyMenu(true);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder={
                      isInternalNote
                        ? 'Add internal note for team members (not sent to customer)...'
                        : 'Type a WhatsApp message or type / for quick replies (Enter to send)...'
                    }
                    className={`w-full px-4 py-2.5 text-xs rounded-xl outline-none resize-none border transition ${
                      isInternalNote
                        ? 'bg-amber-50/50 border-amber-300 focus:bg-white focus:border-amber-500'
                        : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-emerald-500'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-1 pb-1">
                  {/* Photo Attachment button demo */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMediaUrl('https://images.unsplash.com/photo-1544717305-2782549b5136?w=600');
                      setSelectedMediaType('image');
                      success('Image Attached', 'Sample invoice receipt attached');
                    }}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition"
                    title="Attach Sample Receipt/Photo"
                  >
                    <Image className="w-4 h-4" />
                  </button>

                  <button
                    type="submit"
                    className={`p-2.5 rounded-xl font-bold text-white transition shadow-md ${
                      isInternalNote
                        ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-700/20'
                        : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-700/20'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
            <MessageSquare className="w-12 h-12 stroke-1 text-slate-300 mb-2" />
            <div className="text-sm font-semibold text-slate-600">Select a conversation</div>
            <p className="text-xs text-slate-400 mt-1">Choose a conversation from the left to view messages</p>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* COLUMN 3: CUSTOMER CONTACT PROFILE & TICKET MANAGEMENT                     */}
      {/* ========================================================================= */}
      {selectedConv && (
        <div className="w-80 bg-white border-l border-slate-200 overflow-y-auto p-5 space-y-6 hidden lg:block">
          {/* Customer Header */}
          <div className="text-center pb-4 border-b border-slate-100">
            <img
              src={
                selectedConv.contact?.avatar_url ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
              }
              alt={selectedConv.contact?.name}
              className="w-16 h-16 rounded-full object-cover mx-auto ring-2 ring-emerald-500/20 shadow-sm"
            />
            <h3 className="text-sm font-bold text-slate-900 mt-2">{selectedConv.contact?.name}</h3>
            <p className="text-xs text-slate-500">{selectedConv.contact?.company}</p>
            <div className="mt-2 inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-mono rounded-md">
              {selectedConv.contact?.customer_id}
            </div>
          </div>

          {/* Contact Details */}
          <div className="space-y-3 text-xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Contact Information
            </div>

            <div className="flex items-center gap-2.5 text-slate-700">
              <Phone className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span className="font-mono">{selectedConv.contact?.phone}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Mail className="w-3.5 h-3.5 text-sky-600 flex-shrink-0" />
              <span className="truncate">{selectedConv.contact?.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Building className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
              <span>{selectedConv.contact?.company}</span>
            </div>
          </div>

          {/* Conversation Properties */}
          <div className="space-y-3 text-xs pt-4 border-t border-slate-100">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Conversation Properties
            </div>

            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Status</label>
              <select
                value={selectedConv.status}
                onChange={(e) => handleStatusChange(e.target.value as any)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none"
              >
                <option value="new">NEW</option>
                <option value="open">OPEN</option>
                <option value="pending">PENDING</option>
                <option value="waiting_for_customer">WAITING FOR CUSTOMER</option>
                <option value="resolved">RESOLVED</option>
                <option value="escalated">ESCALATED</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Priority</label>
              <select
                value={selectedConv.priority}
                onChange={(e) => api.updateConversation(selectedConv.id, { priority: e.target.value as any })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Category</label>
              <select
                value={selectedConv.category}
                onChange={(e) => api.updateConversation(selectedConv.id, { category: e.target.value as any })}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none"
              >
                <option value="Technical Support">Technical Support</option>
                <option value="Billing">Billing</option>
                <option value="Orders">Orders</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="General Enquiry">General Enquiry</option>
                <option value="Complaint">Complaint</option>
              </select>
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2 pt-4 border-t border-slate-100">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tags</div>
            <div className="flex flex-wrap gap-1.5">
              {selectedConv.tags?.map((t, idx) => (
                <Badge key={idx} variant="info" size="sm">
                  {t}
                </Badge>
              ))}
            </div>
          </div>

          {/* Customer CRM Notes */}
          <div className="space-y-2 pt-4 border-t border-slate-100">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Account Notes</div>
            <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 leading-relaxed">
              {selectedConv.contact?.notes || 'No customer notes recorded.'}
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ESCALATE TO TICKET                                                 */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showEscalateModal}
        onClose={() => setShowEscalateModal(false)}
        title="Escalate Conversation to Ticket"
        subtitle="Creates a trackable support ticket with SLA countdown and management alerts"
      >
        <form onSubmit={handleEscalate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ticket Title</label>
            <input
              type="text"
              value={escalateTitle}
              onChange={(e) => setEscalateTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 outline-none"
              placeholder="e.g. SLA Breach On Delivery Query"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Priority Level (SLA Trigger)</label>
            <select
              value={escalatePriority}
              onChange={(e) => setEscalatePriority(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
            >
              <option value="urgent">Urgent (First response &lt; 2 min, Resolution &lt; 2 hrs)</option>
              <option value="high">High (First response &lt; 5 min, Resolution &lt; 6 hrs)</option>
              <option value="medium">Medium (Standard SLA)</option>
              <option value="low">Low (Standard)</option>
            </select>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
            Escalating will notify the support manager and assign tracking reference TICK-XXXX.
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowEscalateModal(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md"
            >
              Confirm Escalation
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: WHATSAPP TEMPLATES SELECTOR                                        */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        title="Send WhatsApp Business Template"
        subtitle="Select pre-approved Meta templates to initiate customer contact"
      >
        <div className="space-y-3">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="p-3.5 border border-slate-200 rounded-2xl hover:border-emerald-500 hover:bg-emerald-50/40 transition group cursor-pointer"
              onClick={() => {
                const expanded = tpl.body_text
                  .replace('{{1}}', selectedConv?.contact?.name || 'Customer')
                  .replace('{{2}}', selectedConv?.id || 'ORD-9921')
                  .replace('{{3}}', 'Dispatched')
                  .replace('{{4}}', '16:15 Today');
                setMessageText(expanded);
                setShowTemplateModal(false);
                success('Template Loaded', 'Fill variables and send to customer');
              }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-900">{tpl.name}</span>
                <Badge variant="success" size="sm">
                  {tpl.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed font-sans">{tpl.body_text}</p>
            </div>
          ))}
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: CREATE NEW CONVERSATION                                            */}
      {/* ========================================================================= */}
      <Modal
        isOpen={showNewConvModal}
        onClose={() => setShowNewConvModal(false)}
        title="Start New Customer Conversation"
        subtitle="Initiate outbound WhatsApp message with a registered contact"
      >
        <form onSubmit={handleCreateNewConversation} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Contact</label>
            <select
              value={newConvContactId}
              onChange={(e) => setNewConvContactId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              required
            >
              <option value="">Choose customer...</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone}) - {c.company}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              value={newConvSubject}
              onChange={(e) => setNewConvSubject(e.target.value)}
              placeholder="e.g. Account Review"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Message</label>
            <textarea
              rows={3}
              value={newConvMessage}
              onChange={(e) => setNewConvMessage(e.target.value)}
              placeholder="Type initial greeting..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowNewConvModal(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md"
            >
              Start Conversation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
