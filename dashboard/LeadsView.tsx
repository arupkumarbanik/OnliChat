import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  Search,
  Filter,
  TrendingUp,
  Award,
  Flame,
  Target,
  Mail,
  Phone,
  Building2,
  Calendar,
  MessageSquare,
  ExternalLink,
  Plus,
  MoreVertical,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  Download,
  Trash2,
  Edit2,
  X,
  ChevronRight,
  HelpCircle,
  Copy,
  Check,
  LayoutGrid,
  List as ListIcon,
  BarChart3,
  UserCheck,
  UserX,
  Send,
  Lock,
  GitMerge,
  History,
  FileText,
  Briefcase,
  Tag,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  Lead,
  LeadStatus,
  LeadOperationalStatus,
  LeadLifecycleStage,
  LeadPriority,
  LeadCategory,
  ConversationIntent,
  Website,
  User,
  CrmNote,
  CrmActivity,
  CrmCustomFieldDefinition,
  CrmDashboardMetrics,
  CrmDuplicateMatch,
} from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface LeadsViewProps {
  onNavigateToConversation?: (conversationId: string) => void;
  onNavigateToConversations?: () => void;
}

const LIFECYCLE_STAGES: { id: LeadLifecycleStage; label: string; color: string; border: string; bg: string }[] = [
  { id: 'NEW', label: 'New', color: 'text-blue-700', border: 'border-blue-300', bg: 'bg-blue-50' },
  { id: 'CONTACTED', label: 'Contacted', color: 'text-sky-700', border: 'border-sky-300', bg: 'bg-sky-50' },
  { id: 'QUALIFIED', label: 'Qualified', color: 'text-emerald-700', border: 'border-emerald-300', bg: 'bg-emerald-50' },
  { id: 'PROPOSAL', label: 'Proposal', color: 'text-purple-700', border: 'border-purple-300', bg: 'bg-purple-50' },
  { id: 'NEGOTIATION', label: 'Negotiation', color: 'text-amber-700', border: 'border-amber-300', bg: 'bg-amber-50' },
  { id: 'CUSTOMER', label: 'Customer', color: 'text-teal-700', border: 'border-teal-300', bg: 'bg-teal-50' },
  { id: 'LOST', label: 'Lost', color: 'text-slate-600', border: 'border-slate-300', bg: 'bg-slate-100' },
];

const LOST_REASONS = [
  'No response',
  'Price too high',
  'Chose competitor',
  'Not interested',
  'Missing required feature',
  'Invalid contact details',
  'Budget canceled',
  'Other',
];

