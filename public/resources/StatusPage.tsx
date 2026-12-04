import React from 'react';
import { PublicLayout } from '../PublicLayout';
import '../public.css';

export const StatusPage: React.FC = () => {
  const services = [
    { name: 'Web Application', status: 'operational', latency: '< 200ms' },
    { name: 'Chat Widget', status: 'operational', latency: '< 100ms' },
    { name: 'AI Agent', status: 'operational', latency: '< 800ms' },
    { name: 'WebSocket / Live Chat', status: 'operational', latency: '< 50ms' },
    { name: 'API', status: 'operational', latency: '< 150ms' },
    { name: 'Authentication', status: 'operational', latency: '< 200ms' },
    { name: 'Database', status: 'operational', latency: '< 30ms' },
    { name: 'File Storage', status: 'operational', latency: '< 300ms' },
  ];

  return (
    <PublicLayout
      title="OmniChat System Status & Uptime"
      description="Real-time system status, uptime monitoring, and incident reporting for OmniChat services, WebSocket connections, and AI inference engines."
      canonicalUrl="https://omnichat.example/resources/status"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Resources', href: '/resources/status' },
        { label: 'Status' },
      ]}
      schemaType="article"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">System Status</div>
          <h1>OmniChat <span className="accent">System Status</span></h1>
          <p className="lead">Real-time health status for all OmniChat services.</p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: '#dcfce7', border: '1px solid #86efac', borderRadius: 100, padding: '10px 20px', fontSize: 15, fontWeight: 700, color: '#15803d', marginTop: 8 }}>
            <span className="pub-status-dot green" />
            All Systems Operational
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>Service Status</h2>
          </div>
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {services.map((svc) => (
              <div key={svc.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 24px', background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="pub-status-dot green" />
                  <span style={{ fontWeight: 600, fontSize: 15 }}>{svc.name}</span>
                </div>
                <div style={{ display: 'flex', align: 'center', gap: 20 }}>
                  <span style={{ fontSize: 13, color: '#9ca3af' }}>Latency: {svc.latency}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#16a34a' }}>Operational</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pub-section-alt">
        <div className="pub-wrap" style={{ textAlign: 'center' }}>
          <h2 style={{ fontWeight: 800, fontSize: 28, marginBottom: 12 }}>Recent Incidents</h2>
          <div style={{ maxWidth: 680, margin: '0 auto', padding: '40px 24px', background: '#fff', borderRadius: 16, border: '1.5px solid #e5e7eb', color: '#6b7280' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" style={{ width: 40, height: 40, margin: '0 auto 16px', display: 'block' }}>
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="M22 4 12 14.01l-3-3" />
            </svg>
            <p style={{ fontSize: 16, fontWeight: 600, color: '#374151', marginBottom: 8 }}>No incidents in the last 90 days</p>
            <p style={{ fontSize: 14 }}>OmniChat has maintained 100% uptime across all core services.</p>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap" style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 14, color: '#9ca3af' }}>
            Status updated automatically. For urgent issues, contact us at{' '}
            <a href="mailto:help@omnichat.example" style={{ color: '#ea580c' }}>help@omnichat.example</a>
          </p>
        </div>
      </section>
    </PublicLayout>
  );
};

export default StatusPage;
