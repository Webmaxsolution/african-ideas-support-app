import { Router } from 'express';
import { db } from '../config/database.js';
import { QuickReply } from '../types/index.js';
import { AuditService } from '../services/audit.service.js';

export const quickReplyRouter = Router();

quickReplyRouter.get('/', (req, res) => {
  const { category, search } = req.query;
  let replies = db.get('quick_replies');

  if (category && category !== 'all') {
    replies = replies.filter((r) => r.category.toLowerCase() === String(category).toLowerCase());
  }

  if (search) {
    const q = String(search).toLowerCase();
    replies = replies.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.shortcut.toLowerCase().includes(q) ||
        r.content.toLowerCase().includes(q)
    );
  }

  res.json({ success: true, count: replies.length, quick_replies: replies });
});

quickReplyRouter.post('/', (req, res) => {
  const { name, shortcut, category, content, created_by } = req.body;
  if (!name || !shortcut || !content) {
    return res.status(400).json({ success: false, error: 'Name, shortcut, and content are required' });
  }

  const replies = db.get('quick_replies');
  const newReply: QuickReply = {
    id: `qr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    shortcut: shortcut.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
    category: category || 'General',
    content,
    created_by: created_by || 'Admin',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  replies.push(newReply);
  db.set('quick_replies', replies);

  AuditService.log({
    user_name: created_by || 'Admin',
    action: 'CREATE_QUICK_REPLY',
    entity_type: 'quick_reply',
    entity_id: newReply.id,
    description: `Created quick reply /${newReply.shortcut} ("${newReply.name}")`,
  });

  res.status(201).json({ success: true, quick_reply: newReply });
});

quickReplyRouter.patch('/:id', (req, res) => {
  const replies = db.get('quick_replies');
  const reply = replies.find((r) => r.id === req.params.id);
  if (!reply) return res.status(404).json({ success: false, error: 'Quick reply not found' });

  const fields = ['name', 'shortcut', 'category', 'content'];
  for (const f of fields) {
    if (req.body[f] !== undefined) {
      (reply as any)[f] = req.body[f];
    }
  }
  reply.updated_at = new Date().toISOString();
  db.set('quick_replies', replies);

  res.json({ success: true, quick_reply: reply });
});

quickReplyRouter.delete('/:id', (req, res) => {
  let replies = db.get('quick_replies');
  const reply = replies.find((r) => r.id === req.params.id);
  if (!reply) return res.status(404).json({ success: false, error: 'Quick reply not found' });

  replies = replies.filter((r) => r.id !== req.params.id);
  db.set('quick_replies', replies);

  AuditService.log({
    user_name: 'Admin',
    action: 'DELETE_QUICK_REPLY',
    entity_type: 'quick_reply',
    entity_id: req.params.id,
    description: `Deleted quick reply /${reply.shortcut}`,
  });

  res.json({ success: true, message: 'Quick reply deleted' });
});
