import { Router } from 'express';
import { db } from '../config/database.js';
import { Conversation, Ticket } from '../types/index.js';
import { socketHub } from '../websocket/socketServer.js';
import { AuditService } from '../services/audit.service.js';
import { SLAService } from '../services/sla.service.js';

export const conversationRouter = Router();

// Hydrate helper
function hydrateConversation(c: Conversation) {
  const contacts = db.get('contacts');
  const users = db.get('users');
  return {
    ...c,
    contact: contacts.find((ct) => ct.id === c.contact_id),
    assigned_agent: users.find((u) => u.id === c.assigned_agent_id),
  };
}

conversationRouter.get('/', (req, res) => {
  const { status, priority, category, agent_id, search, tag } = req.query;
  let conversations = db.get('conversations');
  const contacts = db.get('contacts');

  // Filter
  if (status && status !== 'all') {
    conversations = conversations.filter((c) => c.status === status);
  }
  if (priority && priority !== 'all') {
    conversations = conversations.filter((c) => c.priority === priority);
  }
  if (category && category !== 'all') {
    conversations = conversations.filter((c) => c.category === category);
  }
  if (agent_id && agent_id !== 'all') {
    if (agent_id === 'unassigned') {
      conversations = conversations.filter((c) => !c.assigned_agent_id);
    } else {
      conversations = conversations.filter((c) => c.assigned_agent_id === agent_id);
    }
  }
  if (tag) {
    conversations = conversations.filter((c) => c.tags.includes(String(tag)));
  }

  // Search by contact name, phone, or message/subject
  if (search) {
    const q = String(search).toLowerCase();
    conversations = conversations.filter((c) => {
      const contact = contacts.find((ct) => ct.id === c.contact_id);
      const matchName = contact?.name.toLowerCase().includes(q);
      const matchPhone = contact?.phone.toLowerCase().includes(q);
      const matchSubject = c.subject.toLowerCase().includes(q);
      const matchContent = c.last_message_content?.toLowerCase().includes(q);
      return matchName || matchPhone || matchSubject || matchContent;
    });
  }

  // Sort by last_message_at desc
  conversations.sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime());

  const hydrated = conversations.map(hydrateConversation);
  res.json({ success: true, count: hydrated.length, conversations: hydrated });
});

conversationRouter.get('/:id', (req, res) => {
  const conversations = db.get('conversations');
  const conv = conversations.find((c) => c.id === req.params.id);
  if (!conv) return res.status(404).json({ success: false, error: 'Conversation not found' });

  // Mark unread as 0 when viewed
  if (conv.unread_count > 0) {
    conv.unread_count = 0;
    db.set('conversations', conversations);
    socketHub.broadcast('CONVERSATION_UPDATED', hydrateConversation(conv));
  }

  const messages = db.get('messages').filter((m) => m.conversation_id === conv.id);
  messages.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  res.json({
    success: true,
    conversation: hydrateConversation(conv),
    messages,
  });
});

conversationRouter.post('/', (req, res) => {
  const { contact_id, subject, initial_message, priority, category, assigned_agent_id, tags } = req.body;
  const contacts = db.get('contacts');
  const contact = contacts.find((c) => c.id === contact_id);
  if (!contact) return res.status(404).json({ success: false, error: 'Contact not found' });

  const conversations = db.get('conversations');
  const newConv: Conversation = {
    id: `conv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    contact_id,
    assigned_agent_id,
    status: 'new',
    priority: priority || 'medium',
    category: category || 'General Enquiry',
    channel: 'whatsapp',
    subject: subject || 'New Customer Conversation',
    last_message_content: initial_message || 'Conversation initiated',
    last_message_at: new Date().toISOString(),
    unread_count: 0,
    tags: tags || ['Direct Outbound'],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  conversations.unshift(newConv);
  db.set('conversations', conversations);

  contact.total_conversations += 1;
  contact.open_conversations += 1;
  db.set('contacts', contacts);

  const hydrated = hydrateConversation(newConv);
  socketHub.broadcast('CONVERSATION_UPDATED', hydrated);

  AuditService.log({
    user_name: 'Agent',
    action: 'CREATE_CONVERSATION',
    entity_type: 'conversation',
    entity_id: newConv.id,
    description: `Created new conversation with ${contact.name}`,
  });

  res.status(201).json({ success: true, conversation: hydrated });
});

conversationRouter.patch('/:id', (req, res) => {
  const conversations = db.get('conversations');
  const conv = conversations.find((c) => c.id === req.params.id);
  if (!conv) return res.status(404).json({ success: false, error: 'Conversation not found' });

  const allowed = ['status', 'priority', 'category', 'tags', 'subject', 'assigned_agent_id'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      (conv as any)[key] = req.body[key];
    }
  }
  conv.updated_at = new Date().toISOString();
  db.set('conversations', conversations);

  const hydrated = hydrateConversation(conv);
  socketHub.broadcast('CONVERSATION_UPDATED', hydrated);

  AuditService.log({
    user_name: 'Agent',
    action: 'UPDATE_CONVERSATION',
    entity_type: 'conversation',
    entity_id: conv.id,
    description: `Updated conversation #${conv.id} properties`,
  });

  res.json({ success: true, conversation: hydrated });
});

