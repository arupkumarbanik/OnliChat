import React, { useState, useEffect, useMemo } from 'react';
import {
  Palette,
  Code,
  Copy,
  Check,
  Globe,
  Sparkles,
  MessageSquare,
  Send,
  Sliders,
  CheckCircle2,
  ExternalLink,
  PlayCircle,
  Plus,
  Copy as DuplicateIcon,
  Trash2,
  Power,
  Shield,
  Bell,
  Bot,
  UserCheck,
  Lock,
  Layers,
  Smartphone,
  Monitor,
  Eye,
  Settings,
  HelpCircle,
  AlertTriangle,
  FileText,
  Clock,
  Volume2,
  Layout,
  RefreshCw,
} from 'lucide-react';
import { Website, WidgetCustomizationConfig, PreChatFieldConfig } from '../../types';
import { api } from '../../services/api';
import { getWidgetEmbedSnippet } from '../../utils/env';

interface WidgetStudioViewProps {
  onOpenSimulator: () => void;
}

type StudioTab =
  | 'overview'
  | 'appearance'
  | 'launcher'
  | 'header'
  | 'chatContent'
  | 'preChatForm'
  | 'offlineExperience'
  | 'behavior'
  | 'aiExperience'
  | 'proactiveChat'
  | 'notifications'
  | 'privacyConsent'
  | 'restrictions'
  | 'installation';

const DEFAULT_CONFIG: WidgetCustomizationConfig = {
  appearance: {
    primaryColor: '#ea580c',
    headerColor: '#ea580c',
    textColor: '#ffffff',
    theme: 'light',
    borderRadius: 16,
    widgetSize: 'medium',
    launcherSize: 'medium',
    launcherPosition: 'bottom-right',
    avatarType: 'default',
    fontFamily: 'Inter',
  },
  launcher: {
    showLauncher: true,
    position: 'bottom-right',
    icon: 'chat',
    customLauncherText: '',
    tooltip: 'Chat with support',
    unreadBadge: true,
    animation: 'none',
    size: 'medium',
  },
  header: {
    brandName: 'OmniChat Support',
    welcomeTitle: 'How can we help?',
    subtitle: 'Typically replies in minutes',
    showLogo: true,
    showAgentStatus: true,
    showMinimize: true,
    closeBehavior: 'minimize',
  },
  chatContent: {
    welcomeMessage: 'Hi there! 👋 Welcome to our live support desk. How can we help you today?',
    inputPlaceholder: 'Type your message...',
    emptyConversationText: 'No messages yet. Send a message to start chatting!',
    agentIntro: 'Our live support agent has joined the chat.',
    aiIntro: 'OmniChat AI Assistant is ready to assist you.',
    endingMessage: 'This conversation has ended. Thank you for chatting with us!',
    offlineMessage: 'We are currently away. Leave your message and email, and we will reply as soon as possible.',
  },
  preChatForm: {
    enabled: false,
    title: 'Start a conversation',
    description: 'Please introduce yourself so our support agents can assist you faster.',
    submitButtonText: 'Start Chat',
    fields: [
      { id: 'name', label: 'Your Name', type: 'text', required: true, enabled: true, order: 1 },
      { id: 'email', label: 'Email Address', type: 'email', required: true, enabled: true, order: 2 },
      { id: 'phone', label: 'Phone Number', type: 'tel', required: false, enabled: false, order: 3 },
      { id: 'company', label: 'Company Name', type: 'text', required: false, enabled: false, order: 4 },
    ],
  },
  offlineExperience: {
    offlineBehavior: 'show_offline_message',
    offlineTitle: 'We are currently offline',
    offlineMessage: 'Leave a message and we will get back to you during normal operating hours.',
    allowMessageSubmission: true,
  },
  behavior: {
    autoOpen: false,
    autoOpenDelaySeconds: 3,
    showLauncherAfterDelay: false,
    launcherDelaySeconds: 2,
    rememberState: true,
    soundEnabled: true,
    browserNotificationEnabled: true,
    tabNotificationEnabled: true,
    typingIndicatorEnabled: true,
  },
  aiExperience: {
    aiEnabled: true,
    aiDisplayName: 'AI Assistant',
    aiWelcomeMessage: 'Hello! I am the automated assistant. Feel free to ask me anything.',
    showAiIdentity: true,
    humanHandoffMessage: 'Connecting you with a human agent right now...',
  },
  proactiveChat: {
    enabled: true,
    respectCooldown: true,
  },
  notifications: {
    sound: true,
    desktopNotification: true,
    tabTitleNotification: true,
    unreadBadge: true,
  },
  privacyConsent: {
    enabled: false,
    consentType: 'gdpr',
    consentText: 'I agree to the processing of my information according to the Privacy Policy.',
    requireConsentBeforeChat: false,
  },
  restrictions: {
    allowedDomains: [],
    deniedCountries: [],
    allowedPlatforms: ['desktop', 'mobile', 'tablet'],
  },
};

