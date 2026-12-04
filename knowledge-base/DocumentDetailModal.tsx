import React, { useState } from 'react';
import {
  X,
  FileText,
  FileCode,
  FileSpreadsheet,
  Layers,
  Hash,
  Clock,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  Search,
} from 'lucide-react';
import { KnowledgeBaseArticle, DocumentChunk } from '../../types';

interface DocumentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: KnowledgeBaseArticle | null;
  onReprocess?: (id: string) => void;
  reprocessing?: boolean;
}

export const DocumentDetailModal: React.FC<DocumentDetailModalProps> = ({
  isOpen,
  onClose,
  document,
  onReprocess,
  reprocessing,
}) => {
  const [activeTab, setActiveTab] = useState<'chunks' | 'raw'>('chunks');
  const [chunkFilter, setChunkFilter] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen || !document) return null;

  const chunks = document.chunks || [];
  const meta = document.metadata?.document;

  const formatBytes = (bytes?: number) => {
    if (!bytes) return 'N/A';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileIcon = (fileType?: string) => {
    if (fileType === 'pdf') return <FileText className="w-7 h-7 text-rose-500" />;
    if (fileType === 'docx') return <FileCode className="w-7 h-7 text-blue-500" />;
    return <FileSpreadsheet className="w-7 h-7 text-amber-500" />;
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredChunks = chunks.filter((c) => {
    if (!chunkFilter.trim()) return true;
    const q = chunkFilter.toLowerCase();
    return (
      c.chunkText.toLowerCase().includes(q) ||
      (c.heading && c.heading.toLowerCase().includes(q)) ||
      (c.pageNumber && `page ${c.pageNumber}`.includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-xs">
              {getFileIcon(document.fileType || meta?.fileType)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-base">{document.title}</h3>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200/60 uppercase">
                  {document.fileType || meta?.fileType || 'DOC'}
                </span>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  Tier 3: Document
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {document.originalFileName || meta?.originalFileName || document.title} • {formatBytes(document.fileSizeBytes || meta?.fileSizeBytes)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onReprocess && (
              <button
                onClick={() => onReprocess(document.id)}
                disabled={reprocessing}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors disabled:opacity-50"
                title="Re-extract and re-chunk document text"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reprocessing ? 'animate-spin text-blue-600' : ''}`} />
                {reprocessing ? 'Reprocessing...' : 'Re-process'}
              </button>
            )}
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Metadata summary bar */}
        <div className="px-6 py-3 bg-slate-50/50 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shrink-0">
          <div>
            <span className="text-slate-400 block">Total Chunks</span>
            <span className="font-semibold text-slate-700 text-sm">{chunks.length || 0} chunks</span>
          </div>
          <div>
            <span className="text-slate-400 block">Extracted Characters</span>
            <span className="font-semibold text-slate-700 text-sm">{(document.extractedText || document.content || '').length.toLocaleString()} chars</span>
          </div>
          <div>
            <span className="text-slate-400 block">Page Count</span>
            <span className="font-semibold text-slate-700 text-sm">{document.pageCount || meta?.pageCount || 1} pages</span>
          </div>
          <div>
            <span className="text-slate-400 block">Content Hash</span>
            <span className="font-mono text-xs text-slate-600 truncate block" title={document.contentHash || meta?.contentHash}>
              {(document.contentHash || meta?.contentHash || '').slice(0, 12)}...
            </span>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center justify-between px-6 pt-3 pb-2 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('chunks')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all ${
                activeTab === 'chunks'
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Document Chunks ({chunks.length})
            </button>
            <button
              onClick={() => setActiveTab('raw')}
              className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-all ${
                activeTab === 'raw'
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Extracted Clean Text
            </button>
          </div>

          {activeTab === 'chunks' && (
            <div className="relative w-48 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Filter chunks..."
                value={chunkFilter}
                onChange={(e) => setChunkFilter(e.target.value)}
                className="w-full text-sm pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}
        </div>

        {/* Tab Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'chunks' ? (
            filteredChunks.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No matching chunks found.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredChunks.map((chunk) => (
                  <div
                    key={chunk.chunkId}
                    className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/40 hover:bg-slate-50 transition-colors text-sm space-y-2 relative group"
                  >
                    <div className="flex items-center justify-between text-slate-500">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded font-mono font-medium bg-slate-200/80 text-slate-700 text-xs">
                          Chunk #{chunk.chunkIndex + 1}
                        </span>
                        {chunk.pageNumber && (
                          <span className="px-2 py-0.5 rounded font-medium bg-blue-50 text-blue-700 text-xs">
                            Page {chunk.pageNumber}
                          </span>
                        )}
                        {chunk.heading && (
                          <span className="font-semibold text-slate-700 text-xs truncate max-w-xs">
                            {chunk.heading}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 text-xs">
                          ~{chunk.tokenCountEstimate} tokens ({chunk.charLength} chars)
                        </span>
                        <button
                          onClick={() => handleCopyText(chunk.chunkText, chunk.chunkId)}
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-white rounded transition-colors"
                          title="Copy chunk text"
                        >
                          {copiedId === chunk.chunkId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="text-slate-800 whitespace-pre-wrap font-sans text-sm leading-relaxed bg-white p-3.5 rounded-lg border border-slate-100">
                      {chunk.chunkText}
                    </p>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="relative">
              <div className="absolute top-2 right-2">
                <button
                  onClick={() => handleCopyText(document.extractedText || document.content || '', 'full')}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 rounded-md shadow-xs transition-colors"
                >
                  {copiedId === 'full' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy All
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap max-h-[500px]">
                {document.extractedText || document.content || 'No extracted text available.'}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Indexed in Firestore with strict multi-tenant isolation.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
