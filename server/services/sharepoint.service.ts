import dotenv from 'dotenv';
import { db } from '../config/database.js';
import { User, Ticket } from '../types/index.js';
import { AuditService } from './audit.service.js';

dotenv.config();

const TENANT_ID = process.env.TENANT_ID || '';
const CLIENT_ID = process.env.CLIENT_ID || '';
const CLIENT_SECRET = process.env.CLIENT_SECRET || '';
const SITE_ID = process.env.SHAREPOINT_SITE_ID || '';
const DATA_LIST_ID = process.env.DATA_LIST_ID || '67df843c-4106-40ea-89a4-3632c54fbb34';
const TICKETS_LIST_ID = process.env.TICKETS_LIST_ID || 'b7b47bf3-b0cc-4410-b3e9-1dd51d1c535d';
const STAFF_LIST_ID = process.env.STAFF_LIST_ID || '3644af08-ad78-4cbf-a8ca-4e2b06f2761a';

export class SharePointService {
  private static cachedToken: string | null = null;
  private static tokenExpiry: number = 0;

  public static async getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this.cachedToken && this.tokenExpiry > now + 60000) {
      return this.cachedToken;
    }

    const url = `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`;
    const params = new URLSearchParams();
    params.append('client_id', CLIENT_ID);
    params.append('client_secret', CLIENT_SECRET);
    params.append('scope', 'https://graph.microsoft.com/.default');
    params.append('grant_type', 'client_credentials');

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(`Graph token request failed: ${JSON.stringify(data)}`);
    }

    this.cachedToken = data.access_token;
    this.tokenExpiry = now + (data.expires_in || 3600) * 1000;
    return data.access_token;
  }

  public static async fetchStaffMembers(): Promise<any[]> {
    try {
      const token = await this.getAccessToken();
      const url = `https://graph.microsoft.com/v1.0/sites/${SITE_ID}/lists/${STAFF_LIST_ID}/items?expand=fields`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      return data.value || [];
    } catch (err) {
      console.warn('[SharePoint] Failed to fetch staff members:', err);
      return [];
    }
  }

  public static async syncDataToSharePoint(): Promise<{ success: boolean; message: string }> {
    try {
      const token = await this.getAccessToken();
      const users = db.get('users');
      const tickets = db.get('tickets');
      const conversations = db.get('conversations');
      const contacts = db.get('contacts');

      // Save summary snapshot item to AfricanIdeas_Support_Data list
      const url = `https://graph.microsoft.com/v1.0/sites/${SITE_ID}/lists/${DATA_LIST_ID}/items`;
      const snapshot = {
        fields: {
          Title: `Snapshot - ${new Date().toISOString()}`,
          RecordType: 'AppSnapshot',
          EntityId: `SNAP-${Date.now()}`,
          JsonPayload: JSON.stringify({
            total_conversations: conversations.length,
            total_tickets: tickets.length,
            total_contacts: contacts.length,
            active_agents: users.length,
            synced_at: new Date().toISOString(),
          }),
          LastModifiedTimestamp: new Date().toISOString(),
        },
      };

      await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(snapshot),
      });

      AuditService.log({
        user_name: 'SharePoint Integration',
        action: 'SHAREPOINT_SYNC',
        entity_type: 'settings',
        description: 'Successfully backed up and synchronized support snapshot to SharePoint List AfricanIdeas_Support_Data',
      });

      return {
        success: true,
        message: 'Synchronized live support snapshot to SharePoint list AfricanIdeas_Support_Data',
      };
    } catch (err: any) {
      console.error('[SharePoint] Sync error:', err);
      return { success: false, message: err.message };
    }
  }

  public static async syncStaffToTeam(): Promise<{ success: boolean; importedCount: number }> {
    const staffItems = await this.fetchStaffMembers();
    const users = db.get('users');
    let imported = 0;

    for (const item of staffItems) {
      const fields = item.fields || {};
      const staffName = fields.Title || fields.Name || fields.FullName;
      const email = fields.Email || fields.WorkEmail || `${(staffName || 'staff').toLowerCase().replace(/\s+/g, '')}@africanideas.co.za`;

      if (staffName && !users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        const newUser: User = {
          id: `usr_sp_${item.id}`,
          name: staffName,
          email: email,
          avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(staffName)}`,
          role: 'support_agent',
          status: 'online',
          department: fields.Department || 'Operations & Support',
          active_conversations: 0,
          resolved_conversations: 0,
          avg_response_time_sec: 120,
          avg_resolution_time_min: 15,
          customer_rating: 4.9,
          last_seen_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        users.push(newUser);
        imported++;
      }
    }

    if (imported > 0) {
      db.set('users', users);
    }
    return { success: true, importedCount: imported };
  }
}
