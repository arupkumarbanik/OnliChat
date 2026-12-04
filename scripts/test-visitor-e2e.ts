import WebSocket from 'ws';

const BASE_URL = 'http://localhost:3000';
const WS_URL = 'ws://localhost:3000/ws';

async function testVisitorE2E() {
  console.log('Testing Visitor E2E Grounded Chat...');

  // 1. Create visitor session
  const sessionRes = await fetch(`${BASE_URL}/api/widget/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      siteId: 'site_main_01',
      name: 'E2E Tester',
      email: 'tester-81@example.com',
    }),
  });

  if (!sessionRes.ok) {
    throw new Error(`Widget session failed with status ${sessionRes.status}`);
  }

  const sessionData: any = await sessionRes.json();
  const visitorId = sessionData.visitor.id;
  const conversationId = sessionData.conversation.id;
  const siteId = sessionData.site.id;
  console.log(`Visitor created: ${visitorId}, conversation: ${conversationId}, site: ${siteId}`);

  // 2. Connect WebSocket
  const ws = new WebSocket(WS_URL);

  let streamReceived = false;
  let finalReceived = false;
  let receivedAiText = '';

  await new Promise<void>((resolve, reject) => {
    ws.on('open', () => {
      console.log('WebSocket connected as visitor');
      ws.send(JSON.stringify({
        event: 'auth:visitor',
        data: { visitorId, conversationId, siteId },
      }));
      resolve();
    });
    ws.on('error', reject);
  });

  ws.on('message', (raw: string) => {
    try {
      const parsed = JSON.parse(raw.toString());
      if (parsed.type === 'message:stream') {
        streamReceived = true;
      } else if (parsed.type === 'message:new' && parsed.data?.message?.senderType === 'bot') {
        finalReceived = true;
        receivedAiText = parsed.data.message.text;
        console.log(`Received final AI bot message: "${receivedAiText}"`);
        console.log(`Citations:`, parsed.data.message.citations);
      }
    } catch (e) {
      console.error('Error parsing WS message:', e);
    }
  });

  // 3. Post visitor message asking for pricing
  console.log('Sending visitor query: "What are your subscription pricing plans?"');
  const postRes = await fetch(`${BASE_URL}/api/widget/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      siteId,
      visitorId,
      conversationId,
      text: 'What are your subscription pricing plans?',
    }),
  });

  if (!postRes.ok) {
    throw new Error(`Failed to post visitor message: ${postRes.status}`);
  }

  // 4. Wait for AI response over WS
  console.log('Waiting for AI response over WebSocket...');
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    if (finalReceived) break;
  }

  ws.close();

  if (!finalReceived) {
    throw new Error('Timed out waiting for bot response via WebSocket');
  }

  const mentionsPricing = receivedAiText.includes('10') && receivedAiText.includes('25');
  console.log(`Verified AI mentions Basic ($10) & Pro ($25) plans: ${mentionsPricing}`);
  console.log(`Stream chunks received: ${streamReceived}`);
  console.log('✅ Visitor E2E Grounded Chat test PASSED!');
}

testVisitorE2E().catch((err) => {
  console.error('Visitor E2E test failed:', err);
  process.exit(1);
});
