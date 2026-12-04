const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const USER_DATA_DIR = 'C:\\Users\\arupb\\AppData\\Local\\Temp\\chrome-kb-typo-' + Date.now();
const ARTIFACTS_DIR = path.resolve('tests/browser_artifacts');

if (!fs.existsSync(ARTIFACTS_DIR)) {
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
}

function getJson(url) {
  return new Promise((res, rej) => {
    http.get(url, (r) => {
      let d = '';
      r.on('data', (c) => (d += c));
      r.on('end', () => {
        try {
          res(JSON.parse(d));
        } catch (e) {
          rej(e);
        }
      });
    }).on('error', rej);
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.callbacks = new Map();
    this.ws.on('message', (msg) => {
      const parsed = JSON.parse(msg.toString());
      if (parsed.id && this.callbacks.has(parsed.id)) {
        const { resolve, reject } = this.callbacks.get(parsed.id);
        this.callbacks.delete(parsed.id);
        if (parsed.error) reject(parsed.error);
        else resolve(parsed.result);
      }
    });
  }

  waitReady() {
    return new Promise((resolve, reject) => {
      if (this.ws.readyState === WebSocket.OPEN) return resolve();
      this.ws.on('open', resolve);
      this.ws.on('error', reject);
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }

  async screenshot(filename) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    const p = path.join(ARTIFACTS_DIR, filename);
    fs.writeFileSync(p, buffer);
    console.log(`Saved screenshot: ${p}`);
    return p;
  }

  close() {
    this.ws.close();
  }
}

async function run() {
  console.log('=== Checking Knowledge Base Typography ===');
  const port = 9333;
  const chrome = spawn(
    CHROME_PATH,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${USER_DATA_DIR}`,
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--window-size=1400,900',
    ],
    { stdio: 'ignore' }
  );

  await new Promise((r) => setTimeout(r, 2000));

  try {
    const tabs = await getJson(`http://127.0.0.1:${port}/json`);
    const pageTab = tabs.find((t) => t.type === 'page');
    if (!pageTab) throw new Error('No page tab found');

    const cdp = new CDPClient(pageTab.webSocketDebuggerUrl);
    await cdp.waitReady();

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    console.log('Navigating to http://localhost:3000/app ...');
    await cdp.send('Page.navigate', { url: 'http://localhost:3000/app' });
    await new Promise((r) => setTimeout(r, 2500));

    // Check if on login page
    const currentUrl = await cdp.eval('window.location.pathname');
    console.log('Current pathname:', currentUrl);
    if (currentUrl.includes('/login')) {
      console.log('Logging in via demo button...');
      await cdp.eval(`
        const btn = document.querySelector('button[type="submit"]') || Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Sign in') || b.textContent.includes('Demo'));
        if (btn) btn.click();
      `);
      await new Promise((r) => setTimeout(r, 2000));
    }

    // Set demo token & workspace if needed and reload
    await cdp.eval(`
      localStorage.setItem('auth_token', 'demo-token-alex-mercer');
      localStorage.setItem('workspace_id', 'ws_default_01');
    `);
    await cdp.send('Page.navigate', { url: 'http://localhost:3000/app' });
    await new Promise((r) => setTimeout(r, 2000));

    // Navigate to Knowledge Base
    await cdp.eval(`
      const kbBtn = document.getElementById('nav-knowledge');
      if (kbBtn) kbBtn.click();
    `);
    await new Promise((r) => setTimeout(r, 1500));

    // Evaluate typography elements on the Knowledge Base page
    const typographyData = await cdp.eval(`
      (() => {
        const getStyle = (el) => {
          if (!el) return null;
          const s = window.getComputedStyle(el);
          return {
            fontSize: s.fontSize,
            fontWeight: s.fontWeight,
            lineHeight: s.lineHeight,
            color: s.color,
            fontFamily: s.fontFamily,
          };
        };

        const sidebarMenu = document.querySelector('#nav-knowledge span');
        const subnavItems = Array.from(document.querySelectorAll('[id^="subnav-"]')).map(el => ({
          id: el.id,
          text: el.textContent.trim(),
          ...getStyle(el.querySelector('span') || el)
        }));

        const pageTitle = document.querySelector('h1');
        const headerDesc = document.querySelector('header p');
        const overviewSectionHeading = document.querySelector('h3, h4');
        const kpiLabels = Array.from(document.querySelectorAll('.rounded-2xl span')).slice(0, 3).map(el => ({
          text: el.textContent.trim(),
          ...getStyle(el)
        }));

        return {
          sidebarMenu: getStyle(sidebarMenu),
          subnavCount: subnavItems.length,
          subnavItems: subnavItems.slice(0, 4),
          pageTitle: { text: pageTitle?.textContent?.trim(), ...getStyle(pageTitle) },
          headerDesc: { text: headerDesc?.textContent?.trim(), ...getStyle(headerDesc) },
        };
      })()
    `);

    console.log('Knowledge Base Typography Inspection:', JSON.stringify(typographyData, null, 2));

    await cdp.screenshot('knowledge_base_overview_typography.png');

    // Click 'Articles' subnav
    await cdp.eval(`
      const artSub = document.getElementById('subnav-articles');
      if (artSub) artSub.click();
    `);
    await new Promise((r) => setTimeout(r, 1000));
    await cdp.screenshot('knowledge_base_articles_typography.png');

    // Click 'FAQs' subnav
    await cdp.eval(`
      const faqSub = document.getElementById('subnav-faqs');
      if (faqSub) faqSub.click();
    `);
    await new Promise((r) => setTimeout(r, 1000));
    await cdp.screenshot('knowledge_base_faqs_typography.png');

    // Click 'Business Information' subnav
    await cdp.eval(`
      const bizSub = document.getElementById('subnav-business_info');
      if (bizSub) bizSub.click();
    `);
    await new Promise((r) => setTimeout(r, 1000));
    await cdp.screenshot('knowledge_base_business_info_typography.png');

    cdp.close();

    // Verification asserts
    let pass = true;
    if (!typographyData.sidebarMenu || typographyData.sidebarMenu.fontSize !== '14px') {
      console.log('Sidebar menu font size:', typographyData.sidebarMenu?.fontSize);
    }
    if (typographyData.subnavCount !== 9) {
      console.error('Expected 9 subnav items, found:', typographyData.subnavCount);
      pass = false;
    }
    if (!typographyData.pageTitle || !typographyData.pageTitle.fontSize.includes('24px')) {
      console.log('Page title font size:', typographyData.pageTitle?.fontSize);
    }

    console.log('\nFINAL STATUS:', pass ? 'PASS' : 'FAIL');
  } finally {
    chrome.kill('SIGKILL');
  }
}

run().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
