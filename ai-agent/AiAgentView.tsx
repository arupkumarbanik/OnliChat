import React, { useState, useEffect } from 'react';
import {
  Bot,
  Sparkles,
  Sliders,
  ShieldAlert,
  Save,
  Check,
  ChevronDown,
  ChevronUp,
  UserCheck,
  ShieldCheck,
  CheckCircle2,
  Target,
  Plus,
  Trash2,
  HelpCircle,
} from 'lucide-react';
import { AIAgentConfig, LeadCaptureSettings, LeadCaptureFieldConfig } from '../../types';
import { api } from '../../services/api';

const defaultLeadCaptureSettings: LeadCaptureSettings = {
  enabled: false,
  autoQualifyOnRequiredComplete: true,
  fields: [
    { key: 'name', label: 'Full Name', enabled: true, required: true, question: 'May I know your name?' },
    { key: 'email', label: 'Email Address', enabled: true, required: true, question: "What's the best email address to reach you?" },
    { key: 'phone', label: 'Phone Number', enabled: true, required: false, question: "What's the best phone number to reach you?" },
    { key: 'company', label: 'Company / Organization', enabled: true, required: false, question: 'Which company or organization are you with?' },
    { key: 'requirement', label: 'Product / Service Need', enabled: true, required: false, question: 'What service or product are you interested in?' },
    { key: 'budget', label: 'Budget', enabled: false, required: false, question: 'What is your approximate budget for this?' },
    { key: 'timeline', label: 'Timeline', enabled: false, required: false, question: 'What timeline are you looking at to get started?' },
  ],
  customQuestions: [],
};

