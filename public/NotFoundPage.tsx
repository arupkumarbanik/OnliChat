import React from 'react';
import { PublicLayout } from './PublicLayout';
import { useRouter } from '../../router/router';
import { Home, MessageSquare, Bot, HelpCircle, ArrowRight } from 'lucide-react';
import './public.css';

export const NotFoundPage: React.FC = () => {
  const { navigate } = useRouter();

  const helpfulLinks = [
    { label: 'OmniChat Homepage', href: '/', desc: 'Explore AI customer support, features, and platform overview', icon: Home },
    { label: 'AI Support Agent', href: '/product/ai-agent', desc: 'Deploy 24/7 AI trained on your website and documents', icon: Bot },
    { label: 'Live Chat Software', href: '/product/live-chat', desc: 'Real-time visitor inbox with seamless team takeover', icon: MessageSquare },
    { label: 'Help Center & Guides', href: '/resources/help-center', desc: 'Search documentation, setup tutorials, and FAQs', icon: HelpCircle },
  ];

  return (
    <PublicLayout
      title="Page Not Found (404)"
      description="Sorry, the page you requested could not be found. Return to OmniChat homepage or explore our AI customer support solutions."
    >
      <section className="pub-page-hero" style={{ minHeight: '65vh', display: 'flex', alignItems: 'center' }}>
        <div className="pub-wrap" style={{ textAlign: 'center', width: '100%', maxWidth: '780px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#fff1e7',
              color: '#ea580c',
              border: '1.5px solid #fed7aa',
              fontWeight: 800,
              fontSize: '14px',
              padding: '6px 14px',
              borderRadius: '999px',
              marginBottom: '20px',
              letterSpacing: '0.04em',
            }}
          >
            HTTP 404 ERROR
          </div>

          <h1 style={{ fontSize: '42px', fontWeight: 800, lineHeight: 1.15, marginBottom: '16px', color: '#111827' }}>
            Page <span className="accent">Not Found</span>
          </h1>

          <p className="lead" style={{ maxWidth: '580px', margin: '0 auto 36px', color: '#4b5563', fontSize: '17px', lineHeight: 1.6 }}>
            The link you followed may be broken, or the page may have been moved or removed.
            Here are some helpful places to get back on track:
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '16px',
              textAlign: 'left',
              marginBottom: '36px',
            }}
          >
            {helpfulLinks.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.href);
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '20px',
                    borderRadius: '16px',
                    background: '#ffffff',
                    border: '1.5px solid #e5e7eb',
                    textDecoration: 'none',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#ea580c';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(234,88,12,0.12)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.03)';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: '#fff1e7',
                        color: '#ea580c',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                  <strong style={{ fontSize: '15.5px', color: '#111827', marginBottom: '4px' }}>{item.label}</strong>
                  <span style={{ fontSize: '13px', color: '#6b7280', lineHeight: 1.5 }}>{item.desc}</span>
                </a>
              );
            })}
          </div>

          <div>
            <button
              onClick={() => navigate('/')}
              className="pub-btn pub-btn-primary"
              style={{ padding: '14px 28px', fontSize: '15px' }}
            >
              Return to Homepage
            </button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
export default NotFoundPage;
