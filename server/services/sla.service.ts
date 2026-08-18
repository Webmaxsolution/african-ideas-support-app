import { db } from '../config/database.js';
import { Ticket, Conversation, AppNotification } from '../types/index.js';
import { socketHub } from '../websocket/socketServer.js';

export class SLAService {
  public static calculateDueDate(priority: string, isFirstResponse: boolean = false): string {
    const settings = db.get('system_settings');
    const now = Date.now();
    const sla = settings.sla_config;

    let minutes = 60; // fallback

    if (isFirstResponse) {
      if (priority === 'urgent') minutes = sla.urgent_first_response_min;
      else if (priority === 'high') minutes = sla.high_first_response_min;
      else minutes = sla.normal_first_response_min;
    } else {
      if (priority === 'urgent') minutes = sla.urgent_resolution_hours * 60;
      else if (priority === 'high') minutes = sla.high_resolution_hours * 60;
      else minutes = sla.normal_resolution_hours * 60;
    }

    return new Date(now + minutes * 60 * 1000).toISOString();
  }

  public static checkBreaches() {
    const tickets = db.get('tickets');
    const now = new Date().toISOString();
    let updated = false;

    for (const ticket of tickets) {
      if (ticket.status !== 'resolved' && ticket.status !== 'closed') {
        if (!ticket.is_sla_breached && ticket.sla_due_at && ticket.sla_due_at < now) {
          ticket.is_sla_breached = true;
          ticket.updated_at = now;
          updated = true;

          // Emit notification
          const notifications = db.get('notifications');
          const newNotif: AppNotification = {
            id: `notif_sla_${Date.now()}`,
            user_id: ticket.assigned_agent_id,
            type: 'sla_breached',
            title: `⚠️ SLA Breached: Ticket ${ticket.ticket_number}`,
            message: `Resolution target has been exceeded for ${ticket.title}`,
            link: '/tickets',
            created_at: now,
          };
          db.set('notifications', [newNotif, ...notifications]);
          socketHub.broadcast('NOTIFICATION_ADDED', newNotif);
          socketHub.broadcast('TICKET_UPDATED', ticket);
        }
      }
    }

    if (updated) {
      db.set('tickets', tickets);
    }
  }
}