export const AiAgentView: React.FC = () => {
  const [config, setConfig] = useState<AIAgentConfig | null>(null);
  const [humanHandoffEnabled, setHumanHandoffEnabled] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    api.getAIAgentConfig().then((res) => {
      setConfig(res.config);
      if (res.config?.handoverRules) {
        setHumanHandoffEnabled(res.config.handoverRules.trim().length > 0);
      }
    });
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!config) return;

    setIsSaving(true);
    try {
      const updatedRules = humanHandoffEnabled
        ? config.handoverRules || 'Hand over to a human agent when user expresses frustration or asks for live human support.'
        : '';

      const payload = {
        ...config,
        handoverRules: updatedRules,
      };

      const res = await api.updateAIAgentConfig(payload);
      setConfig(res.config);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (e) {
      console.error('Failed to save AI config:', e);
    } finally {
      setIsSaving(false);
    }
  };

  const leadCapture: LeadCaptureSettings = config?.leadCaptureSettings || defaultLeadCaptureSettings;

  const handleToggleLeadCapture = () => {
    if (!config) return;
    setConfig({
      ...config,
      leadCaptureSettings: {
        ...leadCapture,
        enabled: !leadCapture.enabled,
      },
    });
  };

  const handleToggleAutoQualify = () => {
    if (!config) return;
    setConfig({
      ...config,
      leadCaptureSettings: {
        ...leadCapture,
        autoQualifyOnRequiredComplete: !leadCapture.autoQualifyOnRequiredComplete,
      },
    });
  };

  const handleUpdateField = (key: string, updates: Partial<LeadCaptureFieldConfig>) => {
    if (!config) return;
    const updatedFields = leadCapture.fields.map((f) => (f.key === key ? { ...f, ...updates } : f));
    setConfig({
      ...config,
      leadCaptureSettings: {
        ...leadCapture,
        fields: updatedFields,
      },
    });
  };

  const handleAddCustomQuestion = () => {
    if (!config) return;
    const newQ = {
      id: `q_${Date.now()}`,
      fieldKey: 'custom',
      question: 'What other specific requirements do you have?',
      enabled: true,
    };
    setConfig({
      ...config,
      leadCaptureSettings: {
        ...leadCapture,
        customQuestions: [...(leadCapture.customQuestions || []), newQ],
      },
    });
  };

  const handleRemoveCustomQuestion = (id: string) => {
    if (!config) return;
    setConfig({
      ...config,
      leadCaptureSettings: {
        ...leadCapture,
        customQuestions: (leadCapture.customQuestions || []).filter((q) => q.id !== id),
      },
    });
  };

  const handleUpdateCustomQuestion = (id: string, text: string) => {
    if (!config) return;
    setConfig({
      ...config,
      leadCaptureSettings: {
        ...leadCapture,
        customQuestions: (leadCapture.customQuestions || []).map((q) => (q.id === id ? { ...q, question: text } : q)),
      },
    });
  };

  if (!config) {
    return <div className="p-8 text-center text-slate-400 text-xs">Loading AI configuration...</div>;
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">AI Agent</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                config.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {config.enabled ? 'AI Active' : 'AI Inactive'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure how your AI Assistant talks to visitors and handles support questions.
          </p>
        </div>

        <button
          id="btn-save-ai-config"
          onClick={() => handleSave()}
          disabled={isSaving}
          className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          {savedSuccess ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
          <span>{savedSuccess ? 'Settings Saved!' : isSaving ? 'Saving...' : 'Save Configuration'}</span>
        </button>
      </div>

      {/* Main AI Toggle Banner */}
      <div className="bg-gradient-to-r from-orange-900 via-slate-900 to-slate-950 p-5 rounded-2xl text-white border border-orange-800/60 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-orange-500/20 text-orange-300 border border-orange-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-white">AI Support Auto-Replies</h3>
            <p className="text-xs text-orange-200 mt-0.5 leading-relaxed max-w-xl">
              When enabled, incoming visitor questions are grounded in your verified Knowledge Base and answered automatically.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-white/10 px-4 py-2 rounded-xl border border-white/15">
          <span className="text-xs font-bold text-white">
            {config.enabled ? 'ON' : 'OFF'}
          </span>
          <button
            type="button"
            id="toggle-ai-active"
            onClick={() => setConfig({ ...config, enabled: !config.enabled })}
            className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-200 ease-in-out ${
              config.enabled ? 'bg-emerald-500' : 'bg-slate-600'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                config.enabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Primary Simple Controls (Requirement 11) */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-6">
        <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
          <Bot className="w-4 h-4 text-orange-600" />
          <span>AI Assistant Persona & Behavior</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Bot Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Name</label>
            <input
              type="text"
              id="input-ai-bot-name"
              value={config.botName}
              onChange={(e) => setConfig({ ...config, botName: e.target.value })}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
              placeholder="e.g. OmniAI Assistant"
            />
            <p className="text-[11px] text-slate-400 mt-1">Displayed to visitors in the chat header.</p>
          </div>

          {/* Tone: Friendly, Professional, Concise */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tone</label>
            <div className="grid grid-cols-3 gap-2">
              {(['friendly', 'professional', 'concise'] as const).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  id={`btn-tone-${tone}`}
                  onClick={() => setConfig({ ...config, tone })}
                  className={`p-2.5 rounded-xl border text-xs font-semibold capitalize transition-all cursor-pointer ${
                    config.tone === tone
                      ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Adjusts the communication style of replies.</p>
          </div>
        </div>

        {/* Human Handoff ON / OFF */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>Human Handoff</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Automatically transfer the conversation to human support when a visitor requests an agent or expresses frustration.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700">
              {humanHandoffEnabled ? 'ON' : 'OFF'}
            </span>
            <button
              type="button"
              id="toggle-human-handoff"
              onClick={() => setHumanHandoffEnabled(!humanHandoffEnabled)}
              className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-200 ease-in-out ${
                humanHandoffEnabled ? 'bg-orange-600' : 'bg-slate-300'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                  humanHandoffEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Conversational AI Lead Capture Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center flex-shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-slate-900 tracking-tight">Conversational Lead Capture</h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    leadCapture.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {leadCapture.enabled ? 'Active' : 'Disabled'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Naturally collect visitor contact and qualification info during conversation without rigid forms.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <span className="text-xs font-semibold text-slate-700">{leadCapture.enabled ? 'ON' : 'OFF'}</span>
            <button
              type="button"
              id="toggle-conversational-lead-capture"
              onClick={handleToggleLeadCapture}
              className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-200 ease-in-out ${
                leadCapture.enabled ? 'bg-orange-600' : 'bg-slate-300'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                  leadCapture.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {leadCapture.enabled && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Auto-qualify toggle */}
            <div className="p-3.5 bg-orange-50/60 border border-orange-200/80 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800">Auto-Qualify Leads</span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Automatically mark leads as <strong className="text-emerald-700">AI Qualified</strong> once all required fields are collected.
                </p>
              </div>
              <input
                type="checkbox"
                id="check-auto-qualify"
                checked={leadCapture.autoQualifyOnRequiredComplete}
                onChange={handleToggleAutoQualify}
                className="w-4 h-4 accent-orange-600 cursor-pointer rounded"
              />
            </div>

            {/* Field Configurations List */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                Lead Fields & Natural Qualification Questions
              </label>
              <div className="border border-slate-200/80 rounded-xl overflow-hidden divide-y divide-slate-100">
                {leadCapture.fields.map((field) => (
                  <div key={field.key} className="p-3.5 bg-white hover:bg-slate-50/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-[140px]">
                      <input
                        type="checkbox"
                        id={`field-toggle-${field.key}`}
                        checked={field.enabled}
                        onChange={(e) => handleUpdateField(field.key, { enabled: e.target.checked })}
                        className="w-4 h-4 accent-orange-600 cursor-pointer rounded"
                      />
                      <div>
                        <span className="text-xs font-bold text-slate-800 capitalize">{field.label}</span>
                        <span className="text-[10px] text-slate-400 block font-mono">({field.key})</span>
                      </div>
                    </div>

                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        id={`field-question-${field.key}`}
                        value={field.question}
                        disabled={!field.enabled}
                        onChange={(e) => handleUpdateField(field.key, { question: e.target.value })}
                        placeholder={`Question prompt for ${field.label}...`}
                        className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-orange-500 disabled:opacity-40 disabled:bg-slate-50"
                      />
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        id={`field-required-${field.key}`}
                        disabled={!field.enabled}
                        onClick={() => handleUpdateField(field.key, { required: !field.required })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-40 ${
                          field.required
                            ? 'bg-rose-50 border-rose-300 text-rose-700'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {field.required ? 'Required' : 'Optional'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Qualification Questions */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-bold text-slate-700">Custom Qualification Questions</label>
                  <p className="text-[11px] text-slate-400">Additional business discovery questions to ask interested visitors.</p>
                </div>
                <button
                  type="button"
                  id="btn-add-custom-question"
                  onClick={handleAddCustomQuestion}
                  className="px-2.5 py-1 text-xs font-semibold text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-lg border border-orange-200 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Question</span>
                </button>
              </div>

              {(leadCapture.customQuestions || []).length > 0 && (
                <div className="space-y-2">
                  {(leadCapture.customQuestions || []).map((q) => (
                    <div key={q.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={q.question}
                        onChange={(e) => handleUpdateCustomQuestion(q.id, e.target.value)}
                        placeholder="Enter qualification question..."
                        className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-orange-500 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomQuestion(q.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Advanced Settings (Collapsible) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <button
          type="button"
          id="btn-toggle-advanced-ai"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full p-4 px-6 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-slate-600" />
            <span className="font-bold text-xs text-slate-800">Advanced Settings</span>
            <span className="text-[11px] text-slate-400">
              (System instructions, confidence threshold & handoff rules)
            </span>
          </div>
          {showAdvanced ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {showAdvanced && (
          <div className="p-6 pt-2 border-t border-slate-100 space-y-5 bg-slate-50/30">
            {/* System instructions */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                System Instructions Prompt
              </label>
              <textarea
                id="input-system-prompt"
                rows={3}
                value={config.systemPrompt}
                onChange={(e) => setConfig({ ...config, systemPrompt: e.target.value })}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono text-[11px] bg-white leading-relaxed"
              />
              <p className="text-[11px] text-slate-400 mt-1">Core persona guidance passed to the AI engine.</p>
            </div>

            {/* Confidence threshold */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">Confidence Threshold</label>
                <span className="text-xs font-mono font-bold text-orange-600">
                  {Math.round(config.confidenceThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                id="input-confidence-threshold"
                min="0.5"
                max="0.99"
                step="0.01"
                value={config.confidenceThreshold}
                onChange={(e) =>
                  setConfig({ ...config, confidenceThreshold: parseFloat(e.target.value) })
                }
                className="w-full accent-orange-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Answers with similarity scores below this threshold will escalate to human queue.
              </p>
            </div>

            {/* Advanced handoff rules */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Advanced Handoff Rules
              </label>
              <textarea
                id="input-handoff-rules"
                rows={2}
                value={config.handoverRules}
                onChange={(e) => setConfig({ ...config, handoverRules: e.target.value })}
                placeholder="Specific conditions under which the AI must escalate..."
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none bg-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
