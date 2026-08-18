import { Router } from 'express';
import { db } from '../config/database.js';
import { Contact } from '../types/index.js';
import { AuditService } from '../services/audit.service.js';

export const contactRouter = Router();

contactRouter.get('/', (req, res) => {
  const { search, tag } = req.query;
  let contacts = db.get('contacts');

  if (search) {
    const q = String(search).toLowerCase();
    contacts = contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.customer_id.toLowerCase().includes(q)
    );
  }

  if (tag) {
    contacts = contacts.filter((c) => c.tags.includes(String(tag)));
  }

  res.json({ success: true, count: contacts.length, contacts });
});

contactRouter.get('/:id', (req, res) => {
  const contacts = db.get('contacts');
  const contact = contacts.find((c) => c.id === req.params.id);
  if (!contact) return res.status(404).json({ success: false, error: 'Contact not found' });

  const conversations = db.get('conversations').filter((c) => c.contact_id === contact.id);
  const tickets = db.get('tickets').filter((t) => t.contact_id === contact.id);
  const activityLogs = db.get('activity_logs').filter(
    (l) => l.entity_id === contact.id || (l.metadata && l.metadata.phone === contact.phone)
  );

  res.json({
    success: true,
    contact,
    conversations,
    tickets,
    timeline: activityLogs,
  });
});

contactRouter.post('/', (req, res) => {
  const { name, phone, email, company, tags, notes, assigned_agent_id } = req.body;
  if (!name || !phone) {
    return res.status(400).json({ success: false, error: 'Name and Phone number are required' });
  }

  const contacts = db.get('contacts');
  const newContact: Contact = {
    id: `cnt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    phone,
    email: email || `${name.toLowerCase().replace(/\s+/g, '')}@client.africanideas.co.za`,
    company: company || 'Individual Account',
    customer_id: `CUST-${Math.floor(1000 + Math.random() * 9000)}`,
    avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
    tags: tags || ['New Contact'],
    notes: notes || '',
    assigned_agent_id,
    total_conversations: 0,
    open_conversations: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  contacts.unshift(newContact);
  db.set('contacts', contacts);

  AuditService.log({
    user_name: 'Agent',
    action: 'CREATE_CONTACT',
    entity_type: 'contact',
    entity_id: newContact.id,
    description: `Created new contact ${name} (${phone})`,
  });

  res.status(201).json({ success: true, contact: newContact });
});

contactRouter.patch('/:id', (req, res) => {
  const contacts = db.get('contacts');
  const contact = contacts.find((c) => c.id === req.params.id);
  if (!contact) return res.status(404).json({ success: false, error: 'Contact not found' });

  const fields = ['name', 'phone', 'email', 'company', 'tags', 'notes', 'assigned_agent_id'];
  for (const f of fields) {
    if (req.body[f] !== undefined) {
      (contact as any)[f] = req.body[f];
    }
  }
  contact.updated_at = new Date().toISOString();
  db.set('contacts', contacts);

  AuditService.log({
    user_name: 'Agent',
    action: 'UPDATE_CONTACT',
    entity_type: 'contact',
    entity_id: contact.id,
    description: `Updated profile details for contact ${contact.name}`,
  });

  res.json({ success: true, contact });
});
