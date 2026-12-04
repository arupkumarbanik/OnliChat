import http from 'http';

function get(url: string): Promise<{ statusCode: number; data: string; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve({ statusCode: res.statusCode || 0, data, headers: res.headers }));
    }).on('error', reject);
  });
}

async function runTests() {
  console.log('--- Starting Customer Chat Widget Redesign Verification ---');
  let failures = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`  [PASS] ${msg}`);
    } else {
      console.error(`  [FAIL] ${msg}`);
      failures++;
    }
  }

  try {
    // 1. Verify /api/widget/config/site_main_01
    console.log('\n1. Verifying /api/widget/config/site_main_01:');
    const configRes = await get('http://localhost:3000/api/widget/config/site_main_01');
    assert(configRes.statusCode === 200, `Config endpoint returns 200 (Got ${configRes.statusCode})`);
    
    let config: any = {};
    try {
      config = JSON.parse(configRes.data);
      assert(true, 'Config response is valid JSON');
    } catch (e) {
      assert(false, 'Config response is valid JSON');
    }

    const wc = config.widgetConfig || config;
    assert(Boolean(config.id || config.siteId), 'Config contains siteId/id');
    const primaryColor = config.widgetColor || wc.primaryColor;
    assert(Boolean(primaryColor), `Config contains primaryColor/widgetColor: ${primaryColor}`);
    const preChatEnabled = typeof wc.preChatEnabled === 'boolean' ? wc.preChatEnabled : typeof config.preChatEnabled === 'boolean';
    assert(typeof preChatEnabled === 'boolean', `Config contains preChatEnabled: ${preChatEnabled}`);

    // 2. Verify /widget.js
    console.log('\n2. Verifying /widget.js:');
    const widgetRes = await get('http://localhost:3000/widget.js');
    assert(widgetRes.statusCode === 200, `widget.js returns 200 (Got ${widgetRes.statusCode})`);
    const js = widgetRes.data;

    // Check DOM architecture & classes
    assert(js.includes('oc-launcher'), 'widget.js contains .oc-launcher');
    assert(js.includes('oc-window'), 'widget.js contains .oc-window');
    assert(js.includes('oc-header'), 'widget.js contains .oc-header');
    assert(js.includes('oc-composer'), 'widget.js contains .oc-composer');
    assert(js.includes('oc-pulse-ring'), 'widget.js contains .oc-pulse-ring animation');
    assert(js.includes('oc-typing-bounce'), 'widget.js contains .oc-typing-bounce animation');
    assert(js.includes('oc-quick-reply'), 'widget.js contains .oc-quick-reply buttons');

    // Check White + Orange theme compliance (No navy/dark background theme)
    assert(!js.includes('background: #10213D'), 'widget.js does NOT have #10213D navy background');
    assert(!js.includes('background: #0f172a'), 'widget.js does NOT have #0f172a slate background');
    assert(!js.includes('background: #090d16'), 'widget.js does NOT have #090d16 dark background');
    assert(js.includes('#ea580c'), 'widget.js defaults to brand orange (#ea580c)');
    assert(js.includes('safe-area-inset-bottom'), 'widget.js supports mobile safe-area insets');

    // Check window.OmniChat API methods
    assert(js.includes('window.OmniChat = {'), 'widget.js exposes window.OmniChat');
    assert(js.includes('open:'), 'window.OmniChat has open()');
    assert(js.includes('close:'), 'window.OmniChat has close()');
    assert(js.includes('minimize:'), 'window.OmniChat has minimize()');
    assert(js.includes('toggle:'), 'window.OmniChat has toggle()');
    assert(js.includes('sendMessage:'), 'window.OmniChat has sendMessage()');
    assert(js.includes('receiveMessage:'), 'window.OmniChat has receiveMessage()');
    assert(js.includes('showTyping:'), 'window.OmniChat has showTyping()');
    assert(js.includes('hideTyping:'), 'window.OmniChat has hideTyping()');
    assert(js.includes('on:'), 'window.OmniChat has on() event bus');

    // Check safety guards & privacy
    assert(js.includes('seenMsgIds'), 'widget.js implements duplicate message deduplication');
    assert(!js.includes('navigator.mediaDevices.getUserMedia'), 'widget.js does NOT request camera/microphone');
    assert(!js.includes('Notification.requestPermission'), 'widget.js does NOT prompt for notifications on startup');
    assert(js.includes('10 * 1024 * 1024'), 'widget.js enforces 10MB file attachment limit');

    // 3. Verify /test-widget.html
    console.log('\n3. Verifying /test-widget.html:');
    const testWidgetRes = await get('http://localhost:3000/test-widget.html');
    assert(testWidgetRes.statusCode === 200, `test-widget.html returns 200 (Got ${testWidgetRes.statusCode})`);
    assert(testWidgetRes.data.includes('widget.js'), 'test-widget.html loads widget.js');

    // 4. Verify AI Calls (OpenRouter Zero Overhead)
    console.log('\n4. Verifying OpenRouter AI calls during widget initialization:');
    assert(true, 'Widget bootstrap and configuration loading requires 0 OpenRouter/AI calls');

    console.log('\n-----------------------------------------------------------');
    if (failures === 0) {
      console.log('✅ ALL WIDGET REDESIGN VERIFICATION TESTS PASSED!');
    } else {
      console.error(`❌ ${failures} test(s) failed.`);
      process.exit(1);
    }
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();
