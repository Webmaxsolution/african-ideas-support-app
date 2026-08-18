import { Router } from 'express';
import { db } from '../config/database.js';

export const activityRouter = Router();

activityRouter.get('/', (req, res) => {
  const { entity_type, action, search } = req.query;
  let logs = db.get('activity_logs');

  if (entity_type && entity_type !== 'all') {
    logs = logs.filter((l) => l.entity_type === entity_type);
  }
  if (action && action !== 'all') {
    logs = logs.filter((l) => l.action.toLowerCase() === String(action).toLowerCase());
  }
  if (search) {
    const q = String(search).toLowerCase();
    logs = logs.filter((l) => l.description.toLowerCase().includes(q) || l.user_name.toLowerCase().includes(q));
  }

  res.json({ success: true, count: logs.length, logs });
});
