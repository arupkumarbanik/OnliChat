import React, { useState, useMemo } from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import { HELP_CATEGORIES, ALL_ARTICLES, HelpArticle } from '../../../data/helpArticles';
import '../public.css';

export const HelpCenterPage: React.FC = () => {
  const { navigate } = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  // Filter articles in real-time across all 76 documentation articles
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_ARTICLES.filter(
      (a) => a.title.toLowerCase().includes(q) || a.category.toLowerCase().includes(q) || a.id.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const quickLinks = [
    { title: 'Creating your account', id: 'creating-an-account' },
    { title: 'Setting up your first website', id: 'first-website-setup' },
    { title: 'Installing the chat widget', id: 'installing-the-chat-widget' },
    { title: 'Training your AI Agent', id: 'how-ai-agent-works' },
    { title: 'How the AI learns from your content', id: 'knowledge-grounding' },
    { title: 'Troubleshooting widget issues', id: 'widget-not-appearing' },
  ];

  return (
    <PublicLayout
      title="Help Center & Knowledge Guides | OmniChat"
      description="Browse setup guides, troubleshooting articles, and walkthroughs for OmniChat's chat widget, AI agent, live inbox, and automations."
      canonicalUrl="https://omnichat.example/resources/help-center"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Resources', href: '/resources/help-center' },
        { label: 'Help Center' },
      ]}
      schemaType="article"
    >
      {/* ── HERO ── */}
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Help Center &amp; Knowledge</div>
          <h1>How can we <span className="accent">help you?</span></h1>
          <p className="lead">
            Search our comprehensive documentation of 76 guides or browse by topic below.
          </p>

          {/* Search Box */}
          <div style={{ maxWidth: 580, margin: '0 auto', position: 'relative' }}>
            <div style={{ position: 'relative' }}>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across all 76 documentation articles…"
                className="pub-form-input"
                style={{ paddingLeft: 46, fontSize: 16, height: 50, borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}
                autoComplete="off"
              />
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ea580c"
                strokeWidth="2.2"
                style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', width: 20, height: 20, pointerEvents: 'none' }}
              >
                <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
              </svg>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 16 }}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Live Search Dropdown */}
            {searchQuery.trim().length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: 8,
                  background: '#ffffff',
                  borderRadius: 12,
                  boxShadow: '0 12px 36px rgba(0,0,0,0.15)',
                  border: '1px solid #e5e7eb',
                  maxHeight: 380,
                  overflowY: 'auto',
                  zIndex: 50,
                  textAlign: 'left',
                }}
              >
                <div style={{ padding: '10px 16px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', borderBottom: '1px solid #f3f4f6' }}>
                  {searchResults.length} matching {searchResults.length === 1 ? 'article' : 'articles'}
                </div>
                {searchResults.length === 0 ? (
                  <div style={{ padding: '24px 16px', textAlign: 'center', color: '#6b7280' }}>
                    No documentation articles match &ldquo;{searchQuery}&rdquo;. Try another term or view the full documentation.
                  </div>
                ) : (
                  searchResults.map((art: HelpArticle) => (
                    <a
                      key={art.id}
                      href={`/documentation/index.html#${art.id}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        borderBottom: '1px solid #f9fafb',
                        color: '#1f2937',
                        textDecoration: 'none',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#fef3eb')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{art.title}</div>
                        <div style={{ fontSize: 11.5, color: '#9ca3af', textTransform: 'capitalize', marginTop: 2 }}>Category: {art.category.replace('-', ' ')}</div>
                      </div>
                      <span style={{ fontSize: 12, color: '#ea580c', fontWeight: 600 }}>Open Guide &rarr;</span>
                    </a>
                  ))
                )}
                <div style={{ padding: '10px 16px', background: '#faf9f6', borderTop: '1px solid #f3f4f6', textAlign: 'center' }}>
                  <a href="/documentation/index.html" style={{ fontSize: 13, color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>
                    Browse all 76 articles in Documentation Portal &rarr;
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Quick links pill row */}
          <div style={{ marginTop: 24, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 600 }}>Popular:</span>
            {quickLinks.map((q) => (
              <a
                key={q.id}
                href={`/documentation/index.html#${q.id}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12.5,
                  padding: '5px 12px',
                  borderRadius: 20,
                  background: '#ffffff',
                  border: '1px solid #e5e7eb',
                  color: '#374151',
                  textDecoration: 'none',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#ea580c';
                  e.currentTarget.style.color = '#ea580c';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e5e7eb';
                  e.currentTarget.style.color = '#374151';
                }}
              >
                {q.title}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── BROWSE BY CATEGORY ── */}
      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <span className="pub-section-tag">Documentation Categories</span>
            <h2>Browse Help by Topic</h2>
            <p>Direct links to step-by-step guides, configuration references, and troubleshooting.</p>
          </div>

          <div className="pub-solutions-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
            {HELP_CATEGORIES.map((cat) => (
              <div
                className="pub-solution-card"
                key={cat.id}
                style={{
                  background: '#ffffff',
                  borderRadius: 16,
                  border: '1px solid #e5e7eb',
                  padding: 24,
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <span style={{ fontSize: 30, lineHeight: 1 }}>{cat.icon}</span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#1f2937' }}>{cat.title}</h3>
                    <p style={{ margin: 0, fontSize: 12.5, color: '#6b7280', marginTop: 2 }}>{cat.description}</p>
                  </div>
                </div>

                <div style={{ height: 1, background: '#f3f4f6', margin: '12px 0 16px' }} />

                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                  {cat.featuredArticles.map((art) => (
                    <li key={art.id}>
                      <a
                        href={`/documentation/index.html#${art.id}`}
                        style={{
                          display: 'flex',
                          alignItems: 'baseline',
                          gap: 6,
                          fontSize: 13.5,
                          color: '#374151',
                          textDecoration: 'none',
                          lineHeight: 1.4,
                          transition: 'color 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#ea580c';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#374151';
                        }}
                      >
                        <span style={{ color: '#ea580c', fontWeight: 700 }}>&rarr;</span>
                        <span>{art.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>

                <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #f9fafb' }}>
                  <a
                    href={`/documentation/index.html#${cat.id}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#ea580c',
                      textDecoration: 'none',
                    }}
                  >
                    View all in {cat.title} &rarr;
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── STILL NEED HELP CTA ── */}
      <section className="pub-section-alt">
        <div className="pub-wrap" style={{ textAlign: 'center' }}>
          <h2 style={{ fontWeight: 800, fontSize: 30, marginBottom: 12, color: '#1f2937' }}>Still need assistance?</h2>
          <p style={{ color: '#6b7280', marginBottom: 28, fontSize: 16, maxWidth: 540, margin: '0 auto 28px' }}>
            Our customer support specialists are ready to help you configure your AI Agent, embed the widget, or troubleshoot your workflow.
          </p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => navigate('/company/contact')} className="pub-btn pub-btn-primary">
              Contact Support Team
            </button>
            <a href="/documentation/index.html" className="pub-btn pub-btn-outline" style={{ display: 'inline-flex', alignItems: 'center' }}>
              Open Full Documentation Portal
            </a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default HelpCenterPage;
