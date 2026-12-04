import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileText,
  FileCode,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileUp,
  Sparkles,
  Layers,
  FileCheck,
} from 'lucide-react';
import { api } from '../../services/api';
import { KnowledgeBaseArticle } from '../../types';

interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  siteId: string;
  onSuccess: (article: KnowledgeBaseArticle, isDuplicate: boolean, isUnchanged: boolean, message: string) => void;
  replacingDocumentId?: string;
  replacingDocumentTitle?: string;
}

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({
  isOpen,
  onClose,
  siteId,
  onSuccess,
  replacingDocumentId,
  replacingDocumentTitle,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Documents');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ message: string; duplicate: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const getFileExtension = (filename: string) => {
    const parts = filename.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
  };

  const validateAndSetFile = (selectedFile: File) => {
    setError(null);
    setSuccessInfo(null);
    const ext = getFileExtension(selectedFile.name);

    if (!['pdf', 'docx', 'txt'].includes(ext)) {
      setError(`Unsupported file type ".${ext}". Please select a .pdf, .docx, or .txt file.`);
      setFile(null);
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError(`File size (${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB) exceeds the 10 MB limit.`);
      setFile(null);
      return;
    }

    setFile(selectedFile);
    if (!title.trim() && !replacingDocumentId) {
      const baseName = selectedFile.name.replace(/\.[^/.]+$/, '');
      setTitle(baseName.replace(/[_-]+/g, ' '));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a valid document file to upload.');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      let res;
      if (replacingDocumentId) {
        res = await api.replaceDocument(replacingDocumentId, file, title.trim() || undefined, category.trim() || undefined);
      } else {
        res = await api.uploadDocument(siteId, file, title.trim() || undefined, category.trim() || undefined);
      }

      setSuccessInfo({
        message: res.message,
        duplicate: res.isDuplicate,
      });

      onSuccess(res.article, res.isDuplicate, res.isUnchanged, res.message);
      setTimeout(() => {
        onClose();
        setFile(null);
        setTitle('');
        setError(null);
        setSuccessInfo(null);
      }, 1400);
    } catch (err: any) {
      setError(err.message || 'Failed to upload and process document.');
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileIcon = (filename: string) => {
    const ext = getFileExtension(filename);
    if (ext === 'pdf') return <FileText className="w-8 h-8 text-rose-500" />;
    if (ext === 'docx') return <FileCode className="w-8 h-8 text-blue-500" />;
    return <FileSpreadsheet className="w-8 h-8 text-amber-500" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100/80 text-blue-600 flex items-center justify-center shadow-xs">
              <FileUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                {replacingDocumentId ? `Replace Document: ${replacingDocumentTitle || ''}` : 'Upload Business Document'}
              </h3>
              <p className="text-xs text-slate-500">
                Convert trusted PDFs, DOCX, or TXT into grounded AI knowledge
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleUpload} className="p-6 space-y-5">
          {/* Drag & Drop Upload Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer border-2 border-dashed rounded-xl p-6 text-center transition-all ${
              isDragging
                ? 'border-blue-500 bg-blue-50/50 scale-[1.01]'
                : file
                ? 'border-emerald-400 bg-emerald-50/30'
                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileInputChange}
              accept=".pdf,.docx,.txt"
              className="hidden"
            />

            {file ? (
              <div className="flex items-center justify-between p-3 rounded-lg bg-white border border-emerald-200 shadow-xs text-left">
                <div className="flex items-center gap-3 min-w-0">
                  {getFileIcon(file.name)}
                  <div className="truncate">
                    <p className="font-semibold text-slate-800 text-sm truncate">{file.name}</p>
                    <p className="text-xs text-slate-500">{formatFileSize(file.size)} • {getFileExtension(file.name).toUpperCase()}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                  className="text-slate-400 hover:text-rose-500 p-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 text-slate-500 flex items-center justify-center">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    Click to browse or drag & drop your document here
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Supported formats: <span className="font-semibold text-slate-600">.pdf, .docx, .txt</span> (Max 10 MB)
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Metadata inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Display Title (Optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Refund Policy 2026"
                className="w-full text-sm px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-50/50 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Policies, Pricing, FAQ"
                className="w-full text-sm px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-50/50 focus:bg-white"
              />
            </div>
          </div>

          {/* Security & Processing Notice */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 space-y-1.5">
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              Automated Ingestion Pipeline:
            </div>
            <p className="leading-relaxed">
              Documents undergo secure magic-byte inspection, server-side sanitization, semantic chunking, and SHA-256 deduplication before indexing into Firestore (Tier 3 trusted knowledge).
            </p>
          </div>

          {/* Error display */}
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Success display */}
          {successInfo && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{successInfo.message}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!file || uploading}
              className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition-all"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Extracting & Chunking...
                </>
              ) : (
                <>
                  <FileUp className="w-4 h-4" />
                  {replacingDocumentId ? 'Replace & Ingest' : 'Upload & Ingest'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
