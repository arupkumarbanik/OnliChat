import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  TrendingUp,
  MessageSquare,
  Users,
  CheckCircle2,
  Zap,
  HelpCircle,
  UserCheck,
  Download,
  RefreshCw,
  Globe,
  TrendingDown,
  Minus,
  Sparkles,
  Target,
  Mail,
  Clock,
  Layers,
  FileSpreadsheet,
  FileCode,
  ShieldCheck,
} from 'lucide-react';
import {
  Website,
  BIDashboardData,
  AnalyticsTimeRange,
} from '../../types';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';

export type AnalyticsSectionTab =
  | 'overview'
  | 'conversations'
  | 'visitors'
  | 'leads_crm'
  | 'agents'
  | 'ai'
  | 'knowledge'
  | 'automation'
  | 'email'
  | 'websites';

// ─── SVG Sparkline ────────────────────────────────────────────────────────────
const Sparkline: React.FC<{ data: number[]; color?: string; width?: number; height?: number; filled?: boolean }> = ({
  data,
  color = '#ea580c',
  width = 120,
  height = 36,
  filled = true,
}) => {
  if (!data || data.length < 2) return <div style={{ width, height }} />;
  const max = Math.max(...data, 1);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x},${y}`;
  });
  const pathD = `M ${pts.join(' L ')}`;
  const areaD = `M 0,${height} L ${pts.join(' L ')} L ${width},${height} Z`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      {filled && <path d={areaD} fill={color} fillOpacity={0.12} />}
      <path d={pathD} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// ─── Neutral Metric Card ───────────────────────────────────────────────────────
const MetricCard: React.FC<{
  label: string;
  displayValue: string | number;
  previousValue?: string | number;
  change?: number;
  trend?: 'up' | 'down' | 'flat' | 'Increased' | 'Decreased' | 'No significant change';
  description?: string;
  sparkData?: number[];
  accentColor?: string;
  id?: string;
}> = ({ label, displayValue, previousValue, change, trend = 'flat', description, sparkData, accentColor = '#ea580c', id }) => {
  const isUp = trend === 'up' || trend === 'Increased';
  const isDown = trend === 'down' || trend === 'Decreased';
  const TrendIcon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;
  const trendBadgeClass = isUp
    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
    : isDown
    ? 'text-rose-700 bg-rose-50 border-rose-200'
    : 'text-slate-600 bg-slate-100 border-slate-200';

  const trendText = isUp ? 'Increased' : isDown ? 'Decreased' : 'No significant change';

  return (
    <div id={id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">{label}</div>
          <div className="text-2xl font-black text-slate-900 mt-1.5 leading-none">{displayValue}</div>
          {previousValue !== undefined && (
            <div className="text-[11px] text-slate-400 mt-1">
              vs previous: <span className="font-medium text-slate-600">{previousValue}</span>
            </div>
          )}
          {description && <div className="text-[11px] text-slate-400 mt-1 truncate">{description}</div>}
        </div>
        {change !== undefined && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${trendBadgeClass} shrink-0`}
            title={`Trend: ${trendText}`}
          >
            <TrendIcon className="w-3 h-3" />
            {change > 0 ? `+${change}%` : `${change}%`}
          </span>
        )}
      </div>
      {sparkData && sparkData.length > 1 && (
        <div className="mt-3 opacity-80 hover:opacity-100 transition-opacity">
          <Sparkline data={sparkData} color={accentColor} width={180} height={32} />
        </div>
      )}
    </div>
  );
};

