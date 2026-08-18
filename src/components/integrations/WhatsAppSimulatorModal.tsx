import React, { useState } from 'react';
import { Modal } from '../common/Modal.js';
import { Send, Smartphone, Image, FileText, Sparkles, CheckCircle2, User } from 'lucide-react';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.js';

interface WhatsAppSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMessageSent?: () => void;
}

export const WhatsAppSimulatorModal: React.FC<WhatsAppSimulatorModalProps> = ({
  isOpen,
  onClose,
  onMessageSent,
}) => {
  const { success, error } = useToast();
  const [senderName, setSenderName] = useState('Lerato Mokoena');
  const [senderPhone, setSenderPhone] = useState('+27 82 555 0192');
  const [messageBody, setMessageBody] = useState('Hi! Any update on when our delivery will reach the Sandton retail shop?');
  const [messageType, setMessageType] = useState<'text' | 'image' | 'document'>('text');
  const [mediaUrl, setMediaUrl] = useState('');
  const [isSending, setIsSending] = useState(false);

  const presets = [
    {
      name: 'Lerato Mokoena (VIP Retail)',
      phone: '+27 82 555 0192',
      sample: 'Hi! Any update on when our delivery will reach the Sandton retail shop?',
    },
    {
      name: 'David Mwangi (API Integration)',
      phone: '+254 712 345678',
      sample: 'Can you verify if our WhatsApp webhook token is whitelisted on your Cloud API cluster?',
    },
    {
      name: 'Zanele Sithole (AfriLogistics)',
      phone: '+27 83 444 8899',
      sample: 'Driver is requesting updated dispatch gate pass for vehicle Reg JHB-442-GP.',
    },
    {
      name: 'Kabelo Motsepe (Joburg Solar)',
      phone: '+27 84 999 1122',
      sample: 'Hi support, sending you the solar inverter diagnostic screenshot.',
    },
  ];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderPhone || !messageBody) {
      error('Phone number and message text are required');
      return;
    }

    setIsSending(true);
    try {
      const res = await api.simulateIncomingWhatsAppMessage({
        from: senderPhone,
        name: senderName,
        body: messageBody,
        message_type: messageType,
        media_url: messageType === 'image' ? (mediaUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=600') : undefined,
        media_name: messageType === 'document' ? 'Payment_Proof_Receipt.pdf' : undefined,
      });

      if (res.success) {
        success('Simulated WhatsApp Inbound Received', `Message processed from ${senderName} (${senderPhone})`);
        onClose();
        if (onMessageSent) onMessageSent();
      }
    } catch (err: any) {
      error('Simulation Failed', err.message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="WhatsApp Inbound Simulator"
      subtitle="Simulate real-time incoming customer WhatsApp messages & webhooks without live Meta credentials"
      maxWidth="xl"
    >
      <form onSubmit={handleSend} className="space-y-4">
        {/* Preset Selectors */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Quick Customer Presets:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {presets.map((p) => (
              <button
                type="button"
                key={p.phone}
                onClick={() => {
                  setSenderName(p.name);
                  setSenderPhone(p.phone);
                  setMessageBody(p.sample);
                }}
                className={`p-2.5 rounded-xl border text-left text-xs transition ${
                  senderPhone === p.phone
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium'
                    : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                }`}
              >
                <div className="font-semibold text-slate-900 truncate">{p.name}</div>
                <div className="text-[11px] text-slate-500">{p.phone}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Sender details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Customer Name
            </label>
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
              placeholder="e.g. Sipho Ndlovu"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WhatsApp Phone Number (E.164)
            </label>
            <input
              type="text"
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
              placeholder="+27 82 123 4567"
              required
            />
          </div>
        </div>

        {/* Message Type Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Payload Message Type
          </label>
          <div className="flex gap-2">
            {[
              { id: 'text', label: 'Plain Text', icon: Smartphone },
              { id: 'image', label: 'Image Photo', icon: Image },
              { id: 'document', label: 'Document / PDF', icon: FileText },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setMessageType(t.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${
                    messageType === t.id
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Message Content */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            WhatsApp Message Body
          </label>
          <textarea
            rows={3}
            value={messageBody}
            onChange={(e) => setMessageBody(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
            placeholder="Type customer message..."
            required
          />
        </div>

        {messageType === 'image' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Image URL (Optional Demo)
            </label>
            <input
              type="url"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
              placeholder="https://images.unsplash.com/..."
            />
          </div>
        )}

        {/* Meta Webhook Simulation Info Box */}
        <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-xs text-emerald-900 leading-relaxed flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">What happens next: </span>
            The server's Meta Webhook receiver ingests the payload, finds/creates the contact, routes to the least-active support agent, logs the activity, and triggers a real-time WebSocket push into your 3-column inbox.
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSending}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-md shadow-emerald-700/20 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSending ? 'Simulating Inbound...' : 'Send WhatsApp Message'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
