import { Router } from 'express';
import { db } from '../config/database.js';
import { Ticket } from '../types/index.js';
import { socketHub } from '../websocket/socketServer.js';
import { AuditService } from '../services/audit.service.js';
import { SLAService } from '../services/sla.service.js';

export const ticketRouter = Router();

function hydrateTicket(t: Ticket) {
  const contacts = db.get('contacts');
  const users = db.get('users');
  return {
    ...t,
    contact: contacts.find((c) => c.id === t.contact_id),
    assigned_agent: users.find((u) => u.id === t.assigned_agent_id),
  };
}

ticketRouter.get('/', (req, res) => {
  SLAService.checkBreaches();
  const { status, priority, category, agent_id } = req.query;
  let tickets = db.get('tickets');

  if (status && status !== 'all') {
    tickets = tickets.filter((t) => t.status === status);
  }
  if (priority && priority !== 'all') {
    tickets = tickets.filter((t) => t.priority === priority);
  }
  if (category && category !== 'all') {
    tickets = tickets.filter((t) => t.category === category);
  }
  if (agent_id && agent_id !== 'all') {
    tickets = tickets.filter((t) => t.assigned_agent_id === agent_id);
  }

  // Sort by priority and created_at
  const priorityWeight: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
  tickets.sort((a, b) => (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0));

  res.json({ success: true, count: tickets.length, tickets: tickets.map(hydrateTicket) });
});

ticketRouter.post('/', (req, res) => {
  const { contact_id, title, description, category, priority, assigned_agent_id, conversation_id } = req.body;
  if (!contact_id || !title) {
    return res.status(400).json({ success: false, error: 'Contact and Title are required' });
  }

  const tickets = db.get('tickets');
  const ticketNumber = `TICK-${Math.floor(1000 + Math.random() * 9000)}`;
  const slaDueDate = SLAService.calculateDueDate(priority || 'medium', false);

  const newTicket: Ticket = {
    id: `tkt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    ticket_number: ticketNumber,
    conversation_id,
    contact_id,
    assigned_agent_id,
    title,
    description: description || '',
    category: category || 'General Enquiry',
    priority: priority || 'medium',
    status: 'open',
    sla_due_at: slaDueDate,
    is_sla_breached: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  tickets.unshift(newTicket);
  db.set('tickets', tickets);

  AuditService.log({
    user_name: 'Agent',
    action: 'CREATE_TICKET',
    entity_type: 'ticket',
    entity_id: newTicket.id,
    description: `Created ticket ${ticketNumber}: "${title}"`,
  });

  const hydrated = hydrateTicket(newTicket);
  socketHub.broadcast('TICKET_UPDATED', hydrated);
  res.status(201).json({ success: true, ticket: hydrated });
});

ticketRouter.patch('/:id', (req, res) => {
  const tickets = db.get('tickets');
  const ticket = tickets.find((t) => t.id === req.params.id);
  if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found' });

  const allowed = ['status', 'priority', 'category', 'assigned_agent_id', 'title', 'description'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      (ticket as any)[key] = req.body[key];
    }
  }

  if (req.body.status === 'resolved' && !ticket.resolved_at) {
    ticket.resolved_at = new Date().toISOString();
  }

  ticket.updated_at = new Date().toISOString();
  db.set('tickets', tickets);

  AuditService.log({
    user_name: req.body.user_name || 'Agent',
    action: 'UPDATE_TICKET',
    entity_type: 'ticket',
    entity_id: ticket.id,
    description: `Updated status of ticket ${ticket.ticket_number} to ${ticket.status.toUpperCase()}`,
  });

  const hydrated = hydrateTicket(ticket);
  socketHub.broadcast('TICKET_UPDATED', hydrated);
  res.json({ success: true, ticket: hydrated });
});
