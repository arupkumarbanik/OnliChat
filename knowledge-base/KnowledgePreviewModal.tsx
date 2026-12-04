import React, { useState } from 'react';
import {
  X,
  FileText,
  HelpCircle,
  Building2,
  Globe,
  FileUp,
  ShieldCheck,
  CheckCircle,
  Clock,
  Calendar,
  Layers,
  Hash,
  ExternalLink,
  Bot,
  Copy,
  Check,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { KnowledgeBaseArticle, KnowledgeSourceType } from '../../types';

interface KnowledgePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  article: KnowledgeBaseArticle | null;
  onEdit?: (article: KnowledgeBaseArticle) => void;
}

export const KnowledgePreviewModal: React.FC<KnowledgePreviewModalProps> = ({
  isOpen,
  onClose,
  article,
  onEdit,
}) => {
  const [activeTab, setActiveTab] = useState<'content' | 'chunks' | 'metadata'>('content');
  const [copied, setCopied] = useState(false);

  if (!isOpen || !article) return null;

  const getTypeIcon = (type: KnowledgeSourceType) => {
    switch (type) {
      case 'business_info':
        return <Building2 className="w-5 h-5 text-amber-400" />;
      case 'faq':
        return <HelpCircle className="w-5 h-5 text-purple-400" />;
      case 'website':
      case 'url':
        return <Globe className="w-5 h-5 text-emerald-400" />;
      case 'document':
        return <FileUp className="w-5 h-5 text-indigo-400" />;
      default:
        return <FileText className="w-5 h-5 text-blue-400" />;
    }
  };

  const getTrustTier = (type: KnowledgeSourceType) => {
    switch (type) {
      case 'business_info':
        return { label: 'Tier 1 – Business Information (Highest Priority)', color: 'bg-orange-50 text-orange-700 border-orange-200' };
      case 'faq':
        return { label: 'Tier 2 – Manual FAQ (High Priority)', color: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'document':
        return { label: 'Tier 3 – Uploaded Document (Medium Priority)', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'website':
      case 'url':
        return { label: 'Tier 4 – Crawled Website Content', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      default:
        return { label: 'Tier 3 – Manual Article', color: 'bg-blue-50 text-blue-700 border-blue-200' };
    }
  };

  const trust = getTrustTier(article.type);
  const chunks = article.chunks || [];
  const charCount = article.content ? article.content.length : 0;
  const wordCount = article.content ? article.content.trim().split(/\s+/).filter(Boolean).length : 0;

  const copyContent = () => {
    if (article.content) {
      navigator.clipboard.writeText(article.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs mt-0.5">
              {getTypeIcon(article.type)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className={`text-xs px-2.5 py-0.5 rounded-full border font-bold ${trust.color}`}>
                  {trust.label}
                </span>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full border font-bold ${
                    article.status === 'published'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : article.status === 'draft'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {article.status.charAt(0).toUpperCase() + article.status.slice(1)}
                </span>
                {article.enabled ? (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 flex items-center gap-1 font-semibold">
                    <Bot className="w-3 h-3 text-orange-500" />
                    AI Active
                  </span>
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 font-semibold">
                    AI Disabled
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-slate-900 leading-snug break-words">
                {article.title}
              </h2>
              {article.sourceUrl && (
                <a
                  href={article.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-orange-600 hover:text-orange-700 inline-flex items-center gap-1 mt-1 break-all font-medium"
                >
                  {article.sourceUrl}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-100 bg-white px-6 gap-6">
          <button
            onClick={() => setActiveTab('content')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'content'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Content Preview
          </button>
          {chunks.length > 0 && (
            <button
              onClick={() => setActiveTab('chunks')}
              className={`py-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'chunks'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Chunks Inspector
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-600 border border-slate-200">
                {chunks.length}
              </span>
            </button>
          )}
          <button
            onClick={() => setActiveTab('metadata')}
            className={`py-3 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'metadata'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Source Metadata
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'content' && (
            <div className="space-y-4">
              {/* Content stats bar */}
              <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200">
                <div className="flex items-center gap-4 flex-wrap">
                  <span>Category: <strong className="text-slate-800">{article.category || 'General'}</strong></span>
                  <span>Words: <strong className="text-slate-800">{wordCount}</strong></span>
                  <span>Characters: <strong className="text-slate-800">{charCount}</strong></span>
                  {chunks.length > 0 && (
                    <span>Chunks: <strong className="text-slate-800">{chunks.length}</strong></span>
                  )}
                </div>
                <button
                  onClick={copyContent}
                  className="flex items-center gap-1 text-slate-500 hover:text-slate-800 transition-colors font-medium"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {/* Sanitized Text Renderer */}
              <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-5 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap font-sans select-text max-h-[50vh] overflow-y-auto">
                {article.content || <span className="text-slate-400 italic">No content recorded.</span>}
              </div>

              {/* Tags */}
              {article.tags && article.tags.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pt-2">
                  <span className="text-xs text-slate-500">Tags:</span>
                  {article.tags.map((tag, i) => (
                    <span
                      key={i}
                      className="text-xs px-2.5 py-0.5 bg-slate-100 text-slate-600 border border-slate-200 rounded-lg font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'chunks' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                These are the pre-processed chunks retrieved by the AI Grounding Engine when visitors ask matching questions.
              </p>
              <div className="space-y-3">
                {chunks.map((chunk, idx) => (
                  <div
                    key={chunk.chunkId || idx}
                    className="p-4 rounded-xl border border-slate-200/80 bg-white shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-bold text-orange-600 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5" />
                        Chunk #{chunk.chunkIndex !== undefined ? chunk.chunkIndex + 1 : idx + 1}
                      </span>
                      <div className="flex items-center gap-3 text-[11px]">
                        {chunk.pageNumber && (
                          <span>Page {chunk.pageNumber}</span>
                        )}
                        <span>{chunk.chunkText ? chunk.chunkText.length : 0} chars</span>
                        {chunk.tokenCount && (
                          <span>~{chunk.tokenCount} tokens</span>
                        )}
                      </div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-800 font-mono leading-relaxed whitespace-pre-wrap select-text border border-slate-200">
                      {chunk.chunkText}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'metadata' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block mb-1 font-medium">Article ID</span>
                  <span className="text-slate-800 font-mono select-text font-semibold">{article.id}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block mb-1 font-medium">Citation Label</span>
                  <span className="text-slate-800 font-semibold">{article.citationsLabel || article.title}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block mb-1 font-medium">Author / Contributor</span>
                  <span className="text-slate-800 font-semibold">{article.author || 'Workspace Member'}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block mb-1 font-medium">Citation Allowed</span>
                  <span className="text-slate-800 font-semibold">{article.allowCitation !== false ? 'Yes (Included in citations)' : 'No (Hidden citation)'}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block mb-1 font-medium">Created At</span>
                  <span className="text-slate-800 font-semibold">{new Date(article.createdAt || article.updatedAt).toLocaleString()}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block mb-1 font-medium">Last Updated</span>
                  <span className="text-slate-800 font-semibold">{new Date(article.updatedAt).toLocaleString()}</span>
                </div>
              </div>

              {article.shortDescription && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="text-slate-400 block mb-1 font-medium">Short Description</span>
                  <p className="text-slate-700">{article.shortDescription}</p>
                </div>
              )}

              {article.seoTitle && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="text-slate-400 block mb-1 font-medium">SEO Title & Meta</span>
                  <p className="text-slate-900 font-bold">{article.seoTitle}</p>
                  {article.metaDescription && (
                    <p className="text-slate-600 mt-1">{article.metaDescription}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Content sanitized and isolated to workspace</span>
          </div>
          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                onClick={() => {
                  onEdit(article);
                  onClose();
                }}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white transition-all shadow-xs hover:shadow-orange-glow"
              >
                Edit Knowledge
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
