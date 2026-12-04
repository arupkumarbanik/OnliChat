const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, '..', 'public', 'documentation', 'images');

// 1. AI Architecture Flow
const aiArchitecture = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 520" width="100%" height="100%" style="background: linear-gradient(135deg, #090d16 0%, #1e112a 50%, #0d1527 100%); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="glow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000000" flood-opacity="0.5"/>
    </filter>
  </defs>
  <text x="480" y="45" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="700">AI Response Generation Architecture</text>
  <text x="480" y="72" text-anchor="middle" fill="#a78bfa" font-size="13">RAG Pipeline with Guardrails &amp; Fallback Mechanisms</text>

  <g transform="translate(40, 110)" filter="url(#glow)">
    <rect width="180" height="280" rx="14" fill="#182234" stroke="#334155" stroke-width="1.5"/>
    <text x="20" y="35" fill="#38bdf8" font-size="12" font-weight="700">STAGE 1</text>
    <text x="20" y="60" fill="#f8fafc" font-size="16" font-weight="600">Query Ingestion</text>
    <rect x="15" y="80" width="150" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="105" fill="#94a3b8" font-size="12">Sanitize input</text>
    <rect x="15" y="130" width="150" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="155" fill="#94a3b8" font-size="12">Detect language</text>
    <rect x="15" y="180" width="150" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="205" fill="#94a3b8" font-size="12">Sentiment check</text>
  </g>

  <path d="M 230 250 L 265 250" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="4,4"/>

  <g transform="translate(270, 110)" filter="url(#glow)">
    <rect width="180" height="280" rx="14" fill="#1e1b4b" stroke="#6366f1" stroke-width="1.5"/>
    <text x="20" y="35" fill="#a5b4fc" font-size="12" font-weight="700">STAGE 2</text>
    <text x="20" y="60" fill="#f8fafc" font-size="16" font-weight="600">Vector Search</text>
    <rect x="15" y="80" width="150" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="105" fill="#c7d2fe" font-size="12">Embed question</text>
    <rect x="15" y="130" width="150" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="155" fill="#c7d2fe" font-size="12">Cosine matching</text>
    <rect x="15" y="180" width="150" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="205" fill="#c7d2fe" font-size="12">Top-k retrieval</text>
  </g>

  <path d="M 460 250 L 495 250" stroke="#818cf8" stroke-width="2.5" stroke-dasharray="4,4"/>

  <g transform="translate(500, 110)" filter="url(#glow)">
    <rect width="180" height="280" rx="14" fill="#2e1065" stroke="#a855f7" stroke-width="1.5"/>
    <text x="20" y="35" fill="#e9d5ff" font-size="12" font-weight="700">STAGE 3</text>
    <text x="20" y="60" fill="#f8fafc" font-size="16" font-weight="600">Prompt Augment</text>
    <rect x="15" y="80" width="150" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="105" fill="#d8b4fe" font-size="12">System prompt</text>
    <rect x="15" y="130" width="150" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="155" fill="#d8b4fe" font-size="12">Inject context docs</text>
    <rect x="15" y="180" width="150" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="205" fill="#d8b4fe" font-size="12">Grounding rules</text>
  </g>

  <path d="M 690 250 L 725 250" stroke="#c084fc" stroke-width="2.5" stroke-dasharray="4,4"/>

  <g transform="translate(730, 110)" filter="url(#glow)">
    <rect width="190" height="280" rx="14" fill="#064e3b" stroke="#10b981" stroke-width="1.5"/>
    <text x="20" y="35" fill="#6ee7b7" font-size="12" font-weight="700">STAGE 4</text>
    <text x="20" y="60" fill="#f8fafc" font-size="16" font-weight="600">Guardrails &amp; Send</text>
    <rect x="15" y="80" width="160" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="105" fill="#a7f3d0" font-size="12">Evaluate confidence</text>
    <rect x="15" y="130" width="160" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="155" fill="#a7f3d0" font-size="12">Simulate typing</text>
    <rect x="15" y="180" width="160" height="40" rx="8" fill="#0f172a"/>
    <text x="25" y="205" fill="#a7f3d0" font-size="12">Dispatch via WS</text>
  </g>

  <rect x="180" y="440" width="600" height="40" rx="20" fill="#0f172a" stroke="#334155"/>
  <text x="480" y="465" text-anchor="middle" fill="#94a3b8" font-size="13">Zero hallucination: If grounding score &lt; 0.65, auto-escalates to human agent</text>
</svg>`;

// 2. Knowledge Grounding Flow
const groundingFlow = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 480" width="100%" height="100%" style="background: linear-gradient(135deg, #04101e 0%, #0d1e36 50%, #020914 100%); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <text x="460" y="45" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="700">Knowledge Grounding &amp; Confidence Pipeline</text>
  <text x="460" y="70" text-anchor="middle" fill="#38bdf8" font-size="13">Transforming raw knowledge sources into verified answers</text>

  <g transform="translate(60, 110)">
    <rect width="220" height="260" rx="12" fill="#13233a" stroke="#1e3a5f" stroke-width="1.5"/>
    <text x="20" y="35" fill="#38bdf8" font-size="14" font-weight="700">Raw Sources</text>
    <rect x="15" y="55" width="190" height="36" rx="6" fill="#091424"/>
    <text x="25" y="78" fill="#cbd5e1" font-size="12">FAQs &amp; Q&amp;A Pairs</text>
    <rect x="15" y="100" width="190" height="36" rx="6" fill="#091424"/>
    <text x="25" y="123" fill="#cbd5e1" font-size="12">Help Center Articles</text>
    <rect x="15" y="145" width="190" height="36" rx="6" fill="#091424"/>
    <text x="25" y="168" fill="#cbd5e1" font-size="12">PDF &amp; Text Documents</text>
    <rect x="15" y="190" width="190" height="36" rx="6" fill="#091424"/>
    <text x="25" y="213" fill="#cbd5e1" font-size="12">Crawled Website Pages</text>
  </g>

  <path d="M 290 240 L 350 240" stroke="#0ea5e9" stroke-width="3" stroke-dasharray="6,4"/>

  <g transform="translate(360, 110)">
    <rect width="220" height="260" rx="12" fill="#13233a" stroke="#1e3a5f" stroke-width="1.5"/>
    <text x="20" y="35" fill="#38bdf8" font-size="14" font-weight="700">Chunking &amp; Index</text>
    <rect x="15" y="55" width="190" height="48" rx="6" fill="#091424"/>
    <text x="25" y="78" fill="#cbd5e1" font-size="12">Semantic chunking</text>
    <text x="25" y="93" fill="#64748b" font-size="10">250-500 tokens per chunk</text>
    <rect x="15" y="115" width="190" height="48" rx="6" fill="#091424"/>
    <text x="25" y="138" fill="#cbd5e1" font-size="12">High-dim vector embeddings</text>
    <text x="25" y="153" fill="#64748b" font-size="10">Cosine similarity cache</text>
    <rect x="15" y="175" width="190" height="48" rx="6" fill="#091424"/>
    <text x="25" y="198" fill="#cbd5e1" font-size="12">Freshness validation</text>
    <text x="25" y="213" fill="#64748b" font-size="10">Auto-reindex on edit</text>
  </g>

  <path d="M 590 240 L 650 240" stroke="#10b981" stroke-width="3" stroke-dasharray="6,4"/>

  <g transform="translate(660, 110)">
    <rect width="200" height="260" rx="12" fill="#063c2c" stroke="#059669" stroke-width="1.5"/>
    <text x="20" y="35" fill="#34d399" font-size="14" font-weight="700">Grounded Output</text>
    <rect x="15" y="55" width="170" height="48" rx="6" fill="#022c22"/>
    <text x="25" y="78" fill="#e2e8f0" font-size="12">Direct Quotation</text>
    <text x="25" y="93" fill="#6ee7b7" font-size="10">Zero speculative drift</text>
    <rect x="15" y="115" width="170" height="48" rx="6" fill="#022c22"/>
    <text x="25" y="138" fill="#e2e8f0" font-size="12">Confidence Score</text>
    <text x="25" y="153" fill="#6ee7b7" font-size="10">0.00 to 1.00 rating</text>
    <rect x="15" y="175" width="170" height="48" rx="6" fill="#022c22"/>
    <text x="25" y="198" fill="#e2e8f0" font-size="12">Source Citation</text>
    <text x="25" y="213" fill="#6ee7b7" font-size="10">Link to source article</text>
  </g>

  <text x="460" y="420" text-anchor="middle" fill="#94a3b8" font-size="13">Grounded answers protect company brand trust and guarantee factual accuracy</text>
</svg>`;

// 3. Handoff Workflow Diagram
const handoffWorkflow = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 940 480" width="100%" height="100%" style="background: linear-gradient(135deg, #180928 0%, #2e104d 50%, #0d0f22 100%); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <text x="470" y="45" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="700">Seamless AI-to-Human Escalation Workflow</text>
  <text x="470" y="70" text-anchor="middle" fill="#c084fc" font-size="13">Preserving conversation context without customer repetition</text>

  <g transform="translate(60, 110)">
    <rect width="230" height="250" rx="14" fill="#24113e" stroke="#6b21a8" stroke-width="1.5"/>
    <text x="24" y="38" fill="#d8b4fe" font-size="15" font-weight="700">1. Trigger Events</text>
    <rect x="15" y="60" width="200" height="42" rx="8" fill="#130822"/>
    <text x="25" y="86" fill="#e9d5ff" font-size="12">• Customer asks for human</text>
    <rect x="15" y="112" width="200" height="42" rx="8" fill="#130822"/>
    <text x="25" y="138" fill="#e9d5ff" font-size="12">• Confidence drops &lt; 0.65</text>
    <rect x="15" y="164" width="200" height="42" rx="8" fill="#130822"/>
    <text x="25" y="190" fill="#e9d5ff" font-size="12">• Sensitive keywords (refund, VIP)</text>
  </g>

  <path d="M 300 235 L 360 235" stroke="#a855f7" stroke-width="3" stroke-dasharray="6,4"/>

  <g transform="translate(370, 110)">
    <rect width="230" height="250" rx="14" fill="#24113e" stroke="#6b21a8" stroke-width="1.5"/>
    <text x="24" y="38" fill="#d8b4fe" font-size="15" font-weight="700">2. Context Package</text>
    <rect x="15" y="60" width="200" height="42" rx="8" fill="#130822"/>
    <text x="25" y="86" fill="#e9d5ff" font-size="12">• Full chat history attached</text>
    <rect x="15" y="112" width="200" height="42" rx="8" fill="#130822"/>
    <text x="25" y="138" fill="#e9d5ff" font-size="12">• Lead metadata (email, name)</text>
    <rect x="15" y="164" width="200" height="42" rx="8" fill="#130822"/>
    <text x="25" y="190" fill="#e9d5ff" font-size="12">• Live page URL &amp; user intent</text>
  </g>

  <path d="M 610 235 L 670 235" stroke="#f97316" stroke-width="3" stroke-dasharray="6,4"/>

  <g transform="translate(680, 110)">
    <rect width="200" height="250" rx="14" fill="#381909" stroke="#ea580c" stroke-width="1.5"/>
    <text x="24" y="38" fill="#fed7aa" font-size="15" font-weight="700">3. Agent Takeover</text>
    <rect x="15" y="60" width="170" height="42" rx="8" fill="#1f0c03"/>
    <text x="25" y="86" fill="#ffedd5" font-size="12">• Sound &amp; visual alert</text>
    <rect x="15" y="112" width="170" height="42" rx="8" fill="#1f0c03"/>
    <text x="25" y="138" fill="#ffedd5" font-size="12">• Auto-assigned to agent</text>
    <rect x="15" y="164" width="170" height="42" rx="8" fill="#1f0c03"/>
    <text x="25" y="190" fill="#ffedd5" font-size="12">• Live typing &amp; whisper</text>
  </g>

  <text x="470" y="415" text-anchor="middle" fill="#94a3b8" font-size="13">Zero disruption: Widget notifies customer with "Connecting you to an agent..."</text>
</svg>`;

// 4. Smart Response Routing Flow
const routingFlow = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 460" width="100%" height="100%" style="background: linear-gradient(135deg, #0d172a 0%, #172554 50%, #080f1d 100%); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <text x="460" y="45" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="700">Multi-Tier Smart Response Routing</text>
  <text x="460" y="70" text-anchor="middle" fill="#60a5fa" font-size="13">Determines the optimal responder in &lt;10 milliseconds</text>

  <g transform="translate(60, 180)">
    <rect width="180" height="110" rx="12" fill="#1e293b" stroke="#3b82f6" stroke-width="2"/>
    <text x="20" y="40" fill="#93c5fd" font-size="13" font-weight="700">NEW MESSAGE</text>
    <text x="20" y="70" fill="#ffffff" font-size="14" font-weight="600">Visitor Query</text>
    <text x="20" y="90" fill="#94a3b8" font-size="11">Widget session active</text>
  </g>

  <path d="M 245 235 L 340 235" stroke="#3b82f6" stroke-width="3"/>

  <g transform="translate(345, 110)">
    <rect width="230" height="75" rx="10" fill="#1e293b" stroke="#f59e0b" stroke-width="1.5"/>
    <text x="18" y="30" fill="#fcd34d" font-size="12" font-weight="700">TIER 1: DETERMINISTIC RULES</text>
    <text x="18" y="52" fill="#ffffff" font-size="13">Instant Keywords / Canned</text>
  </g>

  <g transform="translate(345, 198)">
    <rect width="230" height="75" rx="10" fill="#1e293b" stroke="#10b981" stroke-width="1.5"/>
    <text x="18" y="30" fill="#6ee7b7" font-size="12" font-weight="700">TIER 2: AI AGENT</text>
    <text x="18" y="52" fill="#ffffff" font-size="13">Grounded Knowledge Search</text>
  </g>

  <g transform="translate(345, 286)">
    <rect width="230" height="75" rx="10" fill="#1e293b" stroke="#ec4899" stroke-width="1.5"/>
    <text x="18" y="30" fill="#f472b6" font-size="12" font-weight="700">TIER 3: HUMAN ESCALATION</text>
    <text x="18" y="52" fill="#ffffff" font-size="13">Real-time Team Inbox</text>
  </g>

  <path d="M 580 147 L 660 147" stroke="#f59e0b" stroke-width="2"/>
  <path d="M 580 235 L 660 235" stroke="#10b981" stroke-width="2"/>
  <path d="M 580 323 L 660 323" stroke="#ec4899" stroke-width="2"/>

  <g transform="translate(665, 120)">
    <rect width="190" height="55" rx="8" fill="#0f172a" stroke="#334155"/>
    <text x="15" y="32" fill="#e2e8f0" font-size="12">&lt; 0.2s Instant reply</text>
  </g>
  <g transform="translate(665, 208)">
    <rect width="190" height="55" rx="8" fill="#0f172a" stroke="#334155"/>
    <text x="15" y="32" fill="#e2e8f0" font-size="12">&lt; 1.5s Grounded reply</text>
  </g>
  <g transform="translate(665, 296)">
    <rect width="190" height="55" rx="8" fill="#0f172a" stroke="#334155"/>
    <text x="15" y="32" fill="#e2e8f0" font-size="12">Live agent notification</text>
  </g>
</svg>`;

// 5. Complete Automation Workflow
const automationWorkflow = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 460" width="100%" height="100%" style="background: linear-gradient(135deg, #111827 0%, #1e1e38 50%, #0a0e1a 100%); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <text x="460" y="45" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="700">Automation Rule Logic: Trigger → Condition → Action</text>
  <text x="460" y="70" text-anchor="middle" fill="#f59e0b" font-size="13">Visual Rule Engine with Compound Conditions</text>

  <g transform="translate(60, 115)">
    <rect width="230" height="260" rx="14" fill="#1f2937" stroke="#eab308" stroke-width="1.5"/>
    <rect width="230" height="42" rx="14" fill="#713f12"/>
    <text x="20" y="27" fill="#fef08a" font-size="13" font-weight="700">1. WHEN (TRIGGER)</text>
    <text x="20" y="70" fill="#e2e8f0" font-size="14" font-weight="600">Visitor Behavior</text>
    <rect x="15" y="85" width="200" height="40" rx="6" fill="#111827"/>
    <text x="25" y="110" fill="#9ca3af" font-size="12">• Visitor lands on /pricing</text>
    <rect x="15" y="135" width="200" height="40" rx="6" fill="#111827"/>
    <text x="25" y="160" fill="#9ca3af" font-size="12">• Time on page &gt; 30s</text>
    <rect x="15" y="185" width="200" height="40" rx="6" fill="#111827"/>
    <text x="25" y="210" fill="#9ca3af" font-size="12">• Message contains keyword</text>
  </g>

  <path d="M 300 245 L 350 245" stroke="#eab308" stroke-width="3" stroke-dasharray="6,4"/>

  <g transform="translate(360, 115)">
    <rect width="230" height="260" rx="14" fill="#1f2937" stroke="#3b82f6" stroke-width="1.5"/>
    <rect width="230" height="42" rx="14" fill="#1e3a8a"/>
    <text x="20" y="27" fill="#93c5fd" font-size="13" font-weight="700">2. IF (CONDITIONS)</text>
    <text x="20" y="70" fill="#e2e8f0" font-size="14" font-weight="600">Attribute Filters</text>
    <rect x="15" y="85" width="200" height="40" rx="6" fill="#111827"/>
    <text x="25" y="110" fill="#9ca3af" font-size="12">• Country == "United States"</text>
    <rect x="15" y="135" width="200" height="40" rx="6" fill="#111827"/>
    <text x="25" y="160" fill="#9ca3af" font-size="12">• Working hours == TRUE</text>
    <rect x="15" y="185" width="200" height="40" rx="6" fill="#111827"/>
    <text x="25" y="210" fill="#9ca3af" font-size="12">• Previous visits &gt; 2</text>
  </g>

  <path d="M 600 245 L 650 245" stroke="#10b981" stroke-width="3" stroke-dasharray="6,4"/>

  <g transform="translate(660, 115)">
    <rect width="200" height="260" rx="14" fill="#1f2937" stroke="#10b981" stroke-width="1.5"/>
    <rect width="200" height="42" rx="14" fill="#064e3b"/>
    <text x="20" y="27" fill="#a7f3d0" font-size="13" font-weight="700">3. THEN (ACTIONS)</text>
    <text x="20" y="70" fill="#e2e8f0" font-size="14" font-weight="600">Automated Result</text>
    <rect x="15" y="85" width="170" height="40" rx="6" fill="#111827"/>
    <text x="25" y="110" fill="#9ca3af" font-size="12">• Send welcome nudge</text>
    <rect x="15" y="135" width="170" height="40" rx="6" fill="#111827"/>
    <text x="25" y="160" fill="#9ca3af" font-size="12">• Assign to Sales Lead</text>
    <rect x="15" y="185" width="170" height="40" rx="6" fill="#111827"/>
    <text x="25" y="210" fill="#9ca3af" font-size="12">• Tag "High Intent"</text>
  </g>
</svg>`;

// 6. Conversion Funnel
const funnelVis = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 460" width="100%" height="100%" style="background: linear-gradient(135deg, #0c1524 0%, #1a2238 50%, #080d16 100%); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <text x="450" y="45" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="700">OmniChat Visitor-to-Customer Conversion Funnel</text>
  <text x="450" y="70" text-anchor="middle" fill="#38bdf8" font-size="13">Stage-by-stage progression through conversational engagement</text>

  <polygon points="120,120 780,120 720,180 180,180" fill="#1e3a8a" stroke="#3b82f6" stroke-width="1.5"/>
  <text x="450" y="155" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="700">1. Website Visitors (10,000 / mo - 100%)</text>

  <polygon points="185,185 715,185 655,245 245,245" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1.5"/>
  <text x="450" y="220" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="700">2. Widget Opened / Nudge Engaged (1,850 - 18.5%)</text>

  <polygon points="250,250 650,250 580,310 320,310" fill="#047857" stroke="#10b981" stroke-width="1.5"/>
  <text x="450" y="285" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="700">3. Conversation Started (AI/Human) (820 - 8.2%)</text>

  <polygon points="325,315 575,315 515,375 385,375" fill="#b45309" stroke="#f59e0b" stroke-width="1.5"/>
  <text x="450" y="350" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="700">4. Lead Form Captured (440 - 4.4%)</text>

  <polygon points="390,380 510,380 480,430 420,430" fill="#c2410c" stroke="#f97316" stroke-width="1.5"/>
  <text x="450" y="412" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="700">5. Converted (185 - 1.8%)</text>
</svg>`;

// 7. Roles & Permissions Matrix
const matrixRows = [
  ['Live Chat & Conversations Inbox', 'Full Access', 'Full Access', 'Assigned Only'],
  ['Visitors Real-Time Tracking', 'Full Access', 'Full Access', 'View Only'],
  ['Leads & CRM Database', 'Full Export/Edit', 'Full Export/Edit', 'View / Create'],
  ['Knowledge Base Content', 'Manage All', 'Manage All', 'Suggest FAQs'],
  ['AI Agent Prompts & Model Settings', 'Full Control', 'Full Control', 'No Access'],
  ['Widget Customization & Embed', 'Full Control', 'Full Control', 'No Access'],
  ['Automations & Triggers Builder', 'Full Control', 'Full Control', 'No Access'],
  ['Analytics & KPI Reports', 'Full Export', 'Full Export', 'Personal Stats'],
  ['Billing, Domain & API Keys', 'Full Control', 'View Only', 'No Access'],
  ['Team Member Invitations & Roles', 'Full Control', 'Invite Agents', 'No Access']
].map((row, i) => {
  const y = 145 + i * 32;
  const bg = i % 2 === 0 ? '#111827' : '#0f172a';
  const agentColor = row[3] === 'No Access' ? '#64748b' : '#86efac';
  const agentText = row[3] === 'No Access' ? '— No Access' : '✓ ' + row[3];
  return '<rect x="50" y="' + (y - 18) + '" width="840" height="30" fill="' + bg + '"/>' +
    '<text x="70" y="' + (y + 2) + '" fill="#e2e8f0" font-size="13">' + row[0] + '</text>' +
    '<text x="380" y="' + (y + 2) + '" fill="#fdba74" font-size="12" font-weight="500">✓ ' + row[1] + '</text>' +
    '<text x="540" y="' + (y + 2) + '" fill="#93c5fd" font-size="12" font-weight="500">✓ ' + row[2] + '</text>' +
    '<text x="700" y="' + (y + 2) + '" fill="' + agentColor + '" font-size="12" font-weight="500">' + agentText + '</text>';
}).join('');

const rolesMatrix = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 940 480" width="100%" height="100%" style="background: linear-gradient(135deg, #090d16 0%, #161e2e 50%, #0d131f 100%); font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, sans-serif;">' +
  '<text x="470" y="40" text-anchor="middle" fill="#ffffff" font-size="20" font-weight="700">Workspace Roles &amp; Permissions Matrix</text>' +
  '<text x="470" y="65" text-anchor="middle" fill="#94a3b8" font-size="13">Role-based access control (RBAC) across OmniChat modules</text>' +
  '<rect x="50" y="90" width="840" height="40" rx="8" fill="#1e293b"/>' +
  '<text x="70" y="115" fill="#94a3b8" font-size="13" font-weight="600">CAPABILITY / MODULE</text>' +
  '<text x="380" y="115" fill="#f97316" font-size="13" font-weight="700">OWNER</text>' +
  '<text x="540" y="115" fill="#3b82f6" font-size="13" font-weight="700">ADMIN</text>' +
  '<text x="700" y="115" fill="#10b981" font-size="13" font-weight="700">AGENT</text>' +
  matrixRows +
'</svg>';

// 8. Error Diagnostics
const diagRows = [
  ['Widget bubble not visible', 'Script tag placed inside non-loading block', 'Move script to right before closing </body> tag'],
  ['Widget covered by website banner', 'Site header has excessive z-index (e.g. 999999)', 'Add widget option zIndex: 2147483647 in config'],
  ['AI Agent outputs generic fallback', 'Grounding confidence < 0.65 threshold', 'Add matching Q&A pair in Knowledge Base > FAQs'],
  ['Real-time chat disconnects', 'Corporate VPN or proxy blocks WebSocket wss://', 'Verify WebSocket traffic permitted on port 443'],
  ['Missing visitor location flag', 'Ad-blocker or proxy hides client IP', 'Check raw user-agent or browser language fallback'],
  ['Invited agent sees 403 Forbidden', 'Role permissions set to View-only', 'Admin: upgrade agent role in Team & Agents panel'],
  ['Transcript emails failing', 'Custom SMTP credentials invalid or rate-limited', 'Re-authenticate SMTP or switch to default OmniChat Mail'],
  ['Domain shows Unverified badge', 'Missing meta tag or DNS TXT verification', 'Click "Verify DNS" in Websites panel after TTL cache']
].map((row, i) => {
  const y = 145 + i * 38;
  const bg = i % 2 === 0 ? '#1f0d0f' : '#17090b';
  return '<rect x="50" y="' + (y - 18) + '" width="840" height="34" fill="' + bg + '"/>' +
    '<text x="70" y="' + (y + 4) + '" fill="#fecaca" font-size="12" font-weight="600">' + row[0] + '</text>' +
    '<text x="280" y="' + (y + 4) + '" fill="#cbd5e1" font-size="12">' + row[1] + '</text>' +
    '<text x="560" y="' + (y + 4) + '" fill="#4ade80" font-size="12" font-weight="500">→ ' + row[2] + '</text>';
}).join('');

const errorDiagnostics = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 940 480" width="100%" height="100%" style="background: linear-gradient(135deg, #180d0d 0%, #251214 50%, #0d0809 100%); font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, sans-serif;">' +
  '<text x="470" y="40" text-anchor="middle" fill="#ffffff" font-size="20" font-weight="700">Troubleshooting &amp; Error Diagnostics Guide</text>' +
  '<text x="470" y="65" text-anchor="middle" fill="#f87171" font-size="13">Common status codes, symptoms, and immediate resolutions</text>' +
  '<rect x="50" y="90" width="840" height="40" rx="8" fill="#2d1519"/>' +
  '<text x="70" y="115" fill="#fca5a5" font-size="13" font-weight="600">SYMPTOM / CODE</text>' +
  '<text x="280" y="115" fill="#fca5a5" font-size="13" font-weight="600">PROBABLE CAUSE</text>' +
  '<text x="560" y="115" fill="#fca5a5" font-size="13" font-weight="600">ACTION / RESOLUTION</text>' +
  diagRows +
'</svg>';

fs.writeFileSync(path.join(targetDir, 'ai-architecture-flow.svg'), aiArchitecture);
fs.writeFileSync(path.join(targetDir, 'grounding-flow.svg'), groundingFlow);
fs.writeFileSync(path.join(targetDir, 'handoff-workflow.svg'), handoffWorkflow);
fs.writeFileSync(path.join(targetDir, 'routing-flow.svg'), routingFlow);
fs.writeFileSync(path.join(targetDir, 'automation-workflow.svg'), automationWorkflow);
fs.writeFileSync(path.join(targetDir, 'funnel-visualization.svg'), funnelVis);
fs.writeFileSync(path.join(targetDir, 'roles-matrix.svg'), rolesMatrix);
fs.writeFileSync(path.join(targetDir, 'error-diagnostics.svg'), errorDiagnostics);

console.log('Successfully generated all architectural diagram SVGs!');
