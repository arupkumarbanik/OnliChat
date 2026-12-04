import React from 'react';
import {
  X,
  FileText,
  HelpCircle,
  Building2,
  Globe,
  FileUp,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

interface AddKnowledgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectOption: (option: 'article' | 'faq' | 'business_info' | 'website' | 'document') => void;
}

export const AddKnowledgeModal: React.FC<AddKnowledgeModalProps> = ({
  isOpen,
  onClose,
  onSelectOption,
}) => {
  if (!isOpen) return null;

  const options = [
    {
      id: 'article' as const,
      title: 'Article / Guide',
      badge: 'Tier 3 Trust',
      badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: FileText,
      iconBg: 'bg-blue-50 text-blue-600 border-blue-100',
      description: 'Long-form help articles, operational guides, and detailed manuals with markdown and SEO support.',
      recommendation: 'Best for in-depth explanations and troubleshooting tutorials.',
    },
    {
      id: 'faq' as const,
      title: 'Frequently Asked Question (FAQ)',
      badge: 'Tier 2 Trust',
      badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
      icon: HelpCircle,
      iconBg: 'bg-purple-50 text-purple-600 border-purple-100',
      description: 'Quick question-and-answer pairs designed for immediate AI grounding and instant visitor answers.',
      recommendation: 'Best for specific questions like "How do I reset my password?".',
    },
    {
      id: 'business_info' as const,
      title: 'Business Information',
      badge: 'Tier 1 Highest Priority',
      badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
      icon: Building2,
      iconBg: 'bg-orange-50 text-orange-600 border-orange-100',
      description: 'Core company profile including operating hours, pricing plans, service catalogs, address, and policies.',
      recommendation: 'Highest retrieval priority. Grounding engine checks this first.',
    },
    {
      id: 'website' as const,
      title: 'Website Source (Crawler)',
      badge: 'Tier 4 Automated',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: Globe,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      description: 'Index content directly from your public website using our automated, SSRF-protected crawler.',
      recommendation: 'Best for keeping your AI synchronized with your live landing pages.',
    },
    {
      id: 'document' as const,
      title: 'Document Upload (PDF, DOCX, TXT)',
      badge: 'Tier 3 Trust',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      icon: FileUp,
      iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      description: 'Upload product sheets, handbooks, and policy files. Chunks are automatically indexed with citations.',
      recommendation: 'Supports PDF, Word (.docx), and plain text up to 10 MB.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/70">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-orange-500" />
              Add Knowledge Source
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Select the type of knowledge you want to add to your AI assistant and help center.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options List */}
        <div className="p-6 space-y-3 max-h-[75vh] overflow-y-auto">
          {options.map((opt) => {
            const Icon = opt.icon;
            return (
              <div
                key={opt.id}
                onClick={() => {
                  onSelectOption(opt.id);
                  onClose();
                }}
                className="group flex items-start gap-4 p-4 rounded-xl border border-slate-200/80 bg-white hover:bg-orange-50/30 hover:border-orange-300 shadow-xs hover:shadow-sm transition-all cursor-pointer"
              >
                <div className={`p-3 rounded-xl border ${opt.iconBg} flex-shrink-0 group-hover:scale-105 transition-transform`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-bold text-slate-900 text-base group-hover:text-orange-600 transition-colors">
                      {opt.title}
                    </span>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${opt.badgeColor}`}>
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {opt.description}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                    <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>{opt.recommendation}</span>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-orange-500 group-hover:translate-x-1 transition-all self-center flex-shrink-0" />
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
