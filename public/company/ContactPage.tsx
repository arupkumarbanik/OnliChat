import React, { useState } from 'react';
import { PublicLayout } from '../PublicLayout';
import '../public.css';

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const contacts = [
    { icon: '✉️', label: 'General Enquiries', value: 'help@omnichat.example' },
    { icon: '🛟', label: 'Support', value: 'help@omnichat.example' },
    { icon: '🔒', label: 'Data & Privacy', value: 'dpo@omnichat.example' },
    { icon: '🤝', label: 'Partnerships', value: 'help@omnichat.example' },
  ];

  return (
    <PublicLayout
      title="Contact OmniChat | Sales & Support"
      description="Get in touch with the OmniChat team for sales inquiries, product questions, enterprise custom plans, or partnership opportunities."
      canonicalUrl="https://omnichat.example/company/contact"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Company', href: '/company/contact' },
        { label: 'Contact' },
      ]}
      schemaType="organization"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">Contact</div>
          <h1>We'd Love to <span className="accent">Hear From You</span></h1>
          <p className="lead">Questions, feedback, or just curious? Our team is here to help.</p>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-contact-grid">
            {/* Contact Info */}
            <div>
              <h2 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>Get in Touch</h2>
              <p style={{ color: '#6b7280', marginBottom: 32, lineHeight: 1.7 }}>
                Fill in the form and we'll get back to you as soon as we can — usually within one business day.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {contacts.map((c) => (
                  <div key={c.label} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '16px 20px', background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 12 }}>
                    <span style={{ fontSize: 22 }}>{c.icon}</span>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>{c.label}</div>
                      <a href={`mailto:${c.value}`} style={{ fontSize: 14.5, fontWeight: 600, color: '#ea580c' }}>{c.value}</a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Form */}
            <div style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 20, padding: '36px 32px' }}>
              {submitted ? (
                <div style={{ textAlign: 'center', padding: '40px 0' }}>
                  <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 28 }}>✓</div>
                  <h3 style={{ fontWeight: 800, fontSize: 22, marginBottom: 10 }}>Message Sent!</h3>
                  <p style={{ color: '#6b7280' }}>Thank you for reaching out. We'll get back to you within one business day.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <h3 style={{ fontWeight: 800, fontSize: 20, marginBottom: 24 }}>Send us a Message</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div className="pub-form-group">
                      <label htmlFor="contact-name">Name</label>
                      <input id="contact-name" type="text" className="pub-form-input" placeholder="Your name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </div>
                    <div className="pub-form-group">
                      <label htmlFor="contact-email">Email</label>
                      <input id="contact-email" type="email" className="pub-form-input" placeholder="you-92@example.com" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    </div>
                  </div>
                  <div className="pub-form-group">
                    <label htmlFor="contact-subject">Subject</label>
                    <input id="contact-subject" type="text" className="pub-form-input" placeholder="How can we help?" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                  </div>
                  <div className="pub-form-group">
                    <label htmlFor="contact-message">Message</label>
                    <textarea id="contact-message" className="pub-form-input" placeholder="Tell us more…" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                  </div>
                  <button type="submit" className="pub-btn pub-btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default ContactPage;
