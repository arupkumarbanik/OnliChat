import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const AutomationsPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="No-Code Customer Support Automations | OmniChat"
      description="Automate repetitive customer support workflows with no-code triggers, conditions, and actions. Route conversations, send transcripts, and qualify leads."
      canonicalUrl="https://omnichat.example/product/automations"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Product', href: '/product/automations' },
        { label: 'Automations' },
      ]}
      schemaType="product"
      softwareName="OmniChat Automations"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Automations</div>
          <h1>Automate Conversations <span className="accent">Without Code</span></h1>
          <p className="lead">
            Create powerful WHEN → IF → THEN workflows that run automatically. Capture leads, route conversations, and send follow-ups — all on autopilot.
          </p>
          <div className="hero-ctas">
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">Start Automating</button>
            <button onClick={() => navigate('/product/ai-agent')} className="pub-btn pub-btn-outline">See AI Agent</button>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>What You Can Automate</h2>
            <p>Powerful automation rules built from a simple visual editor.</p>
          </div>
          <div className="pub-feat-grid">
            {[
              { title: 'Trigger on Events', desc: 'Start automations when a visitor opens a chat, submits contact info, or a conversation is created.' },
              { title: 'Conditional Logic', desc: 'Apply IF/ELSE conditions based on visitor data, conversation content, or time-based rules.' },
              { title: 'Auto-Reply Messages', desc: 'Send instant welcome messages, away messages, or targeted responses based on triggers.' },
              { title: 'Lead Assignment', desc: 'Automatically assign new conversations to specific agents or round-robin your team.' },
              { title: 'Tag & Categorise', desc: 'Auto-tag conversations by topic, source, or visitor attributes for easy filtering.' },
              { title: 'Workflow Chains', desc: 'Chain multiple actions together to build sophisticated multi-step customer journeys.' },
            ].map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 4.6 15a1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.5 1Z" />
                  </svg>
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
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
            <p>Connect automations to live chat channels, lead pipelines, and AI intelligence.</p>
          </div>
          <div className="pub-feat-grid">
            <div className="pub-feat-card">
              <h3>Live Chat Inbox</h3>
              <p>Route automated tickets directly to available human agents with live presence.</p>
              <a href="/product/live-chat" onClick={(e) => { e.preventDefault(); navigate('/product/live-chat'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Live Chat →</a>
            </div>
            <div className="pub-feat-card">
              <h3>Lead Management CRM</h3>
              <p>Automatically push conversation leads into CRM pipelines with lifecycle stages.</p>
              <a href="/product/crm" onClick={(e) => { e.preventDefault(); navigate('/product/crm'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore CRM →</a>
            </div>
            <div className="pub-feat-card">
              <h3>AI Customer Agent</h3>
              <p>Trigger generative AI answers within custom conditional routing workflows.</p>
              <a href="/product/ai-agent" onClick={(e) => { e.preventDefault(); navigate('/product/ai-agent'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore AI Agent →</a>
            </div>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-cta-banner">
            <h2>Let OmniChat work while you sleep</h2>
            <p>Automate repetitive tasks and focus on growing your business.</p>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-white">Get Started Free</button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default AutomationsPage;
