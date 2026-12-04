import React, { useState } from 'react';
import { useRouter } from '../../router/router';
import { useAuth } from '../../context/AuthContext';
import { isProduction, getDashboardUrl } from '../../utils/env';
import { SEOHead } from '../seo/SEOHead';
import { Breadcrumbs } from '../seo/Breadcrumbs';
import { getSEOForPath, BreadcrumbItem, PageSEOConfig } from '../seo/seoData';
import './public.css';

interface PublicLayoutProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  canonicalUrl?: string;
  breadcrumbs?: BreadcrumbItem[];
  schemaType?: PageSEOConfig['schemaType'];
  softwareName?: string;
  showBreadcrumbs?: boolean;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  children,
  title,
  description,
  canonicalUrl,
  breadcrumbs,
  schemaType,
  softwareName,
  showBreadcrumbs = true,
}) => {
  const { path, navigate } = useRouter();
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const defaultSEO = getSEOForPath(path);
  const effectiveBreadcrumbs = breadcrumbs || defaultSEO.breadcrumbs;

  const loginUrl = isProduction() ? `${getDashboardUrl()}/login` : '/login';
  const signupUrl = isProduction() ? `${getDashboardUrl()}/signup` : '/signup';
  const appUrl = isProduction() ? `${getDashboardUrl()}/app` : '/app';

  const navLink = (href: string, label: string) => (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        setMobileOpen(false);
        navigate(href);
      }}
      className="pub-nav-link"
    >
      {label}
    </a>
  );

  const footerLink = (href: string, label: string) => {
    if (href.startsWith('/documentation')) {
      return (
        <li>
          <a href={href}>{label}</a>
        </li>
      );
    }
    return (
      <li>
        <a
          href={href}
          onClick={(e) => {
            e.preventDefault();
            navigate(href);
          }}
        >
          {label}
        </a>
      </li>
    );
  };

  return (
    <div className="pub-root">
      <SEOHead
        title={title}
        description={description}
        canonicalUrl={canonicalUrl}
        breadcrumbs={effectiveBreadcrumbs}
        schemaType={schemaType}
        softwareName={softwareName}
      />

      {/* ── HEADER ── */}
      <header className="pub-header">
        <div className="pub-wrap pub-header-inner">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="pub-logo"
            aria-label="OmniChat home"
          >
            <span className="pub-logo-mark">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </span>
            <span className="pub-logo-text">
              <span className="pub-logo-name">OmniChat</span>
              <span className="pub-logo-tag">Chat • Automate • Grow</span>
            </span>
          </a>

          <nav className={`pub-nav ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
            {navLink('/product/ai-agent', 'Product')}
            {navLink('/solutions/ecommerce', 'Solutions')}
            {navLink('/product/live-chat', 'Live Chat')}
            {navLink('/resources/help-center', 'Resources')}
            <a
              href="/#cta"
              onClick={(e) => {
                e.preventDefault();
                setMobileOpen(false);
                navigate('/');
                setTimeout(() => document.getElementById('cta')?.scrollIntoView({ behavior: 'smooth' }), 100);
              }}
              className="pub-nav-link"
            >
              Pricing
            </a>
          </nav>

          <div className="pub-header-actions">
            {isAuthenticated ? (
              <button onClick={() => navigate(appUrl)} className="pub-btn pub-btn-outline">
                Dashboard
              </button>
            ) : (
              <button onClick={() => navigate(loginUrl)} className="pub-btn pub-btn-outline">
                Log in
              </button>
            )}
            <button onClick={() => navigate(signupUrl)} className="pub-btn pub-btn-primary">
              Start Free
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ width: 14, height: 14 }}
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <button
              className="pub-menu-btn"
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* ── BREADCRUMBS BAR (VISIBLE & CRAWLABLE) ── */}
      {showBreadcrumbs && effectiveBreadcrumbs && effectiveBreadcrumbs.length > 1 && (
        <div style={{ background: '#FAF9F6', borderBottom: '1px solid #f1f0ea', padding: '10px 0' }}>
          <div className="pub-wrap">
            <Breadcrumbs items={effectiveBreadcrumbs} />
          </div>
        </div>
      )}

      {/* ── MAIN ── */}
      <main className="pub-main">{children}</main>

      {/* ── FOOTER (MATCHES HOMEPAGE) ── */}
      <footer className="site-footer" id="site-footer">
        <div className="pub-wrap">
          <div className="foot-grid">
            {/* Brand */}
            <div className="foot-brand">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
                className="logo"
                aria-label="OmniChat home"
              >
                <span className="logo-mark">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ width: 20, height: 20 }}
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </span>
                <span className="logo-text">
                  <span className="logo-name">OmniChat</span>
                  <span className="logo-tag">Chat • Automate • Grow</span>
                </span>
              </a>
              <p>AI-Powered Customer Communication for Modern Businesses.</p>
              <div className="foot-trust-note" style={{ fontSize: '13px', color: '#6b7280', marginTop: '12px' }}>
                Enterprise security, DPDP compliant data protection, and 99.9% uptime.
              </div>
            </div>

            {/* Product */}
            <div className="foot-col">
              <h5>Product</h5>
              <ul>
                {footerLink('/product/ai-agent', 'AI Agent')}
                {footerLink('/product/live-chat', 'Live Chat')}
                {footerLink('/product/knowledge-base', 'Knowledge Base')}
                {footerLink('/product/automations', 'Automations')}
                {footerLink('/product/crm', 'CRM')}
                {footerLink('/product/analytics', 'Analytics')}
              </ul>
            </div>

            {/* Solutions */}
            <div className="foot-col">
              <h5>Solutions</h5>
              <ul>
                {footerLink('/solutions/ecommerce', 'E-commerce')}
                {footerLink('/solutions/education', 'Education')}
                {footerLink('/solutions/healthcare', 'Healthcare')}
                {footerLink('/solutions/real-estate', 'Real Estate')}
                {footerLink('/solutions/agencies', 'Agencies')}
                {footerLink('/solutions/local-business', 'Local Business')}
              </ul>
            </div>

            {/* Resources */}
            <div className="foot-col">
              <h5>Resources</h5>
              <ul>
                {footerLink('/resources/help-center', 'Help Center')}
                {footerLink('/documentation/', 'Documentation')}
                {footerLink('/resources/blog', 'Blog')}
                {footerLink('/resources/api', 'API')}
                {footerLink('/resources/status', 'Status')}
              </ul>
            </div>

            {/* Company */}
            <div className="foot-col">
              <h5>Company</h5>
              <ul>
                {footerLink('/company/about', 'About')}
                {footerLink('/company/contact', 'Contact')}
                {footerLink('/company/security', 'Security')}
                {footerLink('/company/careers', 'Careers')}
              </ul>
            </div>

            {/* Legal */}
            <div className="foot-col">
              <h5>Legal &amp; Compliance</h5>
              <ul>
                {footerLink('/privacy', 'Privacy Policy')}
                {footerLink('/terms', 'Terms of Service')}
                {footerLink('/cookies', 'Cookie Policy')}
                {footerLink('/grievance', 'DPDP Grievance Redressal')}
              </ul>
            </div>
          </div>

          <div className="foot-bottom">
            <span>© 2026 OmniChat. All rights reserved.</span>
            <span>Made with <span className="heart">❤</span> in India</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
