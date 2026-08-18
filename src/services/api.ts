import {
  User,
  Contact,
  Conversation,
  Message,
  Ticket,
  QuickReply,
  Broadcast,
  AppNotification,
  ActivityLog,
  WhatsAppAccount,
  WhatsAppTemplate,
  SystemSettings,
} from '../types/index.js';

const API_BASE = '/api/v1';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `HTTP ${res.status}: ${res.statusText}`);
  }

  return res.json();
}

export const api = {
  // Auth & Current User
  getMe: () => fetchJson<{ success: boolean; user: User }>('/auth/me'),
  getUsers: () => fetchJson<{ success: boolean; users: User[] }>('/auth/users'),
  loginAsUser: (userId: string) =>
    fetchJson<{ success: boolean; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),
  updateStatus: (status: User['status']) =>
    fetchJson<{ success: boolean; user: User }>('/auth/status', {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),

  // Conversations
  getConversations: (params?: {
    status?: string;
    priority?: string;
    category?: string;
    agent_id?: string;
    search?: string;
    tag?: string;
  }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val) query.append(key, val);
      });
    }
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchJson<{ success: boolean; count: number; conversations: Conversation[] }>(`/conversations${qs}`);
  },
  getConversation: (id: string) =>
    fetchJson<{ success: boolean; conversation: Conversation; messages: Message[] }>(`/conversations/${id}`),
  createConversation: (data: {
    contact_id: string;
    subject?: string;
    initial_message?: string;
    priority?: string;
    category?: string;
    assigned_agent_id?: string;
    tags?: string[];
  }) =>
    fetchJson<{ success: boolean; conversation: Conversation }>('/conversations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateConversation: (id: string, data: Partial<Conversation>) =>
    fetchJson<{ success: boolean; conversation: Conversation }>(`/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  assignConversation: (id: string, data: { agent_id: string; agent_name?: string; assigner_name?: string }) =>
    fetchJson<{ success: boolean; conversation: Conversation }>(`/conversations/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  resolveConversation: (id: string, resolver_name?: string) =>
    fetchJson<{ success: boolean; conversation: Conversation }>(`/conversations/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolver_name }),
    }),
  reopenConversation: (id: string) =>
    fetchJson<{ success: boolean; conversation: Conversation }>(`/conversations/${id}/reopen`, {
      method: 'POST',
    }),
  escalateConversation: (
    id: string,
    data: {
      title?: string;
      description?: string;
      priority?: string;
      category?: string;
      assigned_agent_id?: string;
      user_name?: string;
    }
  ) =>
    fetchJson<{ success: boolean; conversation: Conversation; ticket: Ticket }>(`/conversations/${id}/escalate`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Messages
  getMessages: (conversationId: string) =>
    fetchJson<{ success: boolean; count: number; messages: Message[] }>(`/${conversationId}/messages`),
  sendMessage: (
    conversationId: string,
    data: {
      content: string;
      sender_id?: string;
      sender_name?: string;
      message_type?: Message['message_type'];
      media_url?: string;
      media_name?: string;
    }
  ) =>
    fetchJson<{ success: boolean; message: Message }>(`/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  sendInternalNote: (
    conversationId: string,
    data: {
      content: string;
      sender_id?: string;
      sender_name?: string;
    }
  ) =>
    fetchJson<{ success: boolean; message: Message }>(`/${conversationId}/internal-notes`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Contacts
  getContacts: (params?: { search?: string; tag?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.tag) query.append('tag', params.tag);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchJson<{ success: boolean; count: number; contacts: Contact[] }>(`/contacts${qs}`);
  },
  getContact: (id: string) =>
    fetchJson<{
      success: boolean;
      contact: Contact;
      conversations: Conversation[];
      tickets: Ticket[];
      timeline: ActivityLog[];
    }>(`/contacts/${id}`),
  createContact: (data: Partial<Contact>) =>
    fetchJson<{ success: boolean; contact: Contact }>('/contacts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateContact: (id: string, data: Partial<Contact>) =>
    fetchJson<{ success: boolean; contact: Contact }>(`/contacts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Team & Agents
  getAgents: () => fetchJson<{ success: boolean; count: number; agents: User[] }>('/agents'),
  getAgent: (id: string) =>
    fetchJson<{
      success: boolean;
      agent: User;
      active_conversations_list: Conversation[];
      assigned_tickets_list: Ticket[];
    }>(`/agents/${id}`),
  createAgent: (data: Partial<User>) =>
    fetchJson<{ success: boolean; agent: User }>('/agents', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateAgent: (id: string, data: Partial<User>) =>
    fetchJson<{ success: boolean; agent: User }>(`/agents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Tickets
  getTickets: (params?: { status?: string; priority?: string; category?: string; agent_id?: string }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v) query.append(k, v);
      });
    }
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchJson<{ success: boolean; count: number; tickets: Ticket[] }>(`/tickets${qs}`);
  },
  createTicket: (data: Partial<Ticket>) =>
    fetchJson<{ success: boolean; ticket: Ticket }>('/tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateTicket: (id: string, data: Partial<Ticket> & { user_name?: string }) =>
    fetchJson<{ success: boolean; ticket: Ticket }>(`/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Quick Replies
  getQuickReplies: (params?: { category?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.search) query.append('search', params.search);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchJson<{ success: boolean; count: number; quick_replies: QuickReply[] }>(`/quick-replies${qs}`);
  },
  createQuickReply: (data: Partial<QuickReply>) =>
    fetchJson<{ success: boolean; quick_reply: QuickReply }>('/quick-replies', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateQuickReply: (id: string, data: Partial<QuickReply>) =>
    fetchJson<{ success: boolean; quick_reply: QuickReply }>(`/quick-replies/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteQuickReply: (id: string) =>
    fetchJson<{ success: boolean; message: string }>(`/quick-replies/${id}`, {
      method: 'DELETE',
    }),

  // Broadcasts
  getBroadcasts: () => fetchJson<{ success: boolean; count: number; broadcasts: Broadcast[] }>('/broadcasts'),
  createBroadcast: (data: {
    name: string;
    template_name: string;
    target_audience?: string;
    recipient_count?: number;
    schedule_now?: boolean;
    scheduled_at?: string;
    user_name?: string;
  }) =>
    fetchJson<{ success: boolean; broadcast: Broadcast }>('/broadcasts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Analytics
  getAnalyticsOverview: () => fetchJson<any>('/analytics/overview'),

  // Activity Logs
  getActivityLogs: (params?: { entity_type?: string; action?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.entity_type) query.append('entity_type', params.entity_type);
    if (params?.action) query.append('action', params.action);
    if (params?.search) query.append('search', params.search);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return fetchJson<{ success: boolean; count: number; logs: ActivityLog[] }>(`/activity-logs${qs}`);
  },

  // WhatsApp Integration & Simulator
  getWhatsAppStatus: () =>
    fetchJson<{
      success: boolean;
      account: WhatsAppAccount;
      webhook_url: string;
      verify_token: string;
      api_version: string;
    }>('/whatsapp/status'),
  getWhatsAppTemplates: () =>
    fetchJson<{ success: boolean; count: number; templates: WhatsAppTemplate[] }>('/whatsapp/templates'),
  syncWhatsAppTemplates: () =>
    fetchJson<{ success: boolean; message: string; templates: WhatsAppTemplate[] }>('/whatsapp/templates/sync', {
      method: 'POST',
    }),
  testWhatsAppConnection: () =>
    fetchJson<{ success: boolean; message: string }>('/whatsapp/test-connection', {
      method: 'POST',
    }),
  simulateIncomingWhatsAppMessage: (data: {
    from: string;
    name?: string;
    body: string;
    message_type?: string;
    media_url?: string;
    media_name?: string;
  }) =>
    fetchJson<{
      success: boolean;
      message: string;
      data: { contact: Contact; conversation: Conversation; message: Message };
    }>('/whatsapp/simulate-incoming', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Settings
  getSettings: () => fetchJson<{ success: boolean; settings: SystemSettings }>('/settings'),
  updateSettings: (data: Partial<SystemSettings>) =>
    fetchJson<{ success: boolean; settings: SystemSettings }>('/settings', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  resetDatabase: () => fetchJson<{ success: boolean; message: string }>('/settings/reset-db', { method: 'POST' }),

  // SharePoint Integration
  getSharePointStatus: () =>
    fetchJson<{
      success: boolean;
      site_id: string;
      tenant_id: string;
      client_id: string;
      lists: Array<{ name: string; id: string; purpose: string }>;
    }>('/settings/sharepoint/status'),
  syncSharePointData: () =>
    fetchJson<{ success: boolean; message: string }>('/settings/sharepoint/sync', { method: 'POST' }),
  importSharePointStaff: () =>
    fetchJson<{ success: boolean; importedCount: number }>('/settings/sharepoint/import-staff', { method: 'POST' }),
};

