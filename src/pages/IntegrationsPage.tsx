import React, { useState, useEffect } from 'react';
import {
  Plug,
  CheckCircle2,
  RefreshCw,
  Copy,
  ExternalLink,
  Shield,
  Smartphone,
  Sparkles,
  Zap,
  Lock,
} from 'lucide-react';
import { Badge } from '../components/common/Badge.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { WhatsAppAccount, WhatsAppTemplate } from '../types/index.js';

interface IntegrationsPageProps {
  onOpenSimulator: () => void;
}

export const IntegrationsPage: React.FC<IntegrationsPageProps> = ({ onOpenSimulator }) => {
  const { success, error } = useToast();
  const [waData, setWaData] = useState<any>(null);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  const fetchIntegrations = async () => {
    try {
      const [statusRes, tplRes] = await Promise.all([
        api.getWhatsAppStatus(),
        api.getWhatsAppTemplates(),
      ]);
      if (statusRes.success) setWaData(statusRes);
      if (tplRes.success) setTemplates(tplRes.templates);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    success('Copied to Clipboard', `${label} copied`);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      const res = await api.testWhatsAppConnection();
      if (res.success) {
        success('Connection Verified', res.message);
        fetchIntegrations();
      }
    } catch (err: any) {
      error('Connection Test Failed', err.message);
    } finally {
      setIsTesting(false);
    }
  };

  const handleSyncTemplates = async () => {
    setIsSyncing(true);
    try {
      const res = await api.syncWhatsAppTemplates();
      if (res.success) {
        setTemplates(res.templates);
        success('Templates Synced', 'Synchronized 3 approved Meta templates');
      }
    } catch (err: any) {
      error('Sync failed', err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">WhatsApp Cloud API &amp; Webhooks</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure WhatsApp Business Platform credentials, Meta webhook listeners, and sandbox message simulation.
          </p>
        </div>

        <button
          onClick={onOpenSimulator}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-700/20"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Launch WhatsApp Inbound Simulator</span>
        </button>
      </div>

      {/* Connection Status Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/30 flex-shrink-0">
            <Smartphone className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold text-slate-900">
                {waData?.account?.display_name || 'African Ideas Support Direct'}
              </h2>
              <Badge variant="success" size="sm" dot>
                {waData?.account?.status === 'connected' ? 'CONNECTED' : 'DISCONNECTED'}
              </Badge>
            </div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
              <span>Phone: <strong className="text-slate-800 font-mono">{waData?.account?.phone_number || '+27 10 500 9200'}</strong></span>
              <span>•</span>
              <span>WABA ID: <strong className="text-slate-800 font-mono">{waData?.account?.business_account_id}</strong></span>
              <span>•</span>
              <span>API Version: <strong className="text-slate-800">{waData?.api_version || 'v21.0'}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={handleTestConnection}
            disabled={isTesting}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
          >
            {isTesting ? 'Testing Handshake...' : 'Test Connection'}
          </button>
          <button
            onClick={handleSyncTemplates}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Sync Templates</span>
          </button>
        </div>
      </div>

      {/* Meta Webhook Endpoint Credentials Card (Matches Section 18 & 19) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Meta Webhook Configuration</h2>
          <p className="text-xs text-slate-500">
            Paste these values into your Meta App Developer Portal under WhatsApp &gt; Configuration &gt; Callback URL.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[11px] font-bold text-slate-500 uppercase mb-1">Callback URL (Webhook Endpoint)</div>
            <div className="flex items-center justify-between gap-2">
              <code className="text-xs font-mono text-emerald-800 font-semibold truncate">
                {waData?.webhook_url || 'https://support.africanideas.co.za/api/v1/whatsapp/webhook'}
              </code>
              <button
                onClick={() => handleCopy(waData?.webhook_url || '', 'Webhook URL')}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-200 transition"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[11px] font-bold text-slate-500 uppercase mb-1">Verify Token (hub.verify_token)</div>
            <div className="flex items-center justify-between gap-2">
              <code className="text-xs font-mono text-slate-800 font-semibold truncate">
                {waData?.verify_token || 'african_ideas_verify_secret_2026'}
              </code>
              <button
                onClick={() => handleCopy(waData?.verify_token || '', 'Verify Token')}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-200 transition"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div>
            <strong>Webhook security verified:</strong> The server automatically validates GET challenges from Meta Cloud API and processes POST incoming events with signature authentication.
          </div>
        </div>
      </div>

      {/* WhatsApp Templates Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Approved WhatsApp Business Templates</h2>
            <p className="text-xs text-slate-500">Pre-approved templates for outgoing broadcasts and first contact</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-5 py-3.5">Template Name</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Language</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Body Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {templates.map((tpl) => (
                <tr key={tpl.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 font-mono font-bold text-slate-900">{tpl.name}</td>
                  <td className="px-5 py-4 font-medium text-slate-600">{tpl.category}</td>
                  <td className="px-5 py-4 font-mono text-slate-500">{tpl.language}</td>
                  <td className="px-5 py-4">
                    <Badge variant="success" size="sm">
                      {tpl.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-4 text-slate-600 max-w-md truncate">{tpl.body_text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* Microsoft SharePoint Integration Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3.5 rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/30 flex-shrink-0">
              <Plug className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">Microsoft SharePoint Cloud Data Store</h2>
                <Badge variant="success" size="sm" dot>
                  CONNECTED
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Site: <code className="font-mono text-slate-700">africanideasdev.sharepoint.com</code>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                try {
                  const res = await api.importSharePointStaff();
                  if (res.success) {
                    success('Staff Sync Completed', `Imported / verified team members from StaffMembers list`);
                  }
                } catch (e: any) {
                  error('Import Failed', e.message);
                }
              }}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
            >
              Import Staff Members
            </button>

            <button
              onClick={async () => {
                try {
                  const res = await api.syncSharePointData();
                  if (res.success) {
                    success('SharePoint Synced', res.message);
                  }
                } catch (e: any) {
                  error('Sync Failed', e.message);
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-sky-700/20"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync Snapshot to SharePoint</span>
            </button>
          </div>
        </div>

        {/* SharePoint Lists Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[10px] font-bold text-slate-400 uppercase">App Data Store List</div>
            <div className="text-xs font-bold text-slate-900 mt-0.5">AfricanIdeas_Support_Data</div>
            <div className="text-[10px] font-mono text-slate-500 truncate mt-1">ID: 67df843c-4106-40ea-89a4-3632c54fbb34</div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Tickets & SLA List</div>
            <div className="text-xs font-bold text-slate-900 mt-0.5">SupportTickets</div>
            <div className="text-[10px] font-mono text-slate-500 truncate mt-1">ID: b7b47bf3-b0cc-4410-b3e9-1dd51d1c535d</div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Staff List</div>
            <div className="text-xs font-bold text-slate-900 mt-0.5">StaffMembers</div>
            <div className="text-[10px] font-mono text-slate-500 truncate mt-1">ID: 3644af08-ad78-4cbf-a8ca-4e2b06f2761a</div>
          </div>
        </div>
      </div>
    </div>
  );
};