// ─── Engagement Heatmap ───────────────────────────────────────────────────────
const EngagementHeatmap: React.FC<{ points: BIDashboardData['engagementHeatmap'] }> = ({ points }) => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const getPoint = (day: number, hour: number) => points?.find((p) => p.day === day && p.hour === hour);
  const intensityToColor = (v: number) => {
    if (v === 0) return '#f8fafc';
    if (v < 0.2) return '#fed7aa';
    if (v < 0.4) return '#fb923c';
    if (v < 0.6) return '#f97316';
    if (v < 0.8) return '#ea580c';
    return '#c2410c';
  };
  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: 700 }}>
        <div className="flex ml-10 mb-1">
          {hours.filter((_, i) => i % 3 === 0).map((h) => (
            <div key={h} className="text-[10px] text-slate-400 font-medium" style={{ width: `${100 / 8}%` }}>
              {h}:00
            </div>
          ))}
        </div>
        {days.map((day, dayIdx) => (
          <div key={day} className="flex items-center gap-1 mb-0.5">
            <span className="text-[10px] text-slate-500 font-semibold w-9 shrink-0 text-right pr-1">{day}</span>
            <div className="flex flex-1 gap-0.5">
              {hours.map((hour) => {
                const pt = getPoint(dayIdx, hour);
                return (
                  <div
                    key={hour}
                    className="flex-1 h-5 rounded-xs cursor-default transition-transform hover:scale-110"
                    style={{ backgroundColor: intensityToColor(pt?.intensity ?? 0) }}
                    title={`${day} ${hour}:00 — ${pt?.count ?? 0} events`}
                  />
                );
              })}
            </div>
          </div>
        ))}
        <div className="flex items-center gap-2 mt-3 ml-10 text-[10px] text-slate-500">
          <span>Low Volume</span>
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (
            <div key={v} className="w-4 h-3 rounded-xs border border-slate-200" style={{ backgroundColor: intensityToColor(v) }} />
          ))}
          <span>High Volume</span>
        </div>
      </div>
    </div>
  );
};

