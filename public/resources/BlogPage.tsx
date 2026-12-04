import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const BlogPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="Customer Support & AI Growth Blog | OmniChat"
      description="Actionable insights, tutorials, and industry best practices on live chat, AI support agents, lead conversion, and customer communication."
      canonicalUrl="https://omnichat.example/resources/blog"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Resources', href: '/resources/blog' },
        { label: 'Blog' },
      ]}
      schemaType="article"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Blog</div>
          <h1>Insights for <span className="accent">Growing Businesses</span></h1>
          <p className="lead">Tips, guides, and stories from the OmniChat team on customer support, AI, and business growth.</p>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap" style={{ textAlign: 'center' }}>
          <div className="pub-badge-soon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 14, height: 14 }}>
              <circle cx="12" cy="12" r="10" /><path d="M12 8v4l3 3" />
            </svg>
            Coming Soon
          </div>
          <h2 style={{ fontWeight: 800, fontSize: 32, margin: '16px 0 14px' }}>Our Blog Is Coming Soon</h2>
          <p style={{ fontSize: 16, color: '#6b7280', maxWidth: 520, margin: '0 auto 32px', lineHeight: 1.7 }}>
            We're working on useful articles covering customer support best practices, AI automation guides, and growth stories from OmniChat users.
          </p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">Get Notified When We Launch</button>
            <button onClick={() => navigate('/resources/help-center')} className="pub-btn pub-btn-outline">Visit Help Center</button>
          </div>
        </div>
      </section>

      <section className="pub-section-alt">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>Topics We'll Cover</h2>
            <p>Here's what's coming to the OmniChat blog.</p>
          </div>
          <div className="pub-feat-grid">
            {[
              { title: 'Customer Support', desc: 'Best practices for managing live chat, reducing response times, and improving satisfaction.' },
              { title: 'AI Automation', desc: 'How to train your AI Agent, build automation workflows, and get the most from your knowledge base.' },
              { title: 'Lead Generation', desc: 'Turning website visitors into leads through strategic chat engagement and proactive messaging.' },
              { title: 'Business Growth', desc: 'Stories and case studies from businesses using OmniChat to grow their customer base.' },
            ].map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6" /><path d="M9 13h6M9 17h4" />
                  </svg>
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default BlogPage;
