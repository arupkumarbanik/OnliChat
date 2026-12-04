import React, { useState, useEffect } from 'react';
import {
  FileUp,
  FileText,
  FileCode,
  FileSpreadsheet,
  Plus,
  Search,
  Eye,
  Trash2,
  RefreshCw,
  Layers,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Hash,
  Download,
} from 'lucide-react';
import { KnowledgeBaseArticle } from '../../types';
import { api } from '../../services/api';
import { DocumentUploadModal } from './DocumentUploadModal';
import { DocumentDetailModal } from './DocumentDetailModal';

interface DocumentsTabProps {
  siteId: string;
  onPreviewArticle: (article: KnowledgeBaseArticle) => void;
}

export const DocumentsTab: React.FC<DocumentsTabProps> = ({
  siteId,
  onPreviewArticle,
}) => {
  const [documents, setDocuments] = useState<KnowledgeBaseArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedDocForDetail, setSelectedDocForDetail] = useState<KnowledgeBaseArticle | null>(null);
  const [reprocessingId, setReprocessingId] = useState<string | null>(null);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await api.getDocuments(siteId, search);
      setDocuments(res.documents || []);
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [siteId, search]);

  const handleReprocess = async (docId: string) => {
    try {
      setReprocessingId(docId);
      await api.reprocessDocument(docId);
      fetchDocuments();
    } catch (err) {
      console.error('Failed to reprocess document:', err);
      alert('Failed to reprocess document.');
    } finally {
      setReprocessingId(null);
    }
  };

  const handleDelete = async (doc: KnowledgeBaseArticle) => {
    if (!confirm(`Are you sure you want to delete document "${doc.originalFileName || doc.title}"?`)) return;
    try {
      await api.deleteKnowledgeArticle(doc.id);
      fetchDocuments();
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '–';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getDocTypeIcon = (fileType?: string) => {
    switch (fileType) {
      case 'pdf':
        return <FileText className="w-5 h-5 text-red-400" />;
      case 'docx':
        return <FileCode className="w-5 h-5 text-blue-400" />;
      case 'txt':
        return <FileSpreadsheet className="w-5 h-5 text-emerald-400" />;
      default:
        return <FileUp className="w-5 h-5 text-indigo-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Search & Upload Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search documents by filename, title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={fetchDocuments}
            className="p-2 text-slate-500 hover:text-slate-800 rounded-xl bg-slate-100 hover:bg-slate-200/70 transition-colors border border-slate-200/60"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setShowUploadModal(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-xs hover:shadow-orange-glow transition-all"
          >
            <FileUp className="w-4 h-4" />
            Upload Document
          </button>
        </div>
      </div>

      {/* Documents Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileUp className="w-4 h-4 text-indigo-500" />
            <span className="text-base font-bold text-slate-900">Uploaded Documents</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
              {documents.length} files
            </span>
          </div>
          <span className="text-xs text-indigo-600 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Tier 3 Verified Documents
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-xs font-semibold">
              <tr>
                <th className="py-3 px-5">Document Name</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Size</th>
                <th className="py-3 px-3">Pages</th>
                <th className="py-3 px-3">Chunks</th>
                <th className="py-3 px-3">AI Active</th>
                <th className="py-3 px-4">Uploaded</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-normal">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-sm">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-orange-500" />
                    Loading documents...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-sm">
                    <FileUp className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                    No documents uploaded yet. Upload a PDF, DOCX, or TXT file to get started.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-orange-50/30 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex-shrink-0">
                          {getDocTypeIcon(doc.fileType)}
                        </div>
                        <div className="min-w-0">
                          <div
                            onClick={() => setSelectedDocForDetail(doc)}
                            className="text-sm font-bold text-slate-900 hover:text-orange-600 cursor-pointer truncate max-w-sm"
                          >
                            {doc.title || doc.originalFileName}
                          </div>
                          {doc.originalFileName && doc.title !== doc.originalFileName && (
                            <div className="text-xs text-slate-400 truncate max-w-sm">
                              {doc.originalFileName}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 uppercase text-xs font-mono text-slate-500 whitespace-nowrap">
                      {doc.fileType || 'doc'}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap text-sm">
                      {formatFileSize(doc.fileSize)}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap text-sm">
                      {doc.pageCount ? `${doc.pageCount} pgs` : '–'}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {doc.chunks && doc.chunks.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                          <Layers className="w-3 h-3 text-slate-500" />
                          {doc.chunks.length}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">–</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {doc.enabled ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Active</span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200">Disabled</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-[11px] text-slate-500">
                      {new Date(doc.uploadedAt || doc.createdAt || doc.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedDocForDetail(doc)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                          title="View Chunks & Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleReprocess(doc.id)}
                          disabled={reprocessingId === doc.id}
                          className="p-1.5 text-slate-400 hover:text-orange-600 rounded-lg hover:bg-orange-50 transition-colors"
                          title="Re-process Chunks"
                        >
                          <RefreshCw className={`w-4 h-4 ${reprocessingId === doc.id ? 'animate-spin text-orange-500' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleDelete(doc)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                          title="Delete Document"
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

      {/* Reusable Document Modals */}
      {showUploadModal && (
        <DocumentUploadModal
          isOpen={showUploadModal}
          onClose={() => setShowUploadModal(false)}
          siteId={siteId}
          onSuccess={() => {
            setShowUploadModal(false);
            fetchDocuments();
          }}
        />
      )}

      {selectedDocForDetail && (
        <DocumentDetailModal
          isOpen={Boolean(selectedDocForDetail)}
          onClose={() => setSelectedDocForDetail(null)}
          document={selectedDocForDetail}
          onReprocess={handleReprocess}
          reprocessing={reprocessingId === selectedDocForDetail.id}
        />
      )}
    </div>
  );
};
