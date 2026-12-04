import { db } from '../server/db';
import { smartResponseRouter, normalizeQuery } from '../server/smartResponseRouter';

const queries = [
  'Pricing',
  'What is your pricing?',
  'Terms of Service',
  'Where can I read your terms?',
  'Privacy Policy',
  'Where can I read your privacy policy?',
  'What services do you provide?',
  'What are your business hours?'
];

async function test() {
  for (const q of queries) {
    const norm = normalizeQuery(q);
    const r = await smartResponseRouter.route({
      workspaceId: 'ws_default_01',
      siteId: 'site_main_01',
      text: q
    });
    console.log('----------------------------------------');
    console.log('Query:', q);
    console.log('Normalized:', norm.normalized);
    console.log('Matched:', r.matched, '| Mode:', r.responseMode, '| Conf:', r.confidence, '| AI Req:', r.aiRequired);
    console.log('Source URL:', r.sourceUrl || 'N/A');
    console.log('Answer:', (r.answer || '').substring(0, 140).replace(/\n/g, ' '));
  }
  process.exit(0);
}
test();
