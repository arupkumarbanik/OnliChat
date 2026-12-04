import React, { useState } from 'react';
import {
  X,
  Zap,
  Play,
  Filter,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Shield,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  Automation,
  AutomationAction,
  AutomationActionType,
  AutomationCondition,
  AutomationConditionGroup,
  AutomationPriority,
  AutomationTriggerType,
  ConditionOperator,
  Website,
} from '../../types';

interface AutomationBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (automation: Partial<Automation>) => Promise<void>;
  initialAutomation?: Automation | null;
  websites: Website[];
}

const TRIGGER_OPTIONS: Array<{ value: AutomationTriggerType; label: string; description: string }> = [
  { value: 'visitor_entered', label: 'Visitor Enters Website', description: 'Triggers when any visitor visits the site' },
  { value: 'page_view', label: 'Page View', description: 'Triggers when a visitor views any page' },
  { value: 'time_on_page', label: 'Time on Page', description: 'Triggers after a visitor stays on a page for a duration' },
  { value: 'returning_visitor', label: 'Returning Visitor', description: 'Triggers when a previous visitor returns to the website' },
  { value: 'conversation_started', label: 'Conversation Started', description: 'Triggers when a visitor starts a chat' },
  { value: 'visitor_message', label: 'Visitor Sends Message', description: 'Triggers on every incoming visitor message' },
  { value: 'intent_detected', label: 'Intent Detected', description: 'Triggers when AI recognizes user intent (sales, refund, etc.)' },
  { value: 'sentiment_detected', label: 'Sentiment Detected', description: 'Triggers on visitor emotional tone (positive, angry, negative)' },
  { value: 'lead_created', label: 'Lead Captured', description: 'Triggers when a new lead profile is established' },
  { value: 'lead_score_changed', label: 'Lead Score Changed', description: 'Triggers when lead qualification score reaches threshold' },
  { value: 'human_handoff', label: 'Human Handoff Requested', description: 'Triggers when a conversation escalates to human agent' },
  { value: 'conversation_resolved', label: 'Conversation Resolved', description: 'Triggers when a conversation is marked closed' },
  { value: 'business_hours_changed', label: 'Business Hours Changed', description: 'Triggers when operational schedule shifts' },
  { value: 'visitor_exit_intent', label: 'Exit Intent Detected', description: 'Triggers when desktop cursor moves to exit tab/window' },
];

const CONDITION_FIELDS = [
  { value: 'new_vs_returning', label: 'Visitor Type (new / returning)' },
  { value: 'current_page_url', label: 'Current Page URL' },
  { value: 'page_url_contains', label: 'Page URL Contains' },
  { value: 'page_title', label: 'Page Title' },
  { value: 'device_type', label: 'Device (Desktop / Mobile)' },
  { value: 'language', label: 'Browser Language' },
  { value: 'session_duration', label: 'Session Duration (seconds)' },
  { value: 'page_count', label: 'Page Views Count' },
  { value: 'time_on_page', label: 'Time on Page (seconds)' },
  { value: 'intent', label: 'Conversation Intent (sales, pricing, refund, etc.)' },
  { value: 'sentiment', label: 'Sentiment (positive, neutral, negative, angry)' },
  { value: 'conversation_status', label: 'Conversation Status (open, closed)' },
  { value: 'message_contains', label: 'Message Contains Text' },
  { value: 'mode', label: 'Chat Mode (ai, human, hybrid)' },
  { value: 'lead_status', label: 'Lead Status (new, qualified, converted)' },
  { value: 'lead_score', label: 'Lead Score (0 - 100)' },
  { value: 'lead_category', label: 'Lead Category (low, medium, high)' },
  { value: 'tags', label: 'Tags Contain' },
  { value: 'previous_conversation_count', label: 'Previous Conversations Count' },
  { value: 'business_hours', label: 'Business Hours (open / closed)' },
];

