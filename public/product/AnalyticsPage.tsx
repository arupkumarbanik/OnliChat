import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const AnalyticsPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="Customer Support Analytics | OmniChat"
      description="Gain actionable insights into visitor volume, conversation trends, AI resolution rates, and team response times with real-time support analytics."
      canonicalUrl="https://omnichat.example/product/analytics"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Product', href: '/product/analytics' },
        { label: 'Analytics' },
      ]}
      schemaType="product"
      softwareName="OmniChat Support Analytics"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Analytics</div>
          <h1>Know What's Happening <span className="accent">In Real Time</span></h1>
          <p className="lead">
            OmniChat's analytics give you a clear picture of visitor behaviour, conversation performance, lead conversion, and AI effectiveness — all in one dashboard.
          </p>
          <div className="hero-ctas">
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">View Your Analytics</button>
            <button onClick={() => navigate('/product/ai-agent')} className="pub-btn pub-btn-outline">See AI Agent</button>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>What You Can Measure</h2>
            <p>Data-driven decisions start with the right metrics.</p>
          </div>
          <div className="pub-feat-grid">
            {[
              { title: 'Visitor Analytics', desc: 'Track daily unique visitors, page views, device types, and geographic locations.' },
              { title: 'Conversation Metrics', desc: 'Monitor conversation volume, response times, resolution rates, and channel distribution.' },
              { title: 'Lead Funnel', desc: 'See how visitors move from first chat to captured lead to qualified opportunity.' },
              { title: 'AI Performance', desc: 'Track how often the AI resolves questions independently versus escalating to a human.' },
              { title: 'Agent Performance', desc: 'Measure individual agent response times, conversation counts, and customer satisfaction.' },
              { title: 'Time-Based Trends', desc: 'Compare metrics across custom date ranges to spot trends and seasonal patterns.' },
            ].map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3v18h18" /><rect x="7" y="12" width="3" height="6" /><rect x="12.5" y="8" width="3" height="10" /><rect x="18" y="5" width="3" height="13" />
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
            <p>Combine reporting with live human assistance, lead capture, and no-code rules.</p>
          </div>
          <div className="pub-feat-grid">
            <div className="pub-feat-card">
              <h3>Live Chat Software</h3>
              <p>Streamline human agent workflows and track team response metrics in real time.</p>
              <a href="/product/live-chat" onClick={(e) => { e.preventDefault(); navigate('/product/live-chat'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Live Chat →</a>
            </div>
            <div className="pub-feat-card">
              <h3>Customer CRM & Leads</h3>
              <p>Sync conversational lead events into CRM pipelines to measure sales ROI.</p>
              <a href="/product/crm" onClick={(e) => { e.preventDefault(); navigate('/product/crm'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore CRM →</a>
            </div>
            <div className="pub-feat-card">
              <h3>Automations Engine</h3>
              <p>Create trigger-based automations based on conversation volume and response thresholds.</p>
              <a href="/product/automations" onClick={(e) => { e.preventDefault(); navigate('/product/automations'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Automations →</a>
            </div>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-cta-banner">
            <h2>Make every decision with confidence</h2>
            <p>Analytics that help you grow, not just track.</p>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-white">Get Started Free</button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default AnalyticsPage;
