import React, { useState, useEffect } from 'react';
import {
  Globe,
  Plus,
  Play,
  StopCircle,
  RefreshCw,
  Trash2,
  Eye,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  Hash,
  Bot,
  AlertTriangle,
  X,
} from 'lucide-react';
import { KnowledgeBaseArticle, CrawlJob, Website } from '../../types';
import { api } from '../../services/api';

interface WebsiteSourcesTabProps {
  siteId: string;
  onPreviewArticle: (article: KnowledgeBaseArticle) => void;
}

export const WebsiteSourcesTab: React.FC<WebsiteSourcesTabProps> = ({
  siteId,
  onPreviewArticle,
}) => {
  const [pages, setPages] = useState<KnowledgeBaseArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeJob, setActiveJob] = useState<CrawlJob | null>(null);
  const [recentJobs, setRecentJobs] = useState<CrawlJob[]>([]);
  const [reindexingId, setReindexingId] = useState<string | null>(null);

  // New Crawl Form state
  const [isCrawlModalOpen, setIsCrawlModalOpen] = useState(false);
  const [crawlUrl, setCrawlUrl] = useState('');
  const [maxPages, setMaxPages] = useState<number>(10);
  const [startingCrawl, setStartingCrawl] = useState(false);
  const [crawlError, setCrawlError] = useState<string | null>(null);

  const fetchPages = async () => {
    try {
      setLoading(true);
      const res = await api.searchKnowledgeBase({
        siteId,
        q: search,
        type: 'website',
        page: 1,
        limit: 100,
      });
      setPages(res.items);
    } catch (err) {
      console.error('Failed to load website sources:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCrawlerStatus = async () => {
    try {
      const res = await api.getCrawlStatus(siteId);
      setActiveJob(res.activeJob);
      setRecentJobs(res.recentJobs || []);
    } catch (err) {
      console.error('Failed to get crawler status:', err);
    }
  };

  useEffect(() => {
    fetchPages();
    fetchCrawlerStatus();
  }, [siteId, search]);

  // Poll only while active crawl job is running
  useEffect(() => {
    if (!activeJob || activeJob.status !== 'crawling') return;
    const interval = setInterval(() => {
      fetchCrawlerStatus();
      fetchPages();
    }, 3000);
    return () => clearInterval(interval);
  }, [activeJob?.status]);

  const handleStartCrawl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!crawlUrl.trim()) return;

    try {
      setStartingCrawl(true);
      setCrawlError(null);
      await api.startCrawl(siteId, crawlUrl.trim(), maxPages);
      setIsCrawlModalOpen(false);
      setCrawlUrl('');
      fetchCrawlerStatus();
      fetchPages();
    } catch (err: any) {
      console.error('Failed to start crawl:', err);
      setCrawlError(err.message || 'Failed to start crawler job');
    } finally {
      setStartingCrawl(false);
    }
  };

  const handleCancelCrawl = async (jobId: string) => {
    try {
      await api.cancelCrawl(jobId);
      fetchCrawlerStatus();
    } catch (err) {
      console.error('Failed to cancel crawl:', err);
    }
  };

  const handleDeletePage = async (page: KnowledgeBaseArticle) => {
    if (!confirm(`Are you sure you want to remove crawled source "${page.title}"?`)) return;
    try {
      await api.deleteKnowledgeArticle(page.id);
      fetchPages();
    } catch (err) {
      console.error('Failed to delete crawled page:', err);
    }
  };

  const handleReindex = async (page: KnowledgeBaseArticle) => {
    try {
      setReindexingId(page.id);
      await api.reindexKnowledgeArticle(page.id);
      fetchPages();
    } catch (err) {
      console.error('Failed to reindex page:', err);
    } finally {
      setReindexingId(null);
    }
  };

  const getCrawlStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
      case 'indexed':
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">Indexed</span>;
      case 'crawling':
      case 'processing':
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-bold animate-pulse">Crawling</span>;
      case 'queued':
      case 'pending':
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-bold">Pending</span>;
      case 'failed':
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-bold">Failed</span>;
      default:
        return <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold">Stale</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Active Crawler Status Banner (if running) */}
      {activeJob && activeJob.status === 'crawling' && (
        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 shadow-xs flex items-center justify-between gap-4 animate-pulse">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />
            <div>
              <div className="text-xs font-bold text-blue-900">
                Crawling in progress: {activeJob.rootUrl}
              </div>
              <div className="text-[11px] text-blue-700 mt-0.5 font-medium">
                Discovered: {activeJob.pagesDiscovered} | Processed: {activeJob.pagesProcessed} | Updated: {activeJob.pagesUpdated}
              </div>
            </div>
          </div>
          <button
            onClick={() => handleCancelCrawl(activeJob.id)}
            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <StopCircle className="w-3.5 h-3.5" />
            Stop Crawl
          </button>
        </div>
      )}

      {/* Top Search & Start Crawl Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search crawled web pages by URL or title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={() => {
              fetchPages();
              fetchCrawlerStatus();
            }}
            className="p-2 text-slate-500 hover:text-slate-800 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsCrawlModalOpen(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-orange-glow transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Crawl Website
          </button>
        </div>
      </div>

      {/* Crawled Pages Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-orange-600" />
            <span className="text-base font-bold text-slate-900">Indexed Web Pages</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
              {pages.length} pages
            </span>
          </div>
          <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Tier 4 Automated Crawler
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/50 text-slate-500 uppercase tracking-wider text-xs font-semibold">
              <tr>
                <th className="py-3 px-5">Page Title & URL</th>
                <th className="py-3 px-3">Crawl Status</th>
                <th className="py-3 px-3">Content Hash</th>
                <th className="py-3 px-3">Chunks</th>
                <th className="py-3 px-3">AI Active</th>
                <th className="py-3 px-4">Last Indexed</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 text-sm">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-orange-500" />
                    Loading web sources...
                  </td>
                </tr>
              ) : pages.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 text-sm">
                    <Globe className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                    No website pages crawled yet. Click "Crawl Website" to index your pages.
                  </td>
                </tr>
              ) : (
                pages.map((p) => (
                  <tr key={p.id} className="hover:bg-orange-50/30 transition-colors">
                    <td className="py-3.5 px-5">
                      <div
                        onClick={() => onPreviewArticle(p)}
                        className="text-sm font-bold text-slate-900 hover:text-orange-600 cursor-pointer truncate max-w-sm transition-colors"
                      >
                        {p.title}
                      </div>
                      {p.sourceUrl && (
                        <a
                          href={p.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-slate-500 hover:text-orange-600 flex items-center gap-1 mt-0.5 truncate max-w-sm"
                        >
                          {p.sourceUrl}
                          <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                        </a>
                      )}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {getCrawlStatusBadge(p.status)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="font-mono text-xs text-slate-600 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                        {p.contentHash ? p.contentHash.substring(0, 8) : '–'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {p.chunks && p.chunks.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                          <Layers className="w-3 h-3 text-slate-500" />
                          {p.chunks.length}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">–</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {p.enabled ? (
                        <span className="text-emerald-600 text-xs font-semibold">Active</span>
                      ) : (
                        <span className="text-slate-400 text-xs">Disabled</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-500">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onPreviewArticle(p)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Preview Extracted Content"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleReindex(p)}
                          disabled={reindexingId === p.id}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Re-index Page"
                        >
                          <RefreshCw className={`w-4 h-4 ${reindexingId === p.id ? 'animate-spin text-emerald-500' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleDeletePage(p)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Remove Source"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Start Crawl Modal */}
      {isCrawlModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-5 h-5 text-orange-600" />
                Crawl Website for Knowledge
              </h2>
              <button
                onClick={() => setIsCrawlModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStartCrawl} className="p-6 space-y-4 bg-[#FAF9F6]">
              {crawlError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <span>{crawlError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Target Website URL *
                </label>
                <input
                  type="url"
                  placeholder="https://example.com/docs"
                  value={crawlUrl}
                  onChange={(e) => setCrawlUrl(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Crawl is restricted to the same root domain with SSRF protection and robots.txt compliance.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Maximum Pages to Crawl
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={maxPages}
                  onChange={(e) => setMaxPages(parseInt(e.target.value, 10) || 10)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Capped at 50 pages per job to maintain fast response times.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-600 space-y-1 shadow-2xs">
                <div className="font-bold text-slate-800 flex items-center gap-1.5 text-sm">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Protection Guarantees:
                </div>
                <p className="text-xs text-slate-500">
                  Private IPs, localhost, AWS metadata, and internal subnets are blocked. Duplicate unchanged content is automatically skipped via SHA-256 hashing.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCrawlModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={startingCrawl}
                  className="px-4 py-2 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-orange-glow cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {startingCrawl ? 'Starting Crawl...' : 'Start Crawl'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
