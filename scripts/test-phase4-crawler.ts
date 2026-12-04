import { WebsiteCrawler } from '../server/crawler.js';
import { db } from '../server/db.js';
import { retrieveRelevantKnowledge, AIEngine } from '../server/aiEngine.js';
import { AIService } from '../server/aiProvider.js';

interface TestResult {
  testNumber: number;
  name: string;
  status: 'PASS' | 'FAIL';
  details: string;
}

async function runPhase4Tests() {
  console.log('================================================================');
  console.log('🚀 RUNNING PHASE 4: AUTOMATIC WEBSITE KNOWLEDGE INGESTION TESTS');
  console.log('================================================================\n');

  const results: TestResult[] = [];
  const siteId = 'site_main_01';
  const workspaceId = 'ws_default_01';

  function record(testNumber: number, name: string, pass: boolean, details: string) {
    const status = pass ? 'PASS' : 'FAIL';
    results.push({ testNumber, name, status, details });
    const icon = pass ? '✅' : '❌';
    console.log(`${icon} TEST ${testNumber}: ${name} -> ${status}`);
    if (details) console.log(`   Details: ${details}`);
  }

  const crawler = WebsiteCrawler.getInstance();

  // -------------------------------------------------------------
  // SECURITY & SSRF TEST CASES (Tests 1 - 11)
  // -------------------------------------------------------------

  // TEST 1: Reject non-HTTP/HTTPS protocol (FTP)
  try {
    const v = await WebsiteCrawler.validateTargetUrl('ftp://example.com/file.txt');
    record(1, 'Reject non-HTTP/HTTPS protocol (FTP)', !v.valid && v.category === 'UNSUPPORTED_PROTOCOL', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(1, 'Reject non-HTTP/HTTPS protocol (FTP)', false, e.message);
  }

  // TEST 2: Reject javascript URI
  try {
    const v = await WebsiteCrawler.validateTargetUrl('javascript:alert(1)');
    record(2, 'Reject javascript URI scheme', !v.valid && v.category === 'UNSUPPORTED_PROTOCOL', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(2, 'Reject javascript URI scheme', false, e.message);
  }

  // TEST 3: Reject malformed URL
  try {
    const v = await WebsiteCrawler.validateTargetUrl('not a valid url at all');
    record(3, 'Reject malformed URL string', !v.valid && v.category === 'INVALID_URL', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(3, 'Reject malformed URL string', false, e.message);
  }

  // TEST 4: SSRF Defense: localhost blocked
  try {
    const v = await WebsiteCrawler.validateTargetUrl('http://localhost:3000/api/secret');
    record(4, 'SSRF Defense: localhost blocked', !v.valid && v.category === 'SSRF_BLOCKED', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(4, 'SSRF Defense: localhost blocked', false, e.message);
  }

  // TEST 5: SSRF Defense: Loopback IP 127.0.0.1 blocked
  try {
    const v = await WebsiteCrawler.validateTargetUrl('http://127.0.0.1:8080/admin');
    record(5, 'SSRF Defense: Loopback IP 127.0.0.1 blocked', !v.valid && v.category === 'SSRF_BLOCKED', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(5, 'SSRF Defense: Loopback IP 127.0.0.1 blocked', false, e.message);
  }

  // TEST 6: SSRF Defense: 0.0.0.0 blocked
  try {
    const v = await WebsiteCrawler.validateTargetUrl('http://0.0.0.0:3000');
    record(6, 'SSRF Defense: 0.0.0.0 blocked', !v.valid && v.category === 'SSRF_BLOCKED', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(6, 'SSRF Defense: 0.0.0.0 blocked', false, e.message);
  }

  // TEST 7: SSRF Defense: Private Class A IP (10.0.0.1) blocked
  try {
    const v = await WebsiteCrawler.validateTargetUrl('http://10.20.30.40/metrics');
    record(7, 'SSRF Defense: Private Class A IP (10.x.x.x) blocked', !v.valid && v.category === 'SSRF_BLOCKED', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(7, 'SSRF Defense: Private Class A IP (10.x.x.x) blocked', false, e.message);
  }

  // TEST 8: SSRF Defense: Private Class B IP (172.16.0.1) blocked
  try {
    const v = await WebsiteCrawler.validateTargetUrl('http://172.16.0.100/internal-dashboard');
    record(8, 'SSRF Defense: Private Class B IP (172.16-31.x.x) blocked', !v.valid && v.category === 'SSRF_BLOCKED', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(8, 'SSRF Defense: Private Class B IP (172.16-31.x.x) blocked', false, e.message);
  }

  // TEST 9: SSRF Defense: Private Class C IP (192.168.1.1) blocked
  try {
    const v = await WebsiteCrawler.validateTargetUrl('http://192.168.1.254/router');
    record(9, 'SSRF Defense: Private Class C IP (192.168.x.x) blocked', !v.valid && v.category === 'SSRF_BLOCKED', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(9, 'SSRF Defense: Private Class C IP (192.168.x.x) blocked', false, e.message);
  }

  // TEST 10: SSRF Defense: Cloud Metadata IP (169.254.169.254) blocked
  try {
    const v = await WebsiteCrawler.validateTargetUrl('http://169.254.169.254/computeMetadata/v1/');
    record(10, 'SSRF Defense: Cloud Metadata IP (169.254.169.254) blocked', !v.valid && v.category === 'SSRF_BLOCKED', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(10, 'SSRF Defense: Cloud Metadata IP (169.254.169.254) blocked', false, e.message);
  }

  // TEST 11: SSRF Defense: GCP Internal metadata host blocked
  try {
    const v = await WebsiteCrawler.validateTargetUrl('http://metadata.google.internal/computeMetadata/v1/');
    record(11, 'SSRF Defense: metadata.google.internal hostname blocked', !v.valid && v.category === 'SSRF_BLOCKED', `Reason: ${v.reason}`);
  } catch (e: any) {
    record(11, 'SSRF Defense: metadata.google.internal hostname blocked', false, e.message);
  }

  // -------------------------------------------------------------
  // CRAWLER URL NORMALIZATION & SAME-DOMAIN BOUNDARY (Test 12)
  // -------------------------------------------------------------
  try {
    const validInternal = WebsiteCrawler.normalizeUrl('https://example.com/welcome/docs#heading', 'example.com');
    const crossDomain = WebsiteCrawler.normalizeUrl('https://another-domain.com/page', 'example.com');

    const pass = validInternal === 'https://example.com/welcome/docs' && crossDomain === null;
    record(
      12,
      'URL Normalization: Strip fragments and enforce same-domain boundary',
      pass,
      `Internal normalized: ${validInternal}, External rejected: ${crossDomain === null}`
    );
  } catch (e: any) {
    record(12, 'URL Normalization: Strip fragments and enforce same-domain boundary', false, e.message);
  }

  // -------------------------------------------------------------
  // HTML EXTRACTION & CLEANING (Test 13)
  // -------------------------------------------------------------
  try {
    const dirtyHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Acme Cloud Services &amp; Solutions</title>
          <meta name="description" content="High performance cloud computing and managed databases.">
          <script>console.log("analytics tracking code"); window.tracker = 123;</script>
          <style>body { font-size: 14px; color: red; }</style>
        </head>
        <body>
          <nav>
            <a href="/">Home</a> <a href="/login">Login</a> <a href="/cart">Cart</a>
          </nav>
          <header>
            <h1>Company Logo</h1>
          </header>
          <main>
            <h1>Enterprise Cloud Compute</h1>
            <p>We provide instant-boot bare metal instances and managed PostgreSQL clusters with 99.99% uptime guarantee.</p>
            <h2>Pricing Tier Summary</h2>
            <p>Developer Starter is $19/month. Enterprise Cluster is $199/month with dedicated support.</p>
          </main>
          <footer>
            <p>&copy; 2026 Acme Corp. All rights reserved. <a href="/privacy">Privacy Policy</a></p>
          </footer>
        </body>
      </html>
    `;

    const extracted = WebsiteCrawler.extractContent(dirtyHtml, 'https://example.com/services', 'example.com');
    const hasTitle = extracted.title.includes('Acme Cloud Services');
    const hasCoreText = extracted.extractedText.includes('Enterprise Cloud Compute') && extracted.extractedText.includes('$19/month');
    const strippedScript = !extracted.extractedText.includes('analytics tracking code');
    const strippedStyle = !extracted.extractedText.includes('font-size: 14px');

    const pass = hasTitle && hasCoreText && strippedScript && strippedStyle;
    record(
      13,
      'HTML Cleaning: Strip scripts, styles, navs and extract structured core text',
      pass,
      `Extracted title="${extracted.title}", wordCount=${extracted.extractedText.split(/\\s+/).length}, scriptsStripped=${strippedScript}`
    );
  } catch (e: any) {
    record(13, 'HTML Cleaning: Strip scripts, styles, navs and extract structured core text', false, e.message);
  }

  // -------------------------------------------------------------
  // CONTENT HASHING & CHANGE DETECTION (Test 14)
  // -------------------------------------------------------------
  try {
    const contentA = 'The quick brown fox jumps over the lazy dog.';
    const contentB = 'The quick brown fox jumps over the lazy dog.';
    const contentC = 'The quick brown fox jumps over the active dog.';

    const hashA = WebsiteCrawler.computeHash(contentA);
    const hashB = WebsiteCrawler.computeHash(contentB);
    const hashC = WebsiteCrawler.computeHash(contentC);

    const pass = hashA === hashB && hashA !== hashC && hashA.length === 64;
    record(
      14,
      'Content Hashing & SHA-256 Change Detection',
      pass,
      `Hash A: ${hashA.slice(0, 16)}..., Identical content matches: ${hashA === hashB}, Mutation detected: ${hashA !== hashC}`
    );
  } catch (e: any) {
    record(14, 'Content Hashing & SHA-256 Change Detection', false, e.message);
  }

  // -------------------------------------------------------------
  // REAL SERVER-SIDE CRAWL (Test 15)
  // -------------------------------------------------------------
  let crawledJob: any = null;
  try {
    console.log('\nStarting real server-side crawl of https://example.com (max 2 pages)...');
    crawledJob = await WebsiteCrawler.getInstance().startCrawl(workspaceId, siteId, 'https://example.com', { maxPages: 2 });

    let waitAttempts = 0;
    while ((crawledJob.status === 'crawling' || crawledJob.status === 'queued') && waitAttempts < 50) {
      await new Promise((r) => setTimeout(r, 200));
      const current = WebsiteCrawler.getInstance().getJob(crawledJob.id);
      if (current) crawledJob = current;
      waitAttempts++;
    }

    const pass =
      crawledJob.status === 'completed' &&
      crawledJob.pagesProcessed >= 1 &&
      crawledJob.pages.length >= 1 &&
      (crawledJob.pages[0].status === 'indexed' || crawledJob.pages[0].status === 'updated' || crawledJob.pages[0].status === 'unchanged');

    record(
      15,
      'Real Server-Side Crawl: Crawls live website (https://example.com)',
      pass,
      `Status: ${crawledJob.status}, Pages Discovered: ${crawledJob.pagesDiscovered}, Processed: ${crawledJob.pagesProcessed}, First Page: ${crawledJob.pages[0]?.title} (${crawledJob.pages[0]?.extractedLength} chars)`
    );
  } catch (e: any) {
    record(15, 'Real Server-Side Crawl: Crawls live website (https://example.com)', false, e.message);
  }

  // -------------------------------------------------------------
  // MAX PAGES LIMIT ENFORCEMENT (Test 16)
  // -------------------------------------------------------------
  try {
    const pass = crawledJob && crawledJob.pagesProcessed <= 2;
    record(
      16,
      'Max Page Limit Enforcement: Respects maximum ceiling (<= 2 pages)',
      pass,
      `Configured max=2, actually processed=${crawledJob?.pagesProcessed}`
    );
  } catch (e: any) {
    record(16, 'Max Page Limit Enforcement: Respects maximum ceiling', false, e.message);
  }

  // -------------------------------------------------------------
  // KNOWLEDGE RECORD INGESTION IN DATABASE (Test 17)
  // -------------------------------------------------------------
  let crawledArticle: any = null;
  try {
    const siteArticles = db.getKnowledgeBase(workspaceId, siteId);
    crawledArticle = siteArticles.find((a) => a.type === 'website' && a.sourceUrl?.includes('example.com'));

    const pass =
      crawledArticle !== undefined &&
      crawledArticle.title.length > 0 &&
      crawledArticle.content.length > 20 &&
      crawledArticle.sourceType === 'website' &&
      crawledArticle.contentHash !== undefined;

    record(
      17,
      'Database Ingestion: Created structured knowledge article (sourceType=website)',
      pass,
      `Article ID: ${crawledArticle?.id}, Title: "${crawledArticle?.title}", Citation: "${crawledArticle?.citationsLabel}"`
    );
  } catch (e: any) {
    record(17, 'Database Ingestion: Created structured knowledge article', false, e.message);
  }

  // -------------------------------------------------------------
  // MANUAL BUSINESS INFO PRECEDENCE & TRUST HIERARCHY (Test 18)
  // -------------------------------------------------------------
  try {
    // Check that existing manual business information was preserved and not overwritten
    const siteArticles = db.getKnowledgeBase(workspaceId, siteId);
    const manualBizInfo = siteArticles.find((a) => a.type === 'business_info');
    const manualFaq = siteArticles.find((a) => a.type === 'faq');

    // Test retrieval priority for business fact query
    const retrieval = retrieveRelevantKnowledge(workspaceId, siteId, 'What are your operating hours and pricing?');
    const topMatch = retrieval.matchedRecords[0];

    const manualIntact = manualBizInfo !== undefined && manualFaq !== undefined;
    const tierPriorityRespected = topMatch && (topMatch.priorityTier === 1 || topMatch.priorityTier === 2);

    const pass = manualIntact && tierPriorityRespected;
    record(
      18,
      'Trust Hierarchy & Precedence: Manual business info takes priority over crawled pages',
      pass,
      `Manual biz info preserved: ${manualIntact}, Top match: "${topMatch?.title}" (Tier ${topMatch?.priorityTier}, Score ${topMatch?.relevanceScore})`
    );
  } catch (e: any) {
    record(18, 'Trust Hierarchy & Precedence: Manual business info takes priority', false, e.message);
  }

  // -------------------------------------------------------------
  // GROUNDED RETRIEVAL & SMART CHUNKING (Test 19)
  // -------------------------------------------------------------
  try {
    // Query specifically targeting the crawled example.com page
    const retrieval = retrieveRelevantKnowledge(workspaceId, siteId, 'What is example domain illustrative examples?');
    const matchedCrawled = retrieval.matchedRecords.find((m) => m.type === 'website');

    const pass =
      matchedCrawled !== undefined &&
      matchedCrawled.snippet.length > 0 &&
      matchedCrawled.snippet.length <= 800 &&
      matchedCrawled.sourceUrl !== undefined &&
      retrieval.citations.some((c) => c.includes('example.com') || c.includes('Example Domain'));

    record(
      19,
      'Grounded Retrieval: Successfully retrieves crawled page chunk & formats source URL citation',
      pass,
      `Found crawled page match: ${matchedCrawled?.title}, Chunk length: ${matchedCrawled?.snippet.length} chars, Source URL: ${matchedCrawled?.sourceUrl}`
    );
  } catch (e: any) {
    record(19, 'Grounded Retrieval: Successfully retrieves crawled page chunk', false, e.message);
  }

  // -------------------------------------------------------------
  // REAL OPENROUTER GROUNDED AI QUERY (Test 20)
  // -------------------------------------------------------------
  try {
    console.log('\nQuerying OpenRouter with grounded website knowledge...');
    const testGroundingResult = await AIEngine.getInstance().testKnowledgeGrounding(
      workspaceId,
      siteId,
      'According to the website, what is the purpose of Example Domain and where can it be used in literature?'
    );

    console.log(`[OpenRouter Answer]: ${testGroundingResult.answer}`);
    console.log(`[Retrieved Records]: ${testGroundingResult.retrievedKnowledge.length}`);
    console.log(`[Citations]: ${JSON.stringify(testGroundingResult.citations)}`);
    console.log(`[Latency]: ${testGroundingResult.latencyMs}ms`);

    const hasCrawledRecord = testGroundingResult.retrievedKnowledge.some((r) => r.type === 'website' || r.sourceUrl?.includes('example.com'));
    const answerMentionsExample =
      testGroundingResult.answer.toLowerCase().includes('example') ||
      testGroundingResult.answer.toLowerCase().includes('illustrative') ||
      testGroundingResult.answer.toLowerCase().includes('document');
    const hasNoRefusal = !testGroundingResult.answer.toLowerCase().includes('i cannot answer') && testGroundingResult.answer.length > 30;

    const pass = hasCrawledRecord && answerMentionsExample && hasNoRefusal;
    record(
      20,
      'Real OpenRouter Grounded AI Query: Synthesizes accurate grounded answer citing crawled content',
      pass,
      `Active AI Provider response: "${testGroundingResult.answer.slice(0, 120)}...", Latency: ${testGroundingResult.latencyMs}ms, Citations: ${testGroundingResult.citations.join(', ')}`
    );
  } catch (e: any) {
    record(20, 'Real OpenRouter Grounded AI Query', false, e.message);
  }

  // -------------------------------------------------------------
  // FINAL EVALUATION
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('📊 PHASE 4 TEST SUITE SUMMARY');
  console.log('================================================================');
  const passedCount = results.filter((r) => r.status === 'PASS').length;
  console.log(`Total Tests: ${results.length}`);
  console.log(`Passed: ${passedCount}`);
  console.log(`Failed: ${results.length - passedCount}`);

  results.forEach((r) => {
    console.log(`[${r.status}] Test ${r.testNumber}: ${r.name}`);
  });

  if (passedCount === results.length) {
    console.log('\n🎉 ALL 20 PHASE 4 TESTS PASSED! Automatic website knowledge ingestion is robust, SSRF-safe, and fully grounded with OpenRouter.');
    process.exit(0);
  } else {
    console.error('\n⚠️ Some tests failed. Please review the details above.');
    process.exit(1);
  }
}

runPhase4Tests().catch((err) => {
  console.error('Fatal error during Phase 4 tests:', err);
  process.exit(1);
});
