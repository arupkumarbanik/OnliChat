import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  FileText,
  HelpCircle,
  Building2,
  Globe,
  FileUp,
  Folder,
  Layers,
  Sparkles,
  Bot,
  RefreshCw,
  Sliders,
  ChevronDown,
} from 'lucide-react';
import { KnowledgeBaseArticle, KnowledgeCategory, Website } from '../../types';
import { api } from '../../services/api';

import { KnowledgeOverviewTab } from './KnowledgeOverviewTab';
import { ArticlesTab } from './ArticlesTab';
import { FaqTab } from './FaqTab';
import { BusinessInfoTab } from './BusinessInfoTab';
import { WebsiteSourcesTab } from './WebsiteSourcesTab';
import { DocumentsTab } from './DocumentsTab';
import { CategoriesTab } from './CategoriesTab';
import { KnowledgeGapsTab } from './KnowledgeGapsTab';
import { GroundingInspectorTab } from './GroundingInspectorTab';

import { AddKnowledgeModal } from './AddKnowledgeModal';
import { KnowledgePreviewModal } from './KnowledgePreviewModal';
import { DocumentUploadModal } from './DocumentUploadModal';

export type KnowledgeSubTab =
  | 'overview'
  | 'articles'
  | 'faqs'
  | 'websites'
  | 'documents'
  | 'business_info'
  | 'categories'
  | 'gaps'
  | 'grounding';

interface KnowledgeBaseViewProps {
  activeTab?: KnowledgeSubTab;
  onTabChange?: (tab: KnowledgeSubTab) => void;
}

