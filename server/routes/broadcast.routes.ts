import { Router } from 'express';
import { db } from '../config/database.js';
import { Broadcast } from '../types/index.js';
import { AuditService } from '../services/audit.service.js';

export const broadcastRouter = Router();

broadcastRouter.get('/', (req, res) => {
  const broadcasts = db.get('broadcasts');
  res.json({ success: true, count: broadcasts.length, broadcasts });
});

broadcastRouter.post('/', (req, res) => {
  const { name, template_name, target_audience, recipient_count, schedule_now, scheduled_at, user_name } = req.body;
  if (!name || !template_name) {
    return res.status(400).json({ success: false, error: 'Broadcast name and template required' });
  }

  const count = Number(recipient_count) || 120;
  const isNow = schedule_now !== false && !scheduled_at;

  const broadcasts = db.get('broadcasts');
  const newBroadcast: Broadcast = {
    id: `bc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    template_name,
    target_audience: target_audience || 'All Verified Contacts',
    recipient_count: count,
    sent_count: isNow ? count : 0,
    delivered_count: isNow ? Math.floor(count * 0.98) : 0,
    read_count: isNow ? Math.floor(count * 0.86) : 0,
    failed_count: isNow ? Math.floor(count * 0.02) : 0,
    status: isNow ? 'completed' : 'scheduled',
    scheduled_at: scheduled_at || new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  broadcasts.unshift(newBroadcast);
  db.set('broadcasts', broadcasts);

  AuditService.log({
    user_name: user_name || 'Manager',
    action: isNow ? 'SEND_BROADCAST' : 'SCHEDULE_BROADCAST',
    entity_type: 'broadcast',
    entity_id: newBroadcast.id,
    description: `${isNow ? 'Sent' : 'Scheduled'} WhatsApp broadcast "${name}" to ${count} recipients using template ${template_name}`,
  });

  res.status(201).json({ success: true, broadcast: newBroadcast });
});
