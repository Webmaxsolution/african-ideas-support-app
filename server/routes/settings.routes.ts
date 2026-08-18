import { Router } from 'express';
import { db } from '../config/database.js';
import { AuditService } from '../services/audit.service.js';
import { SharePointService } from '../services/sharepoint.service.js';

export const settingsRouter = Router();

settingsRouter.get('/', (req, res) => {
  const settings = db.get('system_settings');
  res.json({ success: true, settings });
});

settingsRouter.patch('/', (req, res) => {
  const settings = db.get('system_settings');
  const updated = { ...settings, ...req.body };
  db.set('system_settings', updated);

  AuditService.log({
    user_name: 'Admin',
    action: 'UPDATE_SETTINGS',
    entity_type: 'settings',
    description: 'Updated system configurations, business hours, and SLA thresholds',
  });

  res.json({ success: true, settings: updated });
});

settingsRouter.post('/reset-db', (req, res) => {
  db.resetToSeed();
  AuditService.log({
    user_name: 'Admin',
    action: 'RESET_DATABASE',
    entity_type: 'settings',
    description: 'Reset African Ideas database to factory seed data',
  });

  res.json({ success: true, message: 'Database reset to seed data' });
});

settingsRouter.get('/sharepoint/status', (req, res) => {
  res.json({
    success: true,
    site_id: process.env.SHAREPOINT_SITE_ID,
    tenant_id: process.env.TENANT_ID,
    client_id: process.env.CLIENT_ID,
    lists: [
      { name: 'AfricanIdeas_Support_Data', id: '67df843c-4106-40ea-89a4-3632c54fbb34', purpose: 'Full App & Snapshot Store' },
      { name: 'SupportTickets', id: 'b7b47bf3-b0cc-4410-b3e9-1dd51d1c535d', purpose: 'Tickets & SLA Tracking' },
      { name: 'StaffMembers', id: '3644af08-ad78-4cbf-a8ca-4e2b06f2761a', purpose: 'African Ideas Staff Members' },
    ],
  });
});

settingsRouter.post('/sharepoint/sync', async (req, res) => {
  try {
    const result = await SharePointService.syncDataToSharePoint();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

settingsRouter.post('/sharepoint/import-staff', async (req, res) => {
  try {
    const result = await SharePointService.syncStaffToTeam();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

