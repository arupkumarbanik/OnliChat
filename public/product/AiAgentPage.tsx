import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const AiAgentPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="AI Customer Support Agent | OmniChat"
      description="Deploy a 24/7 AI customer support agent trained on your website and documents. Answer visitor queries instantly, capture leads, and escalate complex issues."
      canonicalUrl="https://omnichat.example/product/ai-agent"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Product', href: '/product/ai-agent' },
        { label: 'AI Agent' },
      ]}
      schemaType="product"
      softwareName="OmniChat AI Agent"
    >
      {/* Hero */}
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">AI Agent</div>
          <h1>Your <span className="accent">24/7 AI-Powered</span> Support Agent</h1>
          <p className="lead">
            OmniChat's AI Agent learns from your website, documents, and FAQs to answer customer questions instantly — so your team can focus on what matters.
          </p>
          <div className="hero-ctas">
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">Start Free Today</button>
            <button onClick={() => navigate('/resources/help-center')} className="pub-btn pub-btn-outline">See Documentation</button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>What the AI Agent can do</h2>
            <p>Trained on your business content. Ready to answer anything.</p>
          </div>
          <div className="pub-feat-grid">
            {[
              { title: 'Website Crawling', desc: 'Automatically reads your website pages and keeps knowledge up-to-date as your content changes.' },
              { title: 'Document Training', desc: 'Upload PDFs, DOCX, and FAQ files — the AI learns your products, policies, and processes.' },
              { title: 'Instant Answers', desc: 'Responds to customer questions in seconds, 24 hours a day, 7 days a week.' },
              { title: 'Human Handoff', desc: 'Intelligently escalates complex queries to your live team with full conversation context.' },
              { title: 'Lead Capture', desc: 'Collects visitor names, emails, and phone numbers when conversations require follow-up.' },
              { title: 'Multi-Website Support', desc: 'Train separate AI agents for each website you manage, all from one dashboard.' },
            ].map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4" y="8" width="16" height="11" rx="2" /><circle cx="9" cy="13.5" r="1.3" /><circle cx="15" cy="13.5" r="1.3" /><path d="M12 8V4" /><circle cx="12" cy="3" r="1" />
                  </svg>
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="pub-section-alt">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>How it works</h2>
            <p>Set up your AI Agent in minutes — no technical skills required.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
            {[
              { step: '1', title: 'Connect your website', desc: 'Enter your URL and OmniChat crawls your pages automatically.' },
              { step: '2', title: 'Add your knowledge', desc: 'Upload documents, FAQs, or type in business information.' },
              { step: '3', title: 'Install the widget', desc: 'Copy one line of code into your website and go live.' },
              { step: '4', title: 'Watch it work', desc: 'The AI answers questions and you get alerts for every new lead.' },
            ].map((s) => (
              <div key={s.step} style={{ textAlign: 'center', padding: '28px 20px' }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#ea580c', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800, margin: '0 auto 16px' }}>{s.step}</div>
                <h3 style={{ fontWeight: 700, marginBottom: 8 }}>{s.title}</h3>
                <p style={{ fontSize: 14, color: '#6b7280' }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Related Products */}
      <section className="pub-section" style={{ background: '#FAF9F6', borderTop: '1px solid #e5e7eb' }}>
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>Explore Connected OmniChat Products</h2>
            <p>Seamlessly integrate live support, automation, and lead management.</p>
          </div>
          <div className="pub-feat-grid">
            <div className="pub-feat-card">
              <h3>Live Chat Software</h3>
              <p>Instant human handoff with full conversation history and live presence.</p>
              <a href="/product/live-chat" onClick={(e) => { e.preventDefault(); navigate('/product/live-chat'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Live Chat →</a>
            </div>
            <div className="pub-feat-card">
              <h3>Knowledge Base</h3>
              <p>Ground AI responses with official documents, URLs, and custom FAQs.</p>
              <a href="/product/knowledge-base" onClick={(e) => { e.preventDefault(); navigate('/product/knowledge-base'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Knowledge Base →</a>
            </div>
            <div className="pub-feat-card">
              <h3>No-Code Automations</h3>
              <p>Build WHEN → IF → THEN workflows to route conversations and qualify leads.</p>
              <a href="/product/automations" onClick={(e) => { e.preventDefault(); navigate('/product/automations'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Automations →</a>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-cta-banner">
            <h2>Ready to deploy your AI Agent?</h2>
            <p>Start free. No credit card required. Live in minutes.</p>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-white">Get Started Free</button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default AiAgentPage;
