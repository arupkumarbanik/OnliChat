import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const KnowledgeBasePage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="AI Knowledge Base & Customer Support | OmniChat"
      description="Train your AI support on website pages, PDFs, DOCX files, and custom FAQs. Ground AI answers in verified business knowledge with zero hallucinations."
      canonicalUrl="https://omnichat.example/product/knowledge-base"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Product', href: '/product/knowledge-base' },
        { label: 'Knowledge Base' },
      ]}
      schemaType="product"
      softwareName="OmniChat Knowledge Base"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Knowledge Base</div>
          <h1>Train Your AI With Your <span className="accent">Business Knowledge</span></h1>
          <p className="lead">
            OmniChat learns from your website pages, PDF documents, DOCX files, and custom FAQs — so it can answer your customers accurately and confidently.
          </p>
          <div className="hero-ctas">
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">Build Your Knowledge Base</button>
            <button onClick={() => navigate('/product/ai-agent')} className="pub-btn pub-btn-outline">See AI Agent</button>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>Knowledge Sources</h2>
            <p>Multiple ways to teach your AI about your business.</p>
          </div>
          <div className="pub-feat-grid">
            {[
              { title: 'Website Crawler', desc: 'Add your website URL and OmniChat automatically crawls and indexes your pages. Re-crawl any time to keep knowledge fresh.' },
              { title: 'PDF & Documents', desc: 'Upload product manuals, policy documents, pricing guides, and any PDF or DOCX file you have.' },
              { title: 'FAQ Builder', desc: 'Create structured Q&A entries for your most common questions with precise, controlled answers.' },
              { title: 'Custom Text Entries', desc: 'Add free-text knowledge blocks for product descriptions, processes, or any business information.' },
              { title: 'Auto-Sync', desc: 'Schedule automatic re-crawls so your AI always reflects your latest website content.' },
              { title: 'Source Attribution', desc: 'The AI cites which knowledge source it used, making answers transparent and trustworthy.' },
            ].map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /><path d="M9 13h6M9 17h6M9 9h1" />
                  </svg>
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pub-section-alt">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>Keep Your AI Accurate</h2>
            <p>Manage, preview, and update your knowledge base from the dashboard.</p>
          </div>
          <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center' }}>
            <p style={{ fontSize: 16, color: '#4b5563', lineHeight: 1.7 }}>
              Every piece of knowledge in OmniChat can be reviewed, edited, or removed at any time. Preview how the AI responds before going live, and fine-tune answers until they're perfect.
            </p>
          </div>
        </div>
      </section>

      {/* Related Products */}
      <section className="pub-section" style={{ background: '#FAF9F6', borderTop: '1px solid #e5e7eb' }}>
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>Explore Connected OmniChat Products</h2>
            <p>Put your business knowledge to work across every customer communication channel.</p>
          </div>
          <div className="pub-feat-grid">
            <div className="pub-feat-card">
              <h3>AI Support Agent</h3>
              <p>Turn your knowledge base into an autonomous 24/7 customer service agent.</p>
              <a href="/product/ai-agent" onClick={(e) => { e.preventDefault(); navigate('/product/ai-agent'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore AI Agent →</a>
            </div>
            <div className="pub-feat-card">
              <h3>Live Chat Software</h3>
              <p>Equip your human support team with instant knowledge search during live chats.</p>
              <a href="/product/live-chat" onClick={(e) => { e.preventDefault(); navigate('/product/live-chat'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Live Chat →</a>
            </div>
            <div className="pub-feat-card">
              <h3>Automations</h3>
              <p>Trigger intelligent workflows and auto-replies using knowledge base answers.</p>
              <a href="/product/automations" onClick={(e) => { e.preventDefault(); navigate('/product/automations'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Automations →</a>
            </div>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-cta-banner">
            <h2>Start building your knowledge base</h2>
            <p>Your AI is only as good as what it knows. Teach it well.</p>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-white">Get Started Free</button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default KnowledgeBasePage;
