import React from 'react';
import { PublicLayout } from '../PublicLayout';
import { useRouter } from '../../../router/router';
import '../public.css';

interface RecommendedProduct {
  title: string;
  desc: string;
  href: string;
}

interface SolutionPageProps {
  industry: string;
  slug: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  headline: string;
  accentWord: string;
  lead: string;
  features: { title: string; desc: string }[];
  useCases: string[];
  ctaHeadline: string;
  recommendedProducts: RecommendedProduct[];
}

const SolutionPageTemplate: React.FC<SolutionPageProps & { navigate: (p: string) => void }> = ({
  industry,
  slug,
  seoTitle,
  seoDescription,
  eyebrow,
  headline,
  accentWord,
  lead,
  features,
  useCases,
  ctaHeadline,
  recommendedProducts,
  navigate,
}) => {
  const titleSplit = headline.split(accentWord);
  const canonicalUrl = `https://omnichat.example/solutions/${slug}`;
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: 'Solutions', href: `/solutions/${slug}` },
    { label: industry },
  ];

  return (
    <PublicLayout
      title={seoTitle}
      description={seoDescription}
      canonicalUrl={canonicalUrl}
      breadcrumbs={breadcrumbs}
      schemaType="solution"
    >
      <section className="pub-page-hero">
        <div className="pub-wrap">
          <div className="pub-eyebrow">{eyebrow}</div>
          <h1>
            {titleSplit[0]}<span className="accent">{accentWord}</span>{titleSplit[1]}
          </h1>
          <p className="lead">{lead}</p>
          <div className="hero-ctas">
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-primary">Start Free</button>
            <button onClick={() => navigate('/product/ai-agent')} className="pub-btn pub-btn-outline">See How It Works</button>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-section-head">
            <h2>OmniChat for {industry}</h2>
            <p>Purpose-built workflows and features for your industry.</p>
          </div>
          <div className="pub-feat-grid">
            {features.map((f) => (
              <div className="pub-feat-card" key={f.title}>
                <div className="pub-feat-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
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
            <h2>Common Use Cases</h2>
            <p>How {industry} businesses use OmniChat every day.</p>
          </div>
          <div style={{ maxWidth: 700, margin: '0 auto', display: 'grid', gap: 14 }}>
            {useCases.map((uc) => (
              <div key={uc} style={{ display: 'flex', gap: 14, padding: '16px 22px', background: '#fff', borderRadius: 12, border: '1.5px solid #e5e7eb', alignItems: 'center' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ea580c', flexShrink: 0 }} />
                <p style={{ margin: 0, fontSize: 14.5, color: '#374151' }}>{uc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recommended Products for this Industry */}
      {recommendedProducts && recommendedProducts.length > 0 && (
        <section className="pub-section" style={{ background: '#FAF9F6', borderTop: '1px solid #e5e7eb' }}>
          <div className="pub-wrap">
            <div className="pub-section-head">
              <h2>Recommended OmniChat Features for {industry}</h2>
              <p>Explore tools tailored to enhance your customer communication experience.</p>
            </div>
            <div className="pub-feat-grid">
              {recommendedProducts.map((p) => (
                <div className="pub-feat-card" key={p.title}>
                  <h3>{p.title}</h3>
                  <p>{p.desc}</p>
                  <a
                    href={p.href}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(p.href);
                    }}
                    className="learn"
                    style={{ color: '#ea580c', fontWeight: 600, textDecoration: 'none' }}
                  >
                    Learn more →
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="pub-section">
        <div className="pub-wrap">
          <div className="pub-cta-banner">
            <h2>{ctaHeadline}</h2>
            <p>Start free. No credit card. Live in minutes.</p>
            <button onClick={() => navigate('/signup')} className="pub-btn pub-btn-white">Get Started Free</button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

/* ─── E-commerce ─── */
export const EcommercePage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <SolutionPageTemplate
      navigate={navigate}
      industry="E-commerce"
      slug="ecommerce"
      seoTitle="E-commerce Live Chat & AI Support | OmniChat"
      seoDescription="Boost online store sales and reduce cart abandonment with 24/7 AI product recommendations, order tracking help, and instant checkout support."
      eyebrow="Solutions for E-commerce"
      headline="Convert More Visitors Into Paying Customers"
      accentWord="Paying Customers"
      lead="OmniChat helps online stores answer product questions, reduce cart abandonment, and capture more orders through intelligent chat."
      features={[
        { title: 'Product Question Answering', desc: 'Let AI answer questions about sizes, availability, shipping, and returns instantly.' },
        { title: 'Cart Abandonment Recovery', desc: 'Proactively reach out to visitors who add items to cart but don\'t checkout.' },
        { title: 'Order Status Support', desc: 'Train the AI with your order process so customers get instant status updates.' },
        { title: 'Upsell Suggestions', desc: 'Guide customers to related products or higher-value items through conversation.' },
        { title: 'Lead Capture at Checkout Intent', desc: 'Capture email addresses from high-intent visitors before they leave.' },
        { title: 'Multi-Store Support', desc: 'Manage multiple store domains from a single OmniChat workspace.' },
      ]}
      useCases={[
        'Answering "Do you ship to [city]?" questions automatically',
        'Capturing leads from visitors browsing high-value product pages',
        'Handling return and exchange enquiries without agent involvement',
        'Sending welcome messages to first-time visitors',
        'Collecting feedback after purchase via chat',
      ]}
      ctaHeadline="Stop losing customers to unanswered questions"
      recommendedProducts={[
        { title: 'AI Customer Support Agent', desc: 'Answer product specs and inventory questions 24/7.', href: '/product/ai-agent' },
        { title: 'Live Chat Software', desc: 'Connect human agents to high-intent shoppers instantly.', href: '/product/live-chat' },
        { title: 'Customer CRM & Leads', desc: 'Track shopping lifecycle stages and buyer contact info.', href: '/product/crm' },
      ]}
    />
  );
};

/* ─── Education ─── */
export const EducationPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <SolutionPageTemplate
      navigate={navigate}
      industry="Education"
      slug="education"
      seoTitle="AI Chatbot for Education & Universities | OmniChat"
      seoDescription="Assist prospective students, automate admissions inquiries, and answer campus course questions around the clock with AI-powered chat."
      eyebrow="Solutions for Education"
      headline="Help Every Student Find the Right Course"
      accentWord="Right Course"
      lead="OmniChat helps educational institutions answer admissions questions, capture student leads, and guide prospective learners 24/7."
      features={[
        { title: 'Admissions Q&A', desc: 'Answer questions about eligibility, fees, deadlines, and course curriculum automatically.' },
        { title: 'Lead Capture for Enquiries', desc: 'Collect name, email, and course interest from every prospective student who chats.' },
        { title: '24/7 Availability', desc: 'Students and parents can get answers any time — including evenings and weekends.' },
        { title: 'Multi-Course Support', desc: 'Train your AI on multiple programs so it always gives course-specific answers.' },
        { title: 'Counsellor Handoff', desc: 'Route complex admissions queries to your counselling team with full context.' },
        { title: 'Document Training', desc: 'Upload prospectuses, fee schedules, and scholarship guides for precise AI answers.' },
      ]}
      useCases={[
        'Answering "What is the fee structure for [program]?" automatically',
        'Capturing lead information from website visitors before they search elsewhere',
        'Routing international student enquiries to specialist counsellors',
        'Sharing campus event details and application deadline reminders',
        'Guiding students through the online application process step by step',
      ]}
      ctaHeadline="Never miss an enrolment opportunity again"
      recommendedProducts={[
        { title: 'Knowledge Base', desc: 'Upload course prospectuses, curriculum guides, and fee schedules.', href: '/product/knowledge-base' },
        { title: 'AI Customer Support Agent', desc: 'Provide 24/7 admissions counsel to prospective learners.', href: '/product/ai-agent' },
        { title: 'Support Automations', desc: 'Trigger reminders and route students to course advisors.', href: '/product/automations' },
      ]}
    />
  );
};

/* ─── Healthcare ─── */
export const HealthcarePage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <SolutionPageTemplate
      navigate={navigate}
      industry="Healthcare"
      slug="healthcare"
      seoTitle="Healthcare & Clinic Patient Support Chat | OmniChat"
      seoDescription="Provide patient guidance, appointment scheduling assistance, and clinic FAQs with secure, accessible customer communication tools."
      eyebrow="Solutions for Healthcare"
      headline="Support Patients With Information They Can Trust"
      accentWord="Trust"
      lead="OmniChat helps healthcare providers answer general enquiries, capture appointment requests, and guide patients — while keeping sensitive matters with your team."
      features={[
        { title: 'General Enquiry Handling', desc: 'Answer questions about services, locations, timings, and facilities automatically.' },
        { title: 'Appointment Lead Capture', desc: 'Collect patient name, contact, and consultation type for your front desk team.' },
        { title: 'Clinic Information', desc: 'Share doctor availability, department details, and visiting hours accurately.' },
        { title: 'Safe Escalation', desc: 'Medical questions requiring clinical judgment are always routed to qualified staff.' },
        { title: 'Multi-Location Support', desc: 'Manage multiple clinic or hospital websites from one OmniChat dashboard.' },
        { title: 'Privacy by Design', desc: 'Visitor data is encrypted and never shared. Compliant with DPDP Act 2023.' },
      ]}
      useCases={[
        'Answering clinic hours and location questions automatically',
        'Capturing appointment requests and routing to front desk staff',
        'Providing pre-visit instructions and preparation guidance',
        'Sharing general health service information with prospective patients',
        'Handling insurance and payment enquiries with accurate FAQs',
      ]}
      ctaHeadline="Help patients find the care they need faster"
      recommendedProducts={[
        { title: 'Knowledge Base', desc: 'Ground patient FAQ responses in verified clinical information.', href: '/product/knowledge-base' },
        { title: 'Live Chat Software', desc: 'Provide real-time triage and patient front-desk routing.', href: '/product/live-chat' },
        { title: 'Support Automations', desc: 'Trigger appointment confirmations and clinic intake forms.', href: '/product/automations' },
      ]}
    />
  );
};

/* ─── Real Estate ─── */
export const RealEstatePage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <SolutionPageTemplate
      navigate={navigate}
      industry="Real Estate"
      slug="real-estate"
      seoTitle="Real Estate AI Chat & Property Lead Capture | OmniChat"
      seoDescription="Qualify property buyers and renters 24/7, schedule viewings, and capture high-intent real estate leads directly from your property listings."
      eyebrow="Solutions for Real Estate"
      headline="Capture Every Property Enquiry Automatically"
      accentWord="Property Enquiry"
      lead="OmniChat helps real estate agencies and developers capture buyer and renter leads, answer property questions, and schedule site visits — 24/7."
      features={[
        { title: 'Property Q&A', desc: 'Answer questions about pricing, amenities, location, and availability for any listing.' },
        { title: 'Lead Qualification', desc: 'Collect buyer/renter budget, timeline, and requirements before handing to an agent.' },
        { title: 'Site Visit Requests', desc: 'Capture site visit requests with preferred date/time and property details.' },
        { title: 'After-Hours Coverage', desc: 'Buyers shop for properties at all hours — your AI is always available to respond.' },
        { title: 'Multi-Project Support', desc: 'Train separate knowledge bases for each project or development you manage.' },
        { title: 'Agent Handoff', desc: 'High-intent leads are immediately routed to the right sales agent with full context.' },
      ]}
      useCases={[
        'Answering "What is the price per sq ft?" for any project automatically',
        'Capturing buyer contact details from listing page visitors',
        'Scheduling site visit appointments without agent intervention',
        'Providing floor plan details, amenity lists, and possession timelines',
        'Qualifying leads by budget and timeline before passing to sales team',
      ]}
      ctaHeadline="Never lose a property enquiry to slow response times"
      recommendedProducts={[
        { title: 'Customer CRM & Leads', desc: 'Manage buyer budgets, contact records, and property viewings.', href: '/product/crm' },
        { title: 'AI Customer Support Agent', desc: 'Answer property amenity and possession queries 24/7.', href: '/product/ai-agent' },
        { title: 'Live Chat Inbox', desc: 'Connect buyers with real estate brokers in real time.', href: '/product/live-chat' },
      ]}
    />
  );
};

/* ─── Agencies ─── */
export const AgenciesPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <SolutionPageTemplate
      navigate={navigate}
      industry="Agencies"
      slug="agencies"
      seoTitle="Multi-Client Live Chat for Digital Agencies | OmniChat"
      seoDescription="Manage customer support widgets, AI agents, and live conversations across multiple client domains from a single centralized agency dashboard."
      eyebrow="Solutions for Agencies"
      headline="Deliver Better Client Support at Scale"
      accentWord="Better Client Support"
      lead="OmniChat helps marketing, creative, and consulting agencies capture leads, answer service enquiries, and support clients — without growing your headcount."
      features={[
        { title: 'Client Enquiry Handling', desc: 'Answer questions about your services, processes, and pricing automatically.' },
        { title: 'Lead Capture from Campaign Traffic', desc: 'Convert ad and organic traffic into leads with instant chat engagement.' },
        { title: 'Project Intake', desc: 'Guide potential clients through a structured intake process and collect brief details.' },
        { title: 'Multi-Client Management', desc: 'Use OmniChat for your own agency website and offer it as a service to clients.' },
        { title: 'White-Label Widget', desc: 'Customise the chat widget to match each client\'s brand identity.' },
        { title: 'Team Collaboration', desc: 'Invite team members with role-based access to manage client conversations.' },
      ]}
      useCases={[
        'Answering service enquiries from potential clients at any time',
        'Capturing project enquiries from paid campaign landing pages',
        'Qualifying clients by budget and project type before consultation',
        'Offering OmniChat as a managed service to agency clients',
        'Routing client support requests to the right account manager',
      ]}
      ctaHeadline="Grow your agency without growing your team"
      recommendedProducts={[
        { title: 'Live Chat Software', desc: 'Unified inbox supporting multiple client websites and domains.', href: '/product/live-chat' },
        { title: 'Support Analytics', desc: 'Track conversation velocity, resolution rates, and client ROI.', href: '/product/analytics' },
        { title: 'AI Customer Support Agent', desc: 'Deploy white-label AI assistants for client landing pages.', href: '/product/ai-agent' },
      ]}
    />
  );
};

/* ─── Local Business ─── */
export const LocalBusinessPage: React.FC = () => {
  const { navigate } = useRouter();
  return (
    <SolutionPageTemplate
      navigate={navigate}
      industry="Local Business"
      slug="local-business"
      seoTitle="AI Support for Local Businesses & Retail | OmniChat"
      seoDescription="Connect with local customers, answer operating hours and service questions, and turn local website visitors into booked appointments and store visits."
      eyebrow="Solutions for Local Business"
      headline="Win More Local Customers With Instant Answers"
      accentWord="Instant Answers"
      lead="OmniChat helps local shops, restaurants, salons, and service providers answer customer questions, capture bookings, and grow their business online."
      features={[
        { title: 'Business Information Q&A', desc: 'Answer questions about opening hours, location, parking, and services instantly.' },
        { title: 'Booking & Enquiry Capture', desc: 'Collect customer name, contact, and service request for easy follow-up.' },
        { title: 'Always-On Availability', desc: 'Customers often browse outside business hours — your AI never takes a day off.' },
        { title: 'Simple Setup', desc: 'Get up and running in minutes. No technical skills required.' },
        { title: 'Affordable', desc: 'Start for free and upgrade only when you need more. No long-term contracts.' },
        { title: 'Mobile-Friendly Widget', desc: 'Works perfectly on all devices so you never miss a mobile enquiry.' },
      ]}
      useCases={[
        'Answering "Are you open on Sundays?" without checking your phone',
        'Capturing booking requests from website visitors after hours',
        'Sharing menu, pricing, or service list information automatically',
        'Collecting reviews and feedback from satisfied customers via chat',
        'Directing customers to your location, parking, or contact details',
      ]}
      ctaHeadline="Your local business deserves big business tools"
      recommendedProducts={[
        { title: 'Live Chat Software', desc: 'Reply from your mobile device when local customers reach out.', href: '/product/live-chat' },
        { title: 'Customer CRM & Leads', desc: 'Collect phone numbers and booking requests automatically.', href: '/product/crm' },
        { title: 'AI Support Agent', desc: 'Answer directions, store hours, and service questions 24/7.', href: '/product/ai-agent' },
      ]}
    />
  );
};
