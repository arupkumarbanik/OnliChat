import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Eye,
  Bot,
  CheckCircle,
  Save,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
} from 'lucide-react';
import { KnowledgeBaseArticle, KnowledgeCategory } from '../../types';
import { api } from '../../services/api';

interface FaqTabProps {
  siteId: string;
  categories: KnowledgeCategory[];
  onPreviewArticle: (article: KnowledgeBaseArticle) => void;
}

export const FaqTab: React.FC<FaqTabProps> = ({
  siteId,
  categories,
  onPreviewArticle,
}) => {
  const [faqs, setFaqs] = useState<KnowledgeBaseArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState('FAQ');
  const [tags, setTags] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [enabled, setEnabled] = useState(true);
  const [allowCitation, setAllowCitation] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchFaqs = async () => {
    try {
      setLoading(true);
      const res = await api.searchKnowledgeBase({
        siteId,
        q: search,
        type: 'faq',
        category: selectedCategory,
        status: selectedStatus,
        page,
        limit: 10,
      });
      setFaqs(res.items);
      setTotalPages(res.totalPages);
      setTotalCount(res.total);
    } catch (err) {
      console.error('Failed to load FAQs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs();
  }, [siteId, search, selectedCategory, selectedStatus, page]);

  const openNewFaq = () => {
    setEditingId(null);
    setQuestion('');
    setAnswer('');
    setCategory(categories.find((c) => c.name === 'FAQ')?.name || categories[0]?.name || 'FAQ');
    setTags('');
    setStatus('published');
    setEnabled(true);
    setAllowCitation(true);
    setIsModalOpen(true);
  };

  const openEditFaq = (item: KnowledgeBaseArticle) => {
    setEditingId(item.id);
    setQuestion(item.title);
    setAnswer(item.content);
    setCategory(item.category || 'FAQ');
    setTags(item.tags ? item.tags.join(', ') : '');
    setStatus(item.status === 'draft' ? 'draft' : 'published');
    setEnabled(item.enabled !== false);
    setAllowCitation(item.allowCitation !== false);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!question.trim() || !answer.trim()) {
      alert('Both Question and Answer are required.');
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
        type: 'faq' as const,
        title: question.trim(),
        content: answer.trim(),
        category,
        tags: parsedTags,
        status,
        enabled,
        allowCitation,
        citationsLabel: question.trim(),
        metadata: {
          faq: {
            question: question.trim(),
            answer: answer.trim(),
          },
          tier: 2,
        },
      };

      if (editingId) {
        await api.updateKnowledgeArticle(editingId, payload);
      } else {
        await api.createKnowledgeArticle(payload);
      }

      setIsModalOpen(false);
      fetchFaqs();
    } catch (err) {
      console.error('Failed to save FAQ:', err);
      alert('Failed to save FAQ.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: KnowledgeBaseArticle) => {
    if (!confirm(`Are you sure you want to delete this FAQ: "${item.title}"?`)) return;
    try {
      await api.deleteKnowledgeArticle(item.id);
      fetchFaqs();
    } catch (err) {
      console.error('Failed to delete FAQ:', err);
    }
  };

  const handleToggleStatus = async (item: KnowledgeBaseArticle) => {
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await api.updateKnowledgeArticle(item.id, { status: nextStatus });
      fetchFaqs();
    } catch (err) {
      console.error('Failed to update FAQ status:', err);
    }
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
              placeholder="Search FAQs by question or answer..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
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
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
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
          onClick={openNewFaq}
          className="w-full md:w-auto px-4 py-2.5 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-orange-glow transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add FAQ
        </button>
      </div>

      {/* FAQ Cards Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500 px-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-orange-600" />
            <span className="text-base font-bold text-slate-900">Frequently Asked Questions</span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs border border-slate-200 font-semibold">
              {totalCount} total
            </span>
          </div>
          <span className="text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            Tier 2 Priority Grounding
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-orange-500" />
            Loading FAQs...
          </div>
        ) : faqs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-xs">
            <HelpCircle className="w-6 h-6 mx-auto mb-2 text-slate-400" />
            No FAQs found matching your criteria. Click "Add FAQ" to create your first item.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {faqs.map((faq) => (
              <div
                key={faq.id}
                className="p-5 rounded-2xl border border-slate-200/80 bg-white hover:border-orange-300 shadow-xs hover:shadow-sm transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <span className="text-xs px-2.5 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 font-medium">
                        {faq.category || 'FAQ'}
                      </span>
                      <button
                        onClick={() => handleToggleStatus(faq)}
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold cursor-pointer transition-colors ${
                          faq.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                        title="Click to toggle status"
                      >
                        {faq.status === 'published' ? 'Published' : 'Draft'}
                      </button>
                      {faq.enabled ? (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium flex items-center gap-1">
                          <Bot className="w-3 h-3 text-emerald-600" />
                          AI Grounded
                        </span>
                      ) : (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 font-medium">
                          AI Inactive
                        </span>
                      )}
                    </div>
                    <h3
                      onClick={() => onPreviewArticle(faq)}
                      className="text-base font-bold text-slate-900 hover:text-orange-600 cursor-pointer transition-colors"
                    >
                      {faq.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => onPreviewArticle(faq)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Preview FAQ"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => openEditFaq(faq)}
                      className="p-1.5 text-slate-400 hover:text-orange-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Edit FAQ"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(faq)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Delete FAQ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50/80 rounded-xl text-sm text-slate-700 leading-relaxed border border-slate-200/60 whitespace-pre-wrap select-text">
                  {faq.content}
                </div>

                {faq.tags && faq.tags.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-500">
                    <span className="font-semibold text-slate-400">Tags:</span>
                    {faq.tags.map((t, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 font-medium"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-3 border border-slate-200/80 rounded-2xl bg-white flex items-center justify-between text-xs text-slate-600 shadow-xs">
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

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-6 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-orange-600" />
                {editingId ? 'Edit FAQ' : 'Add FAQ'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto bg-[#FAF9F6]">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Visitor Question *
                </label>
                <input
                  type="text"
                  placeholder="e.g. What payment methods do you accept?"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Answer *
                </label>
                <textarea
                  rows={5}
                  placeholder="Provide a clear, direct answer that AI can communicate to visitors..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="w-full p-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-y"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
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
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="billing, credit card, payments"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="faqEnabled"
                      checked={enabled}
                      onChange={(e) => setEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-orange-600 bg-slate-50 border-slate-300 focus:ring-orange-500 cursor-pointer"
                    />
                    <label htmlFor="faqEnabled" className="text-sm font-medium text-slate-700 cursor-pointer">
                      Available to AI
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="faqCitation"
                      checked={allowCitation}
                      onChange={(e) => setAllowCitation(e.target.checked)}
                      className="w-4 h-4 rounded text-orange-600 bg-slate-50 border-slate-300 focus:ring-orange-500 cursor-pointer"
                    />
                    <label htmlFor="faqCitation" className="text-sm font-medium text-slate-700 cursor-pointer">
                      Allow Citation
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                Tier 2 FAQ Grounding
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save FAQ'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
