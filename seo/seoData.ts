/**
 * OmniChat Production SEO Configuration & Canonical Registry
 * Domain: https://omnichat.example
 * Follows Google Search Central guidelines.
 */

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface PageSEOConfig {
  path: string;
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article';
  ogImage: string;
  breadcrumbs: BreadcrumbItem[];
  schemaType?: 'home' | 'product' | 'solution' | 'article' | 'organization' | 'legal' | 'techArticle';
  softwareName?: string;
}

export const BASE_PRODUCTION_URL = 'https://omnichat.example';
export const DEFAULT_OG_IMAGE = `${BASE_PRODUCTION_URL}/og-image.png`;

export const PUBLIC_PAGES_SEO: Record<string, PageSEOConfig> = {
  '/': {
    path: '/',
    title: 'OmniChat – AI-Powered Customer Support & Live Chat',
    description: 'OmniChat turns your website into a 24/7 AI-powered support and sales team. Automate conversations, capture leads, and provide live chat with seamless human handoff.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [],
    schemaType: 'home',
  },

  // Product pages
  '/product/ai-agent': {
    path: '/product/ai-agent',
    title: 'AI Customer Support Agent | OmniChat',
    description: 'Deploy a 24/7 AI customer support agent trained on your website and documents. Answer visitor queries instantly, capture leads, and escalate complex issues.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/product/ai-agent`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Product', href: '/product/ai-agent' },
      { label: 'AI Agent' },
    ],
    schemaType: 'product',
    softwareName: 'OmniChat AI Agent',
  },
  '/product/live-chat': {
    path: '/product/live-chat',
    title: 'Live Chat Software for Websites | OmniChat',
    description: 'Modern live chat software with real-time visitor presence, unified team inbox, and instant AI-to-human handoff with full conversation history.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/product/live-chat`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Product', href: '/product/live-chat' },
      { label: 'Live Chat' },
    ],
    schemaType: 'product',
    softwareName: 'OmniChat Live Chat',
  },
  '/product/knowledge-base': {
    path: '/product/knowledge-base',
    title: 'AI Knowledge Base & Customer Support | OmniChat',
    description: 'Train your AI support on website pages, PDFs, DOCX files, and custom FAQs. Ground AI answers in verified business knowledge with zero hallucinations.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/product/knowledge-base`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Product', href: '/product/knowledge-base' },
      { label: 'Knowledge Base' },
    ],
    schemaType: 'product',
    softwareName: 'OmniChat Knowledge Base',
  },
  '/product/automations': {
    path: '/product/automations',
    title: 'No-Code Customer Support Automations | OmniChat',
    description: 'Automate repetitive customer support workflows with no-code triggers, conditions, and actions. Route conversations, send transcripts, and qualify leads.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/product/automations`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Product', href: '/product/automations' },
      { label: 'Automations' },
    ],
    schemaType: 'product',
    softwareName: 'OmniChat Automations',
  },
  '/product/crm': {
    path: '/product/crm',
    title: 'Customer Support CRM & Lead Management | OmniChat',
    description: 'Capture, qualify, and manage sales leads directly from live chat conversations. Track visitor lifecycle stages, lead scores, and customer details.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/product/crm`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Product', href: '/product/crm' },
      { label: 'CRM & Leads' },
    ],
    schemaType: 'product',
    softwareName: 'OmniChat CRM & Leads',
  },
  '/product/analytics': {
    path: '/product/analytics',
    title: 'Customer Support Analytics | OmniChat',
    description: 'Gain actionable insights into visitor volume, conversation trends, AI resolution rates, and team response times with real-time support analytics.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/product/analytics`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Product', href: '/product/analytics' },
      { label: 'Analytics' },
    ],
    schemaType: 'product',
    softwareName: 'OmniChat Support Analytics',
  },

  // Solution pages
  '/solutions/ecommerce': {
    path: '/solutions/ecommerce',
    title: 'E-commerce Live Chat & AI Support | OmniChat',
    description: 'Boost online store sales and reduce cart abandonment with 24/7 AI product recommendations, order tracking help, and instant checkout support.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/solutions/ecommerce`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Solutions', href: '/solutions/ecommerce' },
      { label: 'E-commerce' },
    ],
    schemaType: 'solution',
  },
  '/solutions/education': {
    path: '/solutions/education',
    title: 'AI Chatbot for Education & Universities | OmniChat',
    description: 'Assist prospective students, automate admissions inquiries, and answer campus course questions around the clock with AI-powered chat.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/solutions/education`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Solutions', href: '/solutions/education' },
      { label: 'Education' },
    ],
    schemaType: 'solution',
  },
  '/solutions/healthcare': {
    path: '/solutions/healthcare',
    title: 'Healthcare & Clinic Patient Support Chat | OmniChat',
    description: 'Provide patient guidance, appointment scheduling assistance, and clinic FAQs with secure, accessible customer communication tools.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/solutions/healthcare`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Solutions', href: '/solutions/healthcare' },
      { label: 'Healthcare' },
    ],
    schemaType: 'solution',
  },
  '/solutions/real-estate': {
    path: '/solutions/real-estate',
    title: 'Real Estate AI Chat & Property Lead Capture | OmniChat',
    description: 'Qualify property buyers and renters 24/7, schedule viewings, and capture high-intent real estate leads directly from your property listings.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/solutions/real-estate`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Solutions', href: '/solutions/real-estate' },
      { label: 'Real Estate' },
    ],
    schemaType: 'solution',
  },
  '/solutions/agencies': {
    path: '/solutions/agencies',
    title: 'Multi-Client Live Chat for Digital Agencies | OmniChat',
    description: 'Manage customer support widgets, AI agents, and live conversations across multiple client domains from a single centralized agency dashboard.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/solutions/agencies`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Solutions', href: '/solutions/agencies' },
      { label: 'Agencies' },
    ],
    schemaType: 'solution',
  },
  '/solutions/local-business': {
    path: '/solutions/local-business',
    title: 'AI Support for Local Businesses & Retail | OmniChat',
    description: 'Connect with local customers, answer operating hours and service questions, and turn local website visitors into booked appointments and store visits.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/solutions/local-business`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Solutions', href: '/solutions/local-business' },
      { label: 'Local Business' },
    ],
    schemaType: 'solution',
  },

  // Resource pages
  '/resources/help-center': {
    path: '/resources/help-center',
    title: 'Help Center & Knowledge Guides | OmniChat',
    description: 'Browse setup guides, troubleshooting articles, and walkthroughs for OmniChat\'s chat widget, AI agent, live inbox, and automations.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/resources/help-center`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Resources', href: '/resources/help-center' },
      { label: 'Help Center' },
    ],
    schemaType: 'article',
  },
  '/resources/blog': {
    path: '/resources/blog',
    title: 'Customer Support & AI Growth Blog | OmniChat',
    description: 'Actionable insights, tutorials, and industry best practices on live chat, AI support agents, lead conversion, and customer communication.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/resources/blog`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Resources', href: '/resources/blog' },
      { label: 'Blog' },
    ],
    schemaType: 'article',
  },
  '/resources/api': {
    path: '/resources/api',
    title: 'Developer REST API & Integrations | OmniChat',
    description: 'Integrate OmniChat into your applications with our developer REST API. Access conversations, visitor events, lead data, and automated webhooks.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/resources/api`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Resources', href: '/resources/api' },
      { label: 'API' },
    ],
    schemaType: 'article',
  },
  '/resources/status': {
    path: '/resources/status',
    title: 'OmniChat System Status & Uptime',
    description: 'Real-time system status, uptime monitoring, and incident reporting for OmniChat services, WebSocket connections, and AI inference engines.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/resources/status`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Resources', href: '/resources/status' },
      { label: 'Status' },
    ],
    schemaType: 'article',
  },

  // Company pages
  '/company/about': {
    path: '/company/about',
    title: 'About OmniChat | Our Mission & Platform',
    description: 'Learn about OmniChat\'s mission to make enterprise-grade AI customer communication accessible, reliable, and human-friendly for modern businesses.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/company/about`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Company', href: '/company/about' },
      { label: 'About' },
    ],
    schemaType: 'organization',
  },
  '/company/contact': {
    path: '/company/contact',
    title: 'Contact OmniChat | Sales & Support',
    description: 'Get in touch with the OmniChat team for sales inquiries, product questions, enterprise custom plans, or partnership opportunities.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/company/contact`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Company', href: '/company/contact' },
      { label: 'Contact' },
    ],
    schemaType: 'organization',
  },
  '/company/security': {
    path: '/company/security',
    title: 'Security Architecture & Data Protection | OmniChat',
    description: 'Explore OmniChat\'s security measures: end-to-end data encryption in transit and at rest, role-based access control, and privacy compliance.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/company/security`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Company', href: '/company/security' },
      { label: 'Security' },
    ],
    schemaType: 'organization',
  },
  '/company/careers': {
    path: '/company/careers',
    title: 'Careers at OmniChat | Join Our Team',
    description: 'Join OmniChat and help shape the future of AI-driven customer communication, live chat infrastructure, and real-time collaboration tools.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/company/careers`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Company', href: '/company/careers' },
      { label: 'Careers' },
    ],
    schemaType: 'organization',
  },

  // Legal & DPDP pages
  '/privacy': {
    path: '/privacy',
    title: 'Privacy Policy | OmniChat',
    description: 'OmniChat\'s privacy policy explains how we collect, process, and safeguard your personal data in accordance with modern data protection regulations.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/privacy`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Legal', href: '/privacy' },
      { label: 'Privacy Policy' },
    ],
    schemaType: 'legal',
  },
  '/terms': {
    path: '/terms',
    title: 'Terms of Service | OmniChat',
    description: 'Review the terms and conditions governing the use of the OmniChat website, software applications, chat widgets, and API services.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/terms`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Legal', href: '/terms' },
      { label: 'Terms of Service' },
    ],
    schemaType: 'legal',
  },
  '/cookies': {
    path: '/cookies',
    title: 'Cookie Policy | OmniChat',
    description: 'Learn about the cookies and tracking technologies OmniChat uses to deliver essential website functionality, authenticate sessions, and analyze usage.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/cookies`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Legal', href: '/cookies' },
      { label: 'Cookie Policy' },
    ],
    schemaType: 'legal',
  },
  '/grievance': {
    path: '/grievance',
    title: 'DPDP Grievance Redressal Mechanism | OmniChat',
    description: 'Contact OmniChat\'s Data Protection and Grievance Officer under the Digital Personal Data Protection Act for redressal and data rights inquiries.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/grievance`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Legal', href: '/grievance' },
      { label: 'Grievance Redressal' },
    ],
    schemaType: 'legal',
  },

  // Documentation Portal
  '/documentation': {
    path: '/documentation',
    title: 'OmniChat Documentation · AI Customer Communication Platform',
    description: 'Official documentation for OmniChat: Live Chat, AI Agent, Knowledge Base, Automations, CRM, Analytics, and Website Widget.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/documentation/`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Documentation' },
    ],
    schemaType: 'techArticle',
  },
  '/documentation/': {
    path: '/documentation/',
    title: 'OmniChat Documentation · AI Customer Communication Platform',
    description: 'Official documentation for OmniChat: Live Chat, AI Agent, Knowledge Base, Automations, CRM, Analytics, and Website Widget.',
    canonicalUrl: `${BASE_PRODUCTION_URL}/documentation/`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [
      { label: 'Home', href: '/' },
      { label: 'Documentation' },
    ],
    schemaType: 'techArticle',
  },
};