conversationRouter.post('/:id/assign', (req, res) => {
  const { agent_id, agent_name, assigner_name } = req.body;
  const conversations = db.get('conversations');
  const users = db.get('users');
  const conv = conversations.find((c) => c.id === req.params.id);
  if (!conv) return res.status(404).json({ success: false, error: 'Conversation not found' });

  const targetAgent = users.find((u) => u.id === agent_id);
  conv.assigned_agent_id = agent_id;
  conv.updated_at = new Date().toISOString();
  db.set('conversations', conversations);

  AuditService.log({
    user_name: assigner_name || 'Admin',
    action: 'ASSIGN_CONVERSATION',
    entity_type: 'conversation',
    entity_id: conv.id,
    description: `${assigner_name || 'Admin'} assigned conversation #${conv.id} to ${targetAgent?.name || agent_name || 'Agent'}`,
  });

  const hydrated = hydrateConversation(conv);
  socketHub.broadcast('CONVERSATION_UPDATED', hydrated);
  res.json({ success: true, conversation: hydrated });
});

conversationRouter.post('/:id/resolve', (req, res) => {
  const { resolver_name } = req.body;
  const conversations = db.get('conversations');
  const contacts = db.get('contacts');
  const users = db.get('users');

  const conv = conversations.find((c) => c.id === req.params.id);
  if (!conv) return res.status(404).json({ success: false, error: 'Conversation not found' });

  conv.status = 'resolved';
  conv.resolved_at = new Date().toISOString();
  conv.updated_at = new Date().toISOString();
  db.set('conversations', conversations);

  const contact = contacts.find((c) => c.id === conv.contact_id);
  if (contact && contact.open_conversations > 0) {
    contact.open_conversations -= 1;
    db.set('contacts', contacts);
  }

  if (conv.assigned_agent_id) {
    const agent = users.find((u) => u.id === conv.assigned_agent_id);
    if (agent) {
      agent.active_conversations = Math.max(0, (agent.active_conversations || 1) - 1);
      agent.resolved_conversations = (agent.resolved_conversations || 0) + 1;
      db.set('users', users);
    }
  }

  AuditService.log({
    user_name: resolver_name || 'Agent',
    action: 'RESOLVE_CONVERSATION',
    entity_type: 'conversation',
    entity_id: conv.id,
    description: `Conversation #${conv.id} marked as Resolved by ${resolver_name || 'Agent'}`,
  });

  const hydrated = hydrateConversation(conv);
  socketHub.broadcast('CONVERSATION_UPDATED', hydrated);
  res.json({ success: true, conversation: hydrated });
});

conversationRouter.post('/:id/reopen', (req, res) => {
  const conversations = db.get('conversations');
  const conv = conversations.find((c) => c.id === req.params.id);
  if (!conv) return res.status(404).json({ success: false, error: 'Conversation not found' });

  conv.status = 'open';
  conv.resolved_at = undefined;
  conv.updated_at = new Date().toISOString();
  db.set('conversations', conversations);

  const hydrated = hydrateConversation(conv);
  socketHub.broadcast('CONVERSATION_UPDATED', hydrated);
  res.json({ success: true, conversation: hydrated });
});

conversationRouter.post('/:id/escalate', (req, res) => {
  const { title, description, priority, category, assigned_agent_id, user_name } = req.body;
  const conversations = db.get('conversations');
  const tickets = db.get('tickets');
  const conv = conversations.find((c) => c.id === req.params.id);
  if (!conv) return res.status(404).json({ success: false, error: 'Conversation not found' });

  conv.status = 'escalated';
  conv.priority = priority || 'urgent';
  conv.updated_at = new Date().toISOString();
  db.set('conversations', conversations);

  const ticketNumber = `TICK-${Math.floor(1000 + Math.random() * 9000)}`;
  const slaDueDate = SLAService.calculateDueDate(conv.priority, false);

  const newTicket: Ticket = {
    id: `tkt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    ticket_number: ticketNumber,
    conversation_id: conv.id,
    contact_id: conv.contact_id,
    assigned_agent_id: assigned_agent_id || conv.assigned_agent_id,
    title: title || `Escalation: ${conv.subject}`,
    description: description || `Escalated from WhatsApp conversation #${conv.id}`,
    category: category || conv.category,
    priority: conv.priority,
    status: 'open',
    sla_due_at: slaDueDate,
    is_sla_breached: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  tickets.unshift(newTicket);
  db.set('tickets', tickets);

  AuditService.log({
    user_name: user_name || 'Manager',
    action: 'ESCALATE_CONVERSATION',
    entity_type: 'ticket',
    entity_id: newTicket.id,
    description: `Escalated conversation #${conv.id} to Ticket ${ticketNumber} (${newTicket.priority.toUpperCase()})`,
  });

  const hydrated = hydrateConversation(conv);
  socketHub.broadcast('CONVERSATION_UPDATED', hydrated);
  socketHub.broadcast('TICKET_UPDATED', newTicket);

  res.status(201).json({ success: true, conversation: hydrated, ticket: newTicket });
});
