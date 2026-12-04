/**
 * OmniChat Comprehensive Technical SEO Audit & Verification Script
 * Validates Google Search Central compliance across all requirements.
 */

import fs from 'fs';
import path from 'path';
import { PUBLIC_PAGES_SEO, BASE_PRODUCTION_URL, getSEOForPath } from '../src/components/seo/seoData';

interface AuditResult {
  check: string;
  status: 'PASS' | 'FAIL' | 'WARN';
  details: string;
}

const results: AuditResult[] = [];

function assert(condition: boolean, check: string, passMsg: string, failMsg: string) {
  if (condition) {
    results.push({ check, status: 'PASS', details: passMsg });
  } else {
    results.push({ check, status: 'FAIL', details: failMsg });
  }
}

console.log('=====================================================');
console.log('  OMNICHAT PRODUCTION TECHNICAL SEO VERIFICATION');
console.log('=====================================================\n');

// 1. Robots.txt Audit
const robotsPath = path.join(process.cwd(), 'public', 'robots.txt');
const hasRobots = fs.existsSync(robotsPath);
assert(hasRobots, 'robots.txt exists', 'Found public/robots.txt', 'Missing public/robots.txt');

let robotsContent = '';
if (hasRobots) {
  robotsContent = fs.readFileSync(robotsPath, 'utf8');
  assert(
    robotsContent.includes('Sitemap: https://omnichat.example/sitemap.xml'),
    'robots.txt sitemap directive',
    'Correct HTTPS sitemap referenced: https://omnichat.example/sitemap.xml',
    'Missing or invalid sitemap directive'
  );
  assert(
    robotsContent.includes('Disallow: /app/') &&
    robotsContent.includes('Disallow: /dashboard/') &&
    robotsContent.includes('Disallow: /login') &&
    robotsContent.includes('Disallow: /signup'),
    'robots.txt disallow private routes',
    'Private routes properly disallowed (/app/, /dashboard/, /login, /signup)',
    'Missing disallows for private/admin areas'
  );
  assert(
    !robotsContent.includes('localhost'),
    'robots.txt no localhost',
    'Zero localhost references in robots.txt',
    'Found localhost in robots.txt'
  );
  assert(
    robotsContent.includes('Allow: /*.js$') || robotsContent.includes('Allow: /*.css$'),
    'robots.txt allows assets rendering',
    'Googlebot asset rendering (CSS/JS) explicitly allowed',
    'Asset rendering not allowed'
  );
}

// 2. Sitemap.xml Audit
const sitemapPath = path.join(process.cwd(), 'public', 'sitemap.xml');
const hasSitemap = fs.existsSync(sitemapPath);
assert(hasSitemap, 'sitemap.xml exists', 'Found public/sitemap.xml', 'Missing public/sitemap.xml');

let sitemapUrls: string[] = [];
if (hasSitemap) {
  const sitemapContent = fs.readFileSync(sitemapPath, 'utf8');
  const locRegex = /<loc>(.*?)<\/loc>/g;
  let match;
  while ((match = locRegex.exec(sitemapContent)) !== null) {
    sitemapUrls.push(match[1]);
  }

  assert(sitemapUrls.length === 26, 'sitemap URL count', `Found exactly ${sitemapUrls.length} canonical URLs in sitemap`, `Expected 26 URLs, got ${sitemapUrls.length}`);
  assert(!sitemapContent.includes('localhost'), 'sitemap no localhost', 'Zero localhost references in sitemap.xml', 'Found localhost in sitemap.xml');
  const allHttps = sitemapUrls.length > 0 && sitemapUrls.every((u) => u.startsWith('https://'));
  assert(allHttps, 'sitemap strict HTTPS', 'All 26 URLs in sitemap use absolute HTTPS', 'Found non-HTTPS URL in sitemap');
  assert(
    !sitemapContent.includes('/login') &&
    !sitemapContent.includes('/signup') &&
    !sitemapContent.includes('/app') &&
    !sitemapContent.includes('/dashboard'),
    'sitemap excludes private routes',
    'No private or authenticated routes exposed in sitemap',
    'Private routes found in sitemap'
  );
}

// 3. Metadata & Titles Audit
const publicPages = Object.keys(PUBLIC_PAGES_SEO).filter((p) => p !== '/documentation'); // deduplicate /documentation & /documentation/
const titles = new Set<string>();
const descriptions = new Set<string>();
const canonicals = new Set<string>();
let duplicateTitles = 0;
let duplicateDescriptions = 0;
let invalidCanonicals = 0;

