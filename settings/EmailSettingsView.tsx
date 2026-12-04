import React, { useState, useEffect } from 'react';
import {
  Mail,
  Server,
  Users,
  Bell,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Send,
  Save,
  Plus,
  Trash2,
  Eye,
  RotateCcw,
  ShieldCheck,
  Zap,
  Info,
  ExternalLink,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type {
  WorkspaceEmailConfig,
  CustomEmailRecipient,
  NotificationEventConfig,
  NotificationEventType,
  EmailTemplate,
  TranscriptSettings,
  EmailDeliveryLog,
} from '../../types';

export const EmailSettingsView: React.FC = () => {
  const { user, isAgent } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'provider' | 'recipients' | 'events' | 'templates' | 'transcripts' | 'logs'>('provider');

  // Provider State
  const [config, setConfig] = useState<WorkspaceEmailConfig | null>(null);
  const [host, setHost] = useState('');
  const [port, setPort] = useState(587);
  const [secure, setSecure] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [encryption, setEncryption] = useState<'tls' | 'ssl' | 'none'>('tls');
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [replyToEmail, setReplyToEmail] = useState('');
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [providerType, setProviderType] = useState<'managed' | 'smtp' | 'none'>('managed');

  // Test states
  const [isSaving, setIsSaving] = useState(false);
  const [isTestingConn, setIsTestingConn] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testEmailRecipient, setTestEmailRecipient] = useState(user?.email || '');
  const [showTestModal, setShowTestModal] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Recipients State
  const [recipients, setRecipients] = useState<CustomEmailRecipient[]>([]);
  const [newRecipEmail, setNewRecipEmail] = useState('');
  const [newRecipName, setNewRecipName] = useState('');

  // Events State
  const [events, setEvents] = useState<NotificationEventConfig[]>([]);

  // Templates State
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedEventType, setSelectedEventType] = useState<NotificationEventType | 'transcript'>('new_conversation');
  const [templateSubject, setTemplateSubject] = useState('');
  const [templateHtml, setTemplateHtml] = useState('');
  const [templateText, setTemplateText] = useState('');
  const [previewMode, setPreviewMode] = useState(false);

  // Transcripts State
  const [transcriptSettings, setTranscriptSettings] = useState<TranscriptSettings | null>(null);

  // Logs State
  const [logs, setLogs] = useState<EmailDeliveryLog[]>([]);
  const [logFilterStatus, setLogFilterStatus] = useState('all');
  const [logFilterEvent, setLogFilterEvent] = useState('all');
  const [logSearchRecipient, setLogSearchRecipient] = useState('');
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  // Load Initial Data
  const loadEmailData = async () => {
    try {
      const cfgRes = await api.getEmailConfig();
      if (cfgRes.success && cfgRes.config) {
        setConfig(cfgRes.config);
        setEmailEnabled(cfgRes.config.enabled);
        setProviderType(cfgRes.config.provider === 'none' ? 'managed' : cfgRes.config.provider);
        setSenderName(cfgRes.config.senderName || '');
        setSenderEmail(cfgRes.config.senderEmail || (cfgRes.config.provider === 'managed' ? 'notifications@omnichat.example' : ''));
        setReplyToEmail(cfgRes.config.replyToEmail || '');
        if (cfgRes.config.smtpConfig) {
          setHost(cfgRes.config.smtpConfig.host || '');
          setPort(cfgRes.config.smtpConfig.port || 587);
          setSecure(cfgRes.config.smtpConfig.secure || false);
          setUsername(cfgRes.config.smtpConfig.username || '');
          setPassword(cfgRes.config.smtpConfig.password || '');
          setEncryption(cfgRes.config.smtpConfig.encryption || 'tls');
        }
      }

      const recipRes = await api.getEmailRecipients();
      if (recipRes.success) setRecipients(recipRes.recipients);

      const evtRes = await api.getNotificationEvents();
      if (evtRes.success) setEvents(evtRes.events);

      const tplRes = await api.getEmailTemplates();
      if (tplRes.success) {
        setTemplates(tplRes.templates);
        const def = tplRes.templates.find((t) => t.eventType === selectedEventType);
        if (def) {
          setTemplateSubject(def.subject);
          setTemplateHtml(def.bodyHtml);
          setTemplateText(def.bodyText);
        }
      }

      const transRes = await api.getTranscriptSettings();
      if (transRes.success) setTranscriptSettings(transRes.settings);
    } catch (err) {
      console.error('Failed to load email settings:', err);
    }
  };

  const loadLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const res = await api.getEmailDeliveryLogs({
        status: logFilterStatus,
        eventType: logFilterEvent,
        recipient: logSearchRecipient,
      });
      if (res.success) setLogs(res.logs);
    } catch (err) {
      console.error('Failed to load delivery logs:', err);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  useEffect(() => {
    loadEmailData();
  }, []);

  useEffect(() => {
    if (activeSubTab === 'logs') {
      loadLogs();
    }
  }, [activeSubTab, logFilterStatus, logFilterEvent]);

  // When selected template changes, update editors
  useEffect(() => {
    const tpl = templates.find((t) => t.eventType === selectedEventType);
    if (tpl) {
      setTemplateSubject(tpl.subject);
      setTemplateHtml(tpl.bodyHtml);
      setTemplateText(tpl.bodyText);
    }
  }, [selectedEventType, templates]);

  // Save Provider Config
  const handleSaveConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await api.updateEmailConfig({
        enabled: emailEnabled,
        provider: providerType,
        senderName,
        senderEmail: providerType === 'managed' ? 'notifications@omnichat.example' : senderEmail,
        replyToEmail,
        ...(providerType === 'smtp'
          ? {
              smtpConfig: {
                host,
                port: Number(port),
                secure,
                username,
                password,
                encryption,
              },
            }
          : {}),
      });
      if (res.success) {
        setConfig(res.config);
        setFeedback({ type: 'success', message: 'Email configuration saved successfully.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save configuration.' });
    } finally {
      setIsSaving(false);
    }
  };

  // Test Connection
  const handleTestConnection = async () => {
    setIsTestingConn(true);
    setFeedback(null);
    try {
      const res = await api.testEmailConnection();
      if (res.success) {
        setFeedback({ type: 'success', message: 'SMTP Connection Verified! Server is ready to send emails.' });
      } else {
        setFeedback({ type: 'error', message: res.error || 'SMTP Connection Test Failed.' });
      }
      loadEmailData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Connection test error.' });
    } finally {
      setIsTestingConn(false);
    }
  };

  // Send Test Email
  const handleSendTestEmail = async () => {
    if (!testEmailRecipient || !testEmailRecipient.includes('@')) {
      setFeedback({ type: 'error', message: 'Please enter a valid recipient email address.' });
      return;
    }
    setIsSendingTest(true);
    setFeedback(null);
    try {
      const res = await api.sendTestEmail(testEmailRecipient);
      if (res.success) {
        setFeedback({ type: 'success', message: `Test email sent to ${testEmailRecipient} successfully!` });
        setShowTestModal(false);
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to send test email.' });
      }
      loadEmailData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Error sending test email.' });
    } finally {
      setIsSendingTest(false);
    }
  };

  // Add Recipient
  const handleAddRecipient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecipEmail || !newRecipEmail.includes('@')) return;
    try {
      const res = await api.addEmailRecipient({
        email: newRecipEmail,
        displayName: newRecipName || newRecipEmail,
      });
      if (res.success) {
        setRecipients([...recipients, res.recipient]);
        setNewRecipEmail('');
        setNewRecipName('');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to add recipient');
    }
  };

  // Delete Recipient
  const handleDeleteRecipient = async (id: string) => {
    try {
      const res = await api.deleteEmailRecipient(id);
      if (res.success) {
        setRecipients(recipients.filter((r) => r.id !== id));
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete recipient');
    }
  };

  // Toggle Recipient Active
  const handleToggleRecipient = async (id: string, current: boolean) => {
    try {
      const res = await api.updateEmailRecipient(id, { enabled: !current });
      if (res.success) {
        setRecipients(recipients.map((r) => (r.id === id ? res.recipient : r)));
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update recipient');
    }
  };

  // Toggle Event Enabled
  const handleToggleEvent = async (eventType: NotificationEventType, enabled: boolean) => {
    try {
      const res = await api.updateNotificationEvent(eventType, { enabled });
      if (res.success) {
        setEvents(events.map((e) => (e.eventType === eventType ? res.event : e)));
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update event');
    }
  };

  // Toggle Event Recipient
  const handleToggleEventRecipient = async (eventType: NotificationEventType, recipKey: string) => {
    const event = events.find((e) => e.eventType === eventType);
    if (!event) return;
    const currentRecips = event.recipients || [];
    const nextRecips = currentRecips.includes(recipKey)
      ? currentRecips.filter((r) => r !== recipKey)
      : [...currentRecips, recipKey];

    try {
      const res = await api.updateNotificationEvent(eventType, { recipients: nextRecips });
      if (res.success) {
        setEvents(events.map((e) => (e.eventType === eventType ? res.event : e)));
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update event recipients');
    }
  };

  // Save Template
  const handleSaveTemplate = async () => {
    try {
      const res = await api.updateEmailTemplate(selectedEventType, {
        subject: templateSubject,
        bodyHtml: templateHtml,
        bodyText: templateText,
      });
      if (res.success) {
        setTemplates(templates.map((t) => (t.eventType === selectedEventType ? res.template : t)));
        alert('Template saved successfully.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to save template');
    }
  };

  // Reset Template
  const handleResetTemplate = async () => {
    if (!confirm('Are you sure you want to reset this template to the system default?')) return;
    try {
      const res = await api.resetEmailTemplate(selectedEventType);
      if (res.success) {
        setTemplates(templates.map((t) => (t.eventType === selectedEventType ? res.template : t)));
        setTemplateSubject(res.template.subject);
        setTemplateHtml(res.template.bodyHtml);
        setTemplateText(res.template.bodyText);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to reset template');
    }
  };

  // Save Transcript Settings
  const handleSaveTranscriptSettings = async (updates: Partial<TranscriptSettings>) => {
    try {
      const res = await api.updateTranscriptSettings(updates);
      if (res.success) {
        setTranscriptSettings(res.settings);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update transcript settings');
    }
  };

  // Status Badge Helper
  const getStatusBadge = () => {
    if (!config || !emailEnabled) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
          <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
          <span>Disabled</span>
        </span>
      );
    }
    if (config.provider === 'managed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Managed Active</span>
        </span>
      );
    }
    if (config.status === 'connection_test_successful') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Connection Verified</span>
        </span>
      );
    }
    if (config.status === 'connection_test_failed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
          <span>Connection Failed</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
        <Server className="w-3.5 h-3.5 text-blue-600" />
        <span>Configured (Untested)</span>
      </span>
    );
  };

  const eventLabels: Record<string, { title: string; desc: string; icon: any }> = {
    new_conversation: { title: 'New Customer Conversation', desc: 'Sent immediately when a visitor initiates a new chat session.', icon: Bell },
    new_visitor_message: { title: 'New Visitor Message', desc: 'Sent when an existing chat receives a new message (safely throttled to prevent inbox spam).', icon: Mail },
    human_handoff: { title: 'AI to Human Handoff', desc: 'High priority alert when AI triggers or customer requests human support.', icon: Zap },
    new_lead: { title: 'New Lead Captured', desc: 'Sent when visitor contact details or requirement are captured.', icon: Users },
    high_intent_lead: { title: 'High-Intent Lead Detected', desc: 'Sent when visitor exhibits high commercial intent (lead score >= 70).', icon: ShieldCheck },
    conversation_resolved: { title: 'Conversation Resolved', desc: 'Sent when a conversation is marked closed or resolved.', icon: CheckCircle2 },
    missed_conversation: { title: 'Missed / Unanswered Chat', desc: 'Sent if a customer message remains unanswered by a human after the threshold.', icon: Clock },
    daily_summary: { title: 'Daily Conversation Summary', desc: 'Scheduled daily analytics briefing of all conversations, leads, and handoffs.', icon: FileText },
  };

  const mergeVariables = [
    '{{workspaceName}}',
    '{{visitorName}}',
    '{{visitorEmail}}',
    '{{websiteName}}',
    '{{pageUrl}}',
    '{{latestMessage}}',
    '{{leadScore}}',
    '{{leadStatus}}',
    '{{intent}}',
    '{{handoffReason}}',
    '{{agentName}}',
    '{{duration}}',
    '{{waitingTime}}',
    '{{conversationUrl}}',
    '{{date}}',
    '{{dashboardUrl}}',
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner & Status */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Mail className="w-5 h-5 text-orange-600" />
              <span>Email Notification & Chat Transcript System</span>
            </h2>
            {getStatusBadge()}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Server-side, provider-agnostic email engine with instant notifications, automated transcripts, and delivery logs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            id="btn-send-test-email-modal"
            onClick={() => setShowTestModal(true)}
            disabled={!emailEnabled}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Test Email</span>
          </button>

          <button
            id="btn-save-email-settings"
            onClick={() => handleSaveConfig()}
            disabled={isSaving || isAgent}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      {/* Global Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
          <span className="font-medium">{feedback.message}</span>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
        {[
          { id: 'provider', label: 'Provider & SMTP', icon: Server },
          { id: 'recipients', label: 'Recipients', icon: Users },
          { id: 'events', label: 'Notification Events', icon: Bell },
          { id: 'templates', label: 'Email Templates', icon: FileText },
          { id: 'transcripts', label: 'Chat Transcripts', icon: ShieldCheck },
          { id: 'logs', label: 'Delivery Log', icon: Clock },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                isActive
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. PROVIDER TAB */}
      {activeSubTab === 'provider' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Server className="w-4 h-4 text-orange-600" />
                <span>Email Provider & Server Credentials</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure your SMTP server to deliver system alerts and chat transcripts.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700">Email Notifications</label>
              <input
                id="toggle-email-enabled"
                type="checkbox"
                checked={emailEnabled}
                onChange={(e) => setEmailEnabled(e.target.checked)}
                className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500 cursor-pointer"
              />
            </div>
          </div>

          <form onSubmit={handleSaveConfig} className="space-y-5">
            {/* 2-Option Sender Mode Selector */}
            <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-xl border border-slate-200/80 w-fit">
              <button
                type="button"
                id="btn-mode-managed"
                onClick={() => setProviderType('managed')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                  providerType === 'managed'
                    ? 'bg-white text-orange-600 shadow-xs border border-orange-200 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className={`w-3.5 h-3.5 ${providerType === 'managed' ? 'text-orange-600' : 'text-slate-400'}`} />
                <span>OmniChat Managed Email</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700 font-bold">Default</span>
              </button>

              <button
                type="button"
                id="btn-mode-smtp"
                onClick={() => setProviderType('smtp')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                  providerType === 'smtp'
                    ? 'bg-white text-orange-600 shadow-xs border border-orange-200 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Server className={`w-3.5 h-3.5 ${providerType === 'smtp' ? 'text-orange-600' : 'text-slate-400'}`} />
                <span>Custom SMTP</span>
              </button>
            </div>

            {providerType === 'managed' ? (
              /* Managed Mode Form */
              <div className="space-y-4">
                <div className="p-4 bg-orange-50/50 rounded-xl border border-orange-200/60 text-xs text-slate-700 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-800">OmniChat Managed Cloud Email</p>
                    <p className="text-slate-600 mt-0.5">
                      System notifications and transcripts are sent from OmniChat's managed high-deliverability email infrastructure. From address is verified and protected against spoofing.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Sender Name</label>
                    <input
                      id="input-sender-name"
                      type="text"
                      placeholder="e.g. OmniChat · My Website"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Default: OmniChat · &#123;Website Name&#125;</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">From Email</label>
                    <input
                      id="input-sender-email-readonly"
                      type="email"
                      readOnly
                      disabled
                      value="notifications@omnichat.example"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed"
                    />
                    <p className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>Managed by OmniChat</span>
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Reply-To Email (Optional)</label>
                    <input
                      id="input-reply-to-email"
                      type="email"
                      placeholder="replies-61@example.com"
                      value={replyToEmail}
                      onChange={(e) => setReplyToEmail(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Optional – visitor replies will route here</p>
                  </div>
                </div>
              </div>
            ) : (
              /* Custom SMTP Form */
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">From Name</label>
                    <input
                      id="input-sender-name"
                      type="text"
                      placeholder="e.g. Acme Support"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">From Email</label>
                    <input
                      id="input-sender-email"
                      type="email"
                      placeholder="support-77@example.com"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Reply-To Email (Optional)</label>
                    <input
                      id="input-reply-to-email"
                      type="email"
                      placeholder="replies-61@example.com"
                      value={replyToEmail}
                      onChange={(e) => setReplyToEmail(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                </div>

                {/* SMTP Server Details */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                  <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>SMTP Connection Settings (Server-Side Storage)</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">SMTP Host</label>
                      <input
                        id="input-smtp-host"
                        type="text"
                        placeholder="smtp.mailgun.org or smtp.sendgrid.net"
                        value={host}
                        onChange={(e) => setHost(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Port</label>
                      <input
                        id="input-smtp-port"
                        type="number"
                        value={port}
                        onChange={(e) => setPort(Number(e.target.value))}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Encryption</label>
                      <select
                        id="select-smtp-encryption"
                        value={encryption}
                        onChange={(e) => {
                          setEncryption(e.target.value as any);
                          if (e.target.value === 'ssl') setSecure(true);
                          else setSecure(false);
                        }}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      >
                        <option value="tls">STARTTLS (Port 587)</option>
                        <option value="ssl">SSL / TLS (Port 465)</option>
                        <option value="none">None / Plain (Port 25)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">SMTP Username</label>
                      <input
                        id="input-smtp-username"
                        type="text"
                        placeholder="postmaster-52@example.com"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">SMTP Password</label>
                      <input
                        id="input-smtp-password"
                        type="password"
                        placeholder={password ? '••••••••' : 'Enter SMTP password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-2">
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-blue-500" />
                <span>
                  {providerType === 'managed'
                    ? 'OmniChat managed email is ready to use with zero external server configuration.'
                    : 'Credentials are masked and never exposed to the frontend or browser widget.'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {providerType === 'smtp' && (
                  <button
                    id="btn-test-smtp-connection"
                    type="button"
                    onClick={handleTestConnection}
                    disabled={isTestingConn || !host || !username}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isTestingConn ? 'animate-spin' : ''}`} />
                    <span>{isTestingConn ? 'Testing...' : 'Test Connection'}</span>
                  </button>
                )}

                <button
                  type="submit"
                  disabled={isSaving || isAgent}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Configuration</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 2. RECIPIENTS TAB */}
      {activeSubTab === 'recipients' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-orange-600" />
                <span>Recipient Management</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Define who receives notification alerts. You can dispatch alerts to roles or specific email addresses.
              </p>
            </div>
          </div>

          {/* Add Custom Recipient Form */}
          <form onSubmit={handleAddRecipient} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <h4 className="font-bold text-xs text-slate-800">Add Custom Recipient</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                id="input-new-recip-name"
                type="text"
                placeholder="Full Name (e.g. Sales Escalations)"
                value={newRecipName}
                onChange={(e) => setNewRecipName(e.target.value)}
                className="text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <input
                id="input-new-recip-email"
                type="email"
                required
                placeholder="team-78@example.com"
                value={newRecipEmail}
                onChange={(e) => setNewRecipEmail(e.target.value)}
                className="text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                id="btn-add-custom-recipient"
                type="submit"
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Recipient</span>
              </button>
            </div>
          </form>

          {/* Recipients Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-3 font-bold">Recipient / Group</th>
                  <th className="pb-3 font-bold">Email Address</th>
                  <th className="pb-3 font-bold">Type</th>
                  <th className="pb-3 font-bold">Status</th>
                  <th className="pb-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {/* Built-in Role Targets */}
                <tr>
                  <td className="py-3 font-semibold text-slate-900">Workspace Owner</td>
                  <td className="py-3 text-slate-600">Dynamic (Owner user account email)</td>
                  <td className="py-3"><span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[10px] text-slate-700">ROLE</span></td>
                  <td className="py-3"><span className="text-emerald-600 font-semibold">Active</span></td>
                  <td className="py-3 text-right text-slate-400">—</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-slate-900">Workspace Admins</td>
                  <td className="py-3 text-slate-600">Dynamic (All workspace admin emails)</td>
                  <td className="py-3"><span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[10px] text-slate-700">ROLE</span></td>
                  <td className="py-3"><span className="text-emerald-600 font-semibold">Active</span></td>
                  <td className="py-3 text-right text-slate-400">—</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-slate-900">Assigned Agent</td>
                  <td className="py-3 text-slate-600">Dynamic (Assigned agent on ticket)</td>
                  <td className="py-3"><span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[10px] text-slate-700">ROLE</span></td>
                  <td className="py-3"><span className="text-emerald-600 font-semibold">Active</span></td>
                  <td className="py-3 text-right text-slate-400">—</td>
                </tr>

                {/* Custom Recipients */}
                {recipients.map((recip) => (
                  <tr key={recip.id}>
                    <td className="py-3 font-semibold text-slate-900">{recip.displayName}</td>
                    <td className="py-3 text-slate-600">{recip.email}</td>
                    <td className="py-3"><span className="px-2 py-0.5 rounded-full bg-orange-50 font-bold text-[10px] text-orange-700">CUSTOM</span></td>
                    <td className="py-3">
                      <button
                        onClick={() => handleToggleRecipient(recip.id, recip.enabled)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          recip.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {recip.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDeleteRecipient(recip.id)}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. NOTIFICATION EVENTS TAB */}
      {activeSubTab === 'events' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-orange-600" />
              <span>Configurable Notification Events</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Toggle event alerts and choose which recipients should be notified.
            </p>
          </div>

          <div className="space-y-4">
            {events.map((evt) => {
              const meta = eventLabels[evt.eventType] || { title: evt.eventType, desc: '', icon: Bell };
              const Icon = meta.icon;
              return (
                <div key={evt.eventType} className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 transition-all space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-orange-50 text-orange-600 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-900">{meta.title}</div>
                        <div className="text-[11px] text-slate-500">{meta.desc}</div>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={evt.enabled}
                        onChange={(e) => handleToggleEvent(evt.eventType, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-600"></div>
                    </label>
                  </div>

                  {evt.enabled && (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-slate-600 text-[11px] mr-1">Notify Recipients:</span>

                      {/* Built-in role targets */}
                      {['owner', 'admin', 'assigned_agent'].map((target) => {
                        const isChecked = (evt.recipients || []).includes(target);
                        return (
                          <button
                            key={target}
                            onClick={() => handleToggleEventRecipient(evt.eventType, target)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors flex items-center gap-1 ${
                              isChecked
                                ? 'bg-orange-50 border-orange-300 text-orange-800'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full ${isChecked ? 'bg-orange-600' : 'bg-slate-300'}`} />
                            <span className="capitalize">{target.replace('_', ' ')}</span>
                          </button>
                        );
                      })}

                      {/* Custom Recipients */}
                      {recipients.map((cr) => {
                        const isChecked = (evt.recipients || []).includes(cr.id);
                        return (
                          <button
                            key={cr.id}
                            onClick={() => handleToggleEventRecipient(evt.eventType, cr.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors flex items-center gap-1 ${
                              isChecked
                                ? 'bg-orange-50 border-orange-300 text-orange-800'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full ${isChecked ? 'bg-orange-600' : 'bg-slate-300'}`} />
                            <span>{cr.displayName}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. TEMPLATES TAB */}
      {activeSubTab === 'templates' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-orange-600" />
                <span>Responsive Email Templates</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize subjects, HTML layouts, and plain-text alternatives with dynamic merge variables.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                id="select-template-event"
                value={selectedEventType}
                onChange={(e) => setSelectedEventType(e.target.value as any)}
                className="text-xs p-2 rounded-lg border border-slate-300 bg-white font-semibold focus:ring-2 focus:ring-orange-500"
              >
                {Object.keys(eventLabels).map((key) => (
                  <option key={key} value={key}>
                    {eventLabels[key].title}
                  </option>
                ))}
                <option value="transcript">Chat Transcript</option>
              </select>

              <button
                onClick={handleResetTemplate}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1"
                title="Reset to default"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <button
                onClick={handleSaveTemplate}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-500 rounded-lg flex items-center gap-1 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </div>

          {/* Available Variables Chips */}
          <div>
            <span className="text-[11px] font-bold text-slate-600 block mb-1.5">Available Merge Variables:</span>
            <div className="flex flex-wrap gap-1.5">
              {mergeVariables.map((v) => (
                <span
                  key={v}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[10px] rounded cursor-pointer border border-slate-200 transition-colors"
                  onClick={() => {
                    navigator.clipboard?.writeText(v);
                  }}
                  title="Click to copy"
                >
                  {v}
                </span>
              ))}
            </div>
          </div>

          {/* Subject Line Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Subject Line</label>
            <input
              id="input-template-subject"
              type="text"
              value={templateSubject}
              onChange={(e) => setTemplateSubject(e.target.value)}
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 font-medium focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {/* HTML & Plain-Text Editors */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">HTML Template Body</label>
              <button
                onClick={() => setPreviewMode(!previewMode)}
                className="text-xs font-semibold text-orange-600 hover:text-orange-500 flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{previewMode ? 'Edit Code' : 'Preview HTML'}</span>
              </button>
            </div>

            {previewMode ? (
              <div
                className="p-4 bg-slate-50 rounded-xl border border-slate-200 min-h-[250px] overflow-auto"
                dangerouslySetInnerHTML={{ __html: templateHtml }}
              />
            ) : (
              <textarea
                id="textarea-template-html"
                rows={10}
                value={templateHtml}
                onChange={(e) => setTemplateHtml(e.target.value)}
                className="w-full text-xs p-3 font-mono bg-slate-50 text-slate-800 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Plain-Text Alternative</label>
              <textarea
                id="textarea-template-text"
                rows={5}
                value={templateText}
                onChange={(e) => setTemplateText(e.target.value)}
                className="w-full text-xs p-3 font-mono bg-slate-50 text-slate-800 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* 5. TRANSCRIPTS TAB */}
      {activeSubTab === 'transcripts' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Chat Transcript Automation & Privacy</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure automatic and on-demand customer transcript delivery. Internal notes are strictly stripped.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200">
              <div>
                <div className="font-bold text-xs text-slate-900">Allow Visitor Transcript Request</div>
                <div className="text-[11px] text-slate-500">
                  Allows visitors to request their chat transcript directly from the chat widget.
                </div>
              </div>
              <input
                type="checkbox"
                checked={transcriptSettings?.sendOnVisitorRequest || false}
                onChange={(e) => handleSaveTranscriptSettings({ sendOnVisitorRequest: e.target.checked })}
                className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200">
              <div>
                <div className="font-bold text-xs text-slate-900">Auto-Send When Conversation Resolved</div>
                <div className="text-[11px] text-slate-500">
                  Automatically sends the full conversation transcript whenever a ticket is marked resolved.
                </div>
              </div>
              <input
                type="checkbox"
                checked={transcriptSettings?.sendOnResolved || false}
                onChange={(e) => handleSaveTranscriptSettings({ sendOnResolved: e.target.checked })}
                className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200">
              <div>
                <div className="font-bold text-xs text-slate-900">Only Send After Human Agent Resolves</div>
                <div className="text-[11px] text-slate-500">
                  Suppresses auto-transcript delivery if the conversation was handled entirely by AI.
                </div>
              </div>
              <input
                type="checkbox"
                checked={transcriptSettings?.sendOnAgentResolveOnly || false}
                onChange={(e) => handleSaveTranscriptSettings({ sendOnAgentResolveOnly: e.target.checked })}
                className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500 cursor-pointer"
              />
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h4 className="font-bold text-xs text-slate-800">Transcript Delivery Recipients</h4>
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={transcriptSettings?.sendToVisitor || false}
                    onChange={(e) => handleSaveTranscriptSettings({ sendToVisitor: e.target.checked })}
                    className="rounded text-orange-600 focus:ring-orange-500"
                  />
                  <span>Send to Visitor (if email provided)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={transcriptSettings?.sendToWorkspaceRecipients || false}
                    onChange={(e) => handleSaveTranscriptSettings({ sendToWorkspaceRecipients: e.target.checked })}
                    className="rounded text-orange-600 focus:ring-orange-500"
                  />
                  <span>Send to Workspace Staff (Owner)</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. DELIVERY LOGS TAB */}
      {activeSubTab === 'logs' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-600" />
                <span>Email Delivery Log & Diagnostics</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Audit trail of dispatched emails, queue retries, and delivery statuses. Passwords and secrets are never stored.
              </p>
            </div>

            <button
              onClick={loadLogs}
              disabled={isLoadingLogs}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLogs ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={logFilterStatus}
              onChange={(e) => setLogFilterStatus(e.target.value)}
              className="text-xs p-2 rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="sent">Sent / Accepted</option>
              <option value="queued">Queued</option>
              <option value="sending">Sending</option>
              <option value="retrying">Retrying</option>
              <option value="failed">Failed</option>
            </select>

            <select
              value={logFilterEvent}
              onChange={(e) => setLogFilterEvent(e.target.value)}
              className="text-xs p-2 rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">All Events</option>
              {Object.keys(eventLabels).map((key) => (
                <option key={key} value={key}>
                  {eventLabels[key].title}
                </option>
              ))}
              <option value="transcript">Chat Transcript</option>
              <option value="test_email">Test Email</option>
            </select>

            <input
              type="text"
              placeholder="Search recipient..."
              value={logSearchRecipient}
              onChange={(e) => setLogSearchRecipient(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadLogs()}
              className="text-xs p-2 rounded-lg border border-slate-300 bg-white"
            />
          </div>

          {/* Logs Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-bold">
                  <th className="pb-3">Subject / Event</th>
                  <th className="pb-3">Recipient</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Attempts</th>
                  <th className="pb-3">Timestamp</th>
                  <th className="pb-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No delivery records found matching filters.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    let badgeClass = 'bg-slate-100 text-slate-700';
                    if (log.status === 'sent') badgeClass = 'bg-emerald-100 text-emerald-800';
                    else if (log.status === 'failed') badgeClass = 'bg-rose-100 text-rose-800';
                    else if (log.status === 'queued') badgeClass = 'bg-amber-100 text-amber-800';
                    else if (log.status === 'sending') badgeClass = 'bg-blue-100 text-blue-800';
                    else if (log.status === 'retrying') badgeClass = 'bg-indigo-100 text-indigo-800';

                    return (
                      <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3">
                          <div className="font-semibold text-slate-900">{log.subject}</div>
                          <div className="text-[10px] text-slate-400 uppercase font-mono">{log.eventType}</div>
                        </td>
                        <td className="py-3 text-slate-600 font-medium">{log.recipient}</td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeClass}`}>
                            {log.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3 text-slate-600">{log.attemptCount}/{log.maxAttempts}</td>
                        <td className="py-3 text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                        <td className="py-3 text-right">
                          {log.errorMessage ? (
                            <span className="text-rose-600 text-[11px]" title={log.errorMessage}>
                              {log.errorCategory || 'Error'}
                            </span>
                          ) : (
                            <span className="text-emerald-600 text-[11px]">Accepted</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Test Email Modal */}
      {showTestModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Send className="w-4 h-4 text-orange-600" />
              <span>Send Test Notification Email</span>
            </h3>
            <p className="text-xs text-slate-500">
              Verify actual end-to-end delivery through your configured SMTP server.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Target Recipient Address</label>
              <input
                id="input-test-email-target"
                type="email"
                required
                value={testEmailRecipient}
                onChange={(e) => setTestEmailRecipient(e.target.value)}
                placeholder="your-email-93@example.com"
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowTestModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-send-test"
                onClick={handleSendTestEmail}
                disabled={isSendingTest}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingTest ? 'Sending...' : 'Send Test Email'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
