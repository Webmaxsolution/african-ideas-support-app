import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Phone,
  Mail,
  Building,
  Tag,
  MessageSquare,
  ChevronRight,
  Clock,
  Edit2,
  Calendar,
} from 'lucide-react';
import { Badge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { Contact, ActivityLog } from '../types/index.js';

interface ContactsPageProps {
  onStartChat: (contactId: string) => void;
}

export const ContactsPage: React.FC<ContactsPageProps> = ({ onStartChat }) => {
  const { success, error } = useToast();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('all');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactTimeline, setContactTimeline] = useState<ActivityLog[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailDrawer, setShowDetailDrawer] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsStr, setTagsStr] = useState('VIP, Retail');

  const fetchContacts = async () => {
    try {
      const res = await api.getContacts({ search, tag: selectedTag !== 'all' ? selectedTag : undefined });
      if (res.success) setContacts(res.contacts);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [search, selectedTag]);

  const handleOpenContact = async (c: Contact) => {
    setSelectedContact(c);
    setShowDetailDrawer(true);
    try {
      const res = await api.getContact(c.id);
      if (res.success) {
        setContactTimeline(res.timeline || []);
      }
    } catch {
      // ignore
    }
  };

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) return;
    try {
      const tags = tagsStr.split(',').map((t) => t.trim()).filter(Boolean);
      const res = await api.createContact({ name, phone, email, company, notes, tags });
      if (res.success) {
        setShowAddModal(false);
        setName('');
        setPhone('');
        setEmail('');
        setCompany('');
        setNotes('');
        success('Contact Created', `${name} added to address book`);
        fetchContacts();
      }
    } catch (err: any) {
      error('Failed to create contact', err.message);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Customer Contacts Directory</h1>
          <p className="text-xs text-slate-500 mt-1">
            CRM database for African Ideas WhatsApp clients, account managers, and interaction timelines.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-700/20"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Contact</span>
        </button>
      </div>

      {/* Search & Tag filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-subtle">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone (+27), email, company..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {['all', 'VIP', 'Retail', 'Enterprise', 'FinTech', 'Logistics'].map((t) => (
            <button
              key={t}
              onClick={() => setSelectedTag(t)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                selectedTag === t
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {t === 'all' ? 'All Tags' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Contacts Table / Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Customer / Organization</th>
                <th className="px-5 py-3.5">WhatsApp Number</th>
                <th className="px-5 py-3.5">Email Address</th>
                <th className="px-5 py-3.5">Tags</th>
                <th className="px-5 py-3.5">Conversations</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contacts.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => handleOpenContact(c)}
                  className="hover:bg-slate-50/80 transition cursor-pointer group"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={c.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                        alt={c.name}
                        className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200"
                      />
                      <div>
                        <div className="font-bold text-slate-900">{c.name}</div>
                        <div className="text-[11px] text-slate-500">{c.company}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-mono font-medium text-slate-700">{c.phone}</td>
                  <td className="px-5 py-4 text-slate-600">{c.email}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1">
                      {c.tags.map((t, idx) => (
                        <Badge key={idx} variant="info" size="sm">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="font-semibold text-slate-900">{c.total_conversations} total</span>
                    {c.open_conversations > 0 && (
                      <span className="ml-1.5 text-emerald-600 font-bold">({c.open_conversations} open)</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartChat(c.id);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-lg transition"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Chat</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Drawer Modal */}
      <Modal
        isOpen={showDetailDrawer}
        onClose={() => setShowDetailDrawer(false)}
        title={selectedContact?.name || 'Contact Profile'}
        subtitle={selectedContact?.company}
        maxWidth="2xl"
      >
        {selectedContact && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <img
                src={selectedContact.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                alt={selectedContact.name}
                className="w-16 h-16 rounded-full object-cover ring-2 ring-emerald-500/20"
              />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">{selectedContact.name}</h3>
                <div className="text-xs text-slate-600 font-mono">{selectedContact.phone}</div>
                <div className="text-xs text-slate-500">{selectedContact.email}</div>
              </div>

              <div className="ml-auto">
                <button
                  onClick={() => {
                    setShowDetailDrawer(false);
                    onStartChat(selectedContact.id);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Open WhatsApp Chat</span>
                </button>
              </div>
            </div>

            {/* Notes */}
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Internal Notes</h4>
              <p className="text-xs text-slate-600 p-3 bg-slate-50 rounded-xl border border-slate-200 leading-relaxed">
                {selectedContact.notes || 'No notes added for this contact.'}
              </p>
            </div>

            {/* Timeline matching Section 12 */}
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Contact Interaction Timeline</h4>
              <div className="space-y-3">
                {contactTimeline.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                    No recent activity logs recorded for this contact.
                  </div>
                ) : (
                  contactTimeline.map((item) => (
                    <div key={item.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                      <Clock className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <div className="text-xs">
                        <div className="font-semibold text-slate-900">{item.action}</div>
                        <div className="text-slate-600 mt-0.5">{item.description}</div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {new Date(item.created_at).toLocaleString('en-ZA')}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Contact Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Customer Contact"
        subtitle="Register customer details for WhatsApp support tracking"
      >
        <form onSubmit={handleCreateContact} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="e.g. Kagiso Rabada"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
                placeholder="+27 82 555 0192"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
                placeholder="kagiso@client.co.za"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Organization</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="e.g. FinTech Solutions"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tags (Comma-separated)</label>
            <input
              type="text"
              value={tagsStr}
              onChange={(e) => setTagsStr(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="VIP, Retail, Priority"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Account Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="Key notes, business context..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md"
            >
              Save Contact
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
