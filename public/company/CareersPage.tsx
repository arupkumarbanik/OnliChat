import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

export const CareersPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <PublicLayout
      title="Careers at OmniChat | Join Our Team"
      description="Join OmniChat and help shape the future of AI-driven customer communication, live chat infrastructure, and real-time collaboration tools."
      canonicalUrl="https://omnichat.example/company/careers"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Company', href: '/company/careers' },
        { label: 'Careers' },
      ]}
      schemaType="organization"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Careers</div>
          <h1>Build the Future of <span className="accent">Customer Support</span></h1>
          <p className="lead">
            We're a small, ambitious team building tools that help thousands of businesses support their customers better.
          </p>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, marginBottom: 64 }}>
            <div>
              <h2 style={{ fontSize: 26, fontWeight: 800, marginBottom: 14 }}>Why Join OmniChat?</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { emoji: '🚀', text: 'Work on a product used by real businesses every day' },
                  { emoji: '🧠', text: 'Deep exposure to AI, real-time systems, and product design' },
                  { emoji: '📍', text: 'Remote-first with flexibility to work from anywhere in India' },
                  { emoji: '🌱', text: 'Early-stage opportunity to shape the product and culture' },
                  { emoji: '💡', text: 'Small team — your ideas actually get built' },
                ].map((item) => (
                  <div key={item.text} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', padding: '16px 18px', background: '#fdf1e7', borderRadius: 12 }}>
                    <span style={{ fontSize: 20 }}>{item.emoji}</span>
                    <p style={{ margin: 0, fontSize: 14.5, color: '#374151' }}>{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h2 style={{ fontSize: 26, fontWeight: 800, marginBottom: 14 }}>What We Value</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { title: 'Ownership', desc: 'We trust you to own your work end-to-end, without micromanagement.' },
                  { title: 'Clarity', desc: 'We communicate directly, document well, and avoid unnecessary meetings.' },
                  { title: 'Speed with quality', desc: 'Ship fast, learn fast, and make it right the next time.' },
                  { title: 'Customer empathy', desc: 'Every feature decision starts with the customer perspective.' },
                ].map((v) => (
                  <div key={v.title} style={{ padding: '16px 20px', background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12 }}>
                    <strong style={{ fontSize: 14.5, color: '#1f2937' }}>{v.title}</strong>
                    <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#6b7280' }}>{v.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pub-section-head">
            <h2>Open Positions</h2>
            <p>We hire when we find the right person, not just when there's an opening.</p>
          </div>
          <div className="pub-careers-grid">
            {[
              { dept: 'Engineering', title: 'Full-Stack Engineer (TypeScript / React)', location: 'Remote — India', desc: 'Build core product features across our React frontend and Node.js/TypeScript backend.' },
              { dept: 'AI / ML', title: 'AI Engineer', location: 'Remote — India', desc: 'Work on knowledge retrieval, embeddings, and AI response quality for our AI Agent.' },
              { dept: 'Product', title: 'Product Designer', location: 'Remote — India', desc: 'Design clean, intuitive interfaces for our growing platform across web and mobile.' },
              { dept: 'Growth', title: 'Growth & Marketing', location: 'Remote — India', desc: 'Drive user acquisition, content strategy, and product-led growth initiatives.' },
            ].map((job) => (
              <div className="pub-job-card" key={job.title}>
                <div className="pub-job-tag">{job.dept}</div>
                <h3>{job.title}</h3>
                <p style={{ marginBottom: 6 }}>{job.desc}</p>
                <p style={{ fontSize: 12.5, color: '#9ca3af', margin: '0 0 16px' }}>📍 {job.location}</p>
                <a href="mailto:help@omnichat.example" className="pub-btn pub-btn-outline" style={{ fontSize: 13, padding: '8px 16px' }}>Apply via Email</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pub-section-alt">
        <div className="pub-wrap" style={{ textAlign: 'center' }}>
          <h2 style={{ fontWeight: 800, fontSize: 28, marginBottom: 12 }}>Don't see the right role?</h2>
          <p style={{ color: '#6b7280', marginBottom: 24 }}>We're always interested in meeting talented people. Send us your CV and tell us what you'd love to work on.</p>
          <a href="mailto:help@omnichat.example" className="pub-btn pub-btn-primary">help@omnichat.example</a>
        </div>
      </section>
    </PublicLayout>
  );
};

export default CareersPage;
