const fs = require('fs');
const path = require('path');

const imagesDir = path.join(__dirname, '..', 'public', 'documentation', 'images');

// Article ID -> Image file mapping
const articleImageMap = {
  // 1. Getting Started
  'introduction': 'dashboard-overview.png',
  'what-is-omnichat': 'architecture-flow.svg',
  'creating-an-account': 'homepage-overview.png',
  'login-dashboard': 'dashboard-overview.png',
  'workspace-setup': 'settings-panel.png',
  'first-website-setup': 'websites-management.png',
  'installing-the-chat-widget': 'widget-studio.png',
  'first-customer-conversation': 'inbox-conversations.png',

  // 2. Core Features
  'dashboard-overview': 'dashboard-overview.png',
  'conversations-inbox': 'inbox-conversations.png',
  'visitors': 'visitors-monitoring.png',
  'leads-crm': 'leads-crm.png',
  'knowledge-base': 'knowledge-articles.png',
  'ai-agent': 'ai-agent-settings.png',
  'chat-widget': 'widget-studio.png',
  'automations': 'automations-rules.png',
  'analytics': 'analytics-overview.png',
  'websites': 'websites-management.png',
  'email-transcripts': 'settings-panel.png',
  'team-agents': 'team-agents.png',
  'settings': 'settings-panel.png',

  // 3. Knowledge Base
  'knowledge-base-overview': 'knowledge-base-overview.png',
  'articles': 'knowledge-articles.png',
  'faqs': 'knowledge-faqs.png',
  'website-sources': 'knowledge-website-sources.png',
  'documents': 'knowledge-documents.png',
  'business-information': 'knowledge-business-info.png',
  'categories': 'knowledge-base-overview.png',
  'knowledge-gaps': 'knowledge-articles.png',
  'grounding-inspector': 'knowledge-faqs.png',

  // 4. AI Agent
  'how-ai-agent-works': 'ai-architecture-flow.svg',
  'knowledge-grounding': 'grounding-flow.svg',
  'ai-responses': 'ai-agent-settings.png',
  'ai-vs-human-agent': 'handoff-workflow.svg',
  'ai-typing-indicator': 'widget-studio.png',
  'smart-response-routing': 'routing-flow.svg',
  'ai-usage-safety': 'ai-agent-settings.png',

  // 5. Chat Widget
  'widget-setup': 'widget-studio.png',
  'widget-appearance': 'widget-studio.png',
  'brand-colors': 'widget-studio.png',
  'pre-chat-form': 'widget-studio.png',
  'proactive-help-nudge': 'widget-studio.png',
  'opening-minimizing-closing': 'widget-studio.png',
  'human-agent-typing': 'inbox-conversations.png',
  'mobile-behaviour': 'widget-studio.png',
  'installing-widget-on-a-website': 'widget-studio.png',

  // 6. Automations
  'automation-overview': 'automations-rules.png',
  'triggers': 'automations-rules.png',
  'conditions': 'automations-rules.png',
  'actions': 'automations-rules.png',
  'creating-an-automation': 'automation-workflow.svg',
  'automation-templates': 'automations-rules.png',

  // 7. Analytics
  'analytics-overview': 'analytics-overview.png',
  'dashboard-metrics': 'analytics-overview.png',
  'conversations-analytics': 'analytics-conversations.png',
  'visitor-analytics': 'visitors-monitoring.png',
  'lead-analytics': 'leads-crm.png',
  'conversion-funnel': 'funnel-visualization.svg',
  'agent-analytics': 'analytics-conversations.png',
  'ai-analytics': 'analytics-overview.png',
  'knowledge-analytics': 'knowledge-articles.png',
  'exporting-reports': 'analytics-overview.png',

  // 8. Account & Security
  'profile': 'settings-panel.png',
  'workspace': 'settings-panel.png',
  'team-members': 'team-agents.png',
  'roles-permissions': 'roles-matrix.svg',
  'authentication': 'settings-panel.png',
  'privacy': 'settings-panel.png',
  'security': 'settings-panel.png',

  // 9. Troubleshooting
  'widget-not-appearing': 'widget-studio.png',
  'widget-not-opening': 'widget-studio.png',
  'ai-not-responding': 'ai-agent-settings.png',
  'knowledge-base-not-answering': 'knowledge-base-overview.png',
  'agent-typing-not-showing': 'inbox-conversations.png',
  'login-problems': 'homepage-overview.png',
  'common-errors': 'error-diagnostics.svg'
};

// Check against actual articles in script.js
let articles = [];
function addArticle(d) { articles.push(d); }
const content = fs.readFileSync(path.join(__dirname, '..', 'public', 'documentation', 'script.js'), 'utf8');
const start = content.indexOf('addArticle({');
const end = content.indexOf('const elements =');
eval(content.substring(start, end));

console.log(`Checking ${articles.length} articles...`);
let missing = 0;

articles.forEach(a => {
  const filename = articleImageMap[a.id];
  if (!filename) {
    console.error(`MISSING MAP for article: ${a.id} (${a.title})`);
    missing++;
  } else {
    const fullPath = path.join(imagesDir, filename);
    if (!fs.existsSync(fullPath)) {
      console.error(`FILE DOES NOT EXIST: ${filename} for article: ${a.id}`);
      missing++;
    }
  }
});

if (missing === 0) {
  console.log(`All ${articles.length} articles have verified, existing images!`);
} else {
  console.error(`Found ${missing} issues.`);
}
