import { db } from '../config/database.js';
import {
  Message,
  Conversation,
  Contact,
  AppNotification,
  WhatsAppAccount,
  WhatsAppTemplate,
} from '../types/index.js';
import { socketHub } from '../websocket/socketServer.js';
import { AuditService } from './audit.service.js';
import { AssignmentService } from './assignment.service.js';
import { SharePointService } from './sharepoint.service.js';

export interface IncomingWhatsAppPayload {
  from: string; // e.g. "+27 82 123 4567"
  name?: string;
  body: string;
  message_type?: 'text' | 'image' | 'document' | 'audio' | 'location';
  media_url?: string;
  media_name?: string;
  whatsapp_message_id?: string;
}

export class WhatsAppService {
  public static verifyWebhook(mode: string, token: string, challenge: string): string | null {
    const expectedToken = process.env.META_VERIFY_TOKEN || 'african_ideas_verify_secret_2026';
    if (mode === 'subscribe' && token === expectedToken) {
      return challenge;
    }
    return null;
  }

  public static async processIncomingMessage(payload: IncomingWhatsAppPayload): Promise<{
    contact: Contact;
    conversation: Conversation;
    message: Message;
  }> {
    const phone = payload.from.trim();
    const contacts = db.get('contacts');
    const conversations = db.get('conversations');
    const messages = db.get('messages');
    const notifications = db.get('notifications');
    const users = db.get('users');

    // 1. Find or create contact
    let contact = contacts.find((c) => c.phone.replace(/\D/g, '') === phone.replace(/\D/g, ''));
    const isNewContact = !contact;

    if (!contact) {
      contact = {
        id: `cnt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: payload.name || `WhatsApp User (${phone.slice(-4)})`,
        phone: phone,
        email: `${(payload.name || 'user').toLowerCase().replace(/\s+/g, '')}@client.africanideas.co.za`,
        company: 'Individual Contact',
        customer_id: `CUST-${Math.floor(1000 + Math.random() * 9000)}`,
        avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(payload.name || phone)}`,
        tags: ['New Contact', 'WhatsApp Inbound'],
        notes: 'Contact initiated via WhatsApp Cloud webhook.',
        total_conversations: 1,
        open_conversations: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      contacts.unshift(contact);
    } else {
      contact.total_conversations += 1;
      contact.open_conversations += 1;
      contact.updated_at = new Date().toISOString();
    }
    db.set('contacts', contacts);

    // 2. Find active conversation or create new one
    let conversation = conversations.find(
      (c) => c.contact_id === contact!.id && c.status !== 'resolved' && c.status !== 'closed'
    );

    const isNewConv = !conversation;
    if (!conversation) {
      const assignedAgent = AssignmentService.assignNextAgent('General Enquiry');
      conversation = {
        id: `conv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        contact_id: contact.id,
        assigned_agent_id: assignedAgent ? assignedAgent.id : undefined,
        status: 'new',
        priority: 'medium',
        category: 'General Enquiry',
        channel: 'whatsapp',
        subject: payload.body.length > 50 ? payload.body.substring(0, 47) + '...' : payload.body,
        last_message_content: payload.body,
        last_message_at: new Date().toISOString(),
        unread_count: 1,
        tags: ['WhatsApp'],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      conversations.unshift(conversation);

      if (assignedAgent) {
        assignedAgent.active_conversations = (assignedAgent.active_conversations || 0) + 1;
        db.set('users', users);
      }
    } else {
      conversation.last_message_content = payload.body;
      conversation.last_message_at = new Date().toISOString();
      conversation.unread_count = (conversation.unread_count || 0) + 1;
      conversation.updated_at = new Date().toISOString();
      if (conversation.status === 'pending' || conversation.status === 'waiting_for_customer') {
        conversation.status = 'open';
      }
    }
    db.set('conversations', conversations);

    // 3. Store message
    const message: Message = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      conversation_id: conversation.id,
      contact_id: contact.id,
      sender_type: 'customer',
      sender_name: contact.name,
      message_type: payload.message_type || 'text',
      content: payload.body,
      media_url: payload.media_url,
      media_name: payload.media_name,
      whatsapp_message_id: payload.whatsapp_message_id || `wamid.${Date.now()}`,
      delivery_status: 'delivered',
      is_internal_note: false,
      created_at: new Date().toISOString(),
      delivered_at: new Date().toISOString(),
    };
    messages.push(message);
    db.set('messages', messages);

    // 4. Create Notification
    const notif: AppNotification = {
      id: `notif_${Date.now()}`,
      user_id: conversation.assigned_agent_id,
      type: 'new_message',
      title: `WhatsApp message from ${contact.name}`,
      message: payload.body.length > 80 ? payload.body.substring(0, 77) + '...' : payload.body,
      link: `/conversations/${conversation.id}`,
      created_at: new Date().toISOString(),
    };
    notifications.unshift(notif);
    db.set('notifications', notifications.slice(0, 100));

    // 5. Activity log
    AuditService.log({
      user_name: contact.name,
      action: 'INCOMING_WHATSAPP_MESSAGE',
      entity_type: 'message',
      entity_id: message.id,
      description: `Received WhatsApp message from ${contact.name} (${contact.phone}): "${payload.body.substring(0, 50)}"`,
      metadata: { conversation_id: conversation.id, phone: contact.phone },
    });

    // 6. Broadcast Real-Time updates
    const hydratedConv = {
      ...conversation,
      contact,
      assigned_agent: users.find((u) => u.id === conversation!.assigned_agent_id),
    };

    socketHub.broadcast('NEW_MESSAGE', { message, conversation: hydratedConv });
    socketHub.broadcast('CONVERSATION_UPDATED', hydratedConv);
    socketHub.broadcast('NOTIFICATION_ADDED', notif);

    // Asynchronously sync snapshot to SharePoint List
    SharePointService.syncDataToSharePoint().catch((err) =>
      console.warn('[SharePoint] Auto-sync warning:', err.message)
    );

    return { contact, conversation: hydratedConv, message };
  }

  public static async sendWhatsAppMessage(data: {
    conversation_id: string;
    sender_id: string;
    sender_name: string;
    content: string;
    message_type?: Message['message_type'];
    media_url?: string;
    media_name?: string;
  }): Promise<Message> {
    const conversations = db.get('conversations');
    const messages = db.get('messages');
    const contacts = db.get('contacts');
    const users = db.get('users');

    const conversation = conversations.find((c) => c.id === data.conversation_id);
    if (!conversation) throw new Error('Conversation not found');

    const contact = contacts.find((c) => c.id === conversation.contact_id);

    const message: Message = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      conversation_id: conversation.id,
      sender_type: 'agent',
      sender_id: data.sender_id,
      sender_name: data.sender_name,
      message_type: data.message_type || 'text',
      content: data.content,
      media_url: data.media_url,
      media_name: data.media_name,
      whatsapp_message_id: `wamid.out.${Date.now()}`,
      delivery_status: 'delivered',
      is_internal_note: false,
      created_at: new Date().toISOString(),
      delivered_at: new Date().toISOString(),
    };
    messages.push(message);
    db.set('messages', messages);

    // Update conversation
    conversation.last_message_content = data.content;
    conversation.last_message_at = new Date().toISOString();
    conversation.unread_count = 0;
    if (!conversation.first_response_at) {
      conversation.first_response_at = new Date().toISOString();
    }
    if (conversation.status === 'new') {
      conversation.status = 'open';
    }
    conversation.updated_at = new Date().toISOString();
    db.set('conversations', conversations);

    // Update agent metrics
    const agent = users.find((u) => u.id === data.sender_id);
    if (agent) {
      agent.updated_at = new Date().toISOString();
      db.set('users', users);
    }

    AuditService.log({
      user_id: data.sender_id,
      user_name: data.sender_name,
      action: 'SEND_WHATSAPP_MESSAGE',
      entity_type: 'message',
      entity_id: message.id,
      description: `Agent ${data.sender_name} replied to ${contact?.name || 'Customer'}: "${data.content.substring(0, 60)}"`,
      metadata: { conversation_id: conversation.id, recipient_phone: contact?.phone },
    });

    const hydratedConv = {
      ...conversation,
      contact,
      assigned_agent: agent,
    };

    socketHub.broadcast('NEW_MESSAGE', { message, conversation: hydratedConv });
    socketHub.broadcast('CONVERSATION_UPDATED', hydratedConv);

    // Asynchronously sync snapshot to SharePoint List
    SharePointService.syncDataToSharePoint().catch((err) =>
      console.warn('[SharePoint] Auto-sync warning:', err.message)
    );

    return message;
  }

  public static expandTemplate(templateText: string, variables: Record<string, string>): string {
    let output = templateText;
    for (const [key, val] of Object.entries(variables)) {
      output = output.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), val);
    }
    return output;
  }
}
