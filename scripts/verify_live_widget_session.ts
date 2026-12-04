import fetch from 'node-fetch';
import { db } from '../server/db';

async function runLiveVerification() {
  console.log('--- STARTING LIVE BACKEND VERIFICATION ---');
  const baseUrl = 'http://localhost:3000';

  // 1. Verify test page loads
  const pageRes = await fetch(`${baseUrl}/lead-capture-test.html`);
  console.log('1. GET /lead-capture-test.html status:', pageRes.status);
  const pageText = await pageRes.text();
  const titleOk = pageText.includes('OmniChat Conversational Lead Capture Test');
  const instructionOk = pageText.includes('Use the chat widget to test name, email, requirement, refusal and human handoff.');
  console.log('   Title present:', titleOk, '| Instructions present:', instructionOk);

  // 2. Verify widget.js loads
  const widgetRes = await fetch(`${baseUrl}/widget.js`);
  console.log('2. GET /widget.js status:', widgetRes.status, 'size:', widgetRes.headers.get('content-length') || widgetRes.size);

  // 3. Verify widget config
  const configRes = await fetch(`${baseUrl}/api/widget/config/site_main_01`);
  console.log('3. GET /api/widget/config/site_main_01 status:', configRes.status);
  const config = await configRes.json();
  console.log('   Site Name:', config.name, '| Workspace:', config.workspaceName);

  // 4. Create widget session
  const testVisitorId = `vis_live_test_${Date.now()}`;
  const sessionRes = await fetch(`${baseUrl}/api/widget/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      siteId: 'site_main_01',
      visitorId: testVisitorId,
      name: 'Visitor',
      currentPage: '/lead-capture-test.html',
      pageTitle: 'OmniChat Conversational Lead Capture Test',
      browser: 'Chrome 128',
      device: 'desktop',
    }),
  });
  console.log('4. POST /api/widget/session status:', sessionRes.status);
  const sessionData = await sessionRes.json();
  const visitorId = sessionData.visitor.id;
  const conversationId = sessionData.conversation.id;
  console.log('   Created Visitor ID:', visitorId, '| Conversation ID:', conversationId);

  // Helper to send message and fetch latest bot reply via HTTP API
  async function sendMessage(text: string) {
    console.log(`\n>> Visitor sends: "${text}"`);
    const sendRes = await fetch(`${baseUrl}/api/widget/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        siteId: 'site_main_01',
        visitorId,
        conversationId,
        text,
        senderName: 'Visitor',
      }),
    });
    console.log('   Message send status:', sendRes.status);

    // Wait 3.5 seconds for AI Engine to process asynchronously without tripping burst protection
    await new Promise((r) => setTimeout(r, 3500));

    // Fetch conversation messages from widget API
    const msgRes = await fetch(`${baseUrl}/api/widget/conversation/${conversationId}/messages?visitorId=${visitorId}`);
    const msgsData = await msgRes.json();
    const msgs = msgsData.messages || [];
    const botMsgs = msgs.filter((m: any) => m.senderType === 'bot');
    const latestBot = botMsgs[botMsgs.length - 1];
    console.log(`<< AI Reply: "${latestBot ? latestBot.text : '(No bot response)'}"`);
    return latestBot;
  }

  // 5. Test Step 1: Initial inquiry -> triggers question 1 (name)
  await sendMessage('Hi, what are your hosting plans?');

  // 6. Test Step 2: Visitor gives name -> triggers question 2 (email)
  await sendMessage('My name is Sample User');

  // 7. Test Step 3: Visitor gives email -> triggers question 3 (phone/requirement)
  await sendMessage('sample-user-58@example.com');

  // 8. Test Step 4: Visitor refuses phone, gives requirement
  await sendMessage('I prefer not to say my phone number, but we need 20 user seats for our team');

  // 9. Verify Lead was created and updated in CRM via REST API
  console.log('\n--- VERIFYING CRM LEAD RECORD VIA REST API ---');
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alex-5@example.com', password: 'demo1234' }),
  });
  const loginData = await loginRes.json();
  const token = loginData.token || loginData.session?.token;

  const leadsRes = await fetch(`${baseUrl}/api/crm/leads?includeTestData=true`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const leadsData = await leadsRes.json();
  const liveLead = (leadsData.leads || []).find((l: any) => l.visitorId === visitorId);

  if (liveLead) {
    console.log('✅ Lead found in CRM:');
    console.log('   ID:', liveLead.id);
    console.log('   Name:', liveLead.name);
    console.log('   Email:', liveLead.email);
    console.log('   Requirement:', liveLead.requirement);
    console.log('   AI Qualified:', liveLead.aiQualified);
    console.log('   Captured Fields:', liveLead.aiCapturedFields);
    console.log('   Refused Fields:', liveLead.refusedFields);
  } else {
    console.error('❌ Lead NOT found in CRM!');
  }

  // 10. Test Step 5: Human handoff
  await sendMessage('I want to talk to a human support agent');
  const convRes = await fetch(`${baseUrl}/api/widget/conversation/${conversationId}/messages?visitorId=${visitorId}`);
  const finalMsgsData = await convRes.json();
  const finalBotMsgs = (finalMsgsData.messages || []).filter((m: any) => m.senderType === 'bot');
  const handoffMsg = finalBotMsgs[finalBotMsgs.length - 1];
  console.log('\n--- VERIFYING HUMAN HANDOFF ---');
  console.log('   Latest Bot Message:', handoffMsg?.text);

  console.log('\n--- LIVE BACKEND VERIFICATION COMPLETE ---');
}

runLiveVerification().catch(console.error);
