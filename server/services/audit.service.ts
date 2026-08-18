import { db } from '../config/database.js';
import { ActivityLog } from '../types/index.js';

export class AuditService {
  public static log(entry: {
    user_id?: string;
    user_name: string;
    action: string;
    entity_type: ActivityLog['entity_type'];
    entity_id?: string;
    description: string;
    metadata?: Record<string, any>;
  }): ActivityLog {
    const logs = db.get('activity_logs');
    const newLog: ActivityLog = {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      user_id: entry.user_id,
      user_name: entry.user_name || 'System',
      action: entry.action,
      entity_type: entry.entity_type,
      entity_id: entry.entity_id,
      description: entry.description,
      metadata: entry.metadata,
      created_at: new Date().toISOString(),
    };

    // Keep latest 200 logs
    const updated = [newLog, ...logs].slice(0, 200);
    db.set('activity_logs', updated);
    return newLog;
  }
}