export const KnowledgeBaseView: React.FC<KnowledgeBaseViewProps> = ({
  activeTab: controlledActiveTab,
  onTabChange: controlledOnTabChange,
}) => {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('site_main_01');
  const [internalActiveTab, setInternalActiveTab] = useState<KnowledgeSubTab>('overview');

  const activeTab = controlledActiveTab ?? internalActiveTab;
  const setActiveTab = (tab: KnowledgeSubTab) => {
    setInternalActiveTab(tab);
    controlledOnTabChange?.(tab);
  };

  const [categories, setCategories] = useState<KnowledgeCategory[]>([]);
  const [previewArticle, setPreviewArticle] = useState<KnowledgeBaseArticle | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDocUploadOpen, setIsDocUploadOpen] = useState(false);

  // Pre-fill state for when a user clicks "Create FAQ" or "Create Article" from Knowledge Gaps
  const [gapPreFill, setGapPreFill] = useState<{ type: 'article' | 'faq'; question: string } | null>(null);

  const fetchWebsites = async () => {
    try {
      const res = await api.getWebsites();
      if (res.websites && res.websites.length > 0) {
        setWebsites(res.websites);
        if (!res.websites.some((w) => w.id === selectedSiteId)) {
          setSelectedSiteId(res.websites[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load websites:', err);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.getKnowledgeCategories();
      setCategories(res.categories || []);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  useEffect(() => {
    fetchWebsites();
    fetchCategories();
  }, []);

  const handleSelectAddOption = (option: 'article' | 'faq' | 'business_info' | 'website' | 'document') => {
    if (option === 'document') {
      setIsDocUploadOpen(true);
      return;
    }
    if (option === 'article') {
      setActiveTab('articles');
      return;
    }
    if (option === 'faq') {
      setActiveTab('faqs');
      return;
    }
    if (option === 'business_info') {
      setActiveTab('business_info');
      return;
    }
    if (option === 'website') {
      setActiveTab('websites');
      return;
    }
  };

  const handleCreateArticleFromGap = (question: string) => {
    setGapPreFill({ type: 'article', question });
    setActiveTab('articles');
  };

  const handleCreateFaqFromGap = (question: string) => {
    setGapPreFill({ type: 'faq', question });
    setActiveTab('faqs');
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#FAF9F6] text-slate-800">
      {/* Top Header Bar */}
      <header className="px-8 py-5 border-b border-slate-200/80 bg-white/80 backdrop-blur-md flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-50 text-orange-600 border border-orange-200">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Knowledge Base
              </h1>
              <p className="text-sm text-slate-600 mt-1 font-normal leading-relaxed">
                Centralized knowledge management, AI grounding hierarchy, and content inventory.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Website / Site Selector */}
          {websites.length > 0 && (
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-700 shadow-2xs">
              <Globe className="w-4 h-4 text-slate-400" />
              <span className="text-slate-500 font-medium">Site:</span>
              <select
                value={selectedSiteId}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                className="bg-transparent text-slate-800 font-medium text-sm focus:outline-none cursor-pointer"
              >
                {websites.map((w) => (
                  <option key={w.id} value={w.id} className="bg-white text-slate-800 text-sm">
                    {w.name} ({w.domain})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Add Knowledge Button */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-orange-glow transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Knowledge
          </button>
        </div>
      </header>

      {/* Main Tab Content Area */}
      <div className="flex-1 overflow-y-auto p-8 bg-[#FAF9F6] text-sm text-slate-800 leading-relaxed">
        <div className="max-w-7xl mx-auto space-y-6">
          {activeTab === 'overview' && (
            <KnowledgeOverviewTab
              siteId={selectedSiteId}
              onPreviewArticle={(art) => setPreviewArticle(art)}
              onEditArticle={(art) => {
                if (art.type === 'faq') setActiveTab('faqs');
                else if (art.type === 'business_info') setActiveTab('business_info');
                else setActiveTab('articles');
              }}
              onNavigateTab={(tab) => setActiveTab(tab as any)}
            />
          )}

          {activeTab === 'articles' && (
            <ArticlesTab
              siteId={selectedSiteId}
              categories={categories}
              onPreviewArticle={(art) => setPreviewArticle(art)}
            />
          )}

          {activeTab === 'faqs' && (
            <FaqTab
              siteId={selectedSiteId}
              categories={categories}
              onPreviewArticle={(art) => setPreviewArticle(art)}
            />
          )}

          {activeTab === 'websites' && (
            <WebsiteSourcesTab
              siteId={selectedSiteId}
              onPreviewArticle={(art) => setPreviewArticle(art)}
            />
          )}

          {activeTab === 'documents' && (
            <DocumentsTab
              siteId={selectedSiteId}
              onPreviewArticle={(art) => setPreviewArticle(art)}
            />
          )}

          {activeTab === 'business_info' && (
            <BusinessInfoTab siteId={selectedSiteId} />
          )}

          {activeTab === 'categories' && (
            <CategoriesTab
              categories={categories}
              onRefresh={fetchCategories}
            />
          )}

          {activeTab === 'gaps' && (
            <KnowledgeGapsTab
              siteId={selectedSiteId}
              onCreateArticleFromGap={handleCreateArticleFromGap}
              onCreateFaqFromGap={handleCreateFaqFromGap}
              onNavigateToBusinessInfo={() => setActiveTab('business_info')}
            />
          )}

          {activeTab === 'grounding' && (
            <GroundingInspectorTab siteId={selectedSiteId} />
          )}
        </div>
      </div>

      {/* Add Knowledge Modal */}
      <AddKnowledgeModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSelectOption={handleSelectAddOption}
      />

      {/* Knowledge Preview Modal */}
      <KnowledgePreviewModal
        isOpen={Boolean(previewArticle)}
        onClose={() => setPreviewArticle(null)}
        article={previewArticle}
        onEdit={(art) => {
          setPreviewArticle(null);
          if (art.type === 'faq') setActiveTab('faqs');
          else if (art.type === 'business_info') setActiveTab('business_info');
          else setActiveTab('articles');
        }}
      />

      {/* Document Upload Modal */}
      {isDocUploadOpen && (
        <DocumentUploadModal
          isOpen={isDocUploadOpen}
          onClose={() => setIsDocUploadOpen(false)}
          siteId={selectedSiteId}
          onSuccess={() => {
            setIsDocUploadOpen(false);
            setActiveTab('documents');
          }}
        />
      )}
    </div>
  );
};
