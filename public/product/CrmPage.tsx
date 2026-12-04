import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const CrmPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="Customer Support CRM & Lead Management | OmniChat"
      description="Capture, qualify, and manage sales leads directly from live chat conversations. Track visitor lifecycle stages, lead scores, and customer details."
      canonicalUrl="https://omnichat.example/product/crm"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Product', href: '/product/crm' },
        { label: 'CRM & Leads' },
      ]}
      schemaType="product"
      softwareName="OmniChat CRM & Leads"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">CRM &amp; Leads</div>
          <h1>Turn Conversations Into <span className="accent">Qualified Leads</span></h1>
          <p className="lead">
            Every chat is a business opportunity. OmniChat captures visitor details, qualifies leads, and keeps your pipeline organised automatically.
          </p>
          <div className="hero-ctas">
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">Start Capturing Leads</button>
            <button onClick={() => navigate('/product/ai-agent')} className="pub-btn pub-btn-outline">See AI Agent</button>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>Lead Management Features</h2>
            <p>From first contact to qualified lead — without leaving OmniChat.</p>
          </div>
          <div className="pub-feat-grid">
            {[
              { title: 'Automatic Lead Capture', desc: 'When visitors share their name, email, or phone in chat, they\'re automatically saved as leads.' },
              { title: 'Lead Profiles', desc: 'Every lead gets a profile with conversation history, contact details, and visit data.' },
              { title: 'Lead Qualification', desc: 'Mark leads as qualified, unqualified, or in-progress to keep your pipeline clean.' },
              { title: 'Export & Download', desc: 'Export your leads list to CSV for use in your existing CRM or email marketing tools.' },
              { title: 'Conversation Linking', desc: 'Every lead is linked back to their exact chat conversation for full context.' },
              { title: 'Team Notes', desc: 'Add internal notes to lead profiles so your team stays aligned on follow-ups.' },
            ].map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="9" cy="7" r="3.2" /><path d="M2.5 21v-1.5A4.5 4.5 0 0 1 7 15h4a4.5 4.5 0 0 1 4.5 4.5V21" /><circle cx="17.5" cy="8" r="2.6" /><path d="M16.5 15.2A4 4 0 0 1 21.5 19v2" />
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
            <p>Combine lead generation with live human assistance, automations, and deep analytics.</p>
          </div>
          <div className="pub-feat-grid">
            <div className="pub-feat-card">
              <h3>Live Chat Software</h3>
              <p>Close leads in real time with high-velocity human chat support and visitor presence.</p>
              <a href="/product/live-chat" onClick={(e) => { e.preventDefault(); navigate('/product/live-chat'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Live Chat →</a>
            </div>
            <div className="pub-feat-card">
              <h3>Customer Analytics</h3>
              <p>Measure conversion rates from visitor sessions to qualified leads over time.</p>
              <a href="/product/analytics" onClick={(e) => { e.preventDefault(); navigate('/product/analytics'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore Analytics →</a>
            </div>
            <div className="pub-feat-card">
              <h3>AI Support Agent</h3>
              <p>Let AI proactively qualify leads and book follow-up calls 24/7 on your website.</p>
              <a href="/product/ai-agent" onClick={(e) => { e.preventDefault(); navigate('/product/ai-agent'); }} className="learn" style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}>Explore AI Agent →</a>
            </div>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-cta-banner">
            <h2>Your best leads are already on your website</h2>
            <p>Start capturing them before they leave.</p>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-white">Get Started Free</button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default CrmPage;
