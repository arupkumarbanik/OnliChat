import React, { useState, useEffect, useRef } from 'react';
import './homepage.css';
import { useRouter } from '../../router/router';
import { useAuth } from '../../context/AuthContext';
import { isProduction, getDashboardUrl } from '../../utils/env';
import { SEOHead } from '../seo/SEOHead';

export const HomePage: React.FC = () => {
  const { navigate } = useRouter();
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const loginUrl = isProduction() ? `${getDashboardUrl()}/login` : '/login';
  const signupUrl = isProduction() ? `${getDashboardUrl()}/signup` : '/signup';
  const appUrl = isProduction() ? `${getDashboardUrl()}/app` : '/app';

  // Stats state for count-up
  const [counts, setCounts] = useState({
    visitors: 12840,
    conversations: 1284,
    leads: 386,
    customers: 124,
  });

  // Testimonials Carousel State
  const [testiPage, setTestiPage] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const testimonials = [
    {
      id: 1,
      quote: 'OmniChat has completely transformed our customer support. Our website visitors now get instant answers and we capture so many more leads!',
      name: 'Rohit Sen',
      role: 'Founder, SenMart',
      avatar: 'RS',
      colorClass: 'av-a',
    },
    {
      id: 2,
      quote: 'The AI Agent is brilliant! Setup was super easy and it learned about our business quickly. Our support team is now much more productive.',
      name: 'Priya Das',
      role: 'Operations Head, EduLearn',
      avatar: 'PD',
      colorClass: 'av-e',
    },
    {
      id: 3,
      quote: 'Clean interface, powerful features and great support. Exactly what we needed for our growing business.',
      name: 'Amit Chowdhury',
      role: 'Owner, Tripura Travels',
      avatar: 'AC',
      colorClass: 'av-b',
    },
    {
      id: 4,
      quote: 'We went live in an afternoon. The AI handles 80% of questions and our team only steps in when it really matters.',
      name: 'Neha Mukherjee',
      role: 'Co-founder, FreshBasket',
      avatar: 'NM',
      colorClass: 'av-c',
    },
  ];

  // Track window resize for responsive carousel
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 980);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const perPage = isMobile ? 1 : 3;
  const totalPages = Math.max(1, testimonials.length - perPage + 1);

  // Carousel auto-advance
  useEffect(() => {
    if (isHovered) return;
    const timer = setInterval(() => {
      setTestiPage((prev) => (prev + 1) % totalPages);
    }, 6000);
    return () => clearInterval(timer);
  }, [totalPages, isHovered]);

  // Scroll reveal observer
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rootEl = pageRef.current;
    if (!rootEl) return;

    const reveals = rootEl.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('in');
              io.unobserve(e.target);
            }
          });
        },
        { threshold: 0.1 }
      );
      reveals.forEach((el) => io.observe(el));
      return () => io.disconnect();
    } else {
      reveals.forEach((el) => el.classList.add('in'));
    }
  }, []);

  // Animated count-up for stats
  useEffect(() => {
    const dur = 1200;
    const start = performance.now();
    const targets = { visitors: 12840, conversations: 1284, leads: 386, customers: 124 };

    let frameId: number;
    const step = (t: number) => {
      const p = Math.min((t - start) / dur, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setCounts({
        visitors: Math.round(targets.visitors * ease),
        conversations: Math.round(targets.conversations * ease),
        leads: Math.round(targets.leads * ease),
        customers: Math.round(targets.customers * ease),
      });
      if (p < 1) {
        frameId = requestAnimationFrame(step);
      }
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const faqs = [
    {
      q: 'What is OmniChat?',
      a: 'OmniChat is an AI-powered customer communication platform. It answers visitor questions on your website 24/7, captures leads, automates workflows and lets your team take over any conversation.',
    },
    {
      q: 'Can I use it for multiple websites?',
      a: 'Yes. You can connect multiple websites to one OmniChat account, each with its own knowledge base, widget styling and team members.',
    },
    {
      q: 'Is there a free plan?',
      a: 'Yes — you can start for free with no credit card required. Upgrade whenever you need more conversations or additional team seats.',
    },
    {
      q: 'Is my data secure?',
      a: 'All data is encrypted in transit and at rest. Your knowledge base is used only to answer your customers and is never shared with other businesses.',
    },
    {
      q: 'Do I need technical knowledge to set it up?',
      a: "No. Add your website URL or upload a few documents, copy one line of code into your site, and you're live. Most teams finish in minutes.",
    },
    {
      q: 'Can I hand over the chat to my team?',
      a: 'Absolutely. Your team can jump into any chat from the Live Inbox with the full conversation history, so customers never repeat themselves.',
    },
    {
      q: 'Can the AI learn from my website?',
      a: 'Yes. OmniChat crawls your website pages, plus any PDFs, DOCX or FAQ entries you add, and keeps its answers up to date as your content changes.',
    },
    {
      q: 'Which channels are supported?',
      a: 'Website chat is available today. WhatsApp, Email, Messenger and Instagram are part of our omnichannel inbox and are coming soon.',
    },
  ];

  return (
    <div className="homepage-root" ref={pageRef}>
      <SEOHead schemaType="home" />
      {/* SVG Icon Sprite */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <symbol id="i-chat" viewBox="0 0 24 24">
            <path d="M21 11.5a8.4 8.4 0 0 1-8.9 8.4 8.7 8.7 0 0 1-3.7-.8L3 20l1.1-4.1A8.3 8.3 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z" />
          </symbol>
          <symbol id="i-check" viewBox="0 0 24 24">
            <path d="M20 6 9 17l-5-5" />
          </symbol>
          <symbol id="i-chev" viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" />
          </symbol>
          <symbol id="i-search" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </symbol>
          <symbol id="i-menu" viewBox="0 0 24 24">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </symbol>
          <symbol id="i-arrow" viewBox="0 0 24 24">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </symbol>
          <symbol id="i-left" viewBox="0 0 24 24">
            <path d="m15 18-6-6 6-6" />
          </symbol>
          <symbol id="i-right" viewBox="0 0 24 24">
            <path d="m9 6 6 6-6 6" />
          </symbol>
          <symbol id="i-play" viewBox="0 0 24 24">
            <path d="M6 3v18l16-9Z" />
          </symbol>
          <symbol id="i-send" viewBox="0 0 24 24">
            <path d="m22 2-7 20-4-9-9-4Z" />
            <path d="M22 2 11 13" />
          </symbol>
          <symbol id="i-bot" viewBox="0 0 24 24">
            <rect x="4" y="8" width="16" height="11" rx="2" />
            <circle cx="9" cy="13.5" r="1.3" />
            <circle cx="15" cy="13.5" r="1.3" />
            <path d="M12 8V4" />
            <circle cx="12" cy="3" r="1" />
            <path d="M2 12h2M20 12h2" />
          </symbol>
          <symbol id="i-inbox" viewBox="0 0 24 24">
            <path d="M22 12h-6l-2 3h-4l-2-3H2" />
            <path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1Z" />
          </symbol>
          <symbol id="i-doc" viewBox="0 0 24 24">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
            <path d="M14 2v6h6" />
            <path d="M9 13h6M9 17h6M9 9h1" />
          </symbol>
          <symbol id="i-gear" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.5 1Z" />
          </symbol>
          <symbol id="i-users" viewBox="0 0 24 24">
            <circle cx="9" cy="7" r="3.2" />
            <path d="M2.5 21v-1.5A4.5 4.5 0 0 1 7 15h4a4.5 4.5 0 0 1 4.5 4.5V21" />
            <circle cx="17.5" cy="8" r="2.6" />
            <path d="M16.5 15.2A4 4 0 0 1 21.5 19v2" />
          </symbol>
          <symbol id="i-chart" viewBox="0 0 24 24">
            <path d="M3 3v18h18" />
            <rect x="7" y="12" width="3" height="6" />
            <rect x="12.5" y="8" width="3" height="10" />
            <rect x="18" y="5" width="3" height="13" />
          </symbol>
          <symbol id="i-globe" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c2.5 2.5 4 5.7 4 9s-1.5 6.5-4 9c-2.5-2.5-4-5.7-4-9s1.5-6.5 4-9Z" />
          </symbol>
          <symbol id="i-mail" viewBox="0 0 24 24">
            <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
            <path d="m3.5 6.5 8.5 6 8.5-6" />
          </symbol>
          <symbol id="i-home" viewBox="0 0 24 24">
            <path d="m3 11 9-8 9 8" />
            <path d="M5 10v10h14V10" />
            <path d="M10 20v-6h4v6" />
          </symbol>
          <symbol id="i-dash" viewBox="0 0 24 24">
            <rect x="3" y="3" width="8" height="8" rx="1.5" />
            <rect x="13" y="3" width="8" height="5" rx="1.5" />
            <rect x="13" y="10" width="8" height="11" rx="1.5" />
            <rect x="3" y="13" width="8" height="8" rx="1.5" />
          </symbol>
          <symbol id="i-cart" viewBox="0 0 24 24">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
          </symbol>
          <symbol id="i-cloud" viewBox="0 0 24 24">
            <path d="M17.5 19a4.5 4.5 0 0 0 .4-9A6 6 0 0 0 6.3 9.5 4 4 0 0 0 7 19Z" />
          </symbol>
          <symbol id="i-grad" viewBox="0 0 24 24">
            <path d="M2 8.5 12 4l10 4.5-10 4.5-10-4.5Z" />
            <path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5" />
            <path d="M22 8.5v6" />
          </symbol>
          <symbol id="i-heart" viewBox="0 0 24 24">
            <path d="M12 21s-7.5-4.6-9.3-9.4A5 5 0 0 1 12 6.4a5 5 0 0 1 9.3 5.2C19.5 16.4 12 21 12 21Z" />
            <path d="M12 9.5v5M9.5 12h5" />
          </symbol>
          <symbol id="i-store" viewBox="0 0 24 24">
            <path d="M3 9 4 3h16l1 6" />
            <path d="M4 9v11a1 1 0 0 0 1 1h5v-6h4v6h5a1 1 0 0 0 1-1V9" />
            <path d="M3 9h18" />
          </symbol>
          <symbol id="i-more" viewBox="0 0 24 24">
            <circle cx="5" cy="12" r="1.6" />
            <circle cx="12" cy="12" r="1.6" />
            <circle cx="19" cy="12" r="1.6" />
          </symbol>
          <symbol id="i-cal" viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </symbol>
          <symbol id="i-fb" viewBox="0 0 24 24">
            <path d="M14 9V6.5a1.5 1.5 0 0 1 1.5-1.5H17V2h-2.5A4.5 4.5 0 0 0 10 6.5V9H7v3h3v10h4V12h3l1-3h-4Z" />
          </symbol>
          <symbol id="i-x" viewBox="0 0 24 24">
            <path d="m4 4 16 16M20 4 4 20" />
          </symbol>
          <symbol id="i-in" viewBox="0 0 24 24">
            <rect x="3" y="9" width="4" height="12" />
            <circle cx="5" cy="4" r="2" />
            <path d="M11 9v12M11 13a4 4 0 0 1 8 0v8" />
          </symbol>
          <symbol id="i-yt" viewBox="0 0 24 24">
            <rect x="2" y="5" width="20" height="14" rx="3" />
            <path d="m10 9 6 3-6 3Z" />
          </symbol>
          <symbol id="i-plane" viewBox="0 0 24 24">
            <path d="m22 2-7 20-4-9-9-4Z" />
            <path d="M22 2 11 13" />
          </symbol>
          <symbol id="i-curl-down" viewBox="0 0 64 64">
            <path d="M10 8c16 2 30 12 34 30" />
            <path d="m36 32 8 8 8-10" />
          </symbol>
          <symbol id="i-curl-left" viewBox="0 0 64 64">
            <path d="M54 10c-2 16-12 30-30 34" />
            <path d="m30 36-8 8 10 8" />
          </symbol>
        </defs>
      </svg>

      {/* ============================ HEADER / NAVBAR ============================ */}
      <header className="site-header" id="site-header">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="logo" aria-label="OmniChat home">
          <span className="logo-mark">
            <svg className="ico"><use href="#i-chat" /></svg>
          </span>
          <span className="logo-text">
            <span className="logo-name">OmniChat</span>
            <span className="logo-tag">Chat • Automate • Grow</span>
          </span>
        </a>

        <nav className={`main-nav ${mobileMenuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <ul>
            <li>
              <a href="/product/ai-agent" onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); navigate('/product/ai-agent'); }}>
                Product <svg className="ico chev"><use href="#i-chev" /></svg>
              </a>
            </li>
            <li>
              <a href="/solutions/ecommerce" onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); navigate('/solutions/ecommerce'); }}>
                Solutions <svg className="ico chev"><use href="#i-chev" /></svg>
              </a>
            </li>
            <li>
              <a href="/product/live-chat" onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); navigate('/product/live-chat'); }}>
                Live Chat <svg className="ico chev"><use href="#i-chev" /></svg>
              </a>
            </li>
            <li>
              <a href="/resources/help-center" onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); navigate('/resources/help-center'); }}>
                Resources <svg className="ico chev"><use href="#i-chev" /></svg>
              </a>
            </li>
            <li>
              <a href="#cta" onClick={() => setMobileMenuOpen(false)}>
                Pricing
              </a>
            </li>
          </ul>
        </nav>

        <div className="header-actions">
          <button className="icon-btn search" aria-label="Search" onClick={() => {
            const el = document.getElementById('features');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}>
            <svg className="ico"><use href="#i-search" /></svg>
          </button>

          {isAuthenticated ? (
            <button
              onClick={() => navigate(appUrl)}
              className="btn btn-outline btn-login"
            >
              Dashboard
            </button>
          ) : (
            <button
              onClick={() => navigate(loginUrl)}
              className="btn btn-outline btn-login"
            >
              Log in
            </button>
          )}

          <button
            onClick={() => navigate(signupUrl)}
            className="btn btn-primary"
          >
            Start Free <svg className="ico" style={{ width: 14, height: 14 }}><use href="#i-arrow" /></svg>
          </button>

          <button
            className="icon-btn menu-toggle"
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <svg className="ico"><use href="#i-menu" /></svg>
          </button>
        </div>
      </header>

      <main>
        {/* ============================ HERO SECTION ============================ */}
        <section className="hero" id="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <div className="eyebrow">
                <svg className="ico"><use href="#i-arrow" /></svg> AI-POWERED CUSTOMER SUPPORT FOR YOUR WEBSITE
              </div>
              <h1>
                Turn Your Website Into <span className="accent">a 24/7 Support &amp; Sales Team</span>
              </h1>
              <p className="lead">
                OmniChat answers customer questions, captures leads, automates conversations, and lets your team take over when human support is needed.
              </p>
              <div className="checks">
                <span>
                  <span className="check-dot"><svg className="ico"><use href="#i-check" /></svg></span> No credit card required
                </span>
                <span>
                  <span className="check-dot"><svg className="ico"><use href="#i-check" /></svg></span> Quick setup
                </span>
                <span>
                  <span className="check-dot"><svg className="ico"><use href="#i-check" /></svg></span> Free to start
                </span>
              </div>
              <div className="hero-ctas">
                <button
                  onClick={() => navigate(signupUrl)}
                  className="btn btn-primary"
                >
                  Start Free Today <svg className="ico" style={{ width: 15, height: 15 }}><use href="#i-arrow" /></svg>
                </button>
                <a href="#features" className="btn btn-outline">
                  <span className="play-icon"><svg className="ico"><use href="#i-play" /></svg></span> See How It Works
                </a>
              </div>
              <p className="trusted-line">Trusted by modern businesses of all sizes</p>
            </div>

            <div className="hero-art">
              <div className="annotation hero-note">
                Chat<br />Automate<br />Convert<br />Grow
                <svg className="ico"><use href="#i-curl-left" /></svg>
              </div>

              {/* Dashboard Preview */}
              <div className="browser" aria-label="OmniChat dashboard preview">
                <div className="browser-bar">
                  <span className="dot r"></span>
                  <span className="dot y"></span>
                  <span className="dot g"></span>
                </div>
                <div className="dash">
                  <aside className="dash-side">
                    <div className="dash-brand">
                      <span className="sq"><svg className="ico"><use href="#i-chat" /></svg></span>
                      OmniChat
                    </div>
                    <div className="item active"><svg className="ico"><use href="#i-dash" /></svg>Dashboard</div>
                    <div className="item"><svg className="ico"><use href="#i-inbox" /></svg>Inbox</div>
                    <div className="item"><svg className="ico"><use href="#i-bot" /></svg>AI Agent</div>
                    <div className="item"><svg className="ico"><use href="#i-doc" /></svg>Knowledge Base</div>
                    <div className="item"><svg className="ico"><use href="#i-gear" /></svg>Automations</div>
                    <div className="item"><svg className="ico"><use href="#i-users" /></svg>Leads / CRM</div>
                    <div className="item"><svg className="ico"><use href="#i-chart" /></svg>Analytics</div>
                    <div className="item"><svg className="ico"><use href="#i-globe" /></svg>Websites</div>
                    <div className="item"><svg className="ico"><use href="#i-mail" /></svg>Email</div>
                    <div className="item"><svg className="ico"><use href="#i-gear" /></svg>Settings</div>
                  </aside>
                  <div className="dash-main">
                    <div className="dash-top">
                      <div className="dash-user">
                        <span className="avatar av-a">AR</span>
                        <div>
                          <strong>Welcome back, Sample User!</strong>
                          <small>Here's what's happening with your chat today.</small>
                        </div>
                      </div>
                      <span className="range-pill">
                        <svg className="ico"><use href="#i-cal" /></svg> Last 7 days <svg className="ico"><use href="#i-chev" /></svg>
                      </span>
                    </div>

                    <div className="stat-row">
                      <div className="stat">
                        <div className="label">Visitors</div>
                        <div className="num">{counts.visitors.toLocaleString()}</div>
                        <div className="up">↑ 12%</div>
                      </div>
                      <div className="stat">
                        <div className="label">Conversations</div>
                        <div className="num">{counts.conversations.toLocaleString()}</div>
                        <div className="up">↑ 16%</div>
                      </div>
                      <div className="stat">
                        <div className="label">Leads</div>
                        <div className="num">{counts.leads.toLocaleString()}</div>
                        <div className="up">↑ 22%</div>
                      </div>
                      <div className="stat">
                        <div className="label">Customers</div>
                        <div className="num">{counts.customers.toLocaleString()}</div>
                        <div className="up">↑ 18%</div>
                      </div>
                    </div>

                    <div className="trend-box">
                      <div className="label">Conversation Trend</div>
                      <svg viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true">
                        <defs>
                          <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0" stopColor="#ea580c" stopOpacity="0.25" />
                            <stop offset="1" stopColor="#ea580c" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        <path d="M0,48 40,42 80,45 120,30 160,36 200,18 240,24 300,8 L300,64 0,64Z" fill="url(#trendFill)" />
                        <polyline className="trend-line" points="0,48 40,42 80,45 120,30 160,36 200,18 240,24 300,8" fill="none" stroke="#ea580c" strokeWidth="2" />
                      </svg>
                      <div className="trend-dates">
                        <span>Sep 16</span>
                        <span>Sep 17</span>
                        <span>Sep 18</span>
                        <span>Sep 19</span>
                        <span>Sep 20</span>
                        <span>Sep 21</span>
                        <span>Sep 22</span>
                      </div>
                    </div>

                    <div className="recent-title">Recent Conversations</div>
                    <div className="conv-row">
                      <span className="avatar sm av-e">RS</span>
                      <span className="who">
                        <span className="name">Riya Sharma</span>
                        <span className="msg">Hi, do you ship to Delhi?</span>
                      </span>
                      <span className="tag ai">AI Answered</span>
                      <time>2 min ago</time>
                    </div>
                    <div className="conv-row">
                      <span className="avatar sm av-b">AD</span>
                      <span className="who">
                        <span className="name">Arjun Das</span>
                        <span className="msg">What is your pricing?</span>
                      </span>
                      <span className="tag human">Human Agent</span>
                      <time>12 min ago</time>
                    </div>
                    <div className="conv-row">
                      <span className="avatar sm av-c">SP</span>
                      <span className="who">
                        <span className="name">Sneha Paul</span>
                        <span className="msg">I need help with installation.</span>
                      </span>
                      <span className="tag new">New</span>
                      <time>34 min ago</time>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Widget Mockup */}
              <div className="chat-float" aria-label="OmniChat widget preview">
                <div className="chat-head">
                  <span className="bot"><svg className="ico"><use href="#i-chat" /></svg></span>
                  <div>
                    <strong>OmniChat</strong>
                    <span className="status"><span className="online-dot"></span>Online</span>
                  </div>
                </div>
                <div className="chat-body">
                  <div className="bubble">Hi! 👋<br />How can I help you today?</div>
                  <div className="bubble me">Do you ship to Delhi?</div>
                  <div className="bubble">Yes! We deliver across India including Delhi. 🚚 Would you like to know about our delivery time?</div>
                  <div className="chips">
                    <span className="chip">Yes, please!</span>
                    <span className="chip">Tell me more</span>
                  </div>
                </div>
                <div className="chat-input">
                  <span>Type a message…</span>
                  <span className="send"><svg className="ico"><use href="#i-send" /></svg></span>
                </div>
                <div className="chat-powered">⚡ Powered by <b>OmniChat</b></div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ TRUST BAR ============================ */}
        <section className="trust" id="trust">
          <div className="wrap">
            <h3>Trusted by businesses like yours</h3>
            <div className="trust-grid">
              <a href="/solutions/ecommerce" onClick={(e) => { e.preventDefault(); navigate('/solutions/ecommerce'); }} className="trust-item reveal" style={{ textDecoration: 'none', color: 'inherit' }}><span className="ic"><svg className="ico"><use href="#i-cart" /></svg></span>E-commerce</a>
              <a href="/product/ai-agent" onClick={(e) => { e.preventDefault(); navigate('/product/ai-agent'); }} className="trust-item reveal" style={{ textDecoration: 'none', color: 'inherit' }}><span className="ic"><svg className="ico"><use href="#i-cloud" /></svg></span>SaaS</a>
              <a href="/solutions/education" onClick={(e) => { e.preventDefault(); navigate('/solutions/education'); }} className="trust-item reveal" style={{ textDecoration: 'none', color: 'inherit' }}><span className="ic"><svg className="ico"><use href="#i-grad" /></svg></span>Education</a>
              <a href="/solutions/healthcare" onClick={(e) => { e.preventDefault(); navigate('/solutions/healthcare'); }} className="trust-item reveal" style={{ textDecoration: 'none', color: 'inherit' }}><span className="ic"><svg className="ico"><use href="#i-heart" /></svg></span>Healthcare</a>
              <a href="/solutions/real-estate" onClick={(e) => { e.preventDefault(); navigate('/solutions/real-estate'); }} className="trust-item reveal" style={{ textDecoration: 'none', color: 'inherit' }}><span className="ic"><svg className="ico"><use href="#i-home" /></svg></span>Real Estate</a>
              <a href="/solutions/agencies" onClick={(e) => { e.preventDefault(); navigate('/solutions/agencies'); }} className="trust-item reveal" style={{ textDecoration: 'none', color: 'inherit' }}><span className="ic"><svg className="ico"><use href="#i-users" /></svg></span>Agencies</a>
              <a href="/solutions/local-business" onClick={(e) => { e.preventDefault(); navigate('/solutions/local-business'); }} className="trust-item reveal" style={{ textDecoration: 'none', color: 'inherit' }}><span className="ic"><svg className="ico"><use href="#i-store" /></svg></span>Local Business</a>
              <a href="/solutions/ecommerce" onClick={(e) => { e.preventDefault(); navigate('/solutions/ecommerce'); }} className="trust-item reveal" style={{ textDecoration: 'none', color: 'inherit' }}><span className="ic"><svg className="ico"><use href="#i-more" /></svg></span>and more…</a>
            </div>
          </div>
        </section>

        {/* ============================ CORE FEATURES ============================ */}
        <section className="section" id="features">
          <div className="wrap">
            <div className="section-head">
              <h2>Everything you need to support and grow your business</h2>
              <p>A complete customer communication platform, powered by AI.</p>
            </div>
            <div className="feat-grid">
              <article className="feat-card reveal">
                <div className="feat-ic"><svg className="ico"><use href="#i-bot" /></svg></div>
                <h3>AI Agent</h3>
                <p>Answers customer questions using your business knowledge.</p>
                <a href="/product/ai-agent" onClick={(e) => { e.preventDefault(); navigate('/product/ai-agent'); }} className="learn">Learn more →</a>
              </article>
              <article className="feat-card reveal">
                <div className="feat-ic"><svg className="ico"><use href="#i-inbox" /></svg></div>
                <h3>Live Inbox</h3>
                <p>Your team can take over conversations instantly with full context.</p>
                <a href="/product/live-chat" onClick={(e) => { e.preventDefault(); navigate('/product/live-chat'); }} className="learn">Learn more →</a>
              </article>
              <article className="feat-card reveal">
                <div className="feat-ic"><svg className="ico"><use href="#i-doc" /></svg></div>
                <h3>Knowledge Base</h3>
                <p>Train AI using your website, documents, FAQs and business information.</p>
                <a href="/product/knowledge-base" onClick={(e) => { e.preventDefault(); navigate('/product/knowledge-base'); }} className="learn">Learn more →</a>
              </article>
              <article className="feat-card reveal">
                <div className="feat-ic"><svg className="ico"><use href="#i-gear" /></svg></div>
                <h3>Automations</h3>
                <p>Create WHEN → IF → THEN workflows without code.</p>
                <a href="/product/automations" onClick={(e) => { e.preventDefault(); navigate('/product/automations'); }} className="learn">Learn more →</a>
              </article>
              <article className="feat-card reveal">
                <div className="feat-ic"><svg className="ico"><use href="#i-users" /></svg></div>
                <h3>CRM &amp; Leads</h3>
                <p>Capture, qualify and manage leads from conversations.</p>
                <a href="/product/crm" onClick={(e) => { e.preventDefault(); navigate('/product/crm'); }} className="learn">Learn more →</a>
              </article>
              <article className="feat-card reveal">
                <div className="feat-ic"><svg className="ico"><use href="#i-chart" /></svg></div>
                <h3>Analytics</h3>
                <p>Understand visitors, conversations, leads and support performance.</p>
                <a href="/product/analytics" onClick={(e) => { e.preventDefault(); navigate('/product/analytics'); }} className="learn">Learn more →</a>
              </article>
            </div>

            {/* Three-Column Block: Omnichannel / Steps / Funnel */}
            <div className="three-col" id="how-it-works">
              {/* Omnichannel Card */}
              <div className="channels-card reveal">
                <h3>Connect with your customers everywhere <span className="soon">(Coming Soon)</span></h3>
                <p>Bring all your customer conversations into one unified inbox. Support your customers across multiple channels.</p>
                <div className="channel-grid">
                  <div className="channel-pill">
                    <span className="ic ic-website"><svg className="ico"><use href="#i-chat" /></svg></span>
                    <span className="nm">Website Chat</span>
                    <span className="st live">Available</span>
                  </div>
                  <div className="channel-pill">
                    <span className="ic ic-whatsapp">
                      <svg viewBox="0 0 24 24" fill="#ffffff">
                        <path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.6 1.4 5.1L2 22l5.1-1.3A10 10 0 0 0 12 22c5.5 0 10-4.5 10-10S17.5 2 12 2Zm5.8 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5-4.5-.2-.2-1.2-1.6-1.2-3s.7-2.1 1-2.4c.3-.3.6-.4.8-.4h.6c.2 0 .5 0 .7.5.3.7.9 2.2 1 2.4.1.2.1.4 0 .6-.1.2-.2.4-.4.6l-.5.6c-.2.2-.3.4-.1.7.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.8 1.8.3.1.5.1.7-.1.2-.2.8-.9 1-1.2.2-.3.4-.2.7-.1.3.1 1.8.9 2.1 1 .3.2.5.2.6.3.1.2.1.9-.1 1.6Z" />
                      </svg>
                    </span>
                    <span className="nm">WhatsApp</span>
                    <span className="st">Coming Soon</span>
                  </div>
                  <div className="channel-pill">
                    <span className="ic ic-email"><svg className="ico"><use href="#i-mail" /></svg></span>
                    <span className="nm">Email</span>
                    <span className="st">Coming Soon</span>
                  </div>
                  <div className="channel-pill">
                    <span className="ic ic-messenger">
                      <svg viewBox="0 0 24 24" fill="#ffffff">
                        <path d="M12 2C6.4 2 2 6.1 2 11.4c0 3 1.4 5.7 3.7 7.5V22l3.4-1.9c.9.2 1.9.4 2.9.4 5.6 0 10-4.1 10-9.4S17.6 2 12 2Zm1 12.7-2.6-2.7-5 2.7 5.5-5.8 2.6 2.7 5-2.7Z" />
                      </svg>
                    </span>
                    <span className="nm">Messenger</span>
                    <span className="st">Coming Soon</span>
                  </div>
                  <div className="channel-pill">
                    <span className="ic ic-instagram">
                      <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round">
                        <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                        <circle cx="12" cy="12" r="4.2" />
                        <circle cx="17.4" cy="6.6" r="1" />
                      </svg>
                    </span>
                    <span className="nm">Instagram</span>
                    <span className="st">Coming Soon</span>
                  </div>
                </div>
              </div>

              {/* Simple Setup Steps */}
              <div className="steps-card reveal">
                <h3>Simple setup. Big results.</h3>
                <p>Get started in just 3 steps.</p>
                <div className="step-item">
                  <div className="step-num">1</div>
                  <div>
                    <h4>Add your website</h4>
                    <p>Enter your website URL or upload documents.</p>
                  </div>
                </div>
                <div className="step-item">
                  <div className="step-num">2</div>
                  <div>
                    <h4>Teach OmniChat</h4>
                    <p>Let AI learn about your business.</p>
                  </div>
                </div>
                <div className="step-item">
                  <div className="step-num">3</div>
                  <div>
                    <h4>Start talking to customers</h4>
                    <p>Install the widget and go live.</p>
                  </div>
                </div>
                <button
                  onClick={() => navigate(signupUrl)}
                  className="btn btn-primary"
                >
                  Get Started Now <svg className="ico" style={{ width: 15, height: 15 }}><use href="#i-arrow" /></svg>
                </button>
              </div>

              {/* Business Intelligence Funnel */}
              <div className="funnel-wrap reveal">
                <div className="annotation funnel-note">
                  Real insights.<br />Real growth.
                  <svg className="ico"><use href="#i-curl-down" /></svg>
                </div>
                <span className="blob" aria-hidden="true"></span>
                <div className="funnel-card">
                  <h4>Visitor to Customer Funnel</h4>
                  <div className="funnel-row">
                    <div className="funnel-bar f1">
                      <span className="lbl">Visitors</span>
                      <span className="val">12,840</span>
                    </div>
                    <span className="pct">100%</span>
                  </div>
                  <div className="funnel-row">
                    <div className="funnel-bar f2">
                      <span className="lbl">Conversations</span>
                      <span className="val">1,284</span>
                    </div>
                    <span className="pct">10.0%</span>
                  </div>
                  <div className="funnel-row">
                    <div className="funnel-bar f3">
                      <span className="lbl">Leads</span>
                      <span className="val">386</span>
                    </div>
                    <span className="pct">3.0%</span>
                  </div>
                  <div className="funnel-row">
                    <div className="funnel-bar f4">
                      <span className="lbl">Qualified Leads</span>
                      <span className="val">248</span>
                    </div>
                    <span className="pct">1.9%</span>
                  </div>
                  <div className="funnel-row">
                    <div className="funnel-bar f5">
                      <span className="lbl">Customers</span>
                      <span className="val">124</span>
                    </div>
                    <span className="pct">1.0%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ TESTIMONIALS ============================ */}
        <section className="testimonials" id="testimonials">
          <div className="wrap">
            <div className="section-head">
              <h2>What our users say</h2>
              <p>Real businesses. Real results. Real stories.</p>
            </div>
            <div
              className="carousel"
              id="testimonial-carousel"
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              <button
                className="car-btn prev"
                aria-label="Previous testimonial"
                onClick={() => setTestiPage((prev) => (prev - 1 + totalPages) % totalPages)}
              >
                <svg className="ico"><use href="#i-left" /></svg>
              </button>

              <div className="testi-track" id="testi-track">
                {testimonials.map((item, idx) => {
                  const visible = idx >= testiPage && idx < testiPage + perPage;
                  return (
                    <article
                      key={item.id}
                      className={`testi-card ${visible ? 'active' : ''}`}
                      style={{ display: visible ? 'flex' : 'none' }}
                    >
                      <span className={`avatar lg ${item.colorClass}`}>{item.avatar}</span>
                      <div>
                        <blockquote>"{item.quote}"</blockquote>
                        <div className="stars">★★★★★</div>
                        <div className="who">
                          <strong>{item.name}</strong>
                          <small>{item.role}</small>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <button
                className="car-btn next"
                aria-label="Next testimonial"
                onClick={() => setTestiPage((prev) => (prev + 1) % totalPages)}
              >
                <svg className="ico"><use href="#i-right" /></svg>
              </button>
            </div>

            <div className="car-dots" aria-label="Testimonial pages">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to testimonial page ${i + 1}`}
                  className={i === testiPage ? 'active' : ''}
                  onClick={() => setTestiPage(i)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ============================ FAQ ACCORDION ============================ */}
        <section className="faq-section" id="faq">
          <div className="wrap">
            <div className="faq-head">
              <h2>Frequently Asked Questions</h2>
              <p>
                Still have questions?{' '}
                <a href="/resources/help-center" onClick={(e) => { e.preventDefault(); navigate('/resources/help-center'); }}>
                  Visit our Help Center →
                </a>
              </p>
            </div>
            <div className="faq-grid">
              {faqs.map((faq, index) => {
                const isOpen = activeFaq === index;
                return (
                  <details
                    key={index}
                    className="faq-item reveal"
                    open={isOpen}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveFaq(isOpen ? null : index);
                    }}
                  >
                    <summary>
                      {faq.q}
                      <svg className="ico"><use href="#i-chev" /></svg>
                    </summary>
                    <div className="faq-ans">{faq.a}</div>
                  </details>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================ FINAL CTA BANNER ============================ */}
        <section className="wrap cta-section" id="cta">
          <div className="cta-banner reveal">
            <div>
              <h2>Ready to turn your website visitors into happy customers?</h2>
              <p>Join OmniChat today and experience the power of AI-driven customer support.</p>
            </div>
            <div className="cta-right">
              <button
                onClick={() => navigate(signupUrl)}
                className="btn btn-white"
              >
                Start Free Today <svg className="ico" style={{ width: 15, height: 15 }}><use href="#i-arrow" /></svg>
              </button>
              <div className="fine">No credit card required • Quick setup • Free to start</div>
            </div>
            <svg className="ico plane" aria-hidden="true"><use href="#i-plane" /></svg>
          </div>
        </section>
      </main>

      {/* ============================ FOOTER ============================ */}
      <footer className="site-footer" id="site-footer">
        <div className="wrap">
          <div className="foot-grid">
            <div className="foot-brand">
              <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="logo">
                <span className="logo-mark"><svg className="ico"><use href="#i-chat" /></svg></span>
                <span className="logo-text">
                  <span className="logo-name">OmniChat</span>
                  <span className="logo-tag">Chat • Automate • Grow</span>
                </span>
              </a>
              <p>AI-Powered Customer Communication for Modern Businesses.</p>
              <div className="foot-trust-note" style={{ fontSize: '13px', color: '#6b7280', marginTop: '12px' }}>
                Enterprise security, DPDP compliant data protection, and 99.9% uptime.
              </div>
            </div>

            <div className="foot-col">
              <h5>Product</h5>
              <ul>
                <li><a href="/product/ai-agent" onClick={(e) => { e.preventDefault(); navigate('/product/ai-agent'); }}>AI Agent</a></li>
                <li><a href="/product/live-chat" onClick={(e) => { e.preventDefault(); navigate('/product/live-chat'); }}>Live Chat</a></li>
                <li><a href="/product/knowledge-base" onClick={(e) => { e.preventDefault(); navigate('/product/knowledge-base'); }}>Knowledge Base</a></li>
                <li><a href="/product/automations" onClick={(e) => { e.preventDefault(); navigate('/product/automations'); }}>Automations</a></li>
                <li><a href="/product/crm" onClick={(e) => { e.preventDefault(); navigate('/product/crm'); }}>CRM</a></li>
                <li><a href="/product/analytics" onClick={(e) => { e.preventDefault(); navigate('/product/analytics'); }}>Analytics</a></li>
              </ul>
            </div>

            <div className="foot-col">
              <h5>Solutions</h5>
              <ul>
                <li><a href="/solutions/ecommerce" onClick={(e) => { e.preventDefault(); navigate('/solutions/ecommerce'); }}>E-commerce</a></li>
                <li><a href="/solutions/education" onClick={(e) => { e.preventDefault(); navigate('/solutions/education'); }}>Education</a></li>
                <li><a href="/solutions/healthcare" onClick={(e) => { e.preventDefault(); navigate('/solutions/healthcare'); }}>Healthcare</a></li>
                <li><a href="/solutions/real-estate" onClick={(e) => { e.preventDefault(); navigate('/solutions/real-estate'); }}>Real Estate</a></li>
                <li><a href="/solutions/agencies" onClick={(e) => { e.preventDefault(); navigate('/solutions/agencies'); }}>Agencies</a></li>
                <li><a href="/solutions/local-business" onClick={(e) => { e.preventDefault(); navigate('/solutions/local-business'); }}>Local Business</a></li>
              </ul>
            </div>

            <div className="foot-col">
              <h5>Resources</h5>
              <ul>
                <li><a href="/resources/help-center" onClick={(e) => { e.preventDefault(); navigate('/resources/help-center'); }}>Help Center</a></li>
                <li><a href="/documentation/">Documentation</a></li>
                <li><a href="/resources/blog" onClick={(e) => { e.preventDefault(); navigate('/resources/blog'); }}>Blog</a></li>
                <li><a href="/resources/api" onClick={(e) => { e.preventDefault(); navigate('/resources/api'); }}>API</a></li>
                <li><a href="/resources/status" onClick={(e) => { e.preventDefault(); navigate('/resources/status'); }}>Status</a></li>
              </ul>
            </div>

            <div className="foot-col">
              <h5>Company</h5>
              <ul>
                <li><a href="/company/about" onClick={(e) => { e.preventDefault(); navigate('/company/about'); }}>About</a></li>
                <li><a href="/company/contact" onClick={(e) => { e.preventDefault(); navigate('/company/contact'); }}>Contact</a></li>
                <li><a href="/company/security" onClick={(e) => { e.preventDefault(); navigate('/company/security'); }}>Security</a></li>
                <li><a href="/company/careers" onClick={(e) => { e.preventDefault(); navigate('/company/careers'); }}>Careers</a></li>
              </ul>
            </div>

            <div className="foot-col">
              <h5>Legal &amp; Compliance</h5>
              <ul>
                <li><a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }}>Privacy Policy</a></li>
                <li><a href="/terms" onClick={(e) => { e.preventDefault(); navigate('/terms'); }}>Terms of Service</a></li>
                <li><a href="/cookies" onClick={(e) => { e.preventDefault(); navigate('/cookies'); }}>Cookie Policy</a></li>
                <li><a href="/grievance" onClick={(e) => { e.preventDefault(); navigate('/grievance'); }}>DPDP Grievance Redressal</a></li>
              </ul>
            </div>
          </div>

          <div className="foot-bottom">
            <span>© 2026 OmniChat. All rights reserved.</span>
            <span>Made with <span className="heart">❤</span> in India</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
export default HomePage;
