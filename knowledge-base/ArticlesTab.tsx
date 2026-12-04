import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Eye,
  CheckCircle,
  AlertCircle,
  Bot,
  Save,
  X,
  RefreshCw,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Hash,
  Globe,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { KnowledgeBaseArticle, KnowledgeCategory } from '../../types';
import { api } from '../../services/api';

interface ArticlesTabProps {
  siteId: string;
  categories: KnowledgeCategory[];
  onPreviewArticle: (article: KnowledgeBaseArticle) => void;
}

export const ArticlesTab: React.FC<ArticlesTabProps> = ({
  siteId,
  categories,
  onPreviewArticle,
}) => {
  const [articles, setArticles] = useState<KnowledgeBaseArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Drawer / Editor state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('General');
  const [tags, setTags] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [content, setContent] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [metaDesc, setMetaDesc] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [enabled, setEnabled] = useState(true);
  const [allowCitation, setAllowCitation] = useState(true);
  const [author, setAuthor] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const fetchArticles = async () => {
    try {
      setLoading(true);
      const res = await api.searchKnowledgeBase({
        siteId,
        q: search,
        type: 'custom_doc',
        category: categoryFilter,
        status: statusFilter,
        page,
        limit: 10,
      });
      setArticles(res.items);
      setTotalPages(res.totalPages);
      setTotalCount(res.total);
    } catch (err) {
      console.error('Failed to load articles:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, [siteId, search, categoryFilter, statusFilter, page]);

  const openNewArticle = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setCategory(categories[0]?.name || 'General');
    setTags('');
    setShortDesc('');
    setContent('');
    setSeoTitle('');
    setMetaDesc('');
    setStatus('published');
    setEnabled(true);
    setAllowCitation(true);
    setAuthor('Workspace Team');
    setUpdatedAt(null);
    setIsDirty(false);
    setIsEditorOpen(true);
  };

  const openEditArticle = (art: KnowledgeBaseArticle) => {
    setEditingId(art.id);
    setTitle(art.title);
    setSlug(art.slug || '');
    setCategory(art.category || 'General');
    setTags(art.tags ? art.tags.join(', ') : '');
    setShortDesc(art.shortDescription || '');
    setContent(art.content || '');
    setSeoTitle(art.seoTitle || '');
    setMetaDesc(art.metaDescription || '');
    setStatus(art.status === 'draft' ? 'draft' : 'published');
    setEnabled(art.enabled !== false);
    setAllowCitation(art.allowCitation !== false);
    setAuthor(art.author || 'Workspace Team');
    setUpdatedAt(art.updatedAt);
    setIsDirty(false);
    setIsEditorOpen(true);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    setIsDirty(true);
    if (!editingId && (!slug || slug === title.toLowerCase().replace(/[^a-z0-9]+/g, '-'))) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      alert('Please provide both Title and Content.');
      return;
    }

    try {
      setSaving(true);
      const parsedTags = tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        siteId,
        type: 'custom_doc' as const,
        title: title.trim(),
        slug: slug.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category,
        tags: parsedTags,
        shortDescription: shortDesc.trim(),
        content: content.trim(),
        seoTitle: seoTitle.trim() || title.trim(),
        metaDescription: metaDesc.trim() || shortDesc.trim(),
        status,
        enabled,
        allowCitation,
        author: author.trim() || 'Workspace Team',
      };

      if (editingId) {
        await api.updateKnowledgeArticle(editingId, payload);
      } else {
        await api.createKnowledgeArticle(payload);
      }

      setIsDirty(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
      fetchArticles();
      setIsEditorOpen(false);
    } catch (err) {
      console.error('Failed to save article:', err);
      alert('Failed to save article. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (art: KnowledgeBaseArticle) => {
    if (!confirm(`Are you sure you want to delete article "${art.title}"?`)) return;
    try {
      await api.deleteKnowledgeArticle(art.id);
      fetchArticles();
    } catch (err) {
      console.error('Failed to delete article:', err);
    }
  };

  const handleTogglePublish = async (art: KnowledgeBaseArticle) => {
    const newStatus = art.status === 'published' ? 'draft' : 'published';
    try {
      await api.updateKnowledgeArticle(art.id, { status: newStatus });
      fetchArticles();
    } catch (err) {
      console.error('Failed to update article status:', err);
    }
  };

  const handleCloseEditor = () => {
    if (isDirty) {
      if (!confirm('You have unsaved changes. Are you sure you want to discard them?')) {
        return;
      }
    }
    setIsEditorOpen(false);
    setIsDirty(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search articles by title, content, tags..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <button
          onClick={openNewArticle}
          className="w-full md:w-auto px-4 py-2.5 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-orange-glow transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Article
        </button>
      </div>

      {/* Articles List */}
      <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-orange-600" />
            <span className="text-base font-bold text-slate-900">Articles Directory</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
              {totalCount} articles
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/50 text-slate-500 uppercase tracking-wider text-xs font-semibold">
              <tr>
                <th className="py-3 px-5">Title & Description</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">AI Active</th>
                <th className="py-3 px-4">Author</th>
                <th className="py-3 px-4">Last Updated</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-orange-500" />
                    Loading articles...
                  </td>
                </tr>
              ) : articles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <FileText className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                    No articles found. Click "Create Article" to write your first guide.
                  </td>
                </tr>
              ) : (
                articles.map((art) => (
                  <tr key={art.id} className="hover:bg-orange-50/30 transition-colors">
                    <td className="py-3.5 px-5">
                      <div
                        onClick={() => onPreviewArticle(art)}
                        className="text-sm font-bold text-slate-900 cursor-pointer hover:text-orange-600 truncate max-w-sm transition-colors"
                      >
                        {art.title}
                      </div>
                      <div className="text-xs text-slate-500 truncate max-w-sm mt-0.5">
                        {art.shortDescription || art.content.slice(0, 100) + '...'}
                      </div>
                      {art.tags && art.tags.length > 0 && (
                        <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                          {art.tags.slice(0, 3).map((t, idx) => (
                            <span
                              key={idx}
                              className="text-[11px] px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 font-medium"
                            >
                              #{t}
                            </span>
                          ))}
                          {art.tags.length > 3 && (
                            <span className="text-[11px] text-slate-400">+{art.tags.length - 3}</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap text-sm">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-medium text-xs">
                        {art.category || 'General'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <button
                        onClick={() => handleTogglePublish(art)}
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold transition-colors cursor-pointer ${
                          art.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                        }`}
                        title="Click to toggle publish status"
                      >
                        {art.status === 'published' ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {art.enabled ? (
                        <span className="text-emerald-600 text-xs font-semibold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Yes
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">No</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap text-sm font-normal">
                      {art.author || 'Workspace Team'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap text-xs">
                      {new Date(art.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onPreviewArticle(art)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Preview Article"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditArticle(art)}
                          className="p-1.5 text-slate-400 hover:text-orange-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Edit Article"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(art)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Delete Article"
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs text-slate-600">
            <div>
              Showing Page <strong className="text-slate-900 font-bold">{page}</strong> of{' '}
              <strong className="text-slate-900 font-bold">{totalPages}</strong>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Slide-over Article Editor Drawer */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white border-l border-slate-200 w-full max-w-3xl h-full shadow-2xl flex flex-col">
            {/* Drawer Header */}
            <div className="p-6 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-orange-600" />
                  {editingId ? 'Edit Article' : 'Create New Article'}
                </h2>
                <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                  {updatedAt && (
                    <span>Last updated: {new Date(updatedAt).toLocaleString()}</span>
                  )}
                  {isDirty && (
                    <span className="text-amber-600 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      Unsaved changes
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Article'}
                </button>
                <button
                  onClick={handleCloseEditor}
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#FAF9F6]">
              {/* Title & Slug */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Article Title *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Getting Started with OmniChat API"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Slug
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. getting-started-api"
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-mono"
                  />
                </div>
              </div>

              {/* Category, Author, Tags */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Author
                  </label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => {
                      setAuthor(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="guide, api, setup"
                    value={tags}
                    onChange={(e) => {
                      setTags(e.target.value);
                      setIsDirty(true);
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Short Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Short Description (Summary preview)
                </label>
                <input
                  type="text"
                  placeholder="A concise 1-2 sentence overview shown in search results"
                  value={shortDesc}
                  onChange={(e) => {
                    setShortDesc(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              {/* Content Editor */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">
                    Content (Markdown / Text) *
                  </label>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>{content.length} characters</span>
                    <span>{content.trim().split(/\s+/).filter(Boolean).length} words</span>
                  </div>
                </div>
                <textarea
                  rows={14}
                  placeholder="Write comprehensive article content here. Markdown formatting is supported..."
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full p-4 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 leading-relaxed font-sans focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 select-text resize-y shadow-2xs"
                />
              </div>

              {/* SEO Settings */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-orange-600" />
                  SEO & Discoverability Metadata
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">SEO Title</label>
                    <input
                      type="text"
                      placeholder="Page Title tag for help center"
                      value={seoTitle}
                      onChange={(e) => {
                        setSeoTitle(e.target.value);
                        setIsDirty(true);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Meta Description</label>
                    <input
                      type="text"
                      placeholder="Description tag for search engines"
                      value={metaDesc}
                      onChange={(e) => {
                        setMetaDesc(e.target.value);
                        setIsDirty(true);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* Visibility and AI controls */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Publication Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value as any);
                      setIsDirty(true);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="artEnabled"
                    checked={enabled}
                    onChange={(e) => {
                      setEnabled(e.target.checked);
                      setIsDirty(true);
                    }}
                    className="w-4 h-4 rounded text-orange-600 bg-slate-50 border-slate-300 focus:ring-orange-500 cursor-pointer"
                  />
                  <label htmlFor="artEnabled" className="text-sm font-medium text-slate-700 cursor-pointer">
                    Available to AI Grounding
                  </label>
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="artAllowCitation"
                    checked={allowCitation}
                    onChange={(e) => {
                      setAllowCitation(e.target.checked);
                      setIsDirty(true);
                    }}
                    className="w-4 h-4 rounded text-orange-600 bg-slate-50 border-slate-300 focus:ring-orange-500 cursor-pointer"
                  />
                  <label htmlFor="artAllowCitation" className="text-sm font-medium text-slate-700 cursor-pointer">
                    Allow Citations in Answers
                  </label>
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-orange-600" />
                Tier 3 Grounding Authority
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCloseEditor}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Article'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
