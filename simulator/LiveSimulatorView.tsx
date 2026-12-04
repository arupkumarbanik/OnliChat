import React, { useState, useEffect } from 'react';
import {
  PlayCircle,
  ExternalLink,
  RefreshCw,
  Globe,
  Monitor,
  MessageSquare,
  Sparkles,
  Bot,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { Website } from '../../types';
import { api } from '../../services/api';

interface LiveSimulatorViewProps {
  onNavigateToConversations: () => void;
}

export const LiveSimulatorView: React.FC<LiveSimulatorViewProps> = ({ onNavigateToConversations }) => {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('site_main_01');
  const [currentRoute, setCurrentRoute] = useState<string>('/products/headphones');
  const [iframeKey, setIframeKey] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .getWebsites()
      .then((res) => {
        const list = res?.websites || [];
        setWebsites(list);
        if (list.length > 0) {
          setSelectedSiteId(list[0].id);
        }
      })
      .catch(() => {
        setSelectedSiteId('site_main_01');
      });
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    setIframeKey((prev) => prev + 1);
    setTimeout(() => setLoading(false), 500);
  };

  const getSimulatorUrl = () => {
    const site = selectedSiteId || 'site_main_01';
    return `/test-widget.html?siteId=${encodeURIComponent(site)}&page=${encodeURIComponent(currentRoute)}&open=1&isTestData=1`;
  };

  const handleOpenInTab = () => {
    const url = getSimulatorUrl();
    try {
      window.open(url, '_blank');
    } catch {
      // Ignored if blocked
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#FAF9F6] text-slate-800 overflow-hidden">
      {/* Top Browser Simulation Bar */}
      <div className="bg-white p-3 px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 flex-shrink-0 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
          </div>
          <div className="flex items-center gap-2">
            <PlayCircle className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-bold tracking-tight text-slate-900">Customer Storefront &amp; Live Widget Simulator</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Live &amp; Connected
          </span>
        </div>

        {/* Browser URL controls */}
        <div className="flex-1 min-w-[280px] max-w-xl flex items-center bg-slate-50 rounded-xl px-3 py-1.5 text-xs text-slate-700 border border-slate-200 gap-2">
          <Globe className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
          <select
            id="tab-simulator-select-site"
            value={selectedSiteId}
            onChange={(e) => {
              setSelectedSiteId(e.target.value);
              handleRefresh();
            }}
            className="bg-transparent font-semibold text-slate-800 border-none focus:outline-none cursor-pointer text-xs"
          >
            {websites.length > 0 ? (
              websites.map((w) => (
                <option key={w.id} value={w.id} className="bg-white text-slate-800">
                  {w.domain} ({w.name})
                </option>
              ))
            ) : (
              <option value="" className="bg-white text-slate-800">
                No websites configured
              </option>
            )}
          </select>
          <span className="text-slate-400">/</span>
          <input
            type="text"
            value={currentRoute}
            onChange={(e) => setCurrentRoute(e.target.value)}
            placeholder="e.g. /pricing or /cart"
            className="bg-transparent text-xs text-slate-800 focus:outline-none flex-1 font-mono"
          />
          <button
            onClick={handleRefresh}
            title="Reload Storefront"
            className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* View mode & Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
            <button
              onClick={() => setViewMode('desktop')}
              title="Desktop View"
              className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'desktop' ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Desktop</span>
            </button>
            <button
              onClick={() => setViewMode('mobile')}
              title="Mobile Device View"
              className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'mobile' ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="text-xs">📱</span>
              <span className="hidden md:inline">Mobile (400px)</span>
            </button>
          </div>

          <button
            onClick={onNavigateToConversations}
            className="px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Go to Agent Inbox</span>
          </button>

          <button
            onClick={handleOpenInTab}
            title="Open in new window"
            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium flex items-center gap-1 transition-colors border border-slate-200 shadow-2xs cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Simulator Frame */}
      <div className="flex-1 bg-slate-100/70 flex items-center justify-center p-0 md:p-4 overflow-hidden relative">
        <div
          className={`h-full transition-all duration-300 bg-white ${
            viewMode === 'mobile'
              ? 'w-[420px] max-w-full rounded-2xl border-4 border-slate-300 shadow-2xl overflow-hidden my-auto'
              : 'w-full rounded-none md:rounded-xl shadow-xl overflow-hidden border border-slate-200'
          }`}
        >
          <iframe
            key={iframeKey}
            src={getSimulatorUrl()}
            className="w-full h-full border-none"
            title="Customer Website Storefront Simulator"
          />
        </div>
      </div>
    </div>
  );
};
