import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const LiveChatPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="Live Chat Software for Websites | OmniChat"
      description="Modern live chat software with real-time visitor presence, unified team inbox, and instant AI-to-human handoff with full conversation history."
      canonicalUrl="https://omnichat.example/product/live-chat"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Product', href: '/product/live-chat' },
        { label: 'Live Chat' },
      ]}
      schemaType="product"
      softwareName="OmniChat Live Chat"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Live Chat</div>
          <h1>Human Support When It <span className="accent">Matters Most</span></h1>
          <p className="lead">
            Your team can take over any conversation from the AI with full context — so customers never have to repeat themselves.
          </p>
          <div className="hero-ctas">
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">Start Free</button>
            <button onClick={() => navigate('/product/ai-agent')} className="pub-btn pub-btn-outline">See AI Agent</button>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>Live Inbox Features</h2>
            <p>Everything your support team needs in one place.</p>
          </div>
          <div className="pub-feat-grid">
            {[
              { title: 'Unified Inbox', desc: 'See all conversations from all websites in a single live inbox with real-time updates.' },
              { title: 'Full Conversation Context', desc: 'When you take over from the AI, you get the complete conversation history instantly.' },
              { title: 'Real-time Visitor Presence', desc: 'See which visitors are online on your website right now and proactively reach out.' },
              { title: 'Quick Replies', desc: 'Use saved responses and templates to answer common questions in seconds.' },
              { title: 'Agent Assignment', desc: 'Assign conversations to specific team members and track response times.' },
              { title: 'Mobile Ready', desc: 'Respond to customer chats from any device using your OmniChat dashboard.' },
            ].map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1Z" />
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
            <h2>AI + Human: The Best of Both Worlds</h2>
            <p>Let the AI handle routine questions while your team focuses on high-value conversations.</p>
          </div>
          <div style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
            <p style={{ fontSize: 16, color: '#4b5563', lineHeight: 1.8, marginBottom: 28 }}>
              OmniChat doesn't replace your team — it empowers them. The AI resolves up to 80% of common questions, leaving your agents free to handle nuanced sales inquiries and complex support tickets.
            </p>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">Try It Free Today</button>
          </div>
        </div>
      </section>

      {/* Related Products */}
      <section className="pub-section" style={{ background: '#FAF9F6', borderTop: '1px solid #e5e7eb' }}>
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>Explore Connected OmniChat Products</h2>
            <p>Enhance live chat with artificial intelligence, lead pipelines, and performance metrics.</p>
          </div>
          <div className="pub-feat-grid">
            <div className="pub-feat-card">
              <h3>AI Support Agent</h3>
              <p>24/7 automated answers trained on your website content and documents.</p>
              <a href="/product/ai-agent" onClick={(e) => { e.preventDefault(); navigate('/product/ai-agent'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore AI Agent →</a>
            </div>
            <div className="pub-feat-card">
              <h3>Customer CRM & Leads</h3>
              <p>Capture contact details, lead scores, and lifecycle stages from live chats.</p>
              <a href="/product/crm" onClick={(e) => { e.preventDefault(); navigate('/product/crm'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore CRM →</a>
            </div>
            <div className="pub-feat-card">
              <h3>Support Analytics</h3>
              <p>Track first response times, conversation volume, and visitor engagement.</p>
              <a href="/product/analytics" onClick={(e) => { e.preventDefault(); navigate('/product/analytics'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Analytics →</a>
            </div>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-cta-banner">
            <h2>Ready to talk to your website visitors?</h2>
            <p>Set up in under 5 minutes. No credit card required.</p>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-white">Get Started Free</button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default LiveChatPage;