const OPERATORS: Array<{ value: ConditionOperator; label: string }> = [
  { value: 'equals', label: 'Equals (=)' },
  { value: 'not_equals', label: 'Does Not Equal (!=)' },
  { value: 'contains', label: 'Contains' },
  { value: 'not_contains', label: 'Does Not Contain' },
  { value: 'starts_with', label: 'Starts With' },
  { value: 'greater_than', label: 'Greater Than (>)' },
  { value: 'greater_than_or_equal', label: 'Greater Than or Equal (>=)' },
  { value: 'less_than', label: 'Less Than (<)' },
  { value: 'less_than_or_equal', label: 'Less Than or Equal (<=)' },
  { value: 'is_true', label: 'Is True' },
  { value: 'is_false', label: 'Is False' },
];

const ACTION_TYPES: Array<{ value: AutomationActionType; label: string; description: string }> = [
  { value: 'show_proactive_chat', label: 'Show Proactive Chat Bubble', description: 'Displays a greeting bubble above the widget' },
  { value: 'send_automated_message', label: 'Send Automated Chat Message', description: 'Appends an automated system reply into conversation' },
  { value: 'add_tag', label: 'Add Tag', description: 'Tags visitor or conversation (e.g. "high-intent", "vip")' },
  { value: 'remove_tag', label: 'Remove Tag', description: 'Removes a specific tag' },
  { value: 'create_lead', label: 'Create Lead Record', description: 'Automatically qualifies and captures visitor as lead' },
  { value: 'update_lead_status', label: 'Update Lead Status', description: 'Changes lead status (qualified, converted, etc.)' },
  { value: 'set_lead_priority', label: 'Set Lead Priority', description: 'Sets lead priority level' },
  { value: 'request_human_handoff', label: 'Escalate to Human Support', description: 'Switches conversation mode to human agent' },
  { value: 'set_conversation_priority', label: 'Set Conversation Priority', description: 'Adjusts conversation priority (normal, high, urgent)' },
  { value: 'assign_conversation_to_agent', label: 'Assign Conversation to Agent', description: 'Routes chat to specific team member' },
  { value: 'notify_agent', label: 'Broadcast Agent Notification', description: 'Sends desktop banner alert to dashboard agents' },
  { value: 'add_internal_note', label: 'Add Internal Agent Note', description: 'Logs a private note visible only to team' },
  { value: 'end_automation', label: 'Stop Automation Flow', description: 'Halts further actions in this rule' },
];

