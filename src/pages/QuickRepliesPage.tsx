import React, { useState, useEffect } from 'react';
import { Zap, Search, Plus, Trash2, Edit2, Copy, Check } from 'lucide-react';
import { Badge } from '../components/common/Badge.js';
import { Modal } from '../components/common/Modal.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { useAuth } from '../context/AuthContext.js';
import { QuickReply } from '../types/index.js';

export const QuickRepliesPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { success, error } = useToast();

  const [replies, setReplies] = useState<QuickReply[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingReply, setEditingReply] = useState<QuickReply | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [shortcut, setShortcut] = useState('');
  const [category, setCategory] = useState('General');
  const [content, setContent] = useState('');

  const fetchReplies = async () => {
    try {
      const res = await api.getQuickReplies({
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
        search,
      });
      if (res.success) setReplies(res.quick_replies);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchReplies();
  }, [categoryFilter, search]);

  const handleOpenCreate = () => {
    setEditingReply(null);
    setName('');
    setShortcut('');
    setCategory('General');
    setContent('');
    setShowModal(true);
  };

  const handleOpenEdit = (qr: QuickReply) => {
    setEditingReply(qr);
    setName(qr.name);
    setShortcut(qr.shortcut);
    setCategory(qr.category);
    setContent(qr.content);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !shortcut || !content) return;
    try {
      if (editingReply) {
        await api.updateQuickReply(editingReply.id, { name, shortcut, category, content });
        success('Quick Reply Updated', `/${shortcut} is updated`);
      } else {
        await api.createQuickReply({ name, shortcut, category, content, created_by: currentUser?.name });
        success('Quick Reply Created', `/${shortcut} is ready to use in conversations`);
      }
      setShowModal(false);
      fetchReplies();
    } catch (err: any) {
      error('Failed to save quick reply', err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this quick reply?')) return;
    try {
      await api.deleteQuickReply(id);
      success('Quick Reply Deleted', 'Template removed');
      fetchReplies();
    } catch (err: any) {
      error('Delete failed', err.message);
    }
  };

  const insertVariable = (v: string) => {
    setContent((prev) => `${prev} {{${v}}}`);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Quick Reply Templates</h1>
          <p className="text-xs text-slate-500 mt-1">
            Pre-saved responses and dynamic shortcuts for faster customer support resolutions.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-700/20"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Quick Reply</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-subtle">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shortcuts (e.g. /greet, /billing)..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {['all', 'General', 'Billing', 'Technical Support', 'WhatsApp'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {replies.map((qr) => (
          <div
            key={qr.id}
            className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-subtle hover:shadow-card transition flex flex-col justify-between group relative"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Badge variant="success" size="sm">
                    /{qr.shortcut}
                  </Badge>
                  <span className="text-[11px] text-slate-400 font-medium">{qr.category}</span>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={() => handleOpenEdit(qr)}
                    className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(qr.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="text-sm font-bold text-slate-900 mb-1.5">{qr.name}</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-sans whitespace-pre-wrap bg-slate-50 p-3 rounded-xl border border-slate-100">
                {qr.content}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
              <span>Author: {qr.created_by || 'Admin'}</span>
              <span>Updated: {new Date(qr.updated_at).toLocaleDateString('en-ZA')}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingReply ? 'Edit Quick Reply' : 'Create Quick Reply'}
        subtitle="Configure shortcut trigger and dynamic variables"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title / Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              placeholder="e.g. Order Tracking Update"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Shortcut (Type / in chat)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-xs">/</span>
                <input
                  type="text"
                  value={shortcut}
                  onChange={(e) => setShortcut(e.target.value)}
                  className="w-full pl-6 pr-3 py-2 text-xs border border-slate-200 rounded-xl outline-none font-mono"
                  placeholder="order_status"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              >
                <option value="General">General</option>
                <option value="Billing">Billing</option>
                <option value="Technical Support">Technical Support</option>
                <option value="Orders">Orders</option>
                <option value="WhatsApp">WhatsApp</option>
              </select>
            </div>
          </div>

          {/* Dynamic Variable Buttons (Matches Section 15 specification) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Insert Dynamic Variable:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {['customer_name', 'agent_name', 'company_name', 'ticket_number', 'date'].map((v) => (
                <button
                  type="button"
                  key={v}
                  onClick={() => insertVariable(v)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-mono font-medium transition"
                >
                  +{`{{${v}}}`}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message Content</label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none leading-relaxed font-sans"
              placeholder="Hi {{customer_name}}, thank you for contacting African Ideas..."
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md"
            >
              Save Quick Reply
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
