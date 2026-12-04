import React, { useState, useEffect } from 'react';
import {
  Settings,
  Building,
  Globe,
  Clock,
  Save,
  Check,
  Download,
  Shield,
  Radio,
  ExternalLink,
  Mail,
  Upload,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { EmailSettingsView } from './EmailSettingsView';
import { PrivacySettingsView } from './PrivacySettingsView';
import { getAllTimezones } from '../../utils/timezones';

export const SettingsView: React.FC = () => {
  const { workspace, updateWorkspace } = useAuth();
  const [mainTab, setMainTab] = useState<'general' | 'email' | 'privacy'>('general');

  const [name, setName] = useState(workspace?.name || '');
  const [websiteUrl, setWebsiteUrl] = useState(workspace?.websiteUrl || '');
  const [logo, setLogo] = useState(workspace?.logo || '');
  const [logoError, setLogoError] = useState<string | null>(null);
  const [timezone, setTimezone] = useState(workspace?.timezone || 'America/New_York');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (workspace) {
      setName(workspace.name);
      setWebsiteUrl(workspace.websiteUrl || '');
      setLogo(workspace.logo || '');
      setTimezone(workspace.timezone);
    }
  }, [workspace]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
      setLogoError('Only JPG and PNG images are allowed for the business logo.');
      e.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Logo file size exceeds the 2 MB maximum limit.');
      e.target.value = '';
      return;
    }

    setLogoError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setLogo(event.target.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    setIsSaving(true);
    try {
      if (updateWorkspace) {
        await updateWorkspace({
          name,
          websiteUrl,
          logo,
          timezone,
        });
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (e) {
      console.error('Failed to update workspace:', e);
    } finally {
      setIsSaving(false);
    }
  };

  const timezones = getAllTimezones();

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Tab Switcher */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100/90 rounded-2xl w-fit border border-slate-200">
        <button
          id="tab-settings-general"
          onClick={() => setMainTab('general')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
            mainTab === 'general'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building className="w-4 h-4 text-orange-600" />
          <span>General & Business</span>
        </button>

        <button
          id="tab-settings-email"
          onClick={() => setMainTab('email')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
            mainTab === 'email'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Mail className="w-4 h-4 text-orange-600" />
          <span>Email & Transcripts</span>
        </button>

        <button
          id="tab-settings-privacy"
          onClick={() => setMainTab('privacy')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
            mainTab === 'privacy'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shield className="w-4 h-4 text-orange-600" />
          <span>Privacy & DPDP</span>
        </button>
      </div>

      {mainTab === 'email' ? (
        <EmailSettingsView />
      ) : mainTab === 'privacy' ? (
        <PrivacySettingsView />
      ) : (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Workspace & Platform Settings</h2>
              <p className="text-sm text-slate-600 mt-1 font-normal leading-relaxed">
                Configure your business profile, timezone, and data retention preferences.
              </p>
            </div>

            <button
              id="btn-save-workspace-settings"
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {savedSuccess ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
              <span>{savedSuccess ? 'Changes Saved!' : isSaving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>

          {/* Main Settings Form */}
          <form onSubmit={handleSave} className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-5">
        <h3 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
          <Building className="w-4 h-4 text-orange-600" />
          <span>Business Information</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Business Name</label>
            <input
              id="input-workspace-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-sm p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Primary Website URL</label>
            <input
              id="input-workspace-website"
              type="text"
              placeholder="https://example.com"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              className="w-full text-sm p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          {/* Business Logo Direct Upload (No Image URL field) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Business Logo</label>
            <p className="text-xs text-slate-500 mb-2.5">
              Upload your company logo (JPG or PNG, max 2 MB). External URLs are disabled.
            </p>

            <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                {logo ? (
                  <img
                    src={logo}
                    alt="Logo Preview"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <ImageIcon className="w-6 h-6 text-slate-400" />
                )}
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="input-logo-file"
                    className="px-3 py-1.5 bg-white hover:bg-orange-50 text-orange-600 border border-orange-200 hover:border-orange-300 font-semibold text-xs rounded-lg shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{logo ? 'Change Photo' : 'Upload Logo'}</span>
                  </label>
                  <input
                    id="input-logo-file"
                    type="file"
                    accept="image/png, image/jpeg"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  {logo && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogo('');
                        setLogoError(null);
                      }}
                      className="px-2.5 py-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200 transition-colors flex items-center gap-1 cursor-pointer"
                      title="Remove Logo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">JPG or PNG up to 2MB</div>
              </div>
            </div>
            {logoError && (
              <p className="text-xs text-rose-600 font-medium mt-1.5">{logoError}</p>
            )}
          </div>

          {/* Operating Timezone with Full IANA Database */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Operating Timezone</label>
            <p className="text-xs text-slate-500 mb-2.5">
              Select your IANA timezone. DST transitions are calculated automatically.
            </p>
            <select
              id="select-workspace-timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full text-sm p-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
            >
              {timezones.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>

      {/* Infrastructure & Persistence Status */}
      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200/90 space-y-4">
        <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-600" />
          <span>Architecture & Persistence</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="p-3.5 bg-white rounded-xl border border-slate-200">
            <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5 text-sm">
              <Radio className="w-3.5 h-3.5 text-emerald-500" />
              <span>Real-Time WebSockets</span>
            </div>
            <p className="text-slate-600 text-xs leading-relaxed">
              Bidirectional event pipeline active on port 3000 with auto-reconnection and visitor heartbeat.
            </p>
          </div>

          <div className="p-3.5 bg-white rounded-xl border border-slate-200">
            <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5 text-sm">
              <Download className="w-3.5 h-3.5 text-orange-500" />
              <span>Durable Storage</span>
            </div>
            <p className="text-slate-600 text-xs leading-relaxed">
              Multi-tenant JSON database engine with atomic writes and transaction locks.
            </p>
          </div>
        </div>
      </div>
    </>
  )}
</div>
  );
};
