export type UserRole = 'super_admin' | 'support_manager' | 'support_agent' | 'viewer';
export type AgentStatus = 'online' | 'away' | 'busy' | 'offline';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar_url: string;
  role: UserRole;
  status: AgentStatus;
  department?: string;
  active_conversations: number;
  resolved_conversations: number;
  avg_response_time_sec: number;
  avg_resolution_time_min: number;
  customer_rating: number;
  last_seen_at: string;
  created_at: string;
  updated_at: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  customer_id: string;
  avatar_url?: string;
  tags: string[];
  assigned_agent_id?: string;
  notes: string;
  total_conversations: number;
  open_conversations: number;
  created_at: string;
  updated_at: string;
}

export type ConversationStatus = 'new' | 'open' | 'pending' | 'waiting_for_customer' | 'resolved' | 'closed' | 'escalated';
export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';
export type ChannelType = 'whatsapp' | 'email' | 'sms' | 'webchat';
export type IssueCategory = 
  | 'Technical Support' 
  | 'Billing' 
  | 'Account' 
  | 'Website' 
  | 'WhatsApp' 
  | 'Orders' 
  | 'General Enquiry' 
  | 'Complaint' 
  | 'Other';

export interface Conversation {
  id: string;
  contact_id: string;
  assigned_agent_id?: string;
  status: ConversationStatus;
  priority: PriorityLevel;
  category: IssueCategory;
  channel: ChannelType;
  subject: string;
  last_message_content?: string;
  last_message_at: string;
  unread_count: number;
  first_response_at?: string;
  resolved_at?: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  // Joined fields
  contact?: Contact;
  assigned_agent?: User;
}

export type MessageSenderType = 'customer' | 'agent' | 'system' | 'bot';
export type MessageType = 'text' | 'image' | 'video' | 'audio' | 'document' | 'location' | 'template' | 'interactive' | 'system' | 'internal_note';
export type DeliveryStatus = 'pending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface Message {
  id: string;
  conversation_id: string;
  contact_id?: string;
  sender_type: MessageSenderType;
  sender_id?: string;
  sender_name?: string;
  message_type: MessageType;
  content: string;
  media_url?: string;
  media_name?: string;
  media_mime?: string;
  whatsapp_message_id?: string;
  delivery_status: DeliveryStatus;
  is_internal_note: boolean;
  metadata?: Record<string, any>;
  created_at: string;
  delivered_at?: string;
  read_at?: string;
}

export type TicketStatus = 'open' | 'in_progress' | 'waiting_on_customer' | 'resolved' | 'closed';

export interface Ticket {
  id: string;
  ticket_number: string;
  conversation_id?: string;
  contact_id: string;
  assigned_agent_id?: string;
  title: string;
  description: string;
  category: IssueCategory;
  priority: PriorityLevel;
  status: TicketStatus;
  sla_due_at: string;
  is_sla_breached: boolean;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  contact?: Contact;
  assigned_agent?: User;
}

export interface QuickReply {
  id: string;
  name: string;
  shortcut: string;
  category: string;
  content: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export type BroadcastStatus = 'draft' | 'scheduled' | 'sending' | 'completed' | 'failed';

export interface Broadcast {
  id: string;
  name: string;
  template_name: string;
  target_audience: string;
  recipient_count: number;
  sent_count: number;
  delivered_count: number;
  read_count: number;
  failed_count: number;
  status: BroadcastStatus;
  scheduled_at?: string;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  description?: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id?: string;
  type: 'new_message' | 'assignment' | 'escalation' | 'sla_warning' | 'sla_breached' | 'ticket_created' | 'system';
  title: string;
  message: string;
  link?: string;
  read_at?: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id?: string;
  user_name: string;
  action: string;
  entity_type: 'conversation' | 'message' | 'contact' | 'ticket' | 'agent' | 'quick_reply' | 'broadcast' | 'whatsapp' | 'settings';
  entity_id?: string;
  description: string;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface WhatsAppAccount {
  id: string;
  business_account_id: string;
  phone_number_id: string;
  display_name: string;
  phone_number: string;
  status: 'connected' | 'disconnected' | 'error';
  last_sync_at: string;
  error_message?: string;
  created_at: string;
  updated_at: string;
}

export interface WhatsAppTemplate {
  id: string;
  name: string;
  language: string;
  category: string;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  header_text?: string;
  body_text: string;
  footer_text?: string;
  buttons?: Array<{ type: 'QUICK_REPLY' | 'URL' | 'PHONE_NUMBER'; text: string; url?: string }>;
  example_variables?: string[];
  created_at: string;
}

export interface SystemSettings {
  company_name: string;
  logo_url: string;
  support_email: string;
  support_phone: string;
  timezone: string;
  business_hours: {
    start: string;
    end: string;
    work_days: number[]; // 1=Mon, 7=Sun
  };
  sla_config: {
    urgent_first_response_min: number;
    high_first_response_min: number;
    normal_first_response_min: number;
    urgent_resolution_hours: number;
    high_resolution_hours: number;
    normal_resolution_hours: number;
  };
  assignment_strategy: 'round_robin' | 'least_active' | 'skill_based' | 'manual';
  after_hours_auto_reply: boolean;
  after_hours_message: string;
}