// ─── Multi-series SVG Trend Chart ─────────────────────────────────────────────
const TrendChart: React.FC<{
  series: Array<{ label: string; color: string; data: number[] }>;
  labels: string[];
  height?: number;
}> = ({ series, labels, height = 180 }) => {
  const allValues = series.flatMap((s) => s.data);
  const max = Math.max(...allValues, 1);
  const width = 640;
  const toY = (v: number) => height - (v / max) * (height - 12) - 6;
  const toX = (i: number, total: number) => (i / Math.max(total - 1, 1)) * width;
  const makePath = (data: number[]) =>
    data.map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i, data.length)},${toY(v)}`).join(' ');
  const labelStep = Math.max(1, Math.floor(labels.length / 7));

  return (
    <div className="overflow-x-auto">
      <div className="flex items-center gap-4 mb-2 text-xs font-medium">
        {series.map((s) => (
          <div key={s.label} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="text-slate-600">{s.label}</span>
          </div>
        ))}
      </div>
      <svg viewBox={`0 0 ${width} ${height + 28}`} className="w-full" style={{ minWidth: 500 }}>
        {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
          <line key={pct} x1={0} y1={toY(max * pct)} x2={width} y2={toY(max * pct)} stroke="#f1f5f9" strokeWidth={1} />
        ))}
        {series.map((s) => (
          <path
            key={s.label}
            d={makePath(s.data)}
            fill="none"
            stroke={s.color}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {labels.filter((_, i) => i % labelStep === 0 || i === labels.length - 1).map((lbl) => {
          const origIdx = labels.indexOf(lbl);
          return (
            <text
              key={lbl}
              x={toX(origIdx, labels.length)}
              y={height + 20}
              textAnchor="middle"
              fontSize={10}
              fill="#64748b"
              fontFamily="sans-serif"
            >
              {lbl.length > 5 ? lbl.slice(5) : lbl}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

// ─── Main Analytics View ──────────────────────────────────────────────────────
export const AnalyticsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AnalyticsSectionTab>('overview');
  const [websites, setWebsites] = useState<Website[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>('7d');
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // High-level BI Dashboard state (unified aggregate)
  const [biData, setBiData] = useState<BIDashboardData | null>(null);

  // Tab-specific deep state
  const [sectionData, setSectionData] = useState<any>(null);
  const [isSectionLoading, setIsSectionLoading] = useState(false);

  // Live presence telemetry
  const [liveActiveCount, setLiveActiveCount] = useState(0);
  const [siteCounts, setSiteCounts] = useState<Record<string, number>>({});

  // Load Websites List
  useEffect(() => {
    api.getWebsites()
      .then((res) => {
        if (res?.websites) setWebsites(res.websites);
      })
      .catch((e) => console.error('[Analytics] Failed to fetch websites:', e));
  }, []);

  // Primary Data Loader: Loads Unified BI Dashboard data
  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getBIDashboard({
        siteId: selectedSiteId,
        timeRange,
        startDate: timeRange === 'custom' ? customStart : undefined,
        endDate: timeRange === 'custom' ? customEnd : undefined,
      });
      setBiData(data);
    } catch (e) {
      console.error('[Analytics] Failed to load BI dashboard:', e);
    } finally {
      setIsLoading(false);
    }
  }, [selectedSiteId, timeRange, customStart, customEnd]);

  // Section Data Loader: Loads Tab-Specific Endpoints
  const loadSection = useCallback(async () => {
    setIsSectionLoading(true);
    try {
      let endpoint = activeTab as string;
      if (activeTab === 'leads_crm') endpoint = 'crm';
      if (activeTab === 'automation') endpoint = 'automations';

      const data = await api.getAnalyticsSection(endpoint, {
        siteId: selectedSiteId,
        timeRange,
        startDate: timeRange === 'custom' ? customStart : undefined,
        endDate: timeRange === 'custom' ? customEnd : undefined,
      });
      setSectionData(data);
    } catch (e) {
      console.error(`[Analytics] Failed to load section ${activeTab}:`, e);
    } finally {
      setIsSectionLoading(false);
    }
  }, [activeTab, selectedSiteId, timeRange, customStart, customEnd]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadSection();
  }, [loadSection]);

  // Real-time socket events for presence and test-data clearance
  useEffect(() => {
    const unsubPresence = socketService.on('presence:sync', (presData: any) => {
      if (typeof presData.activeCount === 'number') setLiveActiveCount(presData.activeCount);
      if (presData.siteCounts) setSiteCounts(presData.siteCounts);
    });

    const unsubCleared = socketService.on('test:data_cleared', () => {
      loadDashboard();
      loadSection();
      setLiveActiveCount(0);
    });

    const handleCustomCleared = () => {
      loadDashboard();
      loadSection();
      setLiveActiveCount(0);
    };
    window.addEventListener('test:data_cleared', handleCustomCleared);

    return () => {
      unsubPresence();
      unsubCleared();
      window.removeEventListener('test:data_cleared', handleCustomCleared);
    };
  }, [loadDashboard, loadSection]);

  // Export handlers
  const handleExport = (format: 'csv' | 'json') => {
    setShowExportMenu(false);
    const sec = activeTab === 'leads_crm' ? 'crm' : activeTab;
    const url = api.getExportBiUrl(format, sec, {
      siteId: selectedSiteId,
      timeRange,
      startDate: timeRange === 'custom' ? customStart : undefined,
      endDate: timeRange === 'custom' ? customEnd : undefined,
    });
    window.open(url, '_blank');
  };

  const handleRefresh = () => {
    loadDashboard();
    loadSection();
  };

  const currentActiveCount = selectedSiteId === 'all' ? liveActiveCount : (siteCounts[selectedSiteId] ?? 0);

  // Tab definitions
  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: BarChart3 },
    { id: 'conversations' as const, label: 'Conversations', icon: MessageSquare },
    { id: 'visitors' as const, label: 'Visitors', icon: Users },
    { id: 'leads_crm' as const, label: 'Leads & CRM', icon: Target },
    { id: 'agents' as const, label: 'Agents', icon: UserCheck },
    { id: 'ai' as const, label: 'AI', icon: Sparkles },
    { id: 'knowledge' as const, label: 'Knowledge', icon: HelpCircle },
    { id: 'automation' as const, label: 'Automation', icon: Zap },
    { id: 'email' as const, label: 'Email', icon: Mail },
    { id: 'websites' as const, label: 'Websites', icon: Globe },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* ── Top Bar / Header ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Business Intelligence & Analytics</h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {currentActiveCount} Live Visitors
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-50 text-orange-700 border border-orange-200">
              <ShieldCheck className="w-3.5 h-3.5 text-orange-600" />
              Zero AI: Deterministic Metrics
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time analytics, CRM pipeline, visitor intelligence, conversational telemetry, and factual platform performance.
          </p>
        </div>

        {/* ── Global Controls (Website, Date Range, Export, Refresh) ── */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Website Filter */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <select
              id="analytics-site-filter"
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-xs font-semibold text-slate-800"
            >
              <option value="all">All Websites</option>
              {websites.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.domain})
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Selector */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <select
              id="analytics-date-range"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as AnalyticsTimeRange)}
              className="bg-transparent border-none focus:outline-none text-xs font-semibold text-slate-800"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="7d">Last 7 Days</option>
              <option value="14d">Last 14 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>

          {/* Custom Date Pickers */}
          {timeRange === 'custom' && (
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-2 py-1 rounded-xl shadow-2xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="text-xs text-slate-700 border border-slate-200 rounded-md px-1.5 py-0.5"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="text-xs text-slate-700 border border-slate-200 rounded-md px-1.5 py-0.5"
              />
            </div>
          )}

          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold shadow-2xs transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-orange-600" />
              <span>Export</span>
            </button>
            {showExportMenu && (
              <div className="absolute right-0 mt-1 w-40 bg-white border border-slate-200 rounded-xl shadow-lg z-20 py-1">
                <button
                  onClick={() => handleExport('csv')}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-orange-600" />
                  <span>Export as CSV</span>
                </button>
                <button
                  onClick={() => handleExport('json')}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700"
                >
                  <FileCode className="w-3.5 h-3.5 text-orange-600" />
                  <span>Export as JSON</span>
                </button>
              </div>
            )}
          </div>

          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold shadow-2xs transition-colors"
            title="Refresh Analytics Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading || isSectionLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ── Segmented Navigation Tabs ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-orange-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 1: OVERVIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'overview' && biData && (
        <div className="space-y-6">
          {/* Primary 11 Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {biData.overview?.map((m) => (
              <MetricCard
                key={m.id}
                id={`overview-metric-${m.id}`}
                label={m.label}
                displayValue={m.displayValue}
                previousValue={m.previousPeriodValue}
                change={m.changePct}
                trend={m.trend}
                description={m.description}
                sparkData={m.sparkline}
              />
            ))}
          </div>

          {/* Time-Series Trend Charts */}
          {biData.trends && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900">Traffic & Conversion Trends</h3>
                  <span className="text-[11px] text-slate-400 font-medium">Deterministic time-series</span>
                </div>
                <TrendChart
                  series={[
                    { label: 'Visitors', color: '#ea580c', data: biData.trends.visitors.map((p) => p.value) },
                    { label: 'Conversations', color: '#3b82f6', data: biData.trends.conversations.map((p) => p.value) },
                    { label: 'Leads', color: '#10b981', data: biData.trends.leads.map((p) => p.value) },
                  ]}
                  labels={biData.trends.visitors.map((p) => p.date)}
                />
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900">Conversion Funnel Summary</h3>
                  <span className="text-[11px] text-slate-400 font-medium">Stage progression</span>
                </div>
                <div className="space-y-3 pt-2">
                  {biData.funnel?.map((step, idx) => (
                    <div key={step.label} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{idx + 1}. {step.label}</span>
                        <span>{step.count.toLocaleString()} ({step.pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="bg-orange-600 h-2.5 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(step.pct, 2)}%` }}
                        />
                      </div>
                      {step.dropoffPct > 0 && (
                        <div className="text-[10px] text-slate-400 text-right">
                          Drop-off: {step.dropoffPct}% from previous step
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Engagement Heatmap */}
          {biData.engagementHeatmap && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Peak Activity Heatmap (24 Hours × 7 Days)</h3>
                  <p className="text-xs text-slate-500">Hourly engagement patterns across the active date range.</p>
                </div>
              </div>
              <EngagementHeatmap points={biData.engagementHeatmap} />
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 2: CONVERSATIONS */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'conversations' && (
        <div className="space-y-6">
          {sectionData ? (
            <>
              {/* Conversation Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                <MetricCard label="Total Conversations" displayValue={sectionData.totalConversations} />
                <MetricCard label="New Conversations" displayValue={sectionData.newConversations} />
                <MetricCard label="Active" displayValue={sectionData.activeConversations} />
                <MetricCard label="Resolved" displayValue={sectionData.resolvedConversations} />
                <MetricCard label="Closed" displayValue={sectionData.closedConversations} />
                <MetricCard label="Unresolved" displayValue={sectionData.unresolvedConversations} />
                <MetricCard label="Reopened" displayValue={sectionData.reopenedConversations} />
                <MetricCard label="Human Handoff Rate" displayValue={`${sectionData.humanHandoffRate}%`} />
                <MetricCard label="AI-Assisted Convos" displayValue={sectionData.aiAssistedConversations} />
                <MetricCard label="Avg First Response" displayValue={`${sectionData.avgFirstResponseTimeSeconds}s`} />
                <MetricCard label="Avg Resolution Time" displayValue={`${Math.round(sectionData.avgResolutionTimeSeconds / 60)}m`} />
                <MetricCard label="Avg Duration" displayValue={`${Math.round(sectionData.avgConversationDurationSeconds / 60)}m`} />
              </div>

              {/* Status Breakdown & Source Distribution */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Status Distribution</h3>
                  <div className="space-y-2">
                    {Object.entries(sectionData.statusDistribution || {}).map(([st, cnt]: [string, any]) => (
                      <div key={st} className="flex justify-between items-center py-1.5 border-b border-slate-100 text-xs">
                        <span className="font-medium text-slate-700 uppercase">{st}</span>
                        <span className="font-bold text-slate-900">{cnt}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Volume by Website</h3>
                  <div className="space-y-2">
                    {sectionData.volumeByWebsite?.map((item: any) => (
                      <div key={item.websiteId} className="flex justify-between items-center py-1.5 border-b border-slate-100 text-xs">
                        <span className="font-medium text-slate-700">{item.websiteName}</span>
                        <span className="font-bold text-slate-900">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-400">
              Loading conversation telemetry...
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 3: VISITORS */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'visitors' && (
        <div className="space-y-6">
          {sectionData ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                <MetricCard label="Total Visitors" displayValue={sectionData.totalVisitors} />
                <MetricCard label="Unique Visitors" displayValue={sectionData.uniqueVisitors} />
                <MetricCard label="New Visitors" displayValue={sectionData.newVisitors} />
                <MetricCard label="Returning Visitors" displayValue={sectionData.returningVisitors} />
                <MetricCard label="Started Convo" displayValue={sectionData.visitorsStartingConversations} />
                <MetricCard label="Became Leads" displayValue={sectionData.visitorsBecomingLeads} />
                <MetricCard label="Became Customers" displayValue={sectionData.visitorsBecomingCustomers} />
                <MetricCard label="Avg Session Duration" displayValue={`${Math.round(sectionData.avgSessionDurationSeconds)}s`} />
                <MetricCard label="Pages / Session" displayValue={sectionData.pagesPerSession} />
                <MetricCard label="Visitor → Convo %" displayValue={`${sectionData.conversionRates?.visitorToConversation}%`} />
                <MetricCard label="Visitor → Lead %" displayValue={`${sectionData.conversionRates?.visitorToLead}%`} />
                <MetricCard label="Visitor → Customer %" displayValue={`${sectionData.conversionRates?.visitorToCustomer}%`} />
              </div>

              {/* Pages & Technology Distribution */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Top Viewed Pages</h3>
                  <div className="space-y-2">
                    {sectionData.topPages?.slice(0, 5).map((p: any) => (
                      <div key={p.url} className="flex justify-between items-center py-1 border-b border-slate-100 text-xs">
                        <span className="font-medium text-slate-700 truncate max-w-[180px]">{p.url}</span>
                        <span className="font-bold text-slate-900">{p.views}</span>
                      </div>
                    ))}
                    {(!sectionData.topPages || sectionData.topPages.length === 0) && (
                      <div className="text-xs text-slate-400">No page views recorded</div>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Device Distribution</h3>
                  <div className="space-y-2">
                    {Object.entries(sectionData.deviceDistribution || {}).map(([dev, cnt]: [string, any]) => (
                      <div key={dev} className="flex justify-between items-center py-1 border-b border-slate-100 text-xs">
                        <span className="font-medium text-slate-700 capitalize">{dev}</span>
                        <span className="font-bold text-slate-900">{cnt}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Coarse Geolocation</h3>
                  <div className="space-y-2">
                    {sectionData.countryDistribution?.map((c: any) => (
                      <div key={c.country} className="flex justify-between items-center py-1 border-b border-slate-100 text-xs">
                        <span className="font-medium text-slate-700">{c.country || 'Location unavailable'}</span>
                        <span className="font-bold text-slate-900">{c.count}</span>
                      </div>
                    ))}
                    {(!sectionData.countryDistribution || sectionData.countryDistribution.length === 0) && (
                      <div className="text-xs text-slate-400">Location unavailable</div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-400">
              Loading visitor analytics...
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 4: LEADS & CRM */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'leads_crm' && (
        <div className="space-y-6">
          {sectionData ? (
            <>
              {/* Lifecycle Stage Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CUSTOMER', 'LOST'].map((stage) => {
                  const item = sectionData.pipeline?.find((p: any) => p.stage === stage) || { count: 0, conversionRate: 0 };
                  return (
                    <div key={stage} className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-2xs text-center">
                      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{stage}</div>
                      <div className="text-xl font-black text-slate-900 mt-1">{item.count}</div>
                      <div className="text-[10px] text-orange-600 font-medium mt-0.5">{item.conversionRate}% rate</div>
                    </div>
                  );
                })}
              </div>

              {/* Conversion Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <MetricCard label="Lead → Qualified %" displayValue={`${sectionData.conversionRates?.leadToQualified}%`} />
                <MetricCard label="Lead → Customer %" displayValue={`${sectionData.conversionRates?.leadToCustomer}%`} />
                <MetricCard label="Lead → Lost %" displayValue={`${sectionData.conversionRates?.leadToLost}%`} />
              </div>

              {/* Pipeline Funnel Breakdown */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <h3 className="text-sm font-bold text-slate-900 mb-4">Complete Pipeline Funnel</h3>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  {(biData?.funnel || []).map((step, idx) => (
                    <div key={step.label} className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                      <div className="text-xs font-bold text-slate-500">Step {idx + 1}</div>
                      <div className="text-sm font-extrabold text-slate-900 mt-1">{step.label}</div>
                      <div className="text-2xl font-black text-orange-600 mt-2">{step.count.toLocaleString()}</div>
                      <div className="text-xs font-semibold text-slate-600 mt-1">{step.pct}% of total</div>
                      {step.dropoffPct > 0 && (
                        <div className="text-[11px] text-rose-600 font-medium mt-1">
                          -{step.dropoffPct}% drop-off
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Lead Sources Distribution */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <h3 className="text-sm font-bold text-slate-900 mb-3">Lead Sources Breakdown</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2">Source</th>
                        <th className="py-2">Total Leads</th>
                        <th className="py-2">Qualified Leads</th>
                        <th className="py-2">Customers</th>
                        <th className="py-2">Conversion %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(biData?.leadSources || []).map((src) => (
                        <tr key={src.source} className="hover:bg-slate-50">
                          <td className="py-2.5 font-bold text-slate-800 capitalize">{src.source}</td>
                          <td className="py-2.5 font-semibold text-slate-900">{src.count}</td>
                          <td className="py-2.5 text-slate-700">{src.qualifiedCount}</td>
                          <td className="py-2.5 text-slate-700">{src.convertedCount}</td>
                          <td className="py-2.5 font-bold text-orange-600">{src.conversionRate}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-400">
              Loading CRM analytics...
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 5: AGENTS */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'agents' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Agent Performance & Workload Telemetry</h3>
                <p className="text-xs text-slate-500">Objective, unranked factual activity per assigned agent.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5">Agent</th>
                    <th className="py-2.5">Assigned</th>
                    <th className="py-2.5">Active</th>
                    <th className="py-2.5">Resolved</th>
                    <th className="py-2.5">Closed</th>
                    <th className="py-2.5">Avg Response</th>
                    <th className="py-2.5">Avg Resolution</th>
                    <th className="py-2.5">CSAT</th>
                    <th className="py-2.5">Leads</th>
                    <th className="py-2.5">Qualified</th>
                    <th className="py-2.5">Customers</th>
                    <th className="py-2.5">Follow-ups</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sectionData?.agents?.map((ag: any) => (
                    <tr key={ag.agentId} className="hover:bg-slate-50">
                      <td className="py-3">
                        <div className="font-bold text-slate-800">{ag.agentName}</div>
                        <div className="text-[10px] text-slate-400">{ag.email}</div>
                      </td>
                      <td className="py-3 font-semibold text-slate-900">{ag.assignedConversations}</td>
                      <td className="py-3 text-slate-700">{ag.activeConversations}</td>
                      <td className="py-3 text-emerald-600 font-semibold">{ag.resolvedConversations}</td>
                      <td className="py-3 text-slate-500">{ag.closedConversations}</td>
                      <td className="py-3 text-slate-700">{ag.avgFirstResponseTimeSeconds}s</td>
                      <td className="py-3 text-slate-700">{Math.round(ag.avgResolutionTimeSeconds / 60)}m</td>
                      <td className="py-3">
                        {ag.csatAverage !== null && ag.csatAverage !== undefined ? (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/70 text-xs">
                            ★ {ag.csatAverage}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">—</span>
                        )}
                      </td>
                      <td className="py-3 text-slate-900 font-medium">{ag.leadsHandled}</td>
                      <td className="py-3 text-slate-700">{ag.qualifiedLeads}</td>
                      <td className="py-3 text-orange-600 font-bold">{ag.customers}</td>
                      <td className="py-3 text-xs text-slate-600">
                        {ag.completedFollowUps} done / {ag.pendingFollowUps} pending
                      </td>
                    </tr>
                  ))}
                  {(!sectionData?.agents || sectionData.agents.length === 0) && (
                    <tr>
                      <td colSpan={12} className="py-8 text-center text-slate-400">
                        No agent activity recorded for this period
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 6: AI */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'ai' && (
        <div className="space-y-6">
          {sectionData ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <MetricCard label="Total AI Requests" displayValue={sectionData.totalRequests} />
                <MetricCard label="Successful Requests" displayValue={sectionData.successfulRequests} />
                <MetricCard label="Failed Requests" displayValue={sectionData.failedRequests} />
                <MetricCard label="Quota Used" displayValue={sectionData.quotaUsage?.messagesUsed ?? 0} />
              </div>

              {/* Feature Breakdown & Killswitch Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">AI Usage by Feature</h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600">Customer Response AI</span>
                      <span className="font-bold text-slate-900">{sectionData.usageByFeature?.customerResponseAi ?? 0}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600">Agent Assistance</span>
                      <span className="font-bold text-slate-900">{sectionData.usageByFeature?.agentAssistance ?? 0}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600">Conversation Intelligence</span>
                      <span className="font-bold text-slate-900">{sectionData.usageByFeature?.conversationIntelligence ?? 0}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100">
                      <span className="text-slate-600">CRM AI Automation</span>
                      <span className="font-bold text-slate-900">{sectionData.usageByFeature?.crmAi ?? 0}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Governance & Fail-safes</h3>
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="font-medium text-slate-700">Killswitch Status</span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded-full ${
                          sectionData.killswitchActive
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {sectionData.killswitchActive ? 'ACTIVE (AI HALTED)' : 'NORMAL (DISENGAGED)'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="font-medium text-slate-700">Fallback Activations</span>
                      <span className="font-bold text-slate-900">{sectionData.fallbackActivations ?? 0}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Zero AI Architecture: All analytics calculations are pure database operations. 0 OpenRouter calls made during reporting.
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-400">
              Loading AI governance telemetry...
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 7: KNOWLEDGE */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'knowledge' && (
        <div className="space-y-6">
          {sectionData ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <MetricCard label="Knowledge Sources" displayValue={sectionData.totalKnowledgeSources} />
                <MetricCard label="Documents" displayValue={sectionData.documents} />
                <MetricCard label="FAQs" displayValue={sectionData.faqs} />
                <MetricCard label="Knowledge Gaps" displayValue={sectionData.totalKnowledgeGaps} />
              </div>

              {/* Knowledge Gaps Table */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <h3 className="text-sm font-bold text-slate-900 mb-3">Unanswered Questions & Knowledge Gaps</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2">Question / Topic</th>
                        <th className="py-2">Frequency</th>
                        <th className="py-2">Conversations</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sectionData.gaps?.map((gap: any) => (
                        <tr key={gap.id || gap.question} className="hover:bg-slate-50">
                          <td className="py-2.5 font-medium text-slate-800">{gap.question}</td>
                          <td className="py-2.5 font-bold text-slate-900">{gap.frequency}</td>
                          <td className="py-2.5 text-slate-600">{gap.conversationCount}</td>
                          <td className="py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                gap.status === 'resolved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : gap.status === 'reviewed'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {gap.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {(!sectionData.gaps || sectionData.gaps.length === 0) && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-slate-400">
                            No knowledge gaps recorded
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-400">
              Loading knowledge analytics...
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 8: AUTOMATION */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'automation' && (
        <div className="space-y-6">
          {sectionData ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <MetricCard label="Executions" displayValue={sectionData.totalExecutions} />
                <MetricCard label="Successful" displayValue={sectionData.successfulExecutions} />
                <MetricCard label="Failed" displayValue={sectionData.failedExecutions} />
                <MetricCard label="Leads Created" displayValue={sectionData.leadsCreatedByAutomation} />
              </div>

              {/* Automation Performance Table */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <h3 className="text-sm font-bold text-slate-900 mb-3">Automation Workflows</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2">Workflow Name</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">Executions</th>
                        <th className="py-2">Success Rate</th>
                        <th className="py-2">Conversions Triggered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sectionData.automations?.map((wf: any) => (
                        <tr key={wf.id} className="hover:bg-slate-50">
                          <td className="py-2.5 font-bold text-slate-800">{wf.name}</td>
                          <td className="py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                wf.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {wf.isActive ? 'Active' : 'Disabled'}
                            </span>
                          </td>
                          <td className="py-2.5 font-semibold text-slate-900">{wf.executions}</td>
                          <td className="py-2.5 font-bold text-slate-700">{wf.successRate}%</td>
                          <td className="py-2.5 font-bold text-orange-600">{wf.conversionsTriggered}</td>
                        </tr>
                      ))}
                      {(!sectionData.automations || sectionData.automations.length === 0) && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400">
                            No automations configured
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-400">
              Loading automation analytics...
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 9: EMAIL */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'email' && (
        <div className="space-y-6">
          {sectionData ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <MetricCard label="Queued" displayValue={sectionData.queued} />
                <MetricCard label="Sent" displayValue={sectionData.sent} />
                <MetricCard label="Failed" displayValue={sectionData.failed} />
                <MetricCard label="Delivery Failures" displayValue={sectionData.deliveryFailures} />
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
                <h3 className="text-sm font-bold text-slate-900 mb-3">Email Category Distribution</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 font-semibold">Transcript Requests Sent</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">{sectionData.transcriptEmails}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 font-semibold">Notification Emails</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">{sectionData.notificationEmails}</div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-400 mt-3">
                  Email logs are retrieved strictly from real recorded delivery records. No open or click rates are displayed unless recorded.
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-400">
              Loading email analytics...
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TAB 10: WEBSITES */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'websites' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Website Performance Attribution</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5">Website</th>
                    <th className="py-2.5">Domain</th>
                    <th className="py-2.5">Visitors</th>
                    <th className="py-2.5">Conversations</th>
                    <th className="py-2.5">Leads</th>
                    <th className="py-2.5">Customers</th>
                    <th className="py-2.5">Conversion %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sectionData?.websites?.map((w: any) => (
                    <tr key={w.websiteId} className="hover:bg-slate-50">
                      <td className="py-3 font-bold text-slate-800">{w.websiteName}</td>
                      <td className="py-3 text-slate-500">{w.domain}</td>
                      <td className="py-3 font-semibold text-slate-900">{w.visitors}</td>
                      <td className="py-3 text-slate-700">{w.conversations}</td>
                      <td className="py-3 text-slate-700">{w.leads}</td>
                      <td className="py-3 text-slate-700">{w.customers}</td>
                      <td className="py-3 font-bold text-orange-600">{w.conversionRate}%</td>
                    </tr>
                  ))}
                  {(!sectionData?.websites || sectionData.websites.length === 0) && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-400">
                        No websites found for this workspace
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
