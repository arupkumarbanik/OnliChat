const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const USER_DATA_DIR = 'C:\\Users\\arupb\\AppData\\Local\\Temp\\chrome_test_profile_dash_typo';
const ARTIFACTS_DIR = 'C:\\Users\\arupb\\Downloads\\10\\10\\10\\tests\\browser_artifacts';

if (!fs.existsSync(ARTIFACTS_DIR)) {
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.id = 1;
    this.callbacks = new Map();
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.id && this.callbacks.has(msg.id)) {
          const { resolve: res, reject: rej } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) rej(msg.error);
          else res(msg.result);
        }
      });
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
  console.log('=== Checking Dashboard Typography Across Multiple Pages ===');
  const port = 9335;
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

  let cdp;
  try {
    await new Promise((r) => setTimeout(r, 2000));

    const targets = await new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}/json`, (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => resolve(JSON.parse(raw)));
      }).on('error', reject);
    });

    const pageTarget = targets.find((t) => t.type === 'page');
    if (!pageTarget) throw new Error('No page target found');

    cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('DOM.enable');

    console.log('Navigating to http://localhost:3000/app ...');
    await cdp.send('Page.navigate', { url: 'http://localhost:3000/app' });
    await new Promise((r) => setTimeout(r, 2500));

    // Handle login if redirected to /login
    const currentUrl = await cdp.eval('window.location.pathname');
    if (currentUrl === '/login') {
      console.log('Logging in via demo button...');
      await cdp.eval(`
        const btn = document.querySelector('button[type="submit"]') || Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Demo') || b.textContent.includes('Sign in') || b.textContent.includes('Login'));
        if (btn) btn.click();
      `);
      await new Promise((r) => setTimeout(r, 2000));
    }

    // Set demo token & workspace
    await cdp.eval(`
      localStorage.setItem('auth_token', 'demo-token-alex-mercer');
      localStorage.setItem('workspace_id', 'ws_default_01');
    `);
    await cdp.send('Page.navigate', { url: 'http://localhost:3000/app' });
    await new Promise((r) => setTimeout(r, 2500));

    const inspectStyles = `
      (() => {
        const getStyle = (el) => {
          if (!el) return null;
          const s = window.getComputedStyle(el);
          return {
            fontSize: s.fontSize,
            fontWeight: s.fontWeight,
            lineHeight: s.lineHeight,
            fontFamily: s.fontFamily,
          };
        };

        const sidebarItem = document.querySelector('#nav-overview span, #nav-visitors span, #nav-knowledge span');
        const heading = document.querySelector('h1, h2');
        const bodyDesc = document.querySelector('header p, main p');
        const input = document.querySelector('main input:not([type="checkbox"]), main select');
        const button = document.querySelector('main button[class*="from-orange"], main button[class*="bg-orange"], main button[id^="btn-"]');
        const tableTh = document.querySelector('main table th');
        const tableTd = document.querySelector('main table td');
        const badge = document.querySelector('main span[class*="rounded-full"][class*="px-"]');

        return {
          sidebarItem: getStyle(sidebarItem),
          heading: getStyle(heading),
          bodyDesc: getStyle(bodyDesc),
          input: getStyle(input),
          button: getStyle(button),
          tableTh: getStyle(tableTh),
          tableTd: getStyle(tableTd),
          badge: getStyle(badge),
        };
      })()
    `;

    // ── PAGE 1: Overview / Dashboard ───────────────────────────────
    console.log('\n--- 1. Inspecting Overview / Dashboard Page ---');
    await cdp.eval(`
      (() => {
        const btn = document.getElementById('nav-overview');
        if (btn) btn.click();
      })();
    `);
    await new Promise((r) => setTimeout(r, 1500));
    const overviewStyles = await cdp.eval(inspectStyles);
    console.log('Overview Typography:', JSON.stringify(overviewStyles, null, 2));
    await cdp.screenshot('dashboard_overview_typography_standardized.png');

    // ── PAGE 2: Visitors Page ──────────────────────────────────────
    console.log('\n--- 2. Inspecting Real-Time Visitors Page ---');
    await cdp.eval(`
      (() => {
        const btn = document.getElementById('nav-visitors');
        if (btn) btn.click();
      })();
    `);
    await new Promise((r) => setTimeout(r, 1500));
    const visitorsStyles = await cdp.eval(inspectStyles);
    console.log('Visitors Typography:', JSON.stringify(visitorsStyles, null, 2));
    await cdp.screenshot('dashboard_visitors_typography_standardized.png');

    // ── PAGE 3: Settings Page ──────────────────────────────────────
    console.log('\n--- 3. Inspecting Workspace Settings Page ---');
    await cdp.eval(`
      (() => {
        const btn = document.getElementById('nav-settings');
        if (btn) btn.click();
      })();
    `);
    await new Promise((r) => setTimeout(r, 1500));
    const settingsStyles = await cdp.eval(inspectStyles);
    console.log('Settings Typography:', JSON.stringify(settingsStyles, null, 2));
    await cdp.screenshot('dashboard_settings_typography_standardized.png');

    // ── PAGE 4: Websites Page ──────────────────────────────────────
    console.log('\n--- 4. Inspecting Websites & Properties Page ---');
    await cdp.eval(`
      (() => {
        const btn = document.getElementById('nav-websites');
        if (btn) btn.click();
      })();
    `);
    await new Promise((r) => setTimeout(r, 1500));
    const websitesStyles = await cdp.eval(inspectStyles);
    console.log('Websites Typography:', JSON.stringify(websitesStyles, null, 2));
    await cdp.screenshot('dashboard_websites_typography_standardized.png');

    // Verification asserts
    let passed = true;
    const checks = [
      { name: 'Overview Sidebar Font', val: overviewStyles.sidebarItem?.fontSize, exp: '14px' },
      { name: 'Overview Body Desc', val: overviewStyles.bodyDesc?.fontSize, exp: '14px' },
      { name: 'Visitors Sidebar Font', val: visitorsStyles.sidebarItem?.fontSize, exp: '14px' },
      { name: 'Visitors Input Font', val: visitorsStyles.input?.fontSize, exp: '14px' },
      { name: 'Visitors Button Font', val: visitorsStyles.button?.fontSize, exp: '14px' },
      { name: 'Settings Input Font', val: settingsStyles.input?.fontSize, exp: '14px' },
      { name: 'Settings Button Font', val: settingsStyles.button?.fontSize, exp: '14px' },
      { name: 'Websites Button Font', val: websitesStyles.button?.fontSize, exp: '14px' },
    ];

    console.log('\n=== Verification Summary ===');
    for (const c of checks) {
      const ok = c.val === c.exp;
      console.log(`- ${c.name}: ${c.val} (Expected ${c.exp}) -> ${ok ? 'OK' : 'MISMATCH'}`);
      if (!ok) passed = false;
    }

    if (passed) {
      console.log('\nFINAL STATUS: PASS');
    } else {
      console.log('\nFINAL STATUS: FAIL');
    }

  } catch (err) {
    console.error('Test execution failed:', err);
    console.log('\nFINAL STATUS: FAIL');
  } finally {
    if (cdp) cdp.close();
    chrome.kill();
  }
}

run();
