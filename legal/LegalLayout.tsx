import React from 'react';
import { useRouter } from '../../router/router';
import { ArrowLeft, Shield, FileText, Cookie, AlertCircle } from 'lucide-react';
import { SEOHead } from '../seo/SEOHead';
import { Breadcrumbs } from '../seo/Breadcrumbs';

interface LegalLayoutProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  activeTab: 'privacy' | 'terms' | 'cookies' | 'grievance';
  children: React.ReactNode;
}

const TAB_DATA: Record<LegalLayoutProps['activeTab'], { title: string; desc: string; path: string }> = {
  privacy: {
    title: 'Privacy Policy | OmniChat',
    desc: "OmniChat's privacy policy explains how we collect, process, and safeguard your personal data in accordance with modern data protection regulations.",
    path: '/privacy',
  },
  terms: {
    title: 'Terms of Service | OmniChat',
    desc: 'Review the terms and conditions governing the use of the OmniChat website, software applications, chat widgets, and API services.',
    path: '/terms',
  },
  cookies: {
    title: 'Cookie Policy | OmniChat',
    desc: 'Learn about the cookies and tracking technologies OmniChat uses to deliver essential website functionality, authenticate sessions, and analyze usage.',
    path: '/cookies',
  },
  grievance: {
    title: 'DPDP Grievance Redressal Mechanism | OmniChat',
    desc: "Contact OmniChat's Data Protection and Grievance Officer under the Digital Personal Data Protection Act for redressal and data rights inquiries.",
    path: '/grievance',
  },
};

export const LegalLayout: React.FC<LegalLayoutProps> = ({
  title,
  subtitle,
  lastUpdated,
  activeTab,
  children,
}) => {
  const { navigate } = useRouter();
  const currentTab = TAB_DATA[activeTab];

  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Legal & DPDP', href: '/privacy' },
    { label: title },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1f2937] flex flex-col font-sans selection:bg-orange-500 selection:text-white">
      <SEOHead
        title={currentTab.title}
        description={currentTab.desc}
        canonicalUrl={`https://omnichat.example${currentTab.path}`}
        breadcrumbs={breadcrumbs}
        schemaType="legal"
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-orange-600 transition-colors bg-slate-50 hover:bg-orange-50 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-orange-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>

            <div
              className="flex items-center gap-2 cursor-pointer select-none"
              onClick={() => navigate('/')}
            >
              <div className="w-7 h-7 rounded-lg bg-orange-600 flex items-center justify-center text-white shrink-0 shadow-xs">
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <span className="text-[15px] font-extrabold tracking-tight text-slate-900 hidden sm:inline">
                Omni<span className="text-orange-600">Chat</span>
              </span>
              <span className="text-[10.5px] font-semibold bg-orange-50 text-orange-700 px-2 py-0.5 rounded-md border border-orange-200/80">
                Legal &amp; DPDP Center
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 text-[13px] font-medium overflow-x-auto py-1">
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/privacy');
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer text-decoration-none ${
                activeTab === 'privacy'
                  ? 'bg-orange-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Privacy Policy</span>
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                navigate('/terms');
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer text-decoration-none ${
                activeTab === 'terms'
                  ? 'bg-orange-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>Terms of Service</span>
            </a>
            <a
              href="/cookies"
              onClick={(e) => {
                e.preventDefault();
                navigate('/cookies');
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer text-decoration-none ${
                activeTab === 'cookies'
                  ? 'bg-orange-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Cookie className="w-3.5 h-3.5 shrink-0" />
              <span>Cookie Policy</span>
            </a>
            <a
              href="/grievance"
              onClick={(e) => {
                e.preventDefault();
                navigate('/grievance');
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer text-decoration-none ${
                activeTab === 'grievance'
                  ? 'bg-orange-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Grievance Redressal</span>
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Header */}
      <div className="bg-gradient-to-b from-orange-50/50 to-transparent border-b border-slate-200/80 py-7 sm:py-9">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          {/* Breadcrumbs */}
          <Breadcrumbs items={breadcrumbs} className="mb-2" />

          <div className="inline-flex items-center gap-1.5 bg-orange-100/70 border border-orange-200/70 px-2.5 py-0.5 rounded-full text-xs font-semibold text-orange-800 mb-2.5">
            <Shield className="w-3.5 h-3.5 text-orange-600" />
            Digital Personal Data Protection (DPDP) Act, 2023 Compliant
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
            {title}
          </h1>
          <p className="mt-1.5 text-sm sm:text-[14.5px] text-slate-600 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span>Last Updated: <strong className="text-slate-700">{lastUpdated}</strong></span>
            <span>•</span>
            <span>Applicable Law: <strong className="text-slate-700">Digital Personal Data Protection Act, 2023 &amp; Rules 2025</strong></span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-9 space-y-7 text-[14px] sm:text-[14.5px] leading-[1.65] text-slate-700">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">OmniChat Technologies</span>
            <span>•</span>
            <span>Trust &amp; Compliance Portal</span>
          </div>
          <div className="flex items-center gap-4 text-[11.5px]">
            <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }} className="hover:text-orange-600 transition-colors cursor-pointer text-slate-500">Privacy Policy</a>
            <a href="/terms" onClick={(e) => { e.preventDefault(); navigate('/terms'); }} className="hover:text-orange-600 transition-colors cursor-pointer text-slate-500">Terms of Service</a>
            <a href="/cookies" onClick={(e) => { e.preventDefault(); navigate('/cookies'); }} className="hover:text-orange-600 transition-colors cursor-pointer text-slate-500">Cookie Policy</a>
            <a href="/grievance" onClick={(e) => { e.preventDefault(); navigate('/grievance'); }} className="hover:text-orange-600 transition-colors cursor-pointer text-slate-500">DPDP Grievance Officer</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
export default LegalLayout;
