import React, { useState, useEffect } from 'react';
import {
  X,
  PlayCircle,
  ExternalLink,
  RefreshCw,
  Globe,
  Monitor,
  Maximize2,
  Sparkles,
} from 'lucide-react';
import { Website } from '../../types';
import { api } from '../../services/api';

interface LiveSimulatorModalProps {
  onClose: () => void;
  onOpenInbox: () => void;
}

export const LiveSimulatorModal: React.FC<LiveSimulatorModalProps> = ({ onClose, onOpenInbox }) => {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('site_main_01');
  const [currentRoute, setCurrentRoute] = useState<string>('/products/headphones');
  const [iframeKey, setIframeKey] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [popupBlockedNotice, setPopupBlockedNotice] = useState(false);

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
        // Fallback default
        setSelectedSiteId('site_main_01');
      });
  }, []);

  const handleRefresh = () => {
    setIframeKey((prev) => prev + 1);
  };

  const getSimulatorUrl = () => {
    const site = selectedSiteId || 'site_main_01';
    return `/test-widget.html?siteId=${encodeURIComponent(site)}&page=${encodeURIComponent(currentRoute)}&open=1&isTestData=1`;
  };

  const handleOpenInTab = (e: React.MouseEvent) => {
    e.preventDefault();
    const url = getSimulatorUrl();
    try {
      const win = window.open(url, '_blank');
      if (!win || win.closed || typeof win.closed === 'undefined') {
        setPopupBlockedNotice(true);
        setTimeout(() => setPopupBlockedNotice(false), 5000);
      }
    } catch {
      setPopupBlockedNotice(true);
      setTimeout(() => setPopupBlockedNotice(false), 5000);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 z-[9999] animate-in fade-in">
      <div className="bg-white rounded-2xl w-full max-w-6xl h-[92vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden text-slate-800">
        {/* Simulator Browser Top Bar */}
        <div className="bg-white p-3 px-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-slate-800 flex-shrink-0 shadow-2xs">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5 mr-2">
              <span className="w-3 h-3 rounded-full bg-rose-500"></span>
              <span className="w-3 h-3 rounded-full bg-amber-500"></span>
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
            </div>
            <span className="text-xs font-bold text-slate-900">Customer Store Simulator</span>
          </div>

          {/* Browser Address Bar */}
          <div className="flex-1 min-w-[280px] max-w-xl flex items-center bg-slate-50 rounded-lg px-3 py-1.5 text-xs text-slate-700 border border-slate-200 gap-2">
            <Globe className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
            <select
              id="simulator-select-site"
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
              title="Reload Simulator"
              className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Actions & Device View */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
              <button
                onClick={() => setViewMode('desktop')}
                title="Desktop View"
                className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'desktop' ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Desktop</span>
              </button>
              <button
                onClick={() => setViewMode('mobile')}
                title="Mobile View"
                className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'mobile' ? 'bg-white text-slate-900 font-semibold shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="text-[11px] font-bold">📱</span>
                <span className="hidden sm:inline">Mobile</span>
              </button>
            </div>

            <button
              onClick={handleOpenInTab}
              title="Open standalone window"
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors border border-slate-200 shadow-2xs cursor-pointer"
            >
              <span>Open in Tab</span>
              <ExternalLink className="w-3 h-3" />
            </button>

            <button
              id="btn-close-simulator"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {popupBlockedNotice && (
          <div className="bg-orange-50 border-b border-orange-200 px-4 py-2 text-xs text-orange-950 flex items-center justify-between animate-in fade-in">
            <span>
              ℹ️ Notice: Browser iframe sandbox blocked popup tab. You can interact with the live widget directly inside this simulator window below!
            </span>
            <button onClick={() => setPopupBlockedNotice(false)} className="text-orange-600 hover:text-orange-900 ml-2 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Simulator Info Header */}
        <div className="bg-slate-50 px-4 py-2 text-xs text-slate-600 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span>Live JavaScript widget loaded with real-time WebSockets &amp; Grounded AI bot!</span>
          </div>
          <button
            onClick={() => {
              onClose();
              onOpenInbox();
            }}
            className="text-xs font-bold text-orange-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Switch to Agent Inbox</span>
            <span>→</span>
          </button>
        </div>

        {/* Embedded Iframe Container */}
        <div className="flex-1 bg-slate-100/70 flex items-center justify-center p-0 md:p-2 overflow-hidden">
          <div
            className={`h-full transition-all duration-200 bg-white ${
              viewMode === 'mobile'
                ? 'w-[400px] max-w-full rounded-2xl border-4 border-slate-300 shadow-2xl overflow-hidden my-auto'
                : 'w-full rounded-none md:rounded-lg overflow-hidden border border-slate-200'
            }`}
          >
            <iframe
              key={iframeKey}
              src={getSimulatorUrl()}
              className="w-full h-full border-none"
              title="Customer Website Simulator"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
