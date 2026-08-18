import React, { useState, useEffect } from 'react';
import { Settings, Clock, ShieldCheck, Database, Save, RotateCcw, AlertTriangle } from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { useAuth } from '../context/AuthContext.js';
import { SystemSettings } from '../types/index.js';

export const SettingsPage: React.FC = () => {
  const { isSuperAdmin } = useAuth();
  const { success, error } = useToast();
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await api.getSettings();
      if (res.success) setSettings(res.settings);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setIsSaving(true);
    try {
      const res = await api.updateSettings(settings);
      if (res.success) {
        setSettings(res.settings);
        success('Settings Saved', 'System configurations and SLA thresholds updated');
      }
    } catch (err: any) {
      error('Failed to save settings', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDb = async () => {
    if (!confirm('Warning: This will restore the African Ideas database to factory seed data. Continue?')) {
      return;
    }
    try {
      const res = await api.resetDatabase();
      if (res.success) {
        success('Database Reset', res.message);
        window.location.reload();
      }
    } catch (err: any) {
      error('Reset failed', err.message);
    }
  };

  if (!settings) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading settings...</div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">System &amp; SLA Configuration</h1>
          <p className="text-xs text-slate-500 mt-1">
            Global African Ideas settings, SLA targets, business hours, and auto-assignment rules.
          </p>
        </div>

        {isSuperAdmin && (
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-700/20"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Company & Support Profile */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Organization Profile</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name</label>
              <input
                type="text"
                value={settings.company_name}
                onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
              <input
                type="email"
                value={settings.support_email}
                onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Support Number</label>
              <input
                type="text"
                value={settings.support_phone}
                onChange={(e) => setSettings({ ...settings, support_phone: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Timezone</label>
              <input
                type="text"
                value={settings.timezone}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none"
              />
            </div>
          </div>
        </div>

        {/* SLA Thresholds (Matches Section 17 SLA Management) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">SLA Management &amp; Response Targets</h2>
            <p className="text-xs text-slate-500">Define first response SLA and ticket resolution timers</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="font-bold text-xs text-rose-700 uppercase">Urgent SLA</div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">First Response Target</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={settings.sla_config.urgent_first_response_min}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sla_config: { ...settings.sla_config, urgent_first_response_min: Number(e.target.value) },
                      })
                    }
                    className="w-20 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-bold"
                  />
                  <span className="text-xs text-slate-600">minutes</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Resolution Target</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={settings.sla_config.urgent_resolution_hours}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sla_config: { ...settings.sla_config, urgent_resolution_hours: Number(e.target.value) },
                      })
                    }
                    className="w-20 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-bold"
                  />
                  <span className="text-xs text-slate-600">hours</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="font-bold text-xs text-amber-700 uppercase">High Priority SLA</div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">First Response Target</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={settings.sla_config.high_first_response_min}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sla_config: { ...settings.sla_config, high_first_response_min: Number(e.target.value) },
                      })
                    }
                    className="w-20 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-bold"
                  />
                  <span className="text-xs text-slate-600">minutes</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Resolution Target</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={settings.sla_config.high_resolution_hours}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sla_config: { ...settings.sla_config, high_resolution_hours: Number(e.target.value) },
                      })
                    }
                    className="w-20 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-bold"
                  />
                  <span className="text-xs text-slate-600">hours</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="font-bold text-xs text-slate-700 uppercase">Normal SLA</div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">First Response Target</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={settings.sla_config.normal_first_response_min}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sla_config: { ...settings.sla_config, normal_first_response_min: Number(e.target.value) },
                      })
                    }
                    className="w-20 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-bold"
                  />
                  <span className="text-xs text-slate-600">minutes</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Resolution Target</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={settings.sla_config.normal_resolution_hours}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sla_config: { ...settings.sla_config, normal_resolution_hours: Number(e.target.value) },
                      })
                    }
                    className="w-20 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none font-bold"
                  />
                  <span className="text-xs text-slate-600">hours</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Automatic Conversation Assignment Strategy (Matches Section 25) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Automatic Assignment Engine</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { id: 'least_active', title: 'Least Active (Recommended)', desc: 'Routes new incoming WhatsApp messages to the agent with lowest open conversations.' },
              { id: 'round_robin', title: 'Round Robin', desc: 'Evenly cycles new conversations across all online support team members.' },
              { id: 'skill_based', title: 'Skill Based', desc: 'Matches conversation category (e.g. Billing vs Tech) to agent department.' },
              { id: 'manual', title: 'Manual Assignment', desc: 'Keeps new conversations in an unassigned queue for manager triage.' },
            ].map((st) => (
              <label
                key={st.id}
                className={`p-4 rounded-xl border cursor-pointer transition flex items-start gap-3 ${
                  settings.assignment_strategy === st.id
                    ? 'border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500/30'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="assignment_strategy"
                  value={st.id}
                  checked={settings.assignment_strategy === st.id}
                  onChange={(e) => setSettings({ ...settings, assignment_strategy: e.target.value as any })}
                  className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">{st.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{st.desc}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Database & Developer Sandbox Administration */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Database Administration &amp; Demo Seeds</h2>
            <p className="text-xs text-slate-500">Restore factory sample contacts, conversations, and activity logs</p>
          </div>

          <button
            type="button"
            onClick={handleResetDb}
            className="flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </form>
    </div>
  );
};
