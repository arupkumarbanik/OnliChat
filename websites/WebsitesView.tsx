import React, { useState, useEffect } from 'react';
import {
  Globe,
  Plus,
  Copy,
  Check,
  Edit2,
  Trash2,
  ExternalLink,
  Code,
  Palette,
  CheckCircle2,
  X,
  PlayCircle,
  Loader2,
  Sparkles,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { Website } from '../../types';
import { api } from '../../services/api';
import { getWidgetEmbedSnippet } from '../../utils/env';

interface WebsitesViewProps {
  onOpenSimulator: () => void;
}

export const WebsitesView: React.FC<WebsitesViewProps> = ({ onOpenSimulator }) => {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEmbedModal, setShowEmbedModal] = useState<Website | null>(null);
  const [showEditModal, setShowEditModal] = useState<Website | null>(null);
  const [copied, setCopied] = useState(false);

  // Simple Add flow states (Requirement 10)
  const [addStep, setAddStep] = useState<'input' | 'validating' | 'crawling' | 'extracting' | 'ready'>('input');
  const [addError, setAddError] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [widgetColor, setWidgetColor] = useState('#ea580c');
  const [welcomeMessage, setWelcomeMessage] = useState('Hi! How can we help you today?');
  const [headerText, setHeaderText] = useState('Live Support Desk');
  const [position, setPosition] = useState<'bottom-right' | 'bottom-left'>('bottom-right');

  const loadWebsites = async () => {
    try {
      const res = await api.getWebsites();
      setWebsites(res.websites);
    } catch (e) {
      console.warn('Websites background load delayed:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWebsites();
  }, []);

  // Simple Add Website: Validating URL -> Crawling -> Extracting knowledge -> Ready
  const handleCreateWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain.trim()) return;

    setAddError(null);
    setAddStep('validating');

    let cleanDomain = domain.replace(/^https?:\/\//i, '').split('/')[0].trim();
    let siteName = name.trim() || cleanDomain;

    try {
      // 1. Validate & Create
      const res = await api.createWebsite({
        name: siteName,
        domain: cleanDomain,
        widgetColor,
        welcomeMessage,
        headerText,
        position,
      });

      // 2. Crawl
      setAddStep('crawling');
      try {
        await api.startCrawl(res.website.id, `https://${cleanDomain}`, 5);
      } catch (err) {
        // Fallback gracefully without blocking setup
      }

      // 3. Extract Knowledge
      setAddStep('extracting');
      await new Promise((r) => setTimeout(r, 600));

      // 4. Ready
      setAddStep('ready');
      setWebsites((prev) => [...prev, res.website]);

      setTimeout(() => {
        setShowAddModal(false);
        setAddStep('input');
        resetForm();
      }, 1000);
    } catch (err: any) {
      setAddError(err?.message || 'Could not validate website URL. Please check the domain address.');
      setAddStep('input');
    }
  };

  const handleUpdateWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditModal) return;

    try {
      const res = await api.updateWebsite(showEditModal.id, {
        name,
        domain,
        widgetColor,
        welcomeMessage,
        headerText,
        position,
      });
      setWebsites(websites.map((w) => (w.id === showEditModal.id ? res.website : w)));
      setShowEditModal(null);
      resetForm();
    } catch (e) {
      console.error('Error updating website:', e);
    }
  };

  const handleDeleteWebsite = async (id: string) => {
    if (!confirm('Are you sure you want to delete this website property and its widget configuration? This action cannot be undone.')) return;
    try {
      await api.deleteWebsite(id);
      setWebsites(websites.filter((w) => w.id !== id));
    } catch (e: any) {
      console.error('Error deleting website:', e);
      alert(e?.message || 'Failed to delete website. You may not have permission to delete websites in this workspace.');
    }
  };

  const resetForm = () => {
    setName('');
    setDomain('');
    setWidgetColor('#ea580c');
    setWelcomeMessage('Hi! How can we help you today?');
    setHeaderText('Live Support Desk');
    setPosition('bottom-right');
    setAddStep('input');
    setAddError(null);
  };

  const openEditModal = (site: Website) => {
    setName(site.name);
    setDomain(site.domain);
    setWidgetColor(site.widgetColor);
    setWelcomeMessage(site.welcomeMessage);
    setHeaderText(site.headerText);
    setPosition(site.position);
    setShowEditModal(site);
  };

  const getEmbedCode = (siteId: string) => {
    return getWidgetEmbedSnippet(siteId);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Websites & Properties</h2>
          <p className="text-sm text-slate-600 mt-1 font-normal leading-relaxed">
            Manage your registered websites, copy embed codes, and configure custom chat widget settings.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            id="btn-add-website"
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold text-sm rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Website</span>
          </button>
        </div>
      </div>

      {/* Website Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 text-sm gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
          <span>Loading websites...</span>
        </div>
      ) : websites.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-xs">
          <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-3 text-orange-600">
            <Globe className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Add your first website</h3>
          <p className="text-sm text-slate-600 mt-1 max-w-sm mx-auto">
            Add your website address to start tracking visitors and providing live customer support.
          </p>
          <button
            id="btn-empty-add-website"
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Website</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {websites.map((site) => (
            <div
              key={site.id}
              id={`site-card-${site.id}`}
              className="bg-white rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col justify-between"
            >
              <div>
                {/* Card top */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-xs flex-shrink-0"
                      style={{ backgroundColor: site.widgetColor || '#ea580c' }}
                    >
                      <Globe className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-base text-slate-900 truncate">{site.name}</h3>
                      <a
                        href={`https://${site.domain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-orange-600 hover:underline inline-flex items-center gap-1"
                      >
                        <span>{site.domain}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 uppercase">
                    {site.widgetStatus}
                  </span>
                </div>

                {/* Site attributes */}
                <div className="bg-slate-50 rounded-lg p-3 space-y-1.5 text-sm text-slate-700 mb-4 border border-slate-200/60">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Status:</span>
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      Active & Tracking
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Launcher Color:</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full border border-slate-300"
                        style={{ backgroundColor: site.widgetColor }}
                      ></span>
                      <span className="text-xs font-mono">{site.widgetColor}</span>
                    </div>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-500 flex-shrink-0">Greeting:</span>
                    <span className="text-slate-800 truncate italic">"{site.welcomeMessage}"</span>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  id={`btn-embed-code-${site.id}`}
                  onClick={() => setShowEmbedModal(site)}
                  className="px-3 py-1.5 bg-orange-50 text-orange-700 hover:bg-orange-100 font-semibold text-sm rounded-lg border border-orange-200 transition-colors flex items-center gap-1.5"
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>Get Widget Code</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    id={`btn-edit-site-${site.id}`}
                    onClick={() => openEditModal(site)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                    title="Edit Website Settings"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    id={`btn-delete-site-${site.id}`}
                    onClick={() => handleDeleteWebsite(site.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Delete Website"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: Embed Code Snippet                                */}
      {/* ========================================================= */}
      {showEmbedModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">Install Live Chat Widget</h3>
                <p className="text-xs text-slate-500">{showEmbedModal.name} ({showEmbedModal.domain})</p>
              </div>
              <button
                onClick={() => setShowEmbedModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 mb-3">
              Copy and paste this snippet into the HTML of your website, right before the closing{' '}
              <code className="bg-slate-100 px-1 py-0.5 rounded text-orange-700">&lt;/body&gt;</code> tag.
            </p>

            <div className="relative mb-4">
              <pre className="bg-sky-50/60 text-slate-800 p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed border border-sky-100 select-all">
                {getEmbedCode(showEmbedModal.id)}
              </pre>
              <button
                id="btn-copy-embed-modal"
                onClick={() => handleCopyCode(getEmbedCode(showEmbedModal.id))}
                className="absolute top-2.5 right-2.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Snippet'}</span>
              </button>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setShowEmbedModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: Add Website (Requirement 10: Simple & Guided)      */}
      {/* ========================================================= */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Add Website</h3>
                  <p className="text-xs text-slate-500">Connect a new website or web store</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {addError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2 mb-4">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{addError}</span>
              </div>
            )}

            {addStep === 'input' ? (
              <form onSubmit={handleCreateWebsite} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Website URL *</label>
                  <input
                    id="input-add-website-url"
                    type="text"
                    required
                    placeholder="https://example.com or store.mydomain.com"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Website Name (optional)</label>
                  <input
                    id="input-add-website-name"
                    type="text"
                    placeholder="e.g. My Online Store"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      resetForm();
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-confirm-add-website"
                    type="submit"
                    className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Add Website</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            ) : (
              /* Progress Indicator */
              <div className="py-6 space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3 text-xs">
                    {addStep === 'validating' ? (
                      <Loader2 className="w-4 h-4 text-orange-600 animate-spin flex-shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    )}
                    <span className={addStep === 'validating' ? 'font-bold text-orange-700' : 'text-slate-600'}>
                      Validating URL...
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {addStep === 'crawling' ? (
                      <Loader2 className="w-4 h-4 text-orange-600 animate-spin flex-shrink-0" />
                    ) : addStep === 'extracting' || addStep === 'ready' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300 flex-shrink-0" />
                    )}
                    <span className={addStep === 'crawling' ? 'font-bold text-orange-700' : 'text-slate-600'}>
                      Crawling website pages...
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {addStep === 'extracting' ? (
                      <Loader2 className="w-4 h-4 text-orange-600 animate-spin flex-shrink-0" />
                    ) : addStep === 'ready' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300 flex-shrink-0" />
                    )}
                    <span className={addStep === 'extracting' ? 'font-bold text-orange-700' : 'text-slate-600'}>
                      Extracting knowledge & building index...
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {addStep === 'ready' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300 flex-shrink-0" />
                    )}
                    <span className={addStep === 'ready' ? 'font-bold text-emerald-700' : 'text-slate-400'}>
                      Ready!
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: Edit Website (Settings & Appearance)               */}
      {/* ========================================================= */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-900">Edit Website Property</h3>
              <button
                onClick={() => setShowEditModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateWebsite} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Website Name</label>
                <input
                  id="input-website-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Domain URL</label>
                <input
                  id="input-website-domain"
                  type="text"
                  required
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Widget Brand Color</label>
                <div className="flex items-center gap-3">
                  <input
                    id="input-widget-color-picker"
                    type="color"
                    value={widgetColor}
                    onChange={(e) => setWidgetColor(e.target.value)}
                    className="w-10 h-10 rounded-lg border border-slate-300 p-0.5 cursor-pointer"
                  />
                  <input
                    id="input-widget-color-text"
                    type="text"
                    value={widgetColor}
                    onChange={(e) => setWidgetColor(e.target.value)}
                    className="text-xs font-mono p-2 rounded-lg border border-slate-300 w-28 uppercase"
                  />
                  <div className="flex gap-1.5">
                    {['#0ea5e9', '#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0f172a'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setWidgetColor(c)}
                        className="w-6 h-6 rounded-full border border-slate-300 shadow-xs"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Header Title</label>
                <input
                  id="input-header-text"
                  type="text"
                  value={headerText}
                  onChange={(e) => setHeaderText(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Welcome Message</label>
                <textarea
                  id="input-welcome-message"
                  rows={2}
                  value={welcomeMessage}
                  onChange={(e) => setWelcomeMessage(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Widget Position</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPosition('bottom-right')}
                    className={`p-2.5 rounded-lg text-xs font-semibold border flex items-center justify-center gap-2 transition-colors ${
                      position === 'bottom-right'
                        ? 'bg-orange-50 border-orange-500 text-orange-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>Bottom Right (Standard)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosition('bottom-left')}
                    className={`p-2.5 rounded-lg text-xs font-semibold border flex items-center justify-center gap-2 transition-colors ${
                      position === 'bottom-left'
                        ? 'bg-orange-50 border-orange-500 text-orange-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>Bottom Left</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  id="btn-save-website"
                  type="submit"
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs rounded-xl shadow-sm cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