export const WidgetStudioView: React.FC<WidgetStudioViewProps> = ({ onOpenSimulator }) => {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<StudioTab>('overview');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewOffline, setPreviewOffline] = useState(false);
  const [previewPreChat, setPreviewPreChat] = useState(false);
  const [previewProactive, setPreviewProactive] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSiteName, setNewSiteName] = useState('');
  const [newSiteUrl, setNewSiteUrl] = useState('');
  const [logoFailed, setLogoFailed] = useState(false);

  // Editable Studio Config
  const [config, setConfig] = useState<WidgetCustomizationConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    setLogoFailed(false);
  }, [config.appearance?.logoUrl]);

  // Load websites on mount
  useEffect(() => {
    loadWebsites();
  }, []);

  const loadWebsites = async () => {
    try {
      const res = await api.getWebsites();
      let list = res?.websites || [];
      if (list.length === 0) {
        try {
          const adminRes = await api.getAdminWebsites({ limit: 10 });
          if (adminRes?.websites && adminRes.websites.length > 0) {
            list = adminRes.websites as any;
          }
        } catch (err) {}
      }
      setWebsites(list);
      if (list.length > 0) {
        // preserve current selection or select first
        const current = list.find((w) => w.id === selectedSiteId) || list[0];
        setSelectedSiteId(current.id);
        populateConfigFromWebsite(current);
      }
    } catch (e) {
      console.error('Failed to load websites:', e);
    }
  };

  const populateConfigFromWebsite = (site: Website) => {
    const rawConfig = site.widgetConfig || {};
    const sitePrimary =
      (rawConfig.appearance as any)?.primaryColor ||
      site.widgetColor ||
      DEFAULT_CONFIG.appearance.primaryColor;
    const siteHeader =
      (rawConfig.appearance as any)?.headerColor ||
      sitePrimary;

    const merged: WidgetCustomizationConfig = {
      appearance: {
        ...DEFAULT_CONFIG.appearance,
        primaryColor: sitePrimary,
        headerColor: siteHeader,
        ...rawConfig.appearance,
      },
      launcher: {
        ...DEFAULT_CONFIG.launcher,
        position: (site.position as any) || DEFAULT_CONFIG.launcher.position,
        ...rawConfig.launcher,
      },
      header: {
        ...DEFAULT_CONFIG.header,
        brandName: site.name || DEFAULT_CONFIG.header.brandName,
        welcomeTitle: site.headerText || DEFAULT_CONFIG.header.welcomeTitle,
        ...rawConfig.header,
      },
      chatContent: {
        ...DEFAULT_CONFIG.chatContent,
        welcomeMessage: site.welcomeMessage || DEFAULT_CONFIG.chatContent.welcomeMessage,
        ...rawConfig.chatContent,
      },
      preChatForm: {
        ...DEFAULT_CONFIG.preChatForm,
        ...rawConfig.preChatForm,
      },
      offlineExperience: {
        ...DEFAULT_CONFIG.offlineExperience,
        ...rawConfig.offlineExperience,
      },
      behavior: {
        ...DEFAULT_CONFIG.behavior,
        ...rawConfig.behavior,
      },
      aiExperience: {
        ...DEFAULT_CONFIG.aiExperience,
        ...rawConfig.aiExperience,
      },
      proactiveChat: {
        ...DEFAULT_CONFIG.proactiveChat,
        ...rawConfig.proactiveChat,
      },
      notifications: {
        ...DEFAULT_CONFIG.notifications,
        ...rawConfig.notifications,
      },
      privacyConsent: {
        ...DEFAULT_CONFIG.privacyConsent,
        ...rawConfig.privacyConsent,
      },
      restrictions: {
        ...DEFAULT_CONFIG.restrictions,
        ...rawConfig.restrictions,
      },
    };
    setConfig(merged);
  };

  const currentWebsite = useMemo(() => {
    return websites.find((w) => w.id === selectedSiteId);
  }, [websites, selectedSiteId]);

  const handleSelectWebsite = (siteId: string) => {
    setSelectedSiteId(siteId);
    const site = websites.find((w) => w.id === siteId);
    if (site) {
      populateConfigFromWebsite(site);
    }
  };

  const handleSave = async () => {
    if (!currentWebsite) return;
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError(null);

    // Validate hex colors
    const hexPattern = /^#([0-9A-F]{3}){1,2}$/i;
    if (config.appearance?.primaryColor && !hexPattern.test(config.appearance.primaryColor)) {
      setSaveError('Invalid Primary Color hex code (must be e.g. #ea580c)');
      setIsSaving(false);
      return;
    }
    if (config.appearance?.headerColor && !hexPattern.test(config.appearance.headerColor)) {
      setSaveError('Invalid Header Color hex code (must be e.g. #ea580c)');
      setIsSaving(false);
      return;
    }

    try {
      const res = await api.updateWidgetConfig(currentWebsite.id, config);
      if (res.website) {
        setWebsites(websites.map((w) => (w.id === currentWebsite.id ? res.website : w)));
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err: any) {
      console.error('Failed to save widget configuration:', err);
      setSaveError(err?.message || 'Failed to save configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!currentWebsite) return;
    const newStatus = currentWebsite.status === 'active' ? 'inactive' : 'active';
    try {
      const res = await api.updateWebsite(currentWebsite.id, { status: newStatus });
      setWebsites(websites.map((w) => (w.id === currentWebsite.id ? res.website : w)));
    } catch (e) {
      console.error('Failed to toggle status:', e);
    }
  };

  const handleDuplicate = async () => {
    if (!currentWebsite) return;
    setIsDuplicating(true);
    try {
      const res = await api.duplicateWidget(currentWebsite.id, `${currentWebsite.name} (Copy)`);
      if (res.website) {
        setWebsites([...websites, res.website]);
        setSelectedSiteId(res.website.id);
        populateConfigFromWebsite(res.website);
      }
    } catch (e) {
      console.error('Failed to duplicate widget:', e);
    } finally {
      setIsDuplicating(false);
    }
  };

  const handleDelete = async () => {
    if (!currentWebsite) return;
    if (websites.length <= 1) {
      alert('Cannot delete the last remaining widget.');
      return;
    }
    const confirmed = window.confirm(
      `Are you sure you want to delete widget "${currentWebsite.name}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      await api.deleteWebsite(currentWebsite.id);
      const remaining = websites.filter((w) => w.id !== currentWebsite.id);
      setWebsites(remaining);
      if (remaining.length > 0) {
        setSelectedSiteId(remaining[0].id);
        populateConfigFromWebsite(remaining[0]);
      }
    } catch (e) {
      console.error('Failed to delete widget:', e);
    }
  };

  const handleAddWidget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSiteName.trim() || !newSiteUrl.trim()) return;

    try {
      const res = await api.createWebsite({
        name: newSiteName.trim(),
        domain: newSiteUrl.trim().replace(/^https?:\/\//, ''),
        widgetColor: '#ea580c',
        headerText: newSiteName.trim(),
        welcomeMessage: 'Hello! How can we assist you today?',
        status: 'active',
      });
      if (res.website) {
        setWebsites([...websites, res.website]);
        setSelectedSiteId(res.website.id);
        populateConfigFromWebsite(res.website);
        setShowAddModal(false);
        setNewSiteName('');
        setNewSiteUrl('');
      }
    } catch (e) {
      console.error('Failed to create widget:', e);
    }
  };

  const getEmbedSnippet = () => {
    return getWidgetEmbedSnippet(currentWebsite?.id || 'SITE_ID');
  };

  const handleCopySnippet = () => {
    navigator.clipboard.writeText(getEmbedSnippet());
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2500);
  };

  // Helper config mutators
  const updateAppearance = (patch: Partial<WidgetCustomizationConfig['appearance']>) => {
    setConfig((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, ...patch },
    }));
  };

  const updateLauncher = (patch: Partial<WidgetCustomizationConfig['launcher']>) => {
    setConfig((prev) => ({
      ...prev,
      launcher: { ...prev.launcher, ...patch },
    }));
  };

  const updateHeader = (patch: Partial<WidgetCustomizationConfig['header']>) => {
    setConfig((prev) => ({
      ...prev,
      header: { ...prev.header, ...patch },
    }));
  };

  const updateChatContent = (patch: Partial<WidgetCustomizationConfig['chatContent']>) => {
    setConfig((prev) => ({
      ...prev,
      chatContent: { ...prev.chatContent, ...patch },
    }));
  };

  const updatePreChatForm = (patch: Partial<WidgetCustomizationConfig['preChatForm']>) => {
    setConfig((prev) => ({
      ...prev,
      preChatForm: { ...prev.preChatForm, ...patch },
    }));
  };

  const updateOffline = (patch: Partial<WidgetCustomizationConfig['offlineExperience']>) => {
    setConfig((prev) => ({
      ...prev,
      offlineExperience: { ...prev.offlineExperience, ...patch },
    }));
  };

  const updateBehavior = (patch: Partial<WidgetCustomizationConfig['behavior']>) => {
    setConfig((prev) => ({
      ...prev,
      behavior: { ...prev.behavior, ...patch },
    }));
  };

  const updateAI = (patch: Partial<WidgetCustomizationConfig['aiExperience']>) => {
    setConfig((prev) => ({
      ...prev,
      aiExperience: { ...prev.aiExperience, ...patch },
    }));
  };

  const updateNotifications = (patch: Partial<WidgetCustomizationConfig['notifications']>) => {
    setConfig((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, ...patch },
    }));
  };

  const updatePrivacy = (patch: Partial<WidgetCustomizationConfig['privacyConsent']>) => {
    setConfig((prev) => ({
      ...prev,
      privacyConsent: { ...prev.privacyConsent, ...patch },
    }));
  };

  const updateRestrictions = (patch: Partial<WidgetCustomizationConfig['restrictions']>) => {
    setConfig((prev) => ({
      ...prev,
      restrictions: { ...prev.restrictions, ...patch },
    }));
  };

  // Pre-Chat Fields Helper
  const togglePreChatField = (fieldId: string, enabled: boolean) => {
    const fields = (config.preChatForm?.fields || []).map((f) =>
      f.id === fieldId ? { ...f, enabled } : f
    );
    updatePreChatForm({ fields });
  };

  const togglePreChatRequired = (fieldId: string, required: boolean) => {
    const fields = (config.preChatForm?.fields || []).map((f) =>
      f.id === fieldId ? { ...f, required } : f
    );
    updatePreChatForm({ fields });
  };

  const navItems: { id: StudioTab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Overview', icon: Layout },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'launcher', label: 'Launcher', icon: MessageSquare },
    { id: 'header', label: 'Header', icon: Layout },
    { id: 'chatContent', label: 'Chat Content', icon: FileText },
    { id: 'preChatForm', label: 'Pre-Chat Form', icon: UserCheck },
    { id: 'offlineExperience', label: 'Offline Experience', icon: Clock },
    { id: 'behavior', label: 'Behavior', icon: Sliders },
    { id: 'aiExperience', label: 'AI Experience', icon: Bot },
    { id: 'proactiveChat', label: 'Proactive Chat', icon: Sparkles },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'privacyConsent', label: 'Privacy & Consent', icon: Shield },
    { id: 'restrictions', label: 'Restrictions', icon: Lock },
    { id: 'installation', label: 'Installation', icon: Code },
  ];

  return (
    <div className="flex flex-col h-full bg-[#FAF9F6] text-slate-800 overflow-hidden">
      {/* Studio Header Bar */}
      <header className="flex-shrink-0 bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Widget Studio</h1>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-orange-600 text-white shadow-2xs">
                Phase 10C
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Production configuration for your embeddable live chat visitor widget
            </p>
          </div>

          {/* Website / Widget Selector */}
          <div className="flex items-center gap-2 ml-4">
            <select
              value={selectedSiteId}
              onChange={(e) => handleSelectWebsite(e.target.value)}
              className="bg-white border border-slate-200 text-slate-800 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-orange-500 shadow-2xs cursor-pointer"
              aria-label="Select Chat Widget"
            >
              {websites.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.domain})
                </option>
              ))}
            </select>

            <button
              onClick={() => setShowAddModal(true)}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium border border-slate-200 flex items-center gap-1 transition shadow-2xs cursor-pointer"
              title="Add new widget / website"
            >
              <Plus size={14} /> Add Widget
            </button>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {currentWebsite && (
            <>
              {/* Active / Inactive Badge & Switch */}
              <button
                onClick={handleToggleActive}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                  currentWebsite.status === 'active'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/60'
                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100/60'
                }`}
                title="Toggle Active/Inactive"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    currentWebsite.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                {currentWebsite.status === 'active' ? 'Active' : 'Inactive'}
              </button>

              {/* Duplicate Button */}
              <button
                onClick={handleDuplicate}
                disabled={isDuplicating}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium border border-slate-200 flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
                title="Duplicate this widget safely"
              >
                <DuplicateIcon size={14} /> Duplicate
              </button>

              {/* Delete Button */}
              <button
                onClick={handleDelete}
                className="p-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition shadow-2xs cursor-pointer"
                title="Delete widget"
              >
                <Trash2 size={15} />
              </button>
            </>
          )}

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white text-sm font-semibold shadow-sm flex items-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? (
              <>
                <RefreshCw size={14} className="animate-spin" /> Saving...
              </>
            ) : saveSuccess ? (
              <>
                <Check size={14} /> Saved!
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </header>

      {/* Status Messages */}
      {saveError && (
        <div className="bg-rose-50 border-b border-rose-200 px-6 py-2 text-xs text-rose-700 flex items-center gap-2">
          <AlertTriangle size={14} /> {saveError}
        </div>
      )}
      {saveSuccess && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2 text-xs text-emerald-700 flex items-center gap-2">
          <CheckCircle2 size={14} /> Settings successfully saved to database and live embeddable runtime!
        </div>
      )}

      {/* Main Studio Body: Sidebar Nav + Settings Content + Interactive Live Preview */}
      <div className="flex-1 flex overflow-hidden">
        {/* Settings Navigation Sidebar */}
        <aside className="w-56 flex-shrink-0 bg-white border-r border-slate-200 flex flex-col py-3 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Widget Sections
          </div>
          <nav className="space-y-0.5 px-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-left transition cursor-pointer ${
                    isActive
                      ? 'bg-orange-50 text-orange-600 font-bold border border-orange-200 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon size={16} className={isActive ? 'text-orange-600' : 'text-slate-400'} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-auto px-4 pt-4 border-t border-slate-200 text-xs text-slate-500">
            <div>Widget ID:</div>
            <code className="text-[11px] text-slate-700 font-mono select-all font-semibold">
              {currentWebsite?.id || 'none'}
            </code>
          </div>
        </aside>

        {/* Center: Active Settings Panel */}
        <main className="flex-1 bg-[#FAF9F6] overflow-y-auto p-6 max-w-3xl">
          {/* SECTION 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Widget Overview</h2>
                <p className="text-xs text-slate-500">General information and quick settings for this widget.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                  <div className="text-xs text-slate-500 mb-1 font-medium">Widget Name</div>
                  <div className="text-sm font-bold text-slate-900">{currentWebsite?.name || 'Unnamed'}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                  <div className="text-xs text-slate-500 mb-1 font-medium">Target Website / Domain</div>
                  <div className="text-sm font-bold text-slate-900">{currentWebsite?.domain || 'All domains'}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                  <div className="text-xs text-slate-500 mb-1 font-medium">Status</div>
                  <div className="text-sm font-bold text-emerald-600 capitalize">
                    {currentWebsite?.status || 'Active'}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                  <div className="text-xs text-slate-500 mb-1 font-medium">Runtime Version</div>
                  <div className="text-sm font-bold text-orange-600">v10C Standalone</div>
                </div>
              </div>

              {/* Quick Embed Snippet Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Code size={16} className="text-orange-600" /> Embed Script
                  </h3>
                  <button
                    onClick={handleCopySnippet}
                    className="px-2.5 py-1 rounded bg-orange-50 hover:bg-orange-100 text-xs font-semibold text-orange-600 border border-orange-200 flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {copiedSnippet ? <Check size={12} /> : <Copy size={12} />}
                    {copiedSnippet ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="bg-sky-50/60 p-3 rounded-lg text-xs font-mono text-slate-800 overflow-x-auto border border-sky-100/80">
                  {getEmbedSnippet()}
                </pre>
                <p className="text-xs text-slate-500">
                  Add this script tag immediately before the closing <code>&lt;/body&gt;</code> tag on your website.
                </p>
              </div>
            </div>
          )}

          {/* SECTION 2: APPEARANCE */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Appearance & Branding</h2>
                <p className="text-xs text-slate-500">Customize colors, theme, border radius, and typography.</p>
              </div>

              {/* Colors */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Colors</h3>
                  <button
                    type="button"
                    onClick={() => {
                      const brandColor = currentWebsite?.widgetColor || '#ea580c';
                      updateAppearance({ primaryColor: brandColor, headerColor: brandColor });
                    }}
                    className="text-xs text-orange-600 hover:text-orange-700 font-semibold flex items-center gap-1.5 cursor-pointer transition bg-orange-50 hover:bg-orange-100/70 px-2.5 py-1 rounded-lg border border-orange-200"
                  >
                    <Sparkles size={13} /> Apply Website Color ({currentWebsite?.widgetColor || '#ea580c'})
                  </button>
                </div>

                {/* Preset Color Swatches */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-slate-600">Brand Color Presets</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { name: 'Website Orange', hex: '#ea580c' },
                      { name: 'Sunset Coral', hex: '#ff6b35' },
                      { name: 'Amber Gold', hex: '#f59e0b' },
                      { name: 'Emerald', hex: '#10b981' },
                      { name: 'Royal Indigo', hex: '#6366f1' },
                      { name: 'Sky Blue', hex: '#0ea5e9' },
                      { name: 'Purple', hex: '#8b5cf6' },
                      { name: 'Dark Slate', hex: '#1e293b' },
                    ].map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => updateAppearance({ primaryColor: preset.hex, headerColor: preset.hex })}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                          config.appearance?.primaryColor?.toLowerCase() === preset.hex.toLowerCase()
                            ? 'border-orange-500 bg-orange-50 text-orange-950 font-bold shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-2xs'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full border border-slate-300 flex-shrink-0" style={{ backgroundColor: preset.hex }} />
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.appearance?.primaryColor || '#ea580c'}
                        onChange={(e) => updateAppearance({ primaryColor: e.target.value })}
                        className="w-9 h-9 rounded cursor-pointer bg-transparent border-0"
                      />
                      <input
                        type="text"
                        value={config.appearance?.primaryColor || '#ea580c'}
                        onChange={(e) => updateAppearance({ primaryColor: e.target.value })}
                        className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-mono focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-2xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Header Background Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.appearance?.headerColor || '#ea580c'}
                        onChange={(e) => updateAppearance({ headerColor: e.target.value })}
                        className="w-9 h-9 rounded cursor-pointer bg-transparent border-0"
                      />
                      <input
                        type="text"
                        value={config.appearance?.headerColor || '#ea580c'}
                        onChange={(e) => updateAppearance({ headerColor: e.target.value })}
                        className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-mono focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-2xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Theme & Typography */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Theme & Style</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Theme Mode</label>
                    <select
                      value={config.appearance?.theme || 'light'}
                      onChange={(e) => updateAppearance({ theme: e.target.value as any })}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs cursor-pointer"
                    >
                      <option value="light">Light Mode (Clean White Surface)</option>
                      <option value="auto">Auto (Clean Light Surface)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Font Family</label>
                    <select
                      value={config.appearance?.fontFamily || 'Inter'}
                      onChange={(e) => updateAppearance({ fontFamily: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs cursor-pointer"
                    >
                      <option value="Inter">Inter (Modern & Clean)</option>
                      <option value="Roboto">Roboto</option>
                      <option value="Outfit">Outfit (Premium Bold)</option>
                      <option value="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto">System Default</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Corner Radius: {config.appearance?.borderRadius ?? 16}px
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="28"
                      value={config.appearance?.borderRadius ?? 16}
                      onChange={(e) => updateAppearance({ borderRadius: Number(e.target.value) })}
                      className="w-full accent-orange-600 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Widget Size</label>
                    <select
                      value={config.appearance?.widgetSize || 'medium'}
                      onChange={(e) => updateAppearance({ widgetSize: e.target.value as any })}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs cursor-pointer"
                    >
                      <option value="compact">Compact (340 x 480px)</option>
                      <option value="medium">Standard (380 x 560px)</option>
                      <option value="large">Spacious (420 x 640px)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Logo & Avatar URL */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Branding Assets</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Workspace / Business Logo URL</label>
                  <input
                    type="url"
                    placeholder="https://example.com/logo.png"
                    value={config.appearance?.logoUrl || ''}
                    onChange={(e) => updateAppearance({ logoUrl: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">Displayed in the header avatar circle.</p>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: LAUNCHER */}
          {activeTab === 'launcher' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Launcher Button</h2>
                <p className="text-xs text-slate-500">Configure the floating launcher badge on visitor websites.</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Show Floating Launcher</div>
                    <div className="text-xs text-slate-500">Display button at corner of page</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.launcher?.showLauncher !== false}
                    onChange={(e) => updateLauncher({ showLauncher: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Placement Position</label>
                    <select
                      value={config.launcher?.position || 'bottom-right'}
                      onChange={(e) => updateLauncher({ position: e.target.value as any })}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs cursor-pointer"
                    >
                      <option value="bottom-right">Bottom Right</option>
                      <option value="bottom-left">Bottom Left</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Launcher Icon</label>
                    <select
                      value={config.launcher?.icon || 'chat'}
                      onChange={(e) => updateLauncher({ icon: e.target.value as any })}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs cursor-pointer"
                    >
                      <option value="chat">Chat Bubble (Classic)</option>
                      <option value="sparkles">AI Sparkles (Modern)</option>
                      <option value="message-circle">Round Bubble</option>
                      <option value="headset">Support Headset</option>
                      <option value="mail">Mail Envelope</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Launcher Size</label>
                    <select
                      value={config.launcher?.size || 'medium'}
                      onChange={(e) => updateLauncher({ size: e.target.value as any })}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs cursor-pointer"
                    >
                      <option value="small">Small (48px)</option>
                      <option value="medium">Medium (60px)</option>
                      <option value="large">Large (68px)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Animation</label>
                    <select
                      value={config.launcher?.animation || 'none'}
                      onChange={(e) => updateLauncher({ animation: e.target.value as any })}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs cursor-pointer"
                    >
                      <option value="none">None (Static)</option>
                      <option value="pulse">Subtle Pulse</option>
                      <option value="bounce">Gentle Bounce</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Custom Launcher Pill Text (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Chat with us, Need help?"
                    value={config.launcher?.customLauncherText || ''}
                    onChange={(e) => updateLauncher({ customLauncherText: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Displays an engaging text label alongside the launcher icon.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Hover Tooltip Text</label>
                  <input
                    type="text"
                    placeholder="Chat with our live team"
                    value={config.launcher?.tooltip || ''}
                    onChange={(e) => updateLauncher({ tooltip: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: HEADER */}
          {activeTab === 'header' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Header Configuration</h2>
                <p className="text-xs text-slate-500">Configure title, subtitle, agent status, and close controls.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand / Business Name</label>
                  <input
                    type="text"
                    value={config.header?.brandName || ''}
                    onChange={(e) => updateHeader({ brandName: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Welcome Title</label>
                  <input
                    type="text"
                    value={config.header?.welcomeTitle || ''}
                    onChange={(e) => updateHeader({ welcomeTitle: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subtitle / Operating Hours</label>
                  <input
                    type="text"
                    placeholder="Typically replies in under a minute"
                    value={config.header?.subtitle || ''}
                    onChange={(e) => updateHeader({ subtitle: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Display Live Agent Presence Indicator</div>
                    <div className="text-xs text-slate-500">
                      Grounded in actual active agent WebSocket connections (no fabricated availability)
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.header?.showAgentStatus !== false}
                    onChange={(e) => updateHeader({ showAgentStatus: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: CHAT CONTENT */}
          {activeTab === 'chatContent' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Chat Content & Messaging</h2>
                <p className="text-xs text-slate-500">Set default messaging copy, placeholders, and greetings.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Welcome Message</label>
                  <textarea
                    rows={3}
                    value={config.chatContent?.welcomeMessage || ''}
                    onChange={(e) => updateChatContent({ welcomeMessage: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Input Placeholder</label>
                  <input
                    type="text"
                    value={config.chatContent?.inputPlaceholder || ''}
                    onChange={(e) => updateChatContent({ inputPlaceholder: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Agent Introduction</label>
                  <input
                    type="text"
                    value={config.chatContent?.agentIntro || ''}
                    onChange={(e) => updateChatContent({ agentIntro: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Conversation Ending Message</label>
                  <input
                    type="text"
                    value={config.chatContent?.endingMessage || ''}
                    onChange={(e) => updateChatContent({ endingMessage: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 6: PRE-CHAT FORM */}
          {activeTab === 'preChatForm' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Pre-Chat Form</h2>
                <p className="text-xs text-slate-500">Collect visitor contact information before starting chat.</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Enable Pre-Chat Form</div>
                    <div className="text-xs text-slate-500">Require visitor details before first message</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(config.preChatForm?.enabled)}
                    onChange={(e) => updatePreChatForm({ enabled: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>

                {config.preChatForm?.enabled && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Form Title</label>
                        <input
                          type="text"
                          value={config.preChatForm?.title || ''}
                          onChange={(e) => updatePreChatForm({ title: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Submit Button Text</label>
                        <input
                          type="text"
                          value={config.preChatForm?.submitButtonText || ''}
                          onChange={(e) => updatePreChatForm({ submitButtonText: e.target.value })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Form Fields</div>
                      {(config.preChatForm?.fields || []).map((f) => (
                        <div
                          key={f.id}
                          className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200 shadow-2xs"
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={f.enabled !== false}
                              onChange={(e) => togglePreChatField(f.id, e.target.checked)}
                              className="w-4 h-4 accent-orange-600 cursor-pointer"
                            />
                            <div>
                              <div className="text-xs font-semibold text-slate-900">{f.label}</div>
                              <div className="text-[10px] text-slate-500 capitalize">Type: {f.type}</div>
                            </div>
                          </div>

                          <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(f.required)}
                              onChange={(e) => togglePreChatRequired(f.id, e.target.checked)}
                              disabled={f.enabled === false}
                              className="accent-orange-600 cursor-pointer"
                            />
                            Required
                          </label>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* SECTION 7: OFFLINE EXPERIENCE */}
          {activeTab === 'offlineExperience' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Offline Experience</h2>
                <p className="text-xs text-slate-500">Configure what happens when support agents are unavailable.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">When agents are offline:</label>
                  <select
                    value={config.offlineExperience?.offlineBehavior || 'show_offline_message'}
                    onChange={(e) => updateOffline({ offlineBehavior: e.target.value as any })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs cursor-pointer"
                  >
                    <option value="show_offline_message">Show offline message & allow email submission</option>
                    <option value="keep_visible">Keep widget visible with AI responses</option>
                    <option value="hide_widget">Hide widget completely from visitor website</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Offline Notice Banner Message</label>
                  <textarea
                    rows={3}
                    value={config.offlineExperience?.offlineMessage || ''}
                    onChange={(e) => updateOffline({ offlineMessage: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 8: BEHAVIOR */}
          {activeTab === 'behavior' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Visitor Behavior & Timers</h2>
                <p className="text-xs text-slate-500">Control popups, auto-open delays, and state persistence.</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Auto-Open Widget</div>
                    <div className="text-xs text-slate-500">Automatically open chat window for new visitors</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(config.behavior?.autoOpen)}
                    onChange={(e) => updateBehavior({ autoOpen: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>

                {config.behavior?.autoOpen && (
                  <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-2xs">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Auto-Open Delay: {config.behavior?.autoOpenDelaySeconds || 3} seconds
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="30"
                      value={config.behavior?.autoOpenDelaySeconds || 3}
                      onChange={(e) => updateBehavior({ autoOpenDelaySeconds: Number(e.target.value) })}
                      className="w-full accent-orange-600 cursor-pointer"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Remember Open / Closed State</div>
                    <div className="text-xs text-slate-500">
                      Preserve visitor state across page navigations in safe storage
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.behavior?.rememberState !== false}
                    onChange={(e) => updateBehavior({ rememberState: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Sound Chimes</div>
                    <div className="text-xs text-slate-500">Play subtle audio notification on agent reply</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.behavior?.soundEnabled !== false}
                    onChange={(e) => updateBehavior({ soundEnabled: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Browser Tab Notifications</div>
                    <div className="text-xs text-slate-500">Flash "(1) New message" when tab is not focused</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.behavior?.tabNotificationEnabled !== false}
                    onChange={(e) => updateBehavior({ tabNotificationEnabled: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 9: AI EXPERIENCE */}
          {activeTab === 'aiExperience' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">AI Experience Settings</h2>
                <p className="text-xs text-slate-500">
                  Configure the visitor-facing AI assistant identity and handoff messaging.
                </p>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-xs text-orange-950">
                <span className="font-bold text-orange-900">Authoritative AI Engine:</span> Settings configure display and messaging
                only. All AI processing uses the existing Phase 7 grounded Knowledge Base & quota safeguards. Zero
                OpenRouter calls occur when updating these settings.
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">AI Assistant Enabled on Widget</div>
                    <div className="text-xs text-slate-500">Allow AI to answer visitor inquiries when agents are busy</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.aiExperience?.aiEnabled !== false}
                    onChange={(e) => updateAI({ aiEnabled: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">AI Display Name</label>
                  <input
                    type="text"
                    value={config.aiExperience?.aiDisplayName || 'AI Assistant'}
                    onChange={(e) => updateAI({ aiDisplayName: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">AI Welcome Greeting</label>
                  <input
                    type="text"
                    value={config.aiExperience?.aiWelcomeMessage || ''}
                    onChange={(e) => updateAI({ aiWelcomeMessage: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Human Handoff Notice</label>
                  <input
                    type="text"
                    value={config.aiExperience?.humanHandoffMessage || ''}
                    onChange={(e) => updateAI({ humanHandoffMessage: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 10: PROACTIVE CHAT */}
          {activeTab === 'proactiveChat' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Proactive Chat Integration</h2>
                <p className="text-xs text-slate-500">
                  Allow Phase 8 automations to trigger targeted visitor engagement cards.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Enable Proactive Popups</div>
                    <div className="text-xs text-slate-500">Display timed cards triggered by visitor behavior</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.proactiveChat?.enabled !== false}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        proactiveChat: { ...prev.proactiveChat, enabled: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Respect Automation Cooldowns</div>
                    <div className="text-xs text-slate-500">
                      Prevent annoying repeat popups (authoritative 24h dismissal memory)
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.proactiveChat?.respectCooldown !== false}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        proactiveChat: { ...prev.proactiveChat, respectCooldown: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 11: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Visitor Notifications</h2>
                <p className="text-xs text-slate-500">Sound chimes, tab title updates, and unread badges.</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <Volume2 size={16} className="text-orange-600" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">Chime Sound on New Messages</div>
                      <div className="text-xs text-slate-500">Synthesized audio alert on response</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications?.sound !== false}
                    onChange={(e) => updateNotifications({ sound: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <Bell size={16} className="text-orange-600" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">Unread Count Launcher Badge</div>
                      <div className="text-xs text-slate-500">Show red numerical badge on button when closed</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.notifications?.unreadBadge !== false}
                    onChange={(e) => updateNotifications({ unreadBadge: e.target.checked })}
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 12: PRIVACY & CONSENT */}
          {activeTab === 'privacyConsent' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Privacy & Consent</h2>
                <p className="text-xs text-slate-500">GDPR compliance checkbox and privacy policy link.</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Require Privacy Consent Before Chatting</div>
                    <div className="text-xs text-slate-500">Visitor must check agreement box before sending message</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(config.privacyConsent?.enabled)}
                    onChange={(e) =>
                      updatePrivacy({ enabled: e.target.checked, requireConsentBeforeChat: e.target.checked })
                    }
                    className="w-5 h-5 accent-orange-600 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Consent Notice Text</label>
                  <textarea
                    rows={2}
                    value={config.privacyConsent?.consentText || ''}
                    onChange={(e) => updatePrivacy({ consentText: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Privacy Policy URL</label>
                  <input
                    type="url"
                    placeholder="https://example.com/privacy"
                    value={config.privacyConsent?.privacyPolicyUrl || ''}
                    onChange={(e) => updatePrivacy({ privacyPolicyUrl: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 13: RESTRICTIONS */}
          {activeTab === 'restrictions' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Widget Access Restrictions</h2>
                <p className="text-xs text-slate-500">
                  Enforced server-side: restricts domain origins, countries, and platforms.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Allowed Domains (comma-separated, e.g. example.com, *.app.com)
                  </label>
                  <input
                    type="text"
                    placeholder="example.com, *.domain.com"
                    value={(config.restrictions?.allowedDomains || []).join(', ')}
                    onChange={(e) =>
                      updateRestrictions({
                        allowedDomains: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Leave blank to allow any website with your widget embed snippet.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Denied Country Codes (comma-separated ISO-2, e.g. RU, CN)
                  </label>
                  <input
                    type="text"
                    placeholder="RU, CN"
                    value={(config.restrictions?.deniedCountries || []).join(', ')}
                    onChange={(e) =>
                      updateRestrictions({
                        deniedCountries: e.target.value
                          .split(',')
                          .map((s) => s.trim().toUpperCase())
                          .filter(Boolean),
                      })
                    }
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">Allowed Device Platforms</label>
                  <div className="flex gap-4">
                    {(['desktop', 'mobile', 'tablet'] as const).map((plat) => {
                      const isAllowed = (config.restrictions?.allowedPlatforms || ['desktop', 'mobile', 'tablet']).includes(
                        plat
                      );
                      return (
                        <label key={plat} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isAllowed}
                            onChange={(e) => {
                              const cur = config.restrictions?.allowedPlatforms || ['desktop', 'mobile', 'tablet'];
                              const next = e.target.checked ? [...cur, plat] : cur.filter((p) => p !== plat);
                              updateRestrictions({ allowedPlatforms: next });
                            }}
                            className="w-4 h-4 accent-orange-600 cursor-pointer"
                          />
                          <span className="capitalize">{plat}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 14: INSTALLATION */}
          {activeTab === 'installation' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Widget Installation</h2>
                <p className="text-xs text-slate-500">Embed this live chat widget on any website or web framework.</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">HTML Embed Code</span>
                  <button
                    onClick={handleCopySnippet}
                    className="px-3 py-1 rounded-md bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                  >
                    {copiedSnippet ? <Check size={13} /> : <Copy size={13} />}
                    {copiedSnippet ? 'Copied' : 'Copy Code'}
                  </button>
                </div>
                <pre className="bg-sky-50/60 p-4 rounded-lg text-xs font-mono text-slate-800 overflow-x-auto border border-sky-100/80">
                  {getEmbedSnippet()}
                </pre>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Setup Instructions</h3>
                <div className="space-y-2 text-xs text-slate-700">
                  <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-2xs">
                    <span className="font-bold text-slate-900">1. Vanilla HTML / PHP:</span> Paste snippet before the
                    closing <code>&lt;/body&gt;</code> tag on each page.
                  </div>
                  <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-2xs">
                    <span className="font-bold text-slate-900">2. React / Next.js:</span> Insert via{' '}
                    <code>&lt;Script strategy="lazyOnload" src="..." /&gt;</code> in your root layout.
                  </div>
                  <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-2xs">
                    <span className="font-bold text-slate-900">3. WordPress / Shopify / Webflow:</span> Add to Custom
                    Code or Header/Footer script injection settings.
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Right Side: Interactive Live Preview Sandbox */}
        <aside className="w-96 flex-shrink-0 bg-slate-50 border-l border-slate-200 flex flex-col overflow-hidden">
          {/* Preview Header & Controls */}
          <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Eye size={14} className="text-orange-500" /> Live Preview
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                Preview only
              </span>
            </div>

            {/* Viewport toggle */}
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md border border-slate-200">
              <button
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1 rounded ${
                  previewDevice === 'desktop' ? 'bg-white text-slate-800 shadow-sm font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Desktop Viewport"
              >
                <Monitor size={13} />
              </button>
              <button
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1 rounded ${
                  previewDevice === 'mobile' ? 'bg-white text-slate-800 shadow-sm font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Mobile Viewport"
              >
                <Smartphone size={13} />
              </button>
            </div>
          </div>

          {/* Preview Sandbox Viewport (Simulating visitor's website surface) */}
          <div
            className="flex-1 bg-slate-100/70 p-4 flex flex-col justify-end items-end relative overflow-hidden"
            style={{
              backgroundImage: 'radial-gradient(#cbd5e1 1.5px, transparent 1.5px)',
              backgroundSize: '16px 16px',
            }}
          >
            {/* Interactive Preview Mock Window */}
            {previewOpen ? (
              <div
                className={`w-full bg-white text-slate-800 shadow-2xl flex flex-col overflow-hidden transition-all duration-200 border border-slate-200/90 ${
                  previewDevice === 'mobile' ? 'h-[460px] rounded-2xl' : 'h-[520px] rounded-2xl'
                }`}
                style={{
                  borderRadius: `${config.appearance?.borderRadius ?? 20}px`,
                  fontFamily: config.appearance?.fontFamily || 'Inter',
                  ['--widget-primary-color' as any]: config.appearance?.primaryColor || '#ea580c',
                  ['--widget-primary-contrast' as any]: config.appearance?.textColor || '#ffffff',
                  ['--widget-surface' as any]: '#ffffff',
                  ['--widget-text' as any]: '#1f2937',
                  ['--widget-border' as any]: '#e5e7eb',
                }}
              >
                {/* Header */}
                <div
                  className="px-4 py-4 min-h-[104px] flex items-start justify-between flex-shrink-0 relative overflow-hidden text-white"
                  style={{
                    background: `linear-gradient(135deg, ${config.appearance?.headerColor || config.appearance?.primaryColor || '#fb923c'} 0%, #ea580c 100%)`,
                  }}
                >
                  {/* Subtle decorative glow circles */}
                  <div className="absolute w-36 h-36 -right-10 -top-16 rounded-full bg-white/20 pointer-events-none blur-xs" />
                  <div className="absolute w-28 h-28 -left-8 -bottom-14 rounded-full bg-white/14 pointer-events-none blur-xs" />

                  <div className="flex items-start gap-3 relative z-10">
                    <div className="w-12 h-12 rounded-[14px] bg-white text-orange-600 flex items-center justify-center font-bold text-sm shadow-md overflow-hidden flex-shrink-0">
                      {config.appearance?.logoUrl && !logoFailed ? (
                        <img
                          src={config.appearance.logoUrl}
                          alt=""
                          className="w-full h-full object-contain p-1"
                          onError={() => setLogoFailed(true)}
                        />
                      ) : (
                        <MessageSquare className="w-6 h-6 text-orange-600" />
                      )}
                    </div>
                    <div className="pt-0.5">
                      <div className="text-[16px] font-bold leading-tight text-white">
                        {config.header?.brandName || config.header?.welcomeTitle || 'OmniChat'}
                      </div>
                      <div className="text-[12px] text-white/95 flex items-center gap-1.5 mt-1 font-medium">
                        <span
                          className="w-2 h-2 rounded-full relative"
                          style={{ backgroundColor: previewOffline ? '#94a3b8' : '#22c55e' }}
                        />
                        <span>
                          {previewOffline
                            ? 'Offline'
                            : 'Online'}
                        </span>
                      </div>
                      <div className="text-[11px] text-white/80 uppercase tracking-wider font-medium mt-1">
                        {config.header?.subtitle || 'Reply in 2 min'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 relative z-10 -mr-1 -mt-1">
                    <button
                      onClick={() => setPreviewOpen(false)}
                      className="w-8 h-8 rounded-lg bg-white/16 hover:bg-white/28 text-white flex items-center justify-center transition"
                      title="Minimize chat"
                    >
                      <span className="text-sm font-bold leading-none">−</span>
                    </button>
                    <button
                      onClick={() => setPreviewOpen(false)}
                      className="w-8 h-8 rounded-lg bg-white/16 hover:bg-white/28 text-white flex items-center justify-center transition"
                      title="Close chat"
                    >
                      <span className="text-xs font-bold leading-none">✕</span>
                    </button>
                  </div>
                </div>

                {/* Offline Notice (if toggled for preview) */}
                {previewOffline && (
                  <div className="bg-amber-50 border-b border-amber-200 px-3.5 py-2 text-[11px] text-amber-900 flex items-center gap-1.5">
                    <span>⚠️</span>
                    <span>{config.offlineExperience?.offlineMessage || 'We are currently offline.'}</span>
                  </div>
                )}

                {/* Chat Body or Pre-Chat Form */}
                {previewPreChat && config.preChatForm?.enabled ? (
                  <div className="flex-1 p-5 bg-white flex flex-col justify-center space-y-3.5 overflow-y-auto">
                    <div className="text-base font-bold text-slate-800">
                      {config.preChatForm.title || 'Start a conversation'}
                    </div>
                    <div className="text-xs text-slate-500 leading-relaxed">
                      {config.preChatForm.description || 'Please introduce yourself so our support team can assist you faster.'}
                    </div>
                    <div className="space-y-2.5">
                      {(config.preChatForm.fields || [])
                        .filter((f) => f.enabled !== false)
                        .map((f) => (
                          <div key={f.id}>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              {f.label} {f.required && <span className="text-rose-500">*</span>}
                            </label>
                            <input
                              type="text"
                              disabled
                              placeholder={f.label}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700"
                            />
                          </div>
                        ))}
                    </div>
                    <button
                      type="button"
                      className="w-full py-2.5 rounded-lg text-xs font-bold text-white shadow-md transition"
                      style={{
                        backgroundColor: config.appearance?.primaryColor || '#ea580c',
                      }}
                    >
                      {config.preChatForm.submitButtonText || 'Start Chat'}
                    </button>
                  </div>
                ) : (
                  <div
                    className="flex-1 p-4 bg-white flex flex-col gap-3 overflow-y-auto"
                    style={{
                      backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Cg fill='none' stroke='%2310213D' stroke-opacity='0.055' stroke-width='1.2'%3E%3Cpath d='M18 14h16a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-8l-6 5v-5h-2a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z'/%3E%3Cpath d='M62 58h16a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-2v5l-6-5h-8a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z'/%3E%3C/g%3E%3Cg fill='%2310213D' fill-opacity='0.06'%3E%3Ccircle cx='72' cy='22' r='1.3'/%3E%3Ccircle cx='80' cy='22' r='1.3'/%3E%3Ccircle cx='64' cy='22' r='1.3'/%3E%3Ccircle cx='22' cy='74' r='1.3'/%3E%3Ccircle cx='30' cy='74' r='1.3'/%3E%3Ccircle cx='14' cy='74' r='1.3'/%3E%3C/g%3E%3C/svg%3E\")",
                      backgroundSize: '96px 96px',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    {/* Date Divider */}
                    <div className="self-center px-3 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                      Today
                    </div>

                    {/* Bot Welcome Bubble */}
                    <div className="flex items-end gap-2 max-w-[85%]">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 text-white flex items-center justify-center text-xs flex-shrink-0 mb-4 shadow-xs">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col">
                        <div className="text-[10px] font-semibold text-slate-500 mb-1">OmniChat</div>
                        <div className="bg-[#F3F6FA] text-slate-800 px-3.5 py-2.5 rounded-2xl rounded-bl-xs text-xs border border-slate-200/80 leading-relaxed shadow-xs">
                          {config.chatContent?.welcomeMessage || 'Hi! 👋 How can we help you today?'}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 pl-1">Just now</div>
                      </div>
                    </div>

                    {/* Sample User Bubble */}
                    <div className="flex flex-col items-end max-w-[85%] self-end">
                      <div
                        className="px-3.5 py-2.5 rounded-2xl rounded-br-xs text-xs text-white shadow-md leading-relaxed"
                        style={{
                          backgroundColor: config.appearance?.primaryColor || '#ea580c',
                        }}
                      >
                        Hello! Do you offer automated 24/7 customer support?
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 pr-1 flex items-center gap-1">
                        <span>Just now</span>
                        <Check className="w-3 h-3 text-[#ea580c]" />
                      </div>
                    </div>

                    {/* Quick Replies Sample */}
                    <div className="flex flex-wrap gap-1.5 pl-9 mt-1">
                      {['Pricing', 'Features', 'Talk to Agent'].map((qr, i) => (
                        <div
                          key={i}
                          className="px-3 py-1.5 rounded-full border border-[#ea580c] text-[#ea580c] bg-white text-xs font-semibold cursor-pointer shadow-xs hover:bg-[#ea580c] hover:text-white transition"
                        >
                          {qr}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer Input Row */}
                <div className="p-3 bg-white border-t border-slate-200 flex flex-col gap-2 flex-shrink-0">
                  <div className="flex items-center gap-2 bg-[#F8FAFC] rounded-full px-3 py-1.5 border border-slate-200 focus-within:border-[#ea580c] focus-within:bg-white transition">
                    <button
                      type="button"
                      className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-[#ea580c] transition"
                      title="Attach file"
                    >
                      <Code className="w-4 h-4 rotate-45" />
                    </button>
                    <input
                      type="text"
                      disabled
                      placeholder={config.chatContent?.inputPlaceholder || 'Type a message...'}
                      className="flex-1 bg-transparent text-xs text-slate-800 focus:outline-none"
                    />
                    <button
                      type="button"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-md transition"
                      style={{
                        backgroundColor: config.appearance?.primaryColor || '#ea580c',
                      }}
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-center text-[10px] text-slate-400">
                    ⚡ Powered by <span className="font-bold text-[#ea580c]">OmniChat</span>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Proactive Card Preview when chat window is closed */}
            {!previewOpen && previewProactive && (
              <div className="mb-2 w-72 bg-white rounded-2xl p-4 shadow-xl border border-slate-200 animate-fade-in relative text-left">
                <button
                  type="button"
                  onClick={() => setPreviewProactive(false)}
                  className="absolute top-2 right-2 text-slate-400 hover:text-slate-600 p-1 rounded-md"
                  aria-label="Dismiss proactive card"
                >
                  <span className="text-xs font-bold leading-none">✕</span>
                </button>
                <div className="text-xs font-bold text-slate-800 mb-1">Need help?</div>
                <div className="text-xs text-slate-600 mb-3">Do you need help?</div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setPreviewOpen(true); setPreviewProactive(false); }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition shadow-xs cursor-pointer"
                    style={{ backgroundColor: config.appearance?.primaryColor || '#ea580c' }}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewProactive(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
                  >
                    No
                  </button>
                </div>
              </div>
            )}

            {/* Launcher Floating Button Preview */}
            <div className="mt-3 flex items-center gap-2">
              {config.launcher?.customLauncherText && (
                <div
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-md cursor-pointer text-white"
                  style={{
                    backgroundColor: config.appearance?.primaryColor || '#ea580c',
                  }}
                  onClick={() => setPreviewOpen(!previewOpen)}
                >
                  {config.launcher.customLauncherText}
                </div>
              )}
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center cursor-pointer shadow-xl transition transform hover:scale-105 relative text-white"
                style={{
                  background: `linear-gradient(135deg, ${config.appearance?.primaryColor || '#fb923c'} 0%, #c2410c 100%)`,
                }}
                onClick={() => setPreviewOpen(!previewOpen)}
                title={config.launcher?.tooltip || 'Toggle chat'}
              >
                <MessageSquare className="w-7 h-7" />
                <span className="w-3.5 h-3.5 rounded-full bg-[#22c55e] border-2 border-white absolute bottom-1 right-1 shadow-xs"></span>
              </div>
            </div>
          </div>

          {/* Preview Sandbox Toggles */}
          <div className="px-4 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-900 transition">
              <input
                type="checkbox"
                checked={previewOffline}
                onChange={(e) => setPreviewOffline(e.target.checked)}
                className="accent-orange-500 cursor-pointer"
              />
              Test Offline State
            </label>

            {config.preChatForm?.enabled && (
              <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-900 transition">
                <input
                  type="checkbox"
                  checked={previewPreChat}
                  onChange={(e) => setPreviewPreChat(e.target.checked)}
                  className="accent-orange-500 cursor-pointer"
                />
                Test Pre-Chat Form
              </label>
            )}

            {config.proactiveChat?.enabled !== false && (
              <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-900 transition">
                <input
                  type="checkbox"
                  checked={previewProactive}
                  onChange={(e) => setPreviewProactive(e.target.checked)}
                  className="accent-orange-500 cursor-pointer"
                />
                Test Proactive Card
              </label>
            )}
          </div>
        </aside>
      </div>

      {/* Quick Modal: Add New Widget / Website */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">Create New Chat Widget</h3>
            <p className="text-xs text-slate-500">
              Add a new website or brand to configure an isolated embeddable widget.
            </p>

            <form onSubmit={handleAddWidget} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Widget / Website Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sales Site Support"
                  value={newSiteName}
                  onChange={(e) => setNewSiteName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Website Domain</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. app.mybusiness.com"
                  value={newSiteUrl}
                  onChange={(e) => setNewSiteUrl(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500 shadow-2xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium border border-slate-200 cursor-pointer shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
                >
                  Create Widget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
