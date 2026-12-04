import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const AboutPage: React.FC = () => {
  const { navigate } = useRouter();
  const values = [
    { title: 'Customer First', desc: 'Every feature we build starts with one question: does this make life easier for our users and their customers?' },
    { title: 'Simple by Default', desc: 'Powerful software shouldn\'t require a manual. We design for ease of use without sacrificing capability.' },
    { title: 'Honest & Transparent', desc: 'We say what we do and do what we say — with our product, pricing, and the data our users trust us with.' },
    { title: 'Built for India', desc: 'OmniChat is built to serve the scale, diversity, and ambition of Indian businesses — and compliant with Indian data protection law.' },
  ];

  return (
    <PublicLayout
      title="About OmniChat | Our Mission & Platform"
      description="Learn about OmniChat's mission to make enterprise-grade AI customer communication accessible, reliable, and human-friendly for modern businesses."
      canonicalUrl="https://omnichat.example/company/about"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Company', href: '/company/about' },
        { label: 'About' },
      ]}
      schemaType="organization"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">About Us</div>
          <h1>We're Building the Future of <span className="accent">Customer Communication</span></h1>
          <p className="lead">
            OmniChat is an AI-powered customer support platform that helps businesses answer questions, capture leads, and delight customers — automatically.
          </p>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <h2 style={{ fontSize: 30, fontWeight: 800, marginBottom: 20 }}>Our Mission</h2>
            <p style={{ fontSize: 17, color: '#4b5563', lineHeight: 1.8, marginBottom: 20 }}>
              Every business deserves a 24/7 customer support team — not just the ones that can afford it. OmniChat makes it possible for any business, from a local shop to a growing SaaS company, to give their website visitors instant, accurate answers.
            </p>
            <p style={{ fontSize: 17, color: '#4b5563', lineHeight: 1.8 }}>
              We combine AI-powered conversation handling with a human live chat inbox, a powerful knowledge base, workflow automations, and a built-in CRM — so you have everything you need to support and grow your customer base in one place.
            </p>
          </div>
        </div>
      </section>

      <section className="pub-section-alt">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>What We Stand For</h2>
            <p>The principles that guide every decision we make.</p>
          </div>
          <div className="pub-feat-grid">
            {values.map((v) => (
              <div className="pub-feat-card" key={v.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 21s-7.5-4.6-9.3-9.4A5 5 0 0 1 12 6.4a5 5 0 0 1 9.3 5.2C19.5 16.4 12 21 12 21Z" />
                  </svg>
                </div>
                <h3>{v.title}</h3>
                <p>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div style={{ maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
            <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 14 }}>Made with ❤ in India</h2>
            <p style={{ fontSize: 16, color: '#6b7280', lineHeight: 1.7, marginBottom: 32 }}>
              OmniChat is built and maintained by a small, passionate team. We're fully compliant with India's Digital Personal Data Protection Act, 2023 and designed to meet the needs of modern Indian businesses.
            </p>
            <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">Start Free Today</button>
              <button onClick={() => navigate('/company/contact')} className="pub-btn pub-btn-outline">Get In Touch</button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default AboutPage;
