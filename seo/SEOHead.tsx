import React, { useEffect } from 'react';
import { useRouter } from '../../router/router';
import { getSEOForPath, PageSEOConfig, BASE_PRODUCTION_URL } from './seoData';

interface SEOHeadProps {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  robots?: string;
  ogType?: 'website' | 'article';
  ogImage?: string;
  breadcrumbs?: { label: string; href?: string }[];
  schemaType?: PageSEOConfig['schemaType'];
  softwareName?: string;
}

export const SEOHead: React.FC<SEOHeadProps> = (props) => {
  const { path } = useRouter();
  const defaultSEO = getSEOForPath(path);

  const title = props.title || defaultSEO.title;
  const description = props.description || defaultSEO.description;
  const canonicalUrl = props.canonicalUrl || defaultSEO.canonicalUrl;
  const robots = props.robots || defaultSEO.robots;
  const ogType = props.ogType || defaultSEO.ogType;
  const ogImage = props.ogImage || defaultSEO.ogImage;
  const breadcrumbs = props.breadcrumbs || defaultSEO.breadcrumbs;
  const schemaType = props.schemaType || defaultSEO.schemaType;
  const softwareName = props.softwareName || defaultSEO.softwareName;

  // Build JSON-LD structured data graph
  const structuredDataItems: any[] = [];

  // Organization (site-wide identity)
  structuredDataItems.push({
    '@type': 'Organization',
    '@id': `${BASE_PRODUCTION_URL}/#organization`,
    name: 'OmniChat',
    url: BASE_PRODUCTION_URL,
    logo: `${BASE_PRODUCTION_URL}/favicon.svg`,
    description: 'AI-Powered Customer Support & Live Chat Platform for Modern Websites',
  });

  // WebSite (Homepage)
  if (schemaType === 'home' || path === '/' || path === '') {
    structuredDataItems.push({
      '@type': 'WebSite',
      '@id': `${BASE_PRODUCTION_URL}/#website`,
      name: 'OmniChat',
      url: BASE_PRODUCTION_URL,
      description: 'Turn your website into a 24/7 AI-powered support and sales team.',
      publisher: { '@id': `${BASE_PRODUCTION_URL}/#organization` },
    });
  }

  // SoftwareApplication (Product pages)
  if (schemaType === 'product') {
    structuredDataItems.push({
      '@type': 'SoftwareApplication',
      name: softwareName || title,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'All (Web Browser)',
      url: canonicalUrl,
      description: description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
        description: 'Free to start, no credit card required',
      },
      publisher: { '@id': `${BASE_PRODUCTION_URL}/#organization` },
    });
  }

  // TechArticle (Documentation)
  if (schemaType === 'techArticle') {
    structuredDataItems.push({
      '@type': 'TechArticle',
      headline: title,
      description: description,
      url: canonicalUrl,
      inLanguage: 'en',
      publisher: { '@id': `${BASE_PRODUCTION_URL}/#organization` },
    });
  }

  // BreadcrumbList
  if (breadcrumbs && breadcrumbs.length > 0) {
    structuredDataItems.push({
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.label,
        item: crumb.href
          ? (crumb.href.startsWith('http') ? crumb.href : `${BASE_PRODUCTION_URL}${crumb.href}`)
          : canonicalUrl,
      })),
    });
  }

  const jsonLdGraph = {
    '@context': 'https://schema.org',
    '@graph': structuredDataItems,
  };
  const jsonLdString = JSON.stringify(jsonLdGraph);

  // Synchronize DOM <head> tags for complete headless crawler and browser consistency
  useEffect(() => {
    if (typeof document === 'undefined') return;

    // 1. Title
    document.title = title;

    // 2. Helper to set/create <meta> tags
    const setMetaTag = (attrName: 'name' | 'property', attrValue: string, content: string) => {
      let el = document.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // Standard meta
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'robots', robots);

    // Open Graph
    setMetaTag('property', 'og:site_name', 'OmniChat');
    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', ogImage);
    setMetaTag('property', 'og:image:alt', title);
    setMetaTag('property', 'og:locale', 'en_US');

    // Twitter / X Card
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', ogImage);
    setMetaTag('name', 'twitter:image:alt', title);

    // Canonical link
    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    // Favicon link
    let iconEl = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
    if (!iconEl) {
      iconEl = document.createElement('link');
      iconEl.setAttribute('rel', 'icon');
      iconEl.setAttribute('type', 'image/svg+xml');
      document.head.appendChild(iconEl);
    }
    iconEl.setAttribute('href', '/favicon.svg');

    // Inject / replace JSON-LD script
    let scriptEl = document.getElementById('omnichat-structured-data') as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = 'omnichat-structured-data';
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = jsonLdString;
  }, [title, description, canonicalUrl, robots, ogType, ogImage, jsonLdString]);

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={robots} />
      <link rel="canonical" href={canonicalUrl} />
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <meta property="og:site_name" content="OmniChat" />
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString }}
      />
    </>
  );
};
export default SEOHead;