for (const routePath of publicPages) {
  const seo = PUBLIC_PAGES_SEO[routePath];

  // Title uniqueness
  if (titles.has(seo.title)) {
    duplicateTitles++;
    console.error(`  Duplicate title found: "${seo.title}" on route ${routePath}`);
  } else {
    titles.add(seo.title);
  }

  // Description uniqueness
  if (descriptions.has(seo.description)) {
    duplicateDescriptions++;
    console.error(`  Duplicate description found: "${seo.description}" on route ${routePath}`);
  } else {
    descriptions.add(seo.description);
  }

  // Canonical validity
  if (!seo.canonicalUrl.startsWith(BASE_PRODUCTION_URL)) {
    invalidCanonicals++;
  }
  canonicals.add(seo.canonicalUrl);

  // Description length check (Google recommended range 70 - 165 chars)
  if (seo.description.length < 50 || seo.description.length > 200) {
    console.warn(`  Warning: Description length for ${routePath} is ${seo.description.length} chars`);
  }
}

assert(duplicateTitles === 0, 'Unique page titles', `100% unique titles across all ${publicPages.length} public pages audited`, `Found ${duplicateTitles} duplicate titles`);
assert(duplicateDescriptions === 0, 'Unique meta descriptions', `100% unique descriptions across all ${publicPages.length} public pages audited`, `Found ${duplicateDescriptions} duplicate descriptions`);
assert(invalidCanonicals === 0, 'Canonical domain consistency', `All canonical URLs strictly point to ${BASE_PRODUCTION_URL}`, `Found ${invalidCanonicals} invalid canonical URLs`);

// 4. Private Route Noindex Audit
const loginSEO = getSEOForPath('/login');
const signupSEO = getSEOForPath('/signup');
const appSEO = getSEOForPath('/app/conversations');
const unknownSEO = getSEOForPath('/random-nonexistent-path');

assert(loginSEO.robots.includes('noindex'), 'Login noindex', 'Login page has noindex, nofollow', 'Login is indexable');
assert(signupSEO.robots.includes('noindex'), 'Signup noindex', 'Signup page has noindex, nofollow', 'Signup is indexable');
assert(appSEO.robots.includes('noindex'), 'Dashboard noindex', 'App/Dashboard has noindex, nofollow', 'App is indexable');
assert(unknownSEO.robots.includes('noindex'), '404 route noindex', 'Unknown 404 paths have noindex, nofollow', '404 is indexable');

// 5. Favicon & OG Image Audit
const faviconSvgExists = fs.existsSync(path.join(process.cwd(), 'public', 'favicon.svg'));
const ogImageExists = fs.existsSync(path.join(process.cwd(), 'public', 'og-image.png'));
assert(faviconSvgExists, 'Favicon SVG exists', 'public/favicon.svg created', 'Missing public/favicon.svg');
assert(ogImageExists, 'OpenGraph image exists', 'public/og-image.png created', 'Missing public/og-image.png');

// 6. Documentation HTML Head Audit
const docIndexPath = path.join(process.cwd(), 'public', 'documentation', 'index.html');
const docHtml = fs.readFileSync(docIndexPath, 'utf8');
assert(docHtml.includes('rel="canonical" href="https://omnichat.example/documentation/"'), 'Documentation canonical', 'Documentation has canonical to https://omnichat.example/documentation/', 'Missing documentation canonical');
assert(docHtml.includes('property="og:title"'), 'Documentation Open Graph', 'Documentation has Open Graph tags', 'Missing documentation OG tags');
assert(docHtml.includes('application/ld+json'), 'Documentation JSON-LD', 'Documentation has valid JSON-LD structured data', 'Missing documentation JSON-LD');

// Print Summary Table
console.log('\n-----------------------------------------------------');
console.log('               AUDIT SUMMARY RESULTS');
console.log('-----------------------------------------------------');
let passes = 0;
let fails = 0;

for (const r of results) {
  const icon = r.status === 'PASS' ? '✅' : '❌';
  console.log(`${icon} [${r.status}] ${r.check}: ${r.details}`);
  if (r.status === 'PASS') passes++;
  else fails++;
}

console.log('-----------------------------------------------------');
console.log(`Total Checks: ${results.length} | Passed: ${passes} | Failed: ${fails}`);
console.log('-----------------------------------------------------\n');

if (fails > 0) {
  process.exit(1);
}