export const AutomationBuilderModal: React.FC<AutomationBuilderModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialAutomation,
  websites,
}) => {
  const [name, setName] = useState(initialAutomation?.name || '');
  const [description, setDescription] = useState(initialAutomation?.description || '');
  const [websiteId, setWebsiteId] = useState(initialAutomation?.websiteId || (websites[0]?.id || 'site_main_01'));
  const [triggerType, setTriggerType] = useState<AutomationTriggerType>(
    initialAutomation?.trigger?.type || 'time_on_page'
  );
  const [triggerConfig, setTriggerConfig] = useState<Record<string, any>>(
    initialAutomation?.trigger?.config || { pageUrl: '/pricing', timeSeconds: 45 }
  );

  const [conditionGroups, setConditionGroups] = useState<AutomationConditionGroup[]>(
    initialAutomation?.conditions || [
      {
        logicalOperator: 'AND',
        conditions: [{ field: 'lead_score', operator: 'greater_than_or_equal', value: 60 }],
      },
    ]
  );

  const [actions, setActions] = useState<AutomationAction[]>(
    initialAutomation?.actions || [
      {
        type: 'show_proactive_chat',
        params: {
          title: 'Need help choosing a plan?',
          message: 'Our experts are available to guide you through customized tiers and pricing.',
          buttons: [
            { label: 'Yes, help me', action: 'open_chat' },
            { label: 'Not now', action: 'dismiss' },
          ],
          delaySeconds: 0,
        },
      },
    ]
  );

  const [priority, setPriority] = useState<AutomationPriority>(initialAutomation?.priority || 'normal');
  const [cooldown, setCooldown] = useState<number>(initialAutomation?.cooldown ?? 86400);
  const [maxExecutionsPerVisitor, setMaxExecutionsPerVisitor] = useState<number>(
    initialAutomation?.maxExecutionsPerVisitor ?? 1
  );
  const [enabled, setEnabled] = useState<boolean>(initialAutomation?.enabled ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Condition Helpers
  const addCondition = (groupIndex: number) => {
    const updated = [...conditionGroups];
    updated[groupIndex].conditions.push({
      field: 'current_page_url',
      operator: 'contains',
      value: '',
    });
    setConditionGroups(updated);
  };

  const removeCondition = (groupIndex: number, condIndex: number) => {
    const updated = [...conditionGroups];
    updated[groupIndex].conditions.splice(condIndex, 1);
    if (updated[groupIndex].conditions.length === 0 && updated.length > 1) {
      updated.splice(groupIndex, 1);
    }
    setConditionGroups(updated);
  };

  const updateCondition = (groupIndex: number, condIndex: number, updates: Partial<AutomationCondition>) => {
    const updated = [...conditionGroups];
    updated[groupIndex].conditions[condIndex] = {
      ...updated[groupIndex].conditions[condIndex],
      ...updates,
    };
    setConditionGroups(updated);
  };

  const addConditionGroup = () => {
    setConditionGroups([
      ...conditionGroups,
      {
        logicalOperator: 'AND',
        conditions: [{ field: 'lead_score', operator: 'greater_than_or_equal', value: 50 }],
      },
    ]);
  };

  // Action Helpers
  const addAction = () => {
    setActions([
      ...actions,
      {
        type: 'add_tag',
        params: { tag: 'proactive-visitor' },
      },
    ]);
  };

  const removeAction = (index: number) => {
    if (actions.length <= 1) return;
    const updated = [...actions];
    updated.splice(index, 1);
    setActions(updated);
  };

  const updateActionType = (index: number, type: AutomationActionType) => {
    const updated = [...actions];
    let defaultParams: Record<string, any> = {};

    switch (type) {
      case 'show_proactive_chat':
        defaultParams = {
          title: 'Can we help?',
          message: 'Let us know if you have questions!',
          buttons: [
            { label: 'Yes, help me', action: 'open_chat' },
            { label: 'Not now', action: 'dismiss' },
          ],
        };
        break;
      case 'send_automated_message':
        defaultParams = { message: 'Hi there! A specialist will assist you shortly.' };
        break;
      case 'add_tag':
      case 'remove_tag':
        defaultParams = { tag: 'high-intent' };
        break;
      case 'request_human_handoff':
        defaultParams = { note: 'Escalated by automation rule', conversationPriority: 'high' };
        break;
      case 'set_conversation_priority':
        defaultParams = { conversationPriority: 'high' };
        break;
      case 'notify_agent':
        defaultParams = { message: 'Automation triggered an agent alert.' };
        break;
      case 'create_lead':
        defaultParams = { leadStatus: 'qualified', note: 'Created by automation' };
        break;
      default:
        defaultParams = {};
    }

    updated[index] = { type, params: defaultParams };
    setActions(updated);
  };

  const updateActionParams = (index: number, paramKey: string, val: any) => {
    const updated = [...actions];
    updated[index].params = {
      ...updated[index].params,
      [paramKey]: val,
    };
    setActions(updated);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide an automation name.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        websiteId,
        trigger: {
          type: triggerType,
          config: triggerConfig,
        },
        conditions: conditionGroups,
        actions,
        priority,
        cooldown: Number(cooldown),
        maxExecutionsPerVisitor: Number(maxExecutionsPerVisitor),
        enabled,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save automation rule');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-orange-500/10 text-orange-600">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                {initialAutomation ? 'Edit Automation Rule' : 'Create No-Code Automation'}
              </h3>
              <p className="text-xs text-slate-500">
                Define WHEN triggers occur, IF conditions match, and THEN execute automated actions.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <span className="font-semibold">Error:</span> {error}
            </div>
          )}

          {/* Section 1: Overview & Scope */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Automation Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. High Intent Pricing Visitor"
                required
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Website</label>
              <select
                value={websiteId}
                onChange={(e) => setWebsiteId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {websites.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.domain})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description (Optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain the purpose of this rule for your team"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {/* Section 2: WHEN (Trigger) */}
          <div className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/40 space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500 text-white">
                WHEN
              </span>
              <span className="text-sm font-bold text-slate-800">Event Occurs</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <select
                  value={triggerType}
                  onChange={(e) => setTriggerType(e.target.value as AutomationTriggerType)}
                  className="w-full px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-amber-500"
                >
                  {TRIGGER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  {TRIGGER_OPTIONS.find((t) => t.value === triggerType)?.description}
                </p>
              </div>

              {/* Trigger specific inputs */}
              {triggerType === 'time_on_page' && (
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <input
                      type="text"
                      value={triggerConfig.pageUrl || ''}
                      onChange={(e) => setTriggerConfig({ ...triggerConfig, pageUrl: e.target.value })}
                      placeholder="Page URL contains (e.g. /pricing)"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div className="w-24">
                    <input
                      type="number"
                      value={triggerConfig.timeSeconds ?? 45}
                      onChange={(e) =>
                        setTriggerConfig({ ...triggerConfig, timeSeconds: Number(e.target.value) })
                      }
                      placeholder="Sec"
                      className="w-full px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white text-center"
                    />
                  </div>
                  <span className="text-xs text-slate-500 whitespace-nowrap">seconds</span>
                </div>
              )}

              {triggerType === 'lead_score_changed' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-600">Threshold &gt;=</span>
                  <input
                    type="number"
                    value={triggerConfig.leadScoreThreshold ?? 80}
                    onChange={(e) =>
                      setTriggerConfig({ ...triggerConfig, leadScoreThreshold: Number(e.target.value) })
                    }
                    className="w-24 px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white text-center"
                  />
                  <span className="text-xs text-slate-500">points</span>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: IF (Conditions) */}
          <div className="p-4 rounded-xl border border-orange-200/80 bg-orange-50/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-orange-600 text-white">
                  IF
                </span>
                <span className="text-sm font-bold text-slate-800">Conditions Match</span>
              </div>
              <button
                type="button"
                onClick={addConditionGroup}
                className="text-xs font-semibold text-orange-600 hover:text-orange-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Condition Group
              </button>
            </div>

            {conditionGroups.map((group, groupIdx) => (
              <div key={groupIdx} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span>Match</span>
                    <select
                      value={group.logicalOperator}
                      onChange={(e) => {
                        const updated = [...conditionGroups];
                        updated[groupIdx].logicalOperator = e.target.value as 'AND' | 'OR';
                        setConditionGroups(updated);
                      }}
                      className="px-2 py-0.5 text-xs font-bold rounded bg-slate-100 border border-slate-300"
                    >
                      <option value="AND">ALL (AND)</option>
                      <option value="OR">ANY (OR)</option>
                    </select>
                    <span>of the following:</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => addCondition(groupIdx)}
                    className="text-orange-600 hover:text-orange-800 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Row
                  </button>
                </div>

                {group.conditions.map((cond, condIdx) => (
                  <div key={condIdx} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-4">
                      <select
                        value={cond.field}
                        onChange={(e) => updateCondition(groupIdx, condIdx, { field: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {CONDITION_FIELDS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-3">
                      <select
                        value={cond.operator}
                        onChange={(e) =>
                          updateCondition(groupIdx, condIdx, { operator: e.target.value as ConditionOperator })
                        }
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {OPERATORS.map((op) => (
                          <option key={op.value} value={op.value}>
                            {op.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-4">
                      <input
                        type="text"
                        value={cond.value !== undefined ? String(cond.value) : ''}
                        onChange={(e) => updateCondition(groupIdx, condIdx, { value: e.target.value })}
                        placeholder="Value (e.g. 60, /pricing, new)"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeCondition(groupIdx, condIdx)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Section 4: THEN (Actions) */}
          <div className="p-4 rounded-xl border border-emerald-200/80 bg-emerald-50/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-600 text-white">
                  THEN
                </span>
                <span className="text-sm font-bold text-slate-800">Execute Actions</span>
              </div>
              <button
                type="button"
                onClick={addAction}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Another Action
              </button>
            </div>

            <div className="space-y-3">
              {actions.map((act, actIdx) => (
                <div key={actIdx} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <select
                      value={act.type}
                      onChange={(e) => updateActionType(actIdx, e.target.value as AutomationActionType)}
                      className="px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-white text-slate-800"
                    >
                      {ACTION_TYPES.map((a) => (
                        <option key={a.value} value={a.value}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                    {actions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeAction(actIdx)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Dynamic Action Parameters */}
                  {act.type === 'show_proactive_chat' && (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={act.params.title || ''}
                        onChange={(e) => updateActionParams(actIdx, 'title', e.target.value)}
                        placeholder="Bubble Title (e.g. Need plan advice?)"
                        className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                      />
                      <textarea
                        value={act.params.message || ''}
                        onChange={(e) => updateActionParams(actIdx, 'message', e.target.value)}
                        placeholder="Proactive message text shown to the visitor..."
                        rows={2}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  )}

                  {act.type === 'send_automated_message' && (
                    <div className="pt-1">
                      <textarea
                        value={act.params.message || ''}
                        onChange={(e) => updateActionParams(actIdx, 'message', e.target.value)}
                        placeholder="Chat reply text sent to visitor..."
                        rows={2}
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                      />
                    </div>
                  )}

                  {(act.type === 'add_tag' || act.type === 'remove_tag') && (
                    <div className="pt-1">
                      <input
                        type="text"
                        value={act.params.tag || ''}
                        onChange={(e) => updateActionParams(actIdx, 'tag', e.target.value)}
                        placeholder="Tag name (e.g. high-intent, refund-request)"
                        className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                      />
                    </div>
                  )}

                  {act.type === 'notify_agent' && (
                    <div className="pt-1">
                      <input
                        type="text"
                        value={act.params.message || ''}
                        onChange={(e) => updateActionParams(actIdx, 'message', e.target.value)}
                        placeholder="Alert message displayed on agent dashboard"
                        className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                      />
                    </div>
                  )}

                  {act.type === 'set_conversation_priority' && (
                    <div className="pt-1">
                      <select
                        value={act.params.conversationPriority || 'high'}
                        onChange={(e) => updateActionParams(actIdx, 'conversationPriority', e.target.value)}
                        className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                      >
                        <option value="normal">Normal</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: Frequency, Cooldown & Priority */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Frequency & Cooldown Protection
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Visitor Cooldown (Seconds)
                </label>
                <input
                  type="number"
                  value={cooldown}
                  onChange={(e) => setCooldown(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <span className="text-[10px] text-slate-400">86400s = 24 hours</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Max Executions Per Visitor / Day
                </label>
                <input
                  type="number"
                  value={maxExecutionsPerVisitor}
                  onChange={(e) => setMaxExecutionsPerVisitor(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Rule Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as AutomationPriority)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white font-medium"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High (Takes precedence)</option>
                </select>
              </div>
            </div>
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200/80 bg-slate-50 flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
            />
            <span className="text-xs font-semibold text-slate-700">Enable this automation immediately</span>
          </label>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 disabled:opacity-50 rounded-lg shadow-sm shadow-orange-500/20 transition-all flex items-center gap-1.5"
            >
              {saving ? 'Saving...' : 'Save Automation'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
