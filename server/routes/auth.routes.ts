import { Router } from 'express';
import { db } from '../config/database.js';
import { socketHub } from '../websocket/socketServer.js';
import { AuditService } from '../services/audit.service.js';

export const authRouter = Router();

// Current active session (defaulting to Super Admin Xiyimo Baloyi or current chosen user)
let currentUserId = 'usr_admin_01';

authRouter.get('/me', (req, res) => {
  const users = db.get('users');
  const user = users.find((u) => u.id === currentUserId) || users[0];
  res.json({ success: true, user });
});

authRouter.post('/login', (req, res) => {
  const { userId } = req.body;
  const users = db.get('users');
  const user = users.find((u) => u.id === userId);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }
  currentUserId = user.id;
  user.last_seen_at = new Date().toISOString();
  db.set('users', users);
  
  AuditService.log({
    user_id: user.id,
    user_name: user.name,
    action: 'USER_LOGIN',
    entity_type: 'agent',
    entity_id: user.id,
    description: `${user.name} logged into the support dashboard with role ${user.role}`,
  });

  res.json({ success: true, user });
});

authRouter.post('/status', (req, res) => {
  const { status } = req.body;
  const users = db.get('users');
  const user = users.find((u) => u.id === currentUserId);
  if (!user) return res.status(404).json({ success: false, error: 'User not found' });

  const prevStatus = user.status;
  user.status = status;
  user.updated_at = new Date().toISOString();
  db.set('users', users);

  AuditService.log({
    user_id: user.id,
    user_name: user.name,
    action: 'AGENT_STATUS_CHANGE',
    entity_type: 'agent',
    entity_id: user.id,
    description: `${user.name} changed status from ${prevStatus} to ${status}`,
  });

  socketHub.broadcast('AGENT_STATUS_CHANGED', { user_id: user.id, status });
  res.json({ success: true, user });
});

authRouter.get('/users', (req, res) => {
  const users = db.get('users');
  res.json({ success: true, users });
});
