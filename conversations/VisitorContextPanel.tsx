import React, { useState, useEffect } from 'react';
import {
  User,
  Globe,
  Monitor,
  Calendar,
  Clock,
  Flame,
  Tag,
  Plus,
  X,
  Sparkles,
  TrendingUp,
  Award,
  AlertCircle,
  HelpCircle,
  Building2,
  Mail,
  Phone,
  Copy,
  Check,
  Compass,
  ArrowDown,
  Bot,
  ExternalLink,
  ShieldCheck,
  Activity,
  Lock,
  ShieldAlert,
  CheckCircle2,
  UserCheck,
  Star,
} from 'lucide-react';
import { Conversation, Visitor, Lead, LeadStatus } from '../../types';
import { api } from '../../services/api';

interface VisitorContextPanelProps {
  conversation: Conversation | null;
  visitor: Visitor | null;
  onUpdateTags?: (tags: string[]) => Promise<void>;
  onCloseMobile?: () => void;
}

export const VisitorContextPanel: React.FC<VisitorContextPanelProps> = ({
  conversation,
  visitor,
  onUpdateTags,
  onCloseMobile,
}) => {
  const [newTagInput, setNewTagInput] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [associatedLead, setAssociatedLead] = useState<Lead | null>(null);

  useEffect(() => {
    if (!conversation?.visitorId) {
      setAssociatedLead(null);
      return;
    }
    api.getLeads({ search: conversation.visitorId }).then((res) => {
      const match = res.leads.find(
        (l) => l.visitorId === conversation.visitorId || l.conversationId === conversation.id
      );
      setAssociatedLead(match || null);
    }).catch(() => {});
  }, [conversation?.visitorId, conversation?.id]);

  if (!conversation) {
    return (
      <div className="w-80 border-l border-slate-200/80 bg-white p-6 text-center text-slate-400 text-xs flex flex-col items-center justify-center">
        <User className="w-10 h-10 text-slate-300 mb-2" />
        <p className="font-semibold text-slate-600">No Visitor Data</p>
        <p className="text-slate-400 text-[11px] mt-1">
          Select a conversation to inspect the visitor's journey, session, and lead status.
        </p>
      </div>
    );
  }

  const effectiveVisitor = visitor || conversation.visitor;
  const isOnline = effectiveVisitor?.status === 'online';
  const tags = conversation.tags || [];

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagInput.trim() || !onUpdateTags) return;
    const tag = newTagInput.trim();
    if (!tags.includes(tag)) {
      await onUpdateTags([...tags, tag]);
    }
    setNewTagInput('');
    setIsAddingTag(false);
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!onUpdateTags) return;
    await onUpdateTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const getIntentColor = (intent?: string) => {
    switch (intent) {
      case 'pricing':
      case 'purchase':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'support':
      case 'technical':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'complaint':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="w-80 h-full border-l border-slate-200/80 bg-white flex flex-col overflow-y-auto select-none shrink-0 shadow-xs">
      {/* Panel Top Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-orange-500" />
          Visitor Context
        </h3>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 xl:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-4 space-y-5 text-xs">
        {/* Profile Card */}
        <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center font-bold text-sm text-slate-800 shadow-xs">
              {(effectiveVisitor?.name || 'V').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-slate-900 text-sm truncate">
                {effectiveVisitor?.name || `Visitor #${conversation.visitorId?.slice(-4)}`}
              </h4>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                />
                <span>{isOnline ? 'Active Now' : 'Offline'}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200/60 text-[11px]">
            {effectiveVisitor?.email ? (
              <div className="flex items-center justify-between text-slate-700">
                <div className="flex items-center gap-1.5 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a
                    href={`mailto:${effectiveVisitor.email}`}
                    className="hover:text-orange-600 truncate font-medium"
                  >
                    {effectiveVisitor.email}
                  </a>
                </div>
                <button
                  onClick={() => handleCopyEmail(effectiveVisitor.email!)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded"
                  title="Copy email"
                >
                  {copiedEmail ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            ) : (
              <div className="text-slate-400 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>Email not provided</span>
              </div>
            )}

            {effectiveVisitor?.phone ? (
              <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <a href={`tel:${effectiveVisitor.phone}`} className="hover:text-orange-600">
                  {effectiveVisitor.phone}
                </a>
              </div>
            ) : null}

            <div className="flex items-center justify-between text-slate-400 text-[10px] pt-1">
              <span>Visitor ID:</span>
              <span className="font-mono text-slate-600 select-all">
                {conversation.visitorId}
              </span>
            </div>
          </div>
        </div>

        {/* Phase 11C: Customer Satisfaction (CSAT) Card */}
        {conversation.csatFeedback && (
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                Customer Rating
              </span>
              <span className="font-black text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md text-[11px]">
                {conversation.csatFeedback.rating} / 5
              </span>
            </div>
            <div className="text-amber-500 text-sm tracking-widest font-black">
              {'★'.repeat(conversation.csatFeedback.rating)}
              <span className="text-amber-200">{'★'.repeat(5 - conversation.csatFeedback.rating)}</span>
            </div>
            {conversation.csatFeedback.comment && (
              <p className="text-slate-700 italic bg-white/80 p-2.5 rounded-xl border border-amber-200/50 text-[11px] leading-relaxed">
                "{conversation.csatFeedback.comment}"
              </p>
            )}
            <div className="text-[10px] text-amber-700/80 font-medium">
              Submitted {new Date(conversation.csatFeedback.createdAt).toLocaleDateString()}
            </div>
          </div>
        )}

        {/* Lead Intelligence Card */}
        {(conversation.leadScore || conversation.leadStatus || associatedLead) && (
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-900 text-xs flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-600" />
                Captured Lead
              </span>
              <div className="flex items-center gap-1.5">
                {(associatedLead?.aiQualified || conversation.leadStatus === 'qualified') && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-extrabold text-[10px] flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                    AI Qualified
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-white text-amber-800 border border-amber-300 font-extrabold text-[11px]">
                  {associatedLead?.leadScore || conversation.leadScore ? `${associatedLead?.leadScore || conversation.leadScore} pts` : 'Active'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-amber-200/60">
              <div>
                <span className="text-slate-500 block text-[10px]">Lead Status</span>
                <span className="font-bold text-slate-800 capitalize">
                  {associatedLead?.leadStatus || conversation.leadStatus || 'New'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Intent</span>
                <span className="font-bold text-slate-800 capitalize">
                  {associatedLead?.intent || conversation.intent || 'Inquiry'}
                </span>
              </div>
              {associatedLead?.company && (
                <div className="col-span-2">
                  <span className="text-slate-500 block text-[10px]">Company</span>
                  <span className="font-bold text-slate-800">{associatedLead.company}</span>
                </div>
              )}
              {associatedLead?.requirement && (
                <div className="col-span-2">
                  <span className="text-slate-500 block text-[10px]">Requirement</span>
                  <span className="font-medium text-slate-800 text-[11px]">{associatedLead.requirement}</span>
                </div>
              )}
              {associatedLead?.budget && (
                <div>
                  <span className="text-slate-500 block text-[10px]">Budget</span>
                  <span className="font-bold text-slate-800">{associatedLead.budget}</span>
                </div>
              )}
              {associatedLead?.timeline && (
                <div>
                  <span className="text-slate-500 block text-[10px]">Timeline</span>
                  <span className="font-bold text-slate-800">{associatedLead.timeline}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Session & Device Information */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5 text-slate-400" />
            Session & Device
          </h4>
          <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-2 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Device / Browser</span>
              <span className="font-semibold text-slate-800">
                {effectiveVisitor?.device || 'Desktop'} • {effectiveVisitor?.browser || 'Chrome'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Location</span>
              <span className="text-slate-600 italic">
                {effectiveVisitor?.location || 'Location unavailable'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">First Seen</span>
              <span className="text-slate-700">
                {effectiveVisitor?.firstSeen ? new Date(effectiveVisitor.firstSeen).toLocaleDateString() : 'Today'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Total Visits</span>
              <span className="font-bold text-slate-800">
                {effectiveVisitor?.totalVisits || 1}
              </span>
            </div>
          </div>
        </div>

        {/* Visitor Journey Timeline */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-slate-400" />
            Visitor Journey
          </h4>
          <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3 text-[11px]">
            {/* Current Page */}
            {effectiveVisitor?.currentPage && (
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-slate-800 truncate">
                    {effectiveVisitor.pageTitle || 'Active Page'}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {effectiveVisitor.currentPage}
                  </div>
                </div>
              </div>
            )}

            {/* Chat Started Event */}
            <div className="flex items-start gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500 mt-1 shrink-0" />
              <div>
                <div className="font-bold text-slate-800">Chat Started</div>
                <div className="text-[10px] text-slate-400">
                  {new Date(conversation.createdAt || conversation.lastMessageAt).toLocaleTimeString()}
                </div>
              </div>
            </div>

            {/* AI Response Event */}
            <div className="flex items-start gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 mt-1 shrink-0" />
              <div>
                <div className="font-bold text-slate-800">AI Grounded Evaluation</div>
                <div className="text-[10px] text-slate-400">
                  {conversation.intent ? `Intent: ${conversation.intent}` : 'Knowledge retrieval active'}
                </div>
              </div>
            </div>

            {/* Human Handoff (If triggered) */}
            {conversation.handoffRequired && (
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                <div>
                  <div className="font-bold text-rose-700">Human Handoff Triggered</div>
                  <div className="text-[10px] text-slate-500">
                    {conversation.handoffReason || 'Assigned for manual takeover'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Phase 11B: Team Activity Timeline */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-orange-500" />
              Team Activity Timeline
            </h4>
            <span className="text-[10px] text-slate-400 font-medium">Real-time</span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2.5 text-[11px] max-h-56 overflow-y-auto">
            {conversation.activityEvents && conversation.activityEvents.length > 0 ? (
              conversation.activityEvents.slice().reverse().map((act) => (
                <div key={act.id} className="flex items-start gap-2 border-b border-slate-200/50 pb-2 last:border-0 last:pb-0">
                  <div className="mt-0.5 shrink-0">
                    {act.type === 'assignment' ? (
                      <UserCheck className="w-3.5 h-3.5 text-blue-500" />
                    ) : act.type === 'status_change' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    ) : act.type === 'priority_change' ? (
                      <Flame className="w-3.5 h-3.5 text-amber-500" />
                    ) : act.type === 'handoff_requested' ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                    ) : act.type === 'handoff_resolved' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : act.type === 'internal_note' ? (
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                    ) : (
                      <Tag className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-slate-800 truncate">{act.actorName}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug mt-0.5">{act.details}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <span className="w-2 h-2 rounded-full bg-orange-500 mt-1 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-800">Conversation Created</span>
                    <div className="text-[10px] text-slate-400">
                      {new Date(conversation.createdAt || conversation.lastMessageAt).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
                {conversation.assignedAgentId && (
                  <div className="flex items-start gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold text-slate-800">
                        Assigned to {conversation.assignedAgent?.name || 'Agent'}
                      </span>
                      <div className="text-[10px] text-slate-400">Current Assignee</div>
                    </div>
                  </div>
                )}
                {conversation.handoffRequired && (
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-500 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold text-rose-700">Handoff Escalated</span>
                      <div className="text-[10px] text-slate-400">
                        {conversation.handoffReason || 'Awaiting agent takeover'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Conversation Intelligence */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-orange-500" />
            AI Intelligence
          </h4>
          <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-2.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Detected Intent</span>
              <span className={`px-2 py-0.5 rounded-md font-bold uppercase text-[10px] ${getIntentColor(conversation.intent)}`}>
                {conversation.intent || 'General Support'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Customer Sentiment</span>
              <span className="font-bold text-slate-800 capitalize">
                {conversation.sentiment || 'Neutral'}
              </span>
            </div>

            {conversation.summary && (
              <div className="pt-2 border-t border-slate-200/60 space-y-1">
                <span className="text-slate-500 block text-[10px] font-semibold">
                  Conversation Summary
                </span>
                <p className="text-slate-700 leading-relaxed text-[11px] select-text">
                  {conversation.summary}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Tags Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              Tags
            </h4>
            {!isAddingTag && (
              <button
                type="button"
                onClick={() => setIsAddingTag(true)}
                className="text-[11px] font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                Add Tag
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {tags.length === 0 ? (
              <span className="text-slate-400 text-[11px] italic">No tags assigned</span>
            ) : (
              tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-xs font-semibold"
                >
                  #{t}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(t)}
                    className="text-orange-400 hover:text-orange-700"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))
            )}
          </div>

          {isAddingTag && (
            <form onSubmit={handleAddTag} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                autoFocus
                placeholder="New tag..."
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                className="flex-1 px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                className="px-2.5 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setIsAddingTag(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
