import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  FileText,
  HelpCircle,
  Building2,
  Globe,
  FileUp,
  Search,
  Filter,
  RefreshCw,
  Eye,
  Edit2,
  Trash2,
  Bot,
  Layers,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  Clock,
  Sparkles,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { KnowledgeBaseArticle, KnowledgeBaseOverviewData, KnowledgeSourceType } from '../../types';
import { api } from '../../services/api';

interface KnowledgeOverviewTabProps {
  siteId: string;
  onPreviewArticle: (article: KnowledgeBaseArticle) => void;
  onEditArticle: (article: KnowledgeBaseArticle) => void;
  onNavigateTab: (tab: string) => void;
}

export const KnowledgeOverviewTab: React.FC<KnowledgeOverviewTabProps> = ({
  siteId,
  onPreviewArticle,
  onEditArticle,
  onNavigateTab,
}) => {
  const [overview, setOverview] = useState<KnowledgeBaseOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [articles, setArticles] = useState<KnowledgeBaseArticle[]>([]);
  const [searching, setSearching] = useState(false);
  const [reindexingId, setReindexingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const data = await api.getKnowledgeBaseOverview(siteId);
      setOverview(data);
    } catch (err) {
      console.error('Failed to load knowledge overview:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchKnowledgeList = async () => {
    try {
      setSearching(true);
      const res = await api.searchKnowledgeBase({
        siteId,
        q: searchQuery,
        type: selectedType,
        status: selectedStatus,
        page: currentPage,
        limit: 10,
      });
      setArticles(res.items);
      setTotalPages(res.totalPages);
      setTotalCount(res.total);
    } catch (err) {
      console.error('Failed to search knowledge:', err);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, [siteId]);

  useEffect(() => {
    fetchKnowledgeList();
  }, [siteId, searchQuery, selectedType, selectedStatus, currentPage]);

  const handleToggleAi = async (article: KnowledgeBaseArticle) => {
    try {
      await api.toggleKnowledgeArticle(article.id);
      fetchKnowledgeList();
      fetchOverview();
    } catch (err) {
      console.error('Failed to toggle article AI:', err);
    }
  };

  const handleReindex = async (article: KnowledgeBaseArticle) => {
    try {
      setReindexingId(article.id);
      await api.reindexKnowledgeArticle(article.id);
      fetchKnowledgeList();
      fetchOverview();
    } catch (err) {
      console.error('Failed to reindex article:', err);
    } finally {
      setReindexingId(null);
    }
  };

  const handleDelete = async (article: KnowledgeBaseArticle) => {
    if (!confirm(`Are you sure you want to delete "${article.title}"?`)) return;
    try {
      setDeletingId(article.id);
      await api.deleteKnowledgeArticle(article.id);
      fetchKnowledgeList();
      fetchOverview();
    } catch (err) {
      console.error('Failed to delete article:', err);
    } finally {
      setDeletingId(null);
    }
  };

  const getTypeBadge = (type: KnowledgeSourceType) => {
    switch (type) {
      case 'business_info':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-medium">
            <Building2 className="w-3.5 h-3.5 text-amber-600" />
            Business Info (Tier 1)
          </span>
        );
      case 'faq':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-purple-50 text-purple-800 border border-purple-200 font-medium">
            <HelpCircle className="w-3.5 h-3.5 text-purple-600" />
            FAQ (Tier 2)
          </span>
        );
      case 'document':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 font-medium">
            <FileUp className="w-3.5 h-3.5 text-indigo-600" />
            Document (Tier 3)
          </span>
        );
      case 'website':
      case 'url':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
            <Globe className="w-3.5 h-3.5 text-emerald-600" />
            Website (Tier 4)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-medium">
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            Article (Tier 3)
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">Published</span>;
      case 'draft':
        return <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">Draft</span>;
      case 'indexed':
        return <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">Indexed</span>;
      case 'failed':
        return <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-semibold">Failed</span>;
      default:
        return <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-semibold">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div
          onClick={() => onNavigateTab('articles')}
          className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-300 shadow-xs hover:shadow-sm cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Published</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {overview ? overview.totalPublished : '–'}
          </div>
          <div className="text-[10px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Live for AI
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('articles')}
          className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-300 shadow-xs hover:shadow-sm cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Drafts</div>
          <div className="text-2xl font-extrabold text-slate-700 mt-1">
            {overview ? overview.totalDrafts : '–'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 font-medium">Unpublished</div>
        </div>

        <div
          onClick={() => onNavigateTab('articles')}
          className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-300 shadow-xs hover:shadow-sm cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Articles</div>
          <div className="text-2xl font-extrabold text-blue-600 mt-1">
            {overview ? overview.totalArticles : '–'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 font-medium">Guides & manuals</div>
        </div>

        <div
          onClick={() => onNavigateTab('faqs')}
          className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-300 shadow-xs hover:shadow-sm cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">FAQs</div>
          <div className="text-2xl font-extrabold text-purple-600 mt-1">
            {overview ? overview.totalFaqs : '–'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 font-medium">Q&A entries</div>
        </div>

        <div
          onClick={() => onNavigateTab('websites')}
          className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-300 shadow-xs hover:shadow-sm cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Web Pages</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">
            {overview ? overview.totalWebsitePages : '–'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 font-medium">Crawled URLs</div>
        </div>

        <div
          onClick={() => onNavigateTab('documents')}
          className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-300 shadow-xs hover:shadow-sm cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Documents</div>
          <div className="text-2xl font-bold text-indigo-600 mt-1">
            {overview ? overview.totalDocuments : '–'}
          </div>
          <div className="text-xs text-slate-400 mt-1 font-normal">PDF/DOCX files</div>
        </div>

        <div
          onClick={() => onNavigateTab('categories')}
          className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-300 shadow-xs hover:shadow-sm cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Categories</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">
            {overview ? overview.totalCategories : '–'}
          </div>
          <div className="text-xs text-slate-400 mt-1 font-normal">Taxonomy</div>
        </div>

        <div
          onClick={() => onNavigateTab('gaps')}
          className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-orange-300 shadow-xs hover:shadow-sm cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Gaps</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {overview ? overview.totalKnowledgeGaps : '–'}
          </div>
          <div className="text-xs text-amber-700 mt-1 font-medium">Needs answers</div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search across all knowledge..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="font-medium text-slate-600">Type:</span>
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="custom_doc">Articles</option>
              <option value="faq">FAQs</option>
              <option value="business_info">Business Info</option>
              <option value="document">Documents</option>
              <option value="website">Web Pages</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span className="font-medium text-slate-600">Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="indexed">Indexed</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <button
            onClick={() => {
              fetchKnowledgeList();
              fetchOverview();
            }}
            className="p-2 text-slate-500 hover:text-slate-800 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            title="Refresh Knowledge Table"
          >
            <RefreshCw className={`w-4 h-4 ${searching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Recent / Filtered Knowledge Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-orange-600" />
            <span className="text-base font-bold text-slate-900">Knowledge Inventory</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-medium">
              {totalCount} items
            </span>
          </div>
          {overview?.lastIndexedAt && (
            <div className="text-xs text-slate-500 flex items-center gap-1.5 font-normal">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Last indexed: {new Date(overview.lastIndexedAt).toLocaleTimeString()}</span>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/50 text-slate-500 uppercase tracking-wider text-xs font-semibold">
              <tr>
                <th className="py-3.5 px-5">Name / Title</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-3">AI Active</th>
                <th className="py-3.5 px-3">Chunks</th>
                <th className="py-3.5 px-4">Last Updated</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {searching ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-orange-500" />
                    Loading knowledge entries...
                  </td>
                </tr>
              ) : articles.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <AlertCircle className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                    No knowledge items found matching your filters.
                  </td>
                </tr>
              ) : (
                articles.map((item) => (
                  <tr key={item.id} className="hover:bg-orange-50/30 transition-colors">
                    <td className="py-3 px-5">
                      <div className="font-semibold text-slate-900 text-sm truncate max-w-xs cursor-pointer hover:text-orange-600 transition-colors" onClick={() => onPreviewArticle(item)}>
                        {item.title}
                      </div>
                      {item.sourceUrl ? (
                        <div className="text-xs text-slate-500 truncate max-w-xs mt-0.5">{item.sourceUrl}</div>
                      ) : item.shortDescription ? (
                        <div className="text-xs text-slate-500 truncate max-w-xs mt-0.5">{item.shortDescription}</div>
                      ) : null}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getTypeBadge(item.type)}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-normal whitespace-nowrap">
                      {item.category || 'General'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {getStatusBadge(item.status)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleAi(item)}
                        className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                        title={item.enabled ? 'Click to disable for AI' : 'Click to enable for AI'}
                      >
                        {item.enabled ? (
                          <ToggleRight className="w-5 h-5 text-orange-600" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-slate-300" />
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      {item.chunks && item.chunks.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-normal">
                          <Layers className="w-3.5 h-3.5 text-slate-500" />
                          {item.chunks.length}
                        </span>
                      ) : (
                        <span className="text-slate-400">–</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap text-xs">
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onPreviewArticle(item)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Preview Knowledge"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onEditArticle(item)}
                          className="p-1.5 text-slate-400 hover:text-orange-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleReindex(item)}
                          disabled={reindexingId === item.id}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Re-index Article"
                        >
                          <RefreshCw className={`w-4 h-4 ${reindexingId === item.id ? 'animate-spin text-emerald-500' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          disabled={deletingId === item.id}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Delete / Archive"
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

        {/* Server-Side Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs text-slate-600">
            <div>
              Showing Page <strong className="text-slate-900 font-bold">{currentPage}</strong> of{' '}
              <strong className="text-slate-900 font-bold">{totalPages}</strong>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
