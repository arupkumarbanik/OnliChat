import React, { useState } from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const ApiPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="Developer REST API & Integrations | OmniChat"
      description="Integrate OmniChat into your applications with our developer REST API. Access conversations, visitor events, lead data, and automated webhooks."
      canonicalUrl="https://omnichat.example/resources/api"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Resources', href: '/resources/api' },
        { label: 'API' },
      ]}
      schemaType="article"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Developer API</div>
          <h1>Build on Top of <span className="accent">OmniChat</span></h1>
          <p className="lead">
            Integrate OmniChat into your own applications, automate workflows, and access conversation data via our REST API.
          </p>
          <div className="hero-ctas">
            <a href="/documentation/" className="pub-btn pub-btn-primary">View Full Documentation</a>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-outline">Get Your API Key</button>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'start' }}>
            <div>
              <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 16 }}>REST API</h2>
              <p style={{ color: '#6b7280', lineHeight: 1.7, marginBottom: 24 }}>
                OmniChat provides a REST API for developers who want to integrate chat functionality, access conversation data, or build custom automations.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  'Retrieve conversations and messages',
                  'Manage leads and contact data',
                  'Trigger automations programmatically',
                  'Access analytics and reporting data',
                  'Manage knowledge base content',
                  'Configure workspace settings',
                ].map((item) => (
                  <div key={item} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14.5, color: '#374151' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ea580c', flexShrink: 0 }} />
                    {item}
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 28 }}>
                <div className="pub-info-box">
                  <strong>API documentation</strong> is available at <a href="/documentation/" style={{ color: '#ea580c' }}>/documentation</a>. Your API key can be found in Settings after signing up.
                </div>
              </div>
            </div>
            <div>
              <div className="pub-code-block">
                <span className="c-comment"># Get recent conversations</span>{'\n'}
                <span className="c-keyword">curl</span> -X GET \{'\n'}
                {'  '}<span className="c-string">https://api.omnichat.example/v1/conversations</span> \{'\n'}
                {'  '}-H <span className="c-string">"Authorization: Bearer YOUR_API_KEY"</span> \{'\n'}
                {'  '}-H <span className="c-string">"Content-Type: application/json"</span>{'\n\n'}
                <span className="c-comment"># Response</span>{'\n'}
                {'{'}
                {'\n  '}<span className="c-key">"conversations"</span>: [{'\n'}
                {'    '}{'{'}{'\n'}
                {'      '}<span className="c-key">"id"</span>: <span className="c-string">"conv_abc123"</span>,{'\n'}
                {'      '}<span className="c-key">"status"</span>: <span className="c-string">"open"</span>,{'\n'}
                {'      '}<span className="c-key">"visitor"</span>: {'{'}...{'}'}{'\n'}
                {'    '}{'}'}{'\n'}
                {'  '}]{'\n'}
                {'}'}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pub-section-alt">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>What You Can Build</h2>
          </div>
          <div className="pub-feat-grid">
            {[
              { title: 'CRM Integrations', desc: 'Push lead and conversation data into your existing CRM automatically.' },
              { title: 'Custom Dashboards', desc: 'Pull analytics data into your own business intelligence tools.' },
              { title: 'Workflow Automations', desc: 'Trigger external actions when conversations are created or resolved.' },
              { title: 'Data Exports', desc: 'Access full conversation history and lead data for reporting.' },
            ].map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M16 18a2 2 0 0 1 2-2h.5a2 2 0 0 0 0-4H17a2 2 0 0 1-2-2 2 2 0 0 0-4 0 2 2 0 0 1-2 2h-.5a2 2 0 0 0 0 4H10a2 2 0 0 1 2 2 2 2 0 0 0 4 0Z" />
                  </svg>
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-cta-banner">
            <h2>Ready to integrate OmniChat?</h2>
            <p>Sign up for an account and get your API key from Settings.</p>
            <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-white">Sign Up Free</button>
              <a href="/documentation/index.html" className="pub-btn" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>Read the Docs</a>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default ApiPage;
