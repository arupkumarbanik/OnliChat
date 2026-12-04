import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const SecurityPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="Security Architecture & Data Protection | OmniChat"
      description="Explore OmniChat's security measures: end-to-end data encryption in transit and at rest, role-based access control, and privacy compliance."
      canonicalUrl="https://omnichat.example/company/security"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Company', href: '/company/security' },
        { label: 'Security' },
      ]}
      schemaType="organization"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Security</div>
          <h1>Your Data Is <span className="accent">Safe With Us</span></h1>
          <p className="lead">
            OmniChat is built with security as a foundational principle. Your data and your customers' data are protected at every layer.
          </p>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>How We Protect Your Data</h2>
            <p>Security measures built into every layer of OmniChat.</p>
          </div>
          <div className="pub-feat-grid">
            {[
              { title: 'Encryption in Transit', desc: 'All data is transmitted over TLS 1.2+ encrypted connections. No plain-text data ever travels over the network.' },
              { title: 'Encryption at Rest', desc: 'Data stored in our databases and file storage is encrypted at rest using industry-standard AES-256 encryption.' },
              { title: 'Password Security', desc: 'User passwords are hashed using scrypt KDF with cryptographically random salts — never stored in plain text.' },
              { title: 'DPDP Act Compliance', desc: 'OmniChat is designed to comply with India\'s Digital Personal Data Protection Act, 2023 and DPDP Rules, 2025.' },
              { title: 'Data Isolation', desc: 'Each workspace\'s data is strictly isolated. Your knowledge base and conversations are never shared with other businesses.' },
              { title: 'Access Controls', desc: 'Role-based access controls ensure team members can only access the data they need for their specific role.' },
            ].map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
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
            <h2>Infrastructure & Reliability</h2>
          </div>
          <div style={{ maxWidth: 720, margin: '0 auto', display: 'grid', gap: 14 }}>
            {[
              'Hosted on Google Cloud with automated daily backups',
              'Firestore database with real-time synchronisation and redundancy',
              'Automatic failover and 99.9% uptime target across all core services',
              'Regular security reviews of our codebase and infrastructure',
              'Third-party dependencies monitored for known vulnerabilities',
              'Principle of least privilege applied to all internal system access',
            ].map((item) => (
              <div key={item} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '16px 22px', background: '#fff', borderRadius: 12, border: '1.5px solid #e5e7eb' }}>
                <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#fdece0', color: '#ea580c', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0 }}>✓</span>
                <p style={{ margin: 0, fontSize: 14.5, color: '#374151' }}>{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center' }}>
            <h2 style={{ fontWeight: 800, fontSize: 28, marginBottom: 14 }}>Questions About Security?</h2>
            <p style={{ color: '#6b7280', marginBottom: 28 }}>
              If you have a security concern, vulnerability report, or data protection question, please contact our dedicated security team.
            </p>
            <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href="mailto:help@omnichat.example" className="pub-btn pub-btn-primary">help@omnichat.example</a>
              <button onClick={() => navigate('/privacy')} className="pub-btn pub-btn-outline">Read Privacy Policy</button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default SecurityPage;
