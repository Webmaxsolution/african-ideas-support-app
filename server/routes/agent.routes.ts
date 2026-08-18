import { Router } from 'express';
import { db } from '../config/database.js';
import { User } from '../types/index.js';
import { socketHub } from '../websocket/socketServer.js';
import { AuditService } from '../services/audit.service.js';

export const agentRouter = Router();

agentRouter.get('/', (req, res) => {
  const users = db.get('users');
  res.json({ success: true, count: users.length, agents: users });
});

agentRouter.get('/:id', (req, res) => {
  const users = db.get('users');
  const user = users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ success: false, error: 'Agent not found' });

  const assignedConversations = db.get('conversations').filter((c) => c.assigned_agent_id === user.id);
  const assignedTickets = db.get('tickets').filter((t) => t.assigned_agent_id === user.id);

  res.json({
    success: true,
    agent: user,
    active_conversations_list: assignedConversations,
    assigned_tickets_list: assignedTickets,
  });
});

agentRouter.post('/', (req, res) => {
  const { name, email, role, department } = req.body;
  if (!name || !email) {
    return res.status(400).json({ success: false, error: 'Name and Email are required' });
  }

  const users = db.get('users');
  const newAgent: User = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    email,
    avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
    role: role || 'support_agent',
    status: 'offline',
    department: department || 'General Support',
    active_conversations: 0,
    resolved_conversations: 0,
    avg_response_time_sec: 120,
    avg_resolution_time_min: 15,
    customer_rating: 5.0,
    last_seen_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  users.push(newAgent);
  db.set('users', users);

  AuditService.log({
    user_name: 'Admin',
    action: 'CREATE_AGENT',
    entity_type: 'agent',
    entity_id: newAgent.id,
    description: `Added new support team member ${name} (${role})`,
  });

  res.status(201).json({ success: true, agent: newAgent });
});

agentRouter.patch('/:id', (req, res) => {
  const users = db.get('users');
  const user = users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ success: false, error: 'Agent not found' });

  const fields = ['name', 'email', 'role', 'status', 'department'];
  for (const f of fields) {
    if (req.body[f] !== undefined) {
      (user as any)[f] = req.body[f];
    }
  }
  user.updated_at = new Date().toISOString();
  db.set('users', users);

  AuditService.log({
    user_name: 'Admin',
    action: 'UPDATE_AGENT',
    entity_type: 'agent',
    entity_id: user.id,
    description: `Updated agent profile details for ${user.name}`,
  });

  socketHub.broadcast('AGENT_STATUS_CHANGED', { user_id: user.id, status: user.status });
  res.json({ success: true, agent: user });
});