/**
 * Returns SEO metadata for any route path.
 * For private or unknown routes, returns noindex, nofollow.
 */
export function getSEOForPath(pathname: string): PageSEOConfig {
  const cleanPath = pathname.split('?')[0].split('#')[0] || '/';

  // Direct match in public dictionary
  if (PUBLIC_PAGES_SEO[cleanPath]) {
    return PUBLIC_PAGES_SEO[cleanPath];
  }

  // Handle trailing slash variants
  const pathWithoutTrailingSlash = cleanPath.length > 1 && cleanPath.endsWith('/')
    ? cleanPath.slice(0, -1)
    : cleanPath;
  if (PUBLIC_PAGES_SEO[pathWithoutTrailingSlash]) {
    return PUBLIC_PAGES_SEO[pathWithoutTrailingSlash];
  }

  // Private Routes (Login, Signup, App, Dashboard, Super-Admin)
  if (
    cleanPath === '/login' ||
    cleanPath === '/signup' ||
    cleanPath.startsWith('/app') ||
    cleanPath.startsWith('/dashboard') ||
    cleanPath.startsWith('/super-admin')
  ) {
    return {
      path: cleanPath,
      title: cleanPath === '/login' ? 'Log in | OmniChat' : cleanPath === '/signup' ? 'Sign up | OmniChat' : 'OmniChat Dashboard',
      description: 'Private authenticated area of OmniChat.',
      canonicalUrl: `${BASE_PRODUCTION_URL}${cleanPath}`,
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      breadcrumbs: [],
    };
  }

  // 404 Not Found Page
  return {
    path: cleanPath,
    title: 'Page Not Found (404) | OmniChat',
    description: 'Sorry, the requested page could not be found on OmniChat. Explore our AI-powered customer support, live chat, or help documentation.',
    canonicalUrl: `${BASE_PRODUCTION_URL}${cleanPath}`,
    robots: 'noindex, nofollow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: '404 - Page Not Found' }],
  };
}
