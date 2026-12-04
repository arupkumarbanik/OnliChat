const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const USER_DATA_DIR = 'C:\\Users\\arupb\\AppData\\Local\\Temp\\chrome_test_profile_visitors_overflow';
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
    if (this.ws) this.ws.close();
  }
}

async function checkAtResolution(width, height, label) {
  const port = 9338 + Math.floor(Math.random() * 100);
  const chrome = spawn(
    CHROME_PATH,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${USER_DATA_DIR}_${port}`,
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--window-size=${width},${height}`,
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

    await cdp.send('Page.navigate', { url: 'http://localhost:3000/app' });
    await new Promise((r) => setTimeout(r, 2500));

    await cdp.eval(`
      localStorage.setItem('omnichat_token', 'demo-token-alex-mercer');
      localStorage.setItem('omnichat_workspace_id', 'ws_default_01');
    `);
    await cdp.send('Page.navigate', { url: 'http://localhost:3000/app' });
    await new Promise((r) => setTimeout(r, 2500));

    // If modal is still up, click submit button
    await cdp.eval(`
      (() => {
        const submitBtn = document.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.click();
      })();
    `);
    await new Promise((r) => setTimeout(r, 2000));

    // Navigate to Visitors
    await cdp.eval(`
      (() => {
        const btn = document.getElementById('nav-visitors');
        if (btn) btn.click();
      })();
    `);
    await new Promise((r) => setTimeout(r, 1500));

    // Inspect layout
    const metrics = await cdp.eval(`
      (() => {
        const table = document.querySelector('table');
        const scrollContainer = table ? table.parentElement : null;
        const main = document.querySelector('main');
        const headerThs = Array.from(document.querySelectorAll('table thead th')).map(th => ({
          text: th.textContent.trim(),
          offsetWidth: th.offsetWidth,
          clientWidth: th.clientWidth,
        }));
        const firstRowTds = Array.from(document.querySelectorAll('table tbody tr:first-child td')).map(td => ({
          offsetWidth: td.offsetWidth,
          clientWidth: td.clientWidth,
          text: td.textContent.trim().slice(0, 30),
        }));

        return {
          windowInnerWidth: window.innerWidth,
          windowInnerHeight: window.innerHeight,
          mainClientWidth: main ? main.clientWidth : 0,
          scrollContainerClientWidth: scrollContainer ? scrollContainer.clientWidth : 0,
          scrollContainerScrollWidth: scrollContainer ? scrollContainer.scrollWidth : 0,
          hasHorizontalScroll: scrollContainer ? scrollContainer.scrollWidth > scrollContainer.clientWidth : false,
          overflowDelta: scrollContainer ? (scrollContainer.scrollWidth - scrollContainer.clientWidth) : 0,
          tableClientWidth: table ? table.clientWidth : 0,
          tableScrollWidth: table ? table.scrollWidth : 0,
          headerThs,
          firstRowTds
        };
      })()
    `);

    console.log(`\n=== [${label}] Resolution: ${width}x${height} ===`);
    console.log(`Scroll Container: clientWidth=${metrics.scrollContainerClientWidth}, scrollWidth=${metrics.scrollContainerScrollWidth}`);
    console.log(`Horizontal Scroll Present: ${metrics.hasHorizontalScroll ? '⚠️ YES (Overflow by ' + metrics.overflowDelta + 'px)' : '✅ NO (Perfect fit)'}`);
    console.log('Columns:');
    metrics.headerThs.forEach((th, i) => {
      const td = metrics.firstRowTds[i];
      console.log(`  - Col ${i + 1} "${th.text}": th=${th.offsetWidth}px, td=${td ? td.offsetWidth + 'px (' + td.text + '...)' : 'N/A'}`);
    });

    await cdp.screenshot(`visitors_overflow_${label}_${width}x${height}.png`);
    return metrics;
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch (e) {}
  }
}

async function run() {
  console.log('Testing Real-Time Visitors Table across common resolutions...');
  await checkAtResolution(1920, 1080, 'desktop_1920');
  await checkAtResolution(1440, 900, 'desktop_1440');
  await checkAtResolution(1366, 768, 'laptop_1366');
  await checkAtResolution(1280, 800, 'compact_1280');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
