import React, { useState, useEffect } from 'react';
import {
  Zap,
  Plus,
  Play,
  Copy,
  Trash2,
  Edit3,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  History,
  Sparkles,
  BarChart3,
  Globe,
  Filter,
  Search,
  ArrowRight,
  TrendingUp,
  MessageSquare,
  UserCheck,
  Shield,
  Layers,
} from 'lucide-react';
import { Automation, AutomationAnalytics, AutomationLog, Website } from '../../types';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';
import { AutomationBuilderModal } from './AutomationBuilderModal';
import { AutomationLogsDrawer } from './AutomationLogsDrawer';

export const AutomationsView: React.FC = () => {
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [templates, setTemplates] = useState<Automation[]>([]);
  const [websites, setWebsites] = useState<Website[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all');
  const [analytics, setAnalytics] = useState<AutomationAnalytics | null>(null);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingAutomation, setEditingAutomation] = useState<Automation | null>(null);
  const [isLogsOpen, setIsLogsOpen] = useState(false);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false);

  useEffect(() => {
    loadData();

    // Listen to real-time execution logs
    const unsub = socketService.on('automation:executed', (log: AutomationLog) => {
      setLogs((prev) => [log, ...prev].slice(0, 200));
      // Update execution count on target automation in UI
      setAutomations((prev) =>
        prev.map((a) =>
          a.id === log.automationId
            ? { ...a, executionCount: (a.executionCount || 0) + 1, lastTriggeredAt: log.timestamp }
            : a
        )
      );
      // Refresh analytics
      fetchAnalytics();
    });

    return () => {
      unsub();
    };
  }, [selectedSiteId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [autosRes, sitesRes, tplsRes] = await Promise.all([
        api.getAutomations(selectedSiteId),
        api.getWebsites(),
        api.getAutomationTemplates(selectedSiteId),
      ]);

      setAutomations(autosRes.automations || []);
      setWebsites(sitesRes.websites || []);
      setTemplates(tplsRes.templates || []);

      await Promise.all([fetchLogs(), fetchAnalytics()]);
    } catch (err) {
      console.error('Failed to load automations data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await api.getAutomationLogs(selectedSiteId, 100);
      setLogs(res.logs || []);
    } catch (e) {}
  };

  const fetchAnalytics = async () => {
    try {
      const res = await api.getAutomationAnalytics(selectedSiteId);
      setAnalytics(res.analytics);
    } catch (e) {}
  };

  const handleToggle = async (auto: Automation) => {
    try {
      const res = await api.toggleAutomation(auto.id, !auto.enabled);
      setAutomations((prev) => prev.map((a) => (a.id === auto.id ? res.automation : a)));
    } catch (err) {
      console.error('Failed to toggle automation:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this automation?')) return;
    try {
      await api.deleteAutomation(id);
      setAutomations((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      console.error('Failed to delete automation:', err);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const res = await api.duplicateAutomation(id);
      setAutomations((prev) => [res.automation, ...prev]);
    } catch (err) {
      console.error('Failed to duplicate automation:', err);
    }
  };

  const handleSaveAutomation = async (data: Partial<Automation>) => {
    if (editingAutomation) {
      const res = await api.updateAutomation(editingAutomation.id, data);
      setAutomations((prev) => prev.map((a) => (a.id === editingAutomation.id ? res.automation : a)));
    } else {
      const res = await api.createAutomation(data);
      setAutomations((prev) => [res.automation, ...prev]);
    }
    setEditingAutomation(null);
  };

  const handleApplyTemplate = async (template: Automation) => {
    try {
      const newAuto = {
        ...template,
        id: undefined,
        websiteId: selectedSiteId !== 'all' ? selectedSiteId : websites[0]?.id || 'site_main_01',
        createdAt: undefined,
        updatedAt: undefined,
      };
      const res = await api.createAutomation(newAuto);
      setAutomations((prev) => [res.automation, ...prev]);
      setIsTemplatesModalOpen(false);
    } catch (err) {
      console.error('Failed to apply template:', err);
    }
  };

  const filteredAutomations = automations.filter((a) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q) || a.trigger.type.includes(q);
  });

  const activeCount = automations.filter((a) => a.enabled).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-800">Automations & Workflows</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200">
              No-Code Engine
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Trigger proactive visitor engagements, intelligent lead qualifications, and automated handoffs.
          </p>
        </div>

        {/* Top Actions */}
        <div className="flex items-center gap-2.5">
          {/* Site Selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-orange-200/80 rounded-xl shadow-2xs text-xs">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
              className="bg-transparent font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Websites</option>
              {websites.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setIsLogsOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-orange-200/80 hover:bg-orange-50/50 rounded-xl shadow-2xs transition-colors cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-slate-500" />
            Execution Logs ({logs.length})
          </button>

          <button
            onClick={() => setIsTemplatesModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-orange-700 bg-orange-50 border border-orange-200 hover:bg-orange-100 rounded-xl shadow-2xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
            Templates ({templates.length})
          </button>

          <button
            onClick={() => {
              setEditingAutomation(null);
              setIsBuilderOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 rounded-xl shadow-orange-glow transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Automation
          </button>
        </div>
      </div>

      {/* KPI Performance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-orange-100/80 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Automations</span>
            <span className="p-2 rounded-xl bg-orange-50 text-orange-600">
              <Zap className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-slate-800 mt-2">
            {activeCount} <span className="text-xs font-normal text-slate-400">/ {automations.length} total</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {automations.length - activeCount} rules paused or drafting
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-orange-100/80 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Executions</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Play className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-slate-800 mt-2">
            {analytics?.successfulExecutions ?? 0}
          </div>
          <div className="text-[11px] text-emerald-600 font-medium mt-1">
            {analytics?.totalExecutions ?? 0} evaluated total
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-orange-100/80 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Proactive Chats Shown</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <MessageSquare className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-slate-800 mt-2">
            {analytics?.proactiveMessagesShown ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {analytics?.proactiveMessageClicks ?? 0} visitor interactions
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-orange-100/80 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Conversion Rate</span>
            <span className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-extrabold text-purple-700 mt-2">
            {analytics?.conversionRate ?? 0}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {analytics?.leadsGenerated ?? 0} leads & {analytics?.handoffsGenerated ?? 0} handoffs generated
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl border border-orange-100/80 shadow-sm overflow-hidden">
        {/* Table Toolbar */}
        <div className="px-5 py-3.5 border-b border-orange-100/80 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search automations by name or trigger..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-orange-200/80 bg-[#FFFBF7] focus:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{filteredAutomations.length}</span> automations
          </div>
        </div>

        {/* Automations List */}
        {filteredAutomations.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Zap className="w-10 h-10 text-orange-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700">No Automations Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              {searchQuery
                ? 'No automations match your search filter.'
                : 'Get started by creating your first automation or choose from 10 pre-built templates.'}
            </p>
            {!searchQuery && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  onClick={() => setIsTemplatesModalOpen(true)}
                  className="px-4 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-xl cursor-pointer"
                >
                  Browse Templates
                </button>
                <button
                  onClick={() => {
                    setEditingAutomation(null);
                    setIsBuilderOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 rounded-xl shadow-orange-glow cursor-pointer"
                >
                  Create Custom Automation
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FFFBF7] border-b border-orange-100/80 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Automation</th>
                  <th className="py-3 px-4">Trigger (WHEN)</th>
                  <th className="py-3 px-4">Actions (THEN)</th>
                  <th className="py-3 px-4 text-center">Executions</th>
                  <th className="py-3 px-4">Last Triggered</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAutomations.map((auto) => (
                  <tr key={auto.id} className="hover:bg-[#FFFBF7] transition-colors">
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-bold text-slate-800 text-[13px]">{auto.name}</div>
                      {auto.description && (
                        <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{auto.description}</div>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`text-[9.5px] px-1.5 py-0.2 rounded font-bold uppercase ${
                            auto.priority === 'high'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : auto.priority === 'normal'
                              ? 'bg-orange-50 text-orange-700 border border-orange-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {auto.priority} priority
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {websites.find((w) => w.id === auto.websiteId)?.name || 'Default Website'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-medium border border-amber-200/80">
                        <Clock className="w-3 h-3 text-amber-600" />
                        {auto.trigger.type.replace(/_/g, ' ')}
                      </span>
                      {auto.trigger.config?.pageUrl && (
                        <div className="text-[10px] text-slate-500 font-mono mt-1">
                          on {auto.trigger.config.pageUrl} ({auto.trigger.config.timeSeconds}s)
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {auto.actions.map((act, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium text-[11px]"
                          >
                            {act.type.replace(/_/g, ' ')}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span className="font-extrabold text-slate-700">{auto.executionCount || 0}</span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-500">
                      {auto.lastTriggeredAt
                        ? new Date(auto.lastTriggeredAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Never'}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleToggle(auto)}
                        className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer mx-auto ${
                          auto.enabled ? 'bg-gradient-to-r from-orange-500 to-[#FF6B00] justify-end' : 'bg-slate-200 justify-start'
                        }`}
                        title={auto.enabled ? 'Enabled - click to disable' : 'Disabled - click to enable'}
                      >
                        <div className="w-4 h-4 rounded-full bg-white shadow-2xs"></div>
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setEditingAutomation(auto);
                            setIsBuilderOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-orange-600 rounded-lg hover:bg-orange-50 transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDuplicate(auto.id)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(auto.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pre-Built Templates Modal */}
      {isTemplatesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-orange-200/80 w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-orange-100/80 flex items-center justify-between bg-[#FFFBF7]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-orange-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-800">Pre-Built Automation Templates</h3>
                  <p className="text-xs text-slate-500">
                    Instantly deploy verified best-practice rules for sales, retention, and human escalation.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsTemplatesModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-orange-50 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-4 rounded-2xl border border-orange-100/80 hover:border-orange-300 hover:shadow-sm transition-all bg-white flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-800 text-sm">{tpl.name}</h4>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-orange-50 text-orange-700 border border-orange-200">
                        {tpl.priority}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{tpl.description}</p>

                    <div className="mt-3 space-y-1 text-[11px] text-slate-600">
                      <div>
                        <span className="font-semibold text-amber-700">WHEN:</span> {tpl.trigger.type.replace(/_/g, ' ')}
                      </div>
                      <div>
                        <span className="font-semibold text-emerald-700">THEN:</span>{' '}
                        {tpl.actions.map((a) => a.type.replace(/_/g, ' ')).join(', ')}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-orange-50 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Cooldown: {tpl.cooldown / 60}m</span>
                    <button
                      onClick={() => handleApplyTemplate(tpl)}
                      className="px-3 py-1.5 text-xs font-bold text-orange-600 bg-orange-50 hover:bg-gradient-to-r hover:from-orange-500 hover:to-[#FF6B00] hover:text-white rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                    >
                      Use Template <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* No-Code Builder Modal */}
      <AutomationBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => {
          setIsBuilderOpen(false);
          setEditingAutomation(null);
        }}
        onSave={handleSaveAutomation}
        initialAutomation={editingAutomation}
        websites={websites}
      />

      {/* Execution Logs Drawer */}
      <AutomationLogsDrawer
        isOpen={isLogsOpen}
        onClose={() => setIsLogsOpen(false)}
        logs={logs}
        loading={loading}
        onRefresh={fetchLogs}
      />
    </div>
  );
};