export const LeadsView: React.FC<LeadsViewProps> = ({
  onNavigateToConversation,
  onNavigateToConversations,
}) => {
  const { workspace, user, isOwnerOrAdmin } = useAuth();

  // Primary view mode
  const [viewMode, setViewMode] = useState<'pipeline' | 'list' | 'dashboard'>('pipeline');

  // Leads and data
  const [leads, setLeads] = useState<Lead[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [customFieldDefs, setCustomFieldDefs] = useState<CrmCustomFieldDefinition[]>([]);
  const [dashboardMetrics, setDashboardMetrics] = useState<CrmDashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assignedFilter, setAssignedFilter] = useState<string>('all');
  const [includeTestData, setIncludeTestData] = useState<boolean>(false);

  // Drawer / Selection
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [drawerTab, setDrawerTab] = useState<'profile' | 'notes' | 'timeline' | 'ai'>('profile');
  const [leadNotes, setLeadNotes] = useState<CrmNote[]>([]);
  const [leadTimeline, setLeadTimeline] = useState<CrmActivity[]>([]);
  const [newNoteText, setNewNoteText] = useState<string>('');
  const [isSavingNote, setIsSavingNote] = useState<boolean>(false);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isLostModalOpen, setIsLostModalOpen] = useState<boolean>(false);
  const [lostReason, setLostReason] = useState<string>(LOST_REASONS[0]);
  const [isMergeModalOpen, setIsMergeModalOpen] = useState<boolean>(false);
  const [duplicatesList, setDuplicatesList] = useState<CrmDuplicateMatch[]>([]);
  const [selectedSecondaryLeadId, setSelectedSecondaryLeadId] = useState<string>('');

  // AI Copilot State
  const [aiQualification, setAiQualification] = useState<any>(null);
  const [aiDraftFollowUp, setAiDraftFollowUp] = useState<any>(null);
  const [aiSummary, setAiSummary] = useState<any>(null);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);

  // Copied indicator
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Create form state
  const [createForm, setCreateForm] = useState<Partial<Lead>>({
    name: '',
    email: '',
    phone: '',
    company: '',
    jobTitle: '',
    requirement: '',
    intent: 'sales',
    lifecycleStage: 'NEW',
    status: 'OPEN',
    priority: 'NORMAL',
    leadScore: 50,
    source: 'Manual Entry',
    notes: '',
  });

  // Load leads
  const loadLeads = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getLeads({
        lifecycleStage: stageFilter,
        operationalStatus: statusFilter,
        priority: priorityFilter,
        assignedTo: assignedFilter,
        search: searchQuery,
        includeTestData,
      });
      setLeads(data?.leads || []);
    } catch (e) {
      console.error('Failed to load CRM leads:', e);
      setLeads([]);
    } finally {
      setIsLoading(false);
    }
  }, [stageFilter, statusFilter, priorityFilter, assignedFilter, searchQuery, includeTestData]);

  // Load agents and custom fields
  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  useEffect(() => {
    api.getCrmAgents().then((res) => setAgents(res.agents || [])).catch(() => setAgents([]));
    api.getCrmCustomFields().then((res) => setCustomFieldDefs(res.customFields || [])).catch(() => setCustomFieldDefs([]));
  }, [workspace?.id]);

  // Load dashboard metrics when tab active
  useEffect(() => {
    if (viewMode === 'dashboard') {
      api.getCrmDashboard(includeTestData).then((res) => setDashboardMetrics(res.metrics)).catch(() => {});
    }
  }, [viewMode, includeTestData]);

  // Load selected lead full context (notes, timeline, duplicates)
  const openLeadProfile = async (lead: Lead) => {
    setSelectedLead(lead);
    setDrawerTab('profile');
    setAiQualification(null);
    setAiDraftFollowUp(null);
    setAiSummary(null);

    try {
      const [detailsRes, timelineRes, dupRes] = await Promise.all([
        api.getLead(lead.id),
        api.getCrmTimeline(lead.id),
        api.checkLeadDuplicates({ email: lead.email, phone: lead.phone, visitorId: lead.visitorId, excludeLeadId: lead.id }),
      ]);
      if (detailsRes?.lead) setSelectedLead(detailsRes.lead);
      if (detailsRes?.notes) setLeadNotes(detailsRes.notes);
      if (timelineRes?.timeline) setLeadTimeline(timelineRes.timeline);
      if (dupRes?.duplicates) setDuplicatesList(dupRes.duplicates);
    } catch (e) {
      console.error('Failed to load lead details:', e);
    }
  };

  // Stage change handler (Drag/Drop or 1-click)
  const handleStageChange = async (leadId: string, newStage: LeadLifecycleStage) => {
    try {
      const res = await api.updateLeadStage(leadId, newStage);
      if (res?.lead) {
        setLeads((prev) => prev.map((l) => (l.id === leadId ? res.lead : l)));
        if (selectedLead?.id === leadId) setSelectedLead(res.lead);
      }
    } catch (e) {
      console.error('Failed to change stage:', e);
    }
  };

  // Priority change handler
  const handlePriorityChange = async (leadId: string, newPriority: LeadPriority) => {
    try {
      const res = await api.updateLead(leadId, { priority: newPriority });
      if (res?.lead) {
        setLeads((prev) => prev.map((l) => (l.id === leadId ? res.lead : l)));
        if (selectedLead?.id === leadId) setSelectedLead(res.lead);
      }
    } catch (e) {
      console.error('Failed to change priority:', e);
    }
  };

  // Assign agent handler
  const handleAssignAgent = async (leadId: string, assignedTo: string | null) => {
    try {
      const res = await api.assignLead(leadId, assignedTo);
      if (res?.lead) {
        setLeads((prev) => prev.map((l) => (l.id === leadId ? res.lead : l)));
        if (selectedLead?.id === leadId) setSelectedLead(res.lead);
      }
    } catch (e) {
      console.error('Failed to assign agent:', e);
    }
  };

  // Add note handler
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newNoteText.trim()) return;
    setIsSavingNote(true);
    try {
      const res = await api.addCrmNote(selectedLead.id, newNoteText.trim());
      if (res?.note) {
        setLeadNotes((prev) => [res.note, ...prev]);
        setNewNoteText('');
        // Refresh timeline
        api.getCrmTimeline(selectedLead.id).then((t) => setLeadTimeline(t.timeline || []));
      }
    } catch (e) {
      console.error('Failed to add CRM note:', e);
    } finally {
      setIsSavingNote(false);
    }
  };

  // Delete note handler
  const handleDeleteNote = async (noteId: string) => {
    if (!selectedLead) return;
    try {
      await api.deleteCrmNote(selectedLead.id, noteId);
      setLeadNotes((prev) => prev.filter((n) => n.id !== noteId));
    } catch (e) {
      console.error('Failed to delete CRM note:', e);
    }
  };

  // Convert to customer handler
  const handleConvertLead = async () => {
    if (!selectedLead) return;
    if (!confirm(`Convert ${selectedLead.name} into an active customer? All records and conversation history will be preserved.`)) return;
    try {
      const res = await api.convertLeadToCustomer(selectedLead.id);
      if (res?.lead) {
        setLeads((prev) => prev.map((l) => (l.id === res.lead.id ? res.lead : l)));
        setSelectedLead(res.lead);
        api.getCrmTimeline(selectedLead.id).then((t) => setLeadTimeline(t.timeline || []));
      }
    } catch (e) {
      console.error('Failed to convert lead:', e);
    }
  };

  // Mark lost handler
  const handleMarkLost = async () => {
    if (!selectedLead) return;
    try {
      const res = await api.markLeadLost(selectedLead.id, lostReason);
      if (res?.lead) {
        setLeads((prev) => prev.map((l) => (l.id === res.lead.id ? res.lead : l)));
        setSelectedLead(res.lead);
        setIsLostModalOpen(false);
        api.getCrmTimeline(selectedLead.id).then((t) => setLeadTimeline(t.timeline || []));
      }
    } catch (e) {
      console.error('Failed to mark lead as lost:', e);
    }
  };

  // Merge leads handler
  const handleMergeLeads = async () => {
    if (!selectedLead || !selectedSecondaryLeadId) return;
    try {
      const res = await api.mergeLeads(selectedLead.id, selectedSecondaryLeadId);
      if (res?.lead) {
        setLeads((prev) => [res.lead, ...prev.filter((l) => l.id !== selectedSecondaryLeadId && l.id !== selectedLead.id)]);
        setSelectedLead(res.lead);
        setIsMergeModalOpen(false);
        setDuplicatesList([]);
        api.getCrmTimeline(res.lead.id).then((t) => setLeadTimeline(t.timeline || []));
      }
    } catch (e) {
      console.error('Failed to merge leads:', e);
      alert('Merge failed: ' + (e as any).message);
    }
  };

  // Delete lead handler
  const handleDeleteLead = async (leadId: string) => {
    if (!confirm('Are you sure you want to permanently delete this lead record?')) return;
    try {
      await api.deleteLead(leadId);
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      if (selectedLead?.id === leadId) setSelectedLead(null);
    } catch (e) {
      console.error('Failed to delete lead:', e);
    }
  };

  // Create lead handler
  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name?.trim()) return;
    try {
      const res = await api.createLead(createForm);
      if (res?.lead) {
        setLeads((prev) => [res.lead, ...prev]);
        setIsCreateModalOpen(false);
        setCreateForm({
          name: '',
          email: '',
          phone: '',
          company: '',
          jobTitle: '',
          requirement: '',
          intent: 'sales',
          lifecycleStage: 'NEW',
          status: 'OPEN',
          priority: 'NORMAL',
          leadScore: 50,
          source: 'Manual Entry',
          notes: '',
        });
      }
    } catch (e) {
      console.error('Failed to create lead:', e);
    }
  };

  // AI advisory triggers
  const handleRunAiQualification = async () => {
    if (!selectedLead) return;
    setIsAiLoading(true);
    try {
      const res = await api.aiQualifyLead(selectedLead.id);
      setAiQualification(res);
    } catch (e) {
      console.error('AI qualification failed:', e);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleRunAiDraftFollowUp = async () => {
    if (!selectedLead) return;
    setIsAiLoading(true);
    try {
      const res = await api.aiDraftFollowUp(selectedLead.id);
      setAiDraftFollowUp(res);
    } catch (e) {
      console.error('AI draft follow-up failed:', e);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleRunAiSummary = async () => {
    if (!selectedLead) return;
    setIsAiLoading(true);
    try {
      const res = await api.aiSummarizeLead(selectedLead.id);
      setAiSummary(res);
    } catch (e) {
      console.error('AI summary failed:', e);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Copy helper
  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Export CSV
  const exportCSV = () => {
    if (leads.length === 0) return;
    const headers = ['Name', 'Email', 'Phone', 'Company', 'Job Title', 'Stage', 'Status', 'Priority', 'Score', 'Source', 'Created'];
    const rows = leads.map((l) => [
      `"${l.name || ''}"`,
      `"${l.email || ''}"`,
      `"${l.phone || ''}"`,
      `"${l.company || ''}"`,
      `"${l.jobTitle || ''}"`,
      `"${l.lifecycleStage || 'NEW'}"`,
      `"${l.status || 'OPEN'}"`,
      `"${l.priority || 'NORMAL'}"`,
      l.leadScore,
      `"${l.source || ''}"`,
      `"${new Date(l.createdAt).toLocaleDateString()}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `crm-leads-export-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Priority Badge
  const getPriorityBadge = (priority?: LeadPriority) => {
    const p = (priority || 'NORMAL').toUpperCase();
    if (p === 'URGENT') {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">URGENT</span>;
    }
    if (p === 'HIGH') {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">HIGH</span>;
    }
    if (p === 'LOW') {
      return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">LOW</span>;
    }
    return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">NORMAL</span>;
  };

  // Score Badge
  const getScoreBadge = (score: number) => {
    if (score >= 80) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
          <Flame className="w-3 h-3 text-purple-600 fill-purple-500" />
          {score}
        </span>
      );
    }
    if (score >= 60) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
          <TrendingUp className="w-3 h-3 text-emerald-600" />
          {score}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
        {score}
      </span>
    );
  };

  // Check if follow up is overdue
  const isFollowUpOverdue = (nextFollowUpAt?: string | null, status?: string) => {
    if (!nextFollowUpAt) return false;
    if (status && status !== 'PENDING') return false;
    return new Date(nextFollowUpAt) <= new Date();
  };

  // Filtered leads grouped by lifecycleStage for Kanban
  const pipelineColumns = useMemo(() => {
    const map: Record<string, Lead[]> = {
      NEW: [],
      CONTACTED: [],
      QUALIFIED: [],
      PROPOSAL: [],
      NEGOTIATION: [],
      CUSTOMER: [],
      LOST: [],
    };
    for (const lead of leads) {
      const stage = (lead.lifecycleStage || 'NEW').toUpperCase();
      if (map[stage]) {
        map[stage].push(lead);
      } else {
        map['NEW'].push(lead);
      }
    }
    return map;
  }, [leads]);

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
      {/* ───────────────────────────────────────────────────────────── */}
      {/* Top Header & View Mode Switcher */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Award className="w-6 h-6 text-indigo-600" />
              CRM & Lead Management
            </h1>
            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-full border border-indigo-200">
              CRM 2.0
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Track prospective customers across the qualification funnel from live-chat inquiry to conversion.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* View mode buttons */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setViewMode('pipeline')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                viewMode === 'pipeline' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Pipeline
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                viewMode === 'list' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" />
              List
            </button>
            <button
              onClick={() => setViewMode('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                viewMode === 'dashboard' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Dashboard
            </button>
          </div>

          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export CSV
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Lead
          </button>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* Filter & Search Bar */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          {/* Search Input */}
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search lead, company, email, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          {/* Lifecycle Stage Filter */}
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Stages</option>
            {LIFECYCLE_STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                Stage: {s.label}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="NORMAL">Normal</option>
            <option value="LOW">Low</option>
          </select>

          {/* Assigned Agent Filter */}
          <select
            value={assignedFilter}
            onChange={(e) => setAssignedFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Assignees</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* Main Content Area: Pipeline vs List vs Dashboard */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden relative">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin" />
            <span className="text-xs text-slate-500">Loading CRM records...</span>
          </div>
        ) : viewMode === 'pipeline' ? (
          /* ========================================================== */
          /* 1. KANBAN PIPELINE VIEW (7 Configurable Columns)            */
          /* ========================================================== */
          <div className="flex gap-3 p-4 h-full overflow-x-auto select-none">
            {LIFECYCLE_STAGES.map((col) => {
              const colLeads = pipelineColumns[col.id] || [];
              return (
                <div
                  key={col.id}
                  className="min-w-[220px] max-w-[280px] flex-1 flex flex-col bg-slate-100 rounded-xl border border-slate-200 overflow-hidden"
                >
                  {/* Column Header */}
                  <div className={`px-3.5 py-2.5 border-b flex items-center justify-between ${col.bg} ${col.border}`}>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold ${col.color}`}>{col.label}</span>
                      <span className="px-1.5 py-0.5 text-[11px] font-semibold bg-white rounded-full border text-slate-600">
                        {colLeads.length}
                      </span>
                    </div>
                  </div>

                  {/* Cards Container */}
                  <div className="flex-1 p-2.5 overflow-y-auto space-y-2.5">
                    {colLeads.length === 0 ? (
                      <div className="h-28 flex items-center justify-center border border-dashed border-slate-300 rounded-lg text-slate-400 text-xs">
                        No leads
                      </div>
                    ) : (
                      colLeads.map((lead) => {
                        const overdue = isFollowUpOverdue(lead.nextFollowUpAt, lead.followUpStatus);
                        return (
                          <div
                            key={lead.id}
                            onClick={() => openLeadProfile(lead)}
                            className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                                {lead.name}
                              </h4>
                              {getPriorityBadge(lead.priority)}
                            </div>

                            {lead.company && (
                              <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-1">
                                <Building2 className="w-3 h-3 text-slate-400" />
                                <span className="truncate">{lead.company}</span>
                              </div>
                            )}

                            {/* Badges & Score */}
                            <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
                              <div className="flex items-center gap-1.5">
                                {getScoreBadge(lead.leadScore)}
                                {lead.source && (
                                  <span className="text-[10px] text-slate-400 truncate max-w-[80px]">
                                    {lead.source}
                                  </span>
                                )}
                              </div>

                              {lead.assignedAgent ? (
                                <div
                                  title={`Assigned to ${lead.assignedAgent.name}`}
                                  className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold border border-indigo-200"
                                >
                                  {lead.assignedAgent.name.charAt(0)}
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                              )}
                            </div>

                            {/* Next follow up reminder */}
                            {lead.nextFollowUpAt && (
                              <div
                                className={`mt-2 flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded ${
                                  overdue
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200 font-semibold'
                                    : 'bg-slate-50 text-slate-600'
                                }`}
                              >
                                <Clock className="w-3 h-3" />
                                <span>
                                  Follow-up: {new Date(lead.nextFollowUpAt).toLocaleDateString()}
                                  {overdue && ' (Overdue)'}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : viewMode === 'list' ? (
          /* ========================================================== */
          /* 2. TABLE / LIST VIEW                                       */
          /* ========================================================== */
          <div className="p-6 h-full overflow-y-auto">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Lead Contact</th>
                    <th className="py-3 px-4">Company & Role</th>
                    <th className="py-3 px-4">Stage</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Score</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Assigned</th>
                    <th className="py-3 px-4">Next Follow-Up</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {leads.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        No CRM leads found matching filters.
                      </td>
                    </tr>
                  ) : (
                    leads.map((l) => {
                      const overdue = isFollowUpOverdue(l.nextFollowUpAt, l.followUpStatus);
                      return (
                        <tr
                          key={l.id}
                          className="hover:bg-slate-50 transition-colors cursor-pointer"
                          onClick={() => openLeadProfile(l)}
                        >
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            <div>{l.name}</div>
                            {l.email && <div className="text-[11px] text-slate-500 font-normal">{l.email}</div>}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            <div>{l.company || '—'}</div>
                            {l.jobTitle && <div className="text-[10px] text-slate-400">{l.jobTitle}</div>}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {l.lifecycleStage || 'NEW'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-[11px] font-medium text-slate-600">
                              {l.status || 'OPEN'}
                            </span>
                          </td>
                          <td className="py-3 px-4">{getScoreBadge(l.leadScore)}</td>
                          <td className="py-3 px-4">{getPriorityBadge(l.priority)}</td>
                          <td className="py-3 px-4">
                            {l.assignedAgent ? (
                              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                                <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold">
                                  {l.assignedAgent.name.charAt(0)}
                                </span>
                                {l.assignedAgent.name}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">Unassigned</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {l.nextFollowUpAt ? (
                              <span
                                className={`text-[11px] ${
                                  overdue ? 'text-rose-600 font-bold' : 'text-slate-600'
                                }`}
                              >
                                {new Date(l.nextFollowUpAt).toLocaleDateString()}
                                {overdue && ' ⚠'}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => openLeadProfile(l)}
                              className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded"
                            >
                              Profile
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* ========================================================== */
          /* 3. CRM DASHBOARD & CONVERSION ANALYTICS                   */
          /* ========================================================== */
          <div className="p-6 h-full overflow-y-auto space-y-6">
            {dashboardMetrics && (
              <>
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Leads</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">{dashboardMetrics.totalLeads}</div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Converted Customers</div>
                    <div className="text-2xl font-black text-emerald-700 mt-1">{dashboardMetrics.customers}</div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Conversion Rate</div>
                    <div className="text-2xl font-black text-indigo-700 mt-1">{dashboardMetrics.conversionRate}%</div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-xs font-bold text-rose-600 uppercase tracking-wider">Overdue Follow-ups</div>
                    <div className="text-2xl font-black text-rose-700 mt-1">{dashboardMetrics.overdueFollowUps}</div>
                  </div>
                </div>

                {/* Stage Distribution & Source Distribution */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-900 mb-3">Lifecycle Stage Distribution</h3>
                    <div className="space-y-2">
                      {Object.entries(dashboardMetrics.stageDistribution).map(([st, cnt]) => {
                        const countNum = Number(cnt) || 0;
                        const pct = dashboardMetrics.totalLeads > 0 ? Math.round((countNum / dashboardMetrics.totalLeads) * 100) : 0;
                        return (
                          <div key={st} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium text-slate-700">
                              <span>{st}</span>
                              <span>{countNum} ({pct}%)</span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-900 mb-3">Lead Sources Breakdown</h3>
                    <div className="space-y-2">
                      {Object.entries(dashboardMetrics.sourceDistribution).map(([src, cnt]) => {
                        const countNum = Number(cnt) || 0;
                        const pct = dashboardMetrics.totalLeads > 0 ? Math.round((countNum / dashboardMetrics.totalLeads) * 100) : 0;
                        return (
                          <div key={src} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium text-slate-700">
                              <span>{src}</span>
                              <span>{cnt} leads</span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Agent Performance Table */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-200">
                    <h3 className="text-sm font-bold text-slate-900">Agent Operational CRM Metrics</h3>
                  </div>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 px-4">Agent</th>
                        <th className="py-2.5 px-4">Assigned Leads</th>
                        <th className="py-2.5 px-4">Open Leads</th>
                        <th className="py-2.5 px-4">Qualified Leads</th>
                        <th className="py-2.5 px-4">Conversions</th>
                        <th className="py-2.5 px-4">Overdue Follow-ups</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dashboardMetrics.leadsByAgent.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-6 text-slate-400">
                            No agent assignments recorded yet.
                          </td>
                        </tr>
                      ) : (
                        dashboardMetrics.leadsByAgent.map((a) => (
                          <tr key={a.agentId} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-semibold text-slate-900">{a.agentName}</td>
                            <td className="py-2.5 px-4">{a.assignedLeads}</td>
                            <td className="py-2.5 px-4">{a.openLeads}</td>
                            <td className="py-2.5 px-4">{a.qualifiedLeads}</td>
                            <td className="py-2.5 px-4 font-bold text-emerald-600">{a.conversions}</td>
                            <td className="py-2.5 px-4 text-rose-600 font-bold">{a.overdueFollowUps}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* Contact Profile Drawer / Modal                                */}
        {/* ───────────────────────────────────────────────────────────── */}
        {selectedLead && (
          <div className="absolute inset-0 bg-black/30 backdrop-blur-xs z-30 flex justify-end">
            <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
              {/* Drawer Header */}
              <div className="p-6 border-b border-slate-200 bg-slate-50">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-slate-900">{selectedLead.name}</h2>
                      {getPriorityBadge(selectedLead.priority)}
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                        {selectedLead.lifecycleStage || 'NEW'}
                      </span>
                      {selectedLead.aiQualified && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-800 border border-orange-300 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-orange-600" />
                          AI Qualified
                        </span>
                      )}
                    </div>
                    {selectedLead.company && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {selectedLead.jobTitle ? `${selectedLead.jobTitle} at ` : ''}
                        {selectedLead.company}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => setSelectedLead(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Duplicate Lead Detection Alert Banner */}
                {duplicatesList.length > 0 && (
                  <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      <span>
                        <strong>Possible duplicate lead detected</strong> ({duplicatesList.length} matching candidate)
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedSecondaryLeadId(duplicatesList[0].lead.id);
                        setIsMergeModalOpen(true);
                      }}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-bold transition-colors"
                    >
                      Inspect & Merge
                    </button>
                  </div>
                )}

                {/* Action Bar */}
                <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-200">
                  {selectedLead.lifecycleStage !== 'CUSTOMER' && (
                    <button
                      onClick={handleConvertLead}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Convert to Customer
                    </button>
                  )}

                  {selectedLead.lifecycleStage !== 'LOST' && (
                    <button
                      onClick={() => setIsLostModalOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                    >
                      <UserX className="w-3.5 h-3.5 text-slate-500" />
                      Mark Lost
                    </button>
                  )}

                  {selectedLead.conversationId && onNavigateToConversation && (
                    <button
                      onClick={() => onNavigateToConversation(selectedLead.conversationId!)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Open Chat
                    </button>
                  )}

                  {isOwnerOrAdmin && (
                    <button
                      onClick={() => handleDeleteLead(selectedLead.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg transition-colors ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-200 mt-4 -mb-6 space-x-6 text-xs font-bold">
                  <button
                    onClick={() => setDrawerTab('profile')}
                    className={`pb-3 border-b-2 transition-colors ${
                      drawerTab === 'profile' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Profile & Details
                  </button>
                  <button
                    onClick={() => setDrawerTab('notes')}
                    className={`pb-3 border-b-2 flex items-center gap-1.5 transition-colors ${
                      drawerTab === 'notes' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Lock className="w-3 h-3 text-amber-500" />
                    Staff Notes ({leadNotes.length})
                  </button>
                  <button
                    onClick={() => setDrawerTab('timeline')}
                    className={`pb-3 border-b-2 transition-colors ${
                      drawerTab === 'timeline' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Activity Timeline
                  </button>
                  <button
                    onClick={() => setDrawerTab('ai')}
                    className={`pb-3 border-b-2 flex items-center gap-1 transition-colors ${
                      drawerTab === 'ai' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 text-purple-500" />
                    AI Advisory
                  </button>
                </div>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 p-6 overflow-y-auto space-y-6">
                {drawerTab === 'profile' && (
                  <div className="space-y-6">
                    {/* Identity Grid */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Email</label>
                          {selectedLead.aiCapturedFields?.includes('email') && (
                            <span className="text-[9px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.2 rounded">
                              AI Captured
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-medium text-slate-800 flex items-center gap-1.5 mt-0.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span>{selectedLead.email || 'None provided'}</span>
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Phone</label>
                          {selectedLead.aiCapturedFields?.includes('phone') && (
                            <span className="text-[9px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.2 rounded">
                              AI Captured
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-medium text-slate-800 flex items-center gap-1.5 mt-0.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>{selectedLead.phone || 'None provided'}</span>
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Source</label>
                        <div className="text-xs font-medium text-slate-800 mt-0.5">
                          {selectedLead.source || 'Website Chat'}
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Score</label>
                        <div className="mt-0.5">{getScoreBadge(selectedLead.leadScore)}</div>
                      </div>
                      {selectedLead.budget && (
                        <div>
                          <div className="flex items-center gap-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Budget</label>
                            {selectedLead.aiCapturedFields?.includes('budget') && (
                              <span className="text-[9px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.2 rounded">
                                AI Captured
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-slate-800 mt-0.5">
                            {selectedLead.budget}
                          </div>
                        </div>
                      )}
                      {selectedLead.timeline && (
                        <div>
                          <div className="flex items-center gap-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Timeline</label>
                            {selectedLead.aiCapturedFields?.includes('timeline') && (
                              <span className="text-[9px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.2 rounded">
                                AI Captured
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-slate-800 mt-0.5">
                            {selectedLead.timeline}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Operational Controls: Stage, Priority, Assignment */}
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Lifecycle Stage</label>
                        <select
                          value={selectedLead.lifecycleStage || 'NEW'}
                          onChange={(e) => handleStageChange(selectedLead.id, e.target.value as LeadLifecycleStage)}
                          className="w-full mt-1 bg-white border border-slate-200 text-xs rounded-lg p-2 focus:ring-2 focus:ring-indigo-500"
                        >
                          {LIFECYCLE_STAGES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Priority</label>
                        <select
                          value={selectedLead.priority || 'NORMAL'}
                          onChange={(e) => handlePriorityChange(selectedLead.id, e.target.value as LeadPriority)}
                          className="w-full mt-1 bg-white border border-slate-200 text-xs rounded-lg p-2 focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="LOW">Low</option>
                          <option value="NORMAL">Normal</option>
                          <option value="HIGH">High</option>
                          <option value="URGENT">Urgent</option>
                        </select>
                      </div>

                      <div className="col-span-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Assigned Agent</label>
                        <select
                          value={selectedLead.assignedTo || ''}
                          onChange={(e) => handleAssignAgent(selectedLead.id, e.target.value || null)}
                          className="w-full mt-1 bg-white border border-slate-200 text-xs rounded-lg p-2 focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">Unassigned</option>
                          {agents.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.role})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Follow-up scheduler */}
                      <div className="col-span-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Next Follow-Up</label>
                        <div className="flex gap-2 mt-1">
                          <input
                            type="datetime-local"
                            value={selectedLead.nextFollowUpAt ? selectedLead.nextFollowUpAt.slice(0, 16) : ''}
                            onChange={(e) => {
                              const val = e.target.value ? new Date(e.target.value).toISOString() : null;
                              api.scheduleFollowUp(selectedLead.id, val).then((res) => {
                                if (res?.lead) setSelectedLead(res.lead);
                              });
                            }}
                            className="flex-1 bg-white border border-slate-200 text-xs rounded-lg p-2 focus:ring-2 focus:ring-indigo-500"
                          />
                          {selectedLead.nextFollowUpAt && (
                            <button
                              onClick={() => {
                                api.scheduleFollowUp(selectedLead.id, null).then((res) => {
                                  if (res?.lead) setSelectedLead(res.lead);
                                });
                              }}
                              className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs rounded-lg"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Requirement / Notes */}
                    {selectedLead.requirement && (
                      <div>
                        <div className="flex items-center gap-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">Requirement / Inquired Plan</label>
                          {selectedLead.aiCapturedFields?.includes('requirement') && (
                            <span className="text-[9px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.2 rounded">
                              AI Captured
                            </span>
                          )}
                        </div>
                        <div className="mt-1 p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800">
                          {selectedLead.requirement}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Tab: Internal Notes */}
                {drawerTab === 'notes' && (
                  <div className="space-y-4">
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
                      <Lock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong>Confidential Staff-Only Notes:</strong> Private to authorized workspace staff. Never visible in visitor chat, transcripts, or customer emails.
                      </span>
                    </div>

                    {/* New Note Form */}
                    <form onSubmit={handleAddNote} className="space-y-2">
                      <textarea
                        rows={3}
                        placeholder="Write an internal CRM note..."
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                        className="w-full p-3 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="submit"
                        disabled={isSavingNote || !newNoteText.trim()}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm"
                      >
                        {isSavingNote ? 'Saving Note...' : 'Add Internal Note'}
                      </button>
                    </form>

                    {/* Notes List */}
                    <div className="space-y-3 pt-4 border-t border-slate-200">
                      {leadNotes.length === 0 ? (
                        <div className="text-center py-6 text-xs text-slate-400">
                          No internal notes recorded yet.
                        </div>
                      ) : (
                        leadNotes.map((note) => (
                          <div key={note.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 relative group">
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <span className="font-bold text-slate-800">{note.authorName}</span>
                              <span>{new Date(note.createdAt).toLocaleString()}</span>
                            </div>
                            <p className="text-xs text-slate-700 mt-2 whitespace-pre-wrap">{note.text}</p>
                            <button
                              onClick={() => handleDeleteNote(note.id)}
                              className="absolute top-2 right-2 text-slate-300 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Tab: Activity Timeline */}
                {drawerTab === 'timeline' && (
                  <div className="space-y-4">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Chronological Lead History
                    </div>

                    <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                      {leadTimeline.length === 0 ? (
                        <div className="text-xs text-slate-400 py-4">No activity history recorded yet.</div>
                      ) : (
                        leadTimeline.map((act) => (
                          <div key={act.id} className="relative group">
                            <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-indigo-500 ring-4 ring-white" />
                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                              <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span className="font-bold text-slate-800 capitalize flex items-center gap-1.5">
                                  {act.eventType === 'ai_qualification_updated' && (
                                    <Sparkles className="w-3 h-3 text-orange-600" />
                                  )}
                                  {act.eventType === 'ai_qualification_updated'
                                    ? 'AI Lead Qualification Updated'
                                    : act.eventType.replace(/_/g, ' ')}
                                </span>
                                <span>{new Date(act.createdAt).toLocaleString()}</span>
                              </div>
                              {act.eventData && (
                                <pre className="mt-1 text-[11px] text-slate-600 font-mono bg-white p-2 rounded border border-slate-100 overflow-x-auto">
                                  {JSON.stringify(act.eventData, null, 2)}
                                </pre>
                              )}
                              {act.actorName && (
                                <div className="text-[10px] text-slate-400 mt-1">by {act.actorName}</div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Tab: AI Advisory */}
                {drawerTab === 'ai' && (
                  <div className="space-y-6">
                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-900 flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                      <span>
                        <strong>Advisory Intelligence:</strong> AI suggestions are strictly advisory and never automatically modify business data or send messages.
                      </span>
                    </div>

                    {/* AI Buttons */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={handleRunAiQualification}
                        disabled={isAiLoading}
                        className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Qualification
                      </button>

                      <button
                        onClick={handleRunAiDraftFollowUp}
                        disabled={isAiLoading}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Draft Follow-Up
                      </button>

                      <button
                        onClick={handleRunAiSummary}
                        disabled={isAiLoading}
                        className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Lead Summary
                      </button>
                    </div>

                    {isAiLoading && (
                      <div className="flex items-center gap-2 text-xs text-purple-700 py-4">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Generating advisory CRM intelligence...</span>
                      </div>
                    )}

                    {/* AI Qualification Output */}
                    {aiQualification && (
                      <div className="p-4 bg-white rounded-xl border border-purple-200 shadow-sm space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-purple-900">AI Qualification Analysis</span>
                          <span className="text-[10px] font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded">
                            AI-generated
                          </span>
                        </div>
                        <p className="text-xs text-slate-700">{aiQualification.qualificationSummary}</p>
                        <div>
                          <span className="text-[11px] font-bold text-slate-500 uppercase">Buying Signals:</span>
                          <ul className="list-disc list-inside text-xs text-slate-600 mt-1">
                            {aiQualification.buyingSignals?.map((s: string, idx: number) => (
                              <li key={idx}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <span className="text-[11px] font-bold text-slate-500 uppercase">Recommended Next Step:</span>
                          <div className="p-2 bg-purple-50 text-purple-900 rounded text-xs mt-1">
                            {aiQualification.recommendedNextStep}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* AI Follow-up Draft Output */}
                    {aiDraftFollowUp && (
                      <div className="p-4 bg-white rounded-xl border border-indigo-200 shadow-sm space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-900">Drafted Follow-Up Message</span>
                          <button
                            onClick={() => copyToClipboard(aiDraftFollowUp.body, 'aiDraft')}
                            className="flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-800 font-bold"
                          >
                            {copiedField === 'aiDraft' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            Copy Draft
                          </button>
                        </div>
                        <div className="text-xs font-bold text-slate-800">Subject: {aiDraftFollowUp.subject}</div>
                        <textarea
                          rows={6}
                          readOnly
                          value={aiDraftFollowUp.body}
                          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 font-mono"
                        />
                      </div>
                    )}

                    {/* AI Lead Summary Output */}
                    {aiSummary && (
                      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
                        <div className="text-xs font-bold text-slate-900">Executive Summary</div>
                        <p className="text-xs text-slate-700">{aiSummary.summary}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* Modal: Create Lead                                            */}
        {/* ───────────────────────────────────────────────────────────── */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-xs z-40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <h3 className="text-sm font-bold text-slate-900">Create Prospective Lead</h3>
                <button onClick={() => setIsCreateModalOpen(false)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleCreateLead} className="p-6 space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g. Eleanor Vance"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Email Address</label>
                    <input
                      type="email"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-xs"
                      placeholder="eleanor-23@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Phone</label>
                    <input
                      type="text"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                      className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-xs"
                      placeholder="+1 (555) 0192"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Company</label>
                    <input
                      type="text"
                      value={createForm.company}
                      onChange={(e) => setCreateForm({ ...createForm, company: e.target.value })}
                      className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-xs"
                      placeholder="Acme Corp"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Job Title</label>
                    <input
                      type="text"
                      value={createForm.jobTitle}
                      onChange={(e) => setCreateForm({ ...createForm, jobTitle: e.target.value })}
                      className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-xs"
                      placeholder="VP Operations"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Priority</label>
                    <select
                      value={createForm.priority}
                      onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as LeadPriority })}
                      className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-xs"
                    >
                      <option value="LOW">Low</option>
                      <option value="NORMAL">Normal</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Initial Stage</label>
                    <select
                      value={createForm.lifecycleStage}
                      onChange={(e) => setCreateForm({ ...createForm, lifecycleStage: e.target.value as LeadLifecycleStage })}
                      className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-xs"
                    >
                      {LIFECYCLE_STAGES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700"
                  >
                    Save Lead
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* Modal: Mark Lost with Structured Reason                       */}
        {/* ───────────────────────────────────────────────────────────── */}
        {isLostModalOpen && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-xs z-40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-sm w-full shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 text-rose-700">
                <UserX className="w-4 h-4" />
                Mark Lead as Lost
              </h3>
              <p className="text-xs text-slate-500">
                Record the reason why this deal or prospect did not move forward. The lead history will remain intact.
              </p>

              <div>
                <label className="text-xs font-bold text-slate-700">Reason</label>
                <select
                  value={lostReason}
                  onChange={(e) => setLostReason(e.target.value)}
                  className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-xs"
                >
                  {LOST_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLostModalOpen(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleMarkLost}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold"
                >
                  Confirm Lost
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* Modal: Safe Lead Merge Confirmation                          */}
        {/* ───────────────────────────────────────────────────────────── */}
        {isMergeModalOpen && selectedLead && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-xs z-40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
              <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm">
                <GitMerge className="w-4 h-4" />
                <span>Safe Lead Merge</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Merging will unify contact information, conversations, internal notes, and activity timeline into the primary lead (<strong>{selectedLead.name}</strong>). No customer history is deleted.
              </p>

              <div>
                <label className="text-xs font-bold text-slate-700">Select duplicate lead to merge into this record:</label>
                <select
                  value={selectedSecondaryLeadId}
                  onChange={(e) => setSelectedSecondaryLeadId(e.target.value)}
                  className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-xs"
                >
                  {duplicatesList.map((d) => (
                    <option key={d.lead.id} value={d.lead.id}>
                      {d.lead.name} ({d.lead.email || d.lead.phone || 'No contact info'}) — {d.matchReasons.join(', ')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsMergeModalOpen(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleMergeLeads}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold"
                >
                  Confirm Merge
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
