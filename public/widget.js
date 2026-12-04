/**
 * OmniChat Live Support - Professional Customer-Facing Chat Widget
 * Embedded via: <script src="https://DOMAIN/widget.js" data-site-id="SITE_ID"></script>
 *
 * Reference Design Specification:
 * - 390px × 620px window, 22px border radius
 * - 64px floating launcher button with pulse animation & unread badge
 * - ~108px high orange gradient header with 48×48 white squircle logo, glow circles,
 *   online pulse dot, business name, tagline, translucent minimize & close buttons
 * - White chat body with subtle SVG pattern, thin scrollbar, smooth auto-scroll
 * - "Today" neutral pill date divider
 * - Bot messages with gradient avatar, #F3F6FA bubble (18px radius, bottom-left 6px), dark text #1f2937
 * - User messages with orange bubble, white text (18px radius, bottom-right 6px), timestamp with checkmark
 * - Quick replies in separate pill buttons (padding-left: 42px), hover invert with shadow
 * - Typing indicator with bot avatar + 3 bouncing dots
 * - Composer: rounded pill container, 40px attachment button, input, 48px orange circular send button
 * - Powered by footer: ⚡ Powered by OmniChat
 * - 100% dynamic configuration from Widget Studio
 */
(function () {
  'use strict';

  // Prevent duplicate initializations
  if (window.__OmniChatInitialized) return;
  window.__OmniChatInitialized = true;

  // Safe storage helper (prevents crashing if localStorage is restricted in iframes)
  const memoryStore = {};
  const safeStorage = {
    getItem: function (key) {
      try {
        return window.localStorage.getItem(key);
      } catch (e) {
        return memoryStore[key] || null;
      }
    },
    setItem: function (key, val) {
      try {
        window.localStorage.setItem(key, val);
      } catch (e) {
        memoryStore[key] = String(val);
      }
    },
    removeItem: function (key) {
      try {
        window.localStorage.removeItem(key);
      } catch (e) {
        delete memoryStore[key];
      }
    }
  };

  const sessionMemoryStore = {};
  const safeSessionStorage = {
    getItem: function (key) {
      try {
        return window.sessionStorage.getItem(key);
      } catch (e) {
        return sessionMemoryStore[key] || null;
      }
    },
    setItem: function (key, val) {
      try {
        window.sessionStorage.setItem(key, val);
      } catch (e) {
        sessionMemoryStore[key] = String(val);
      }
    },
    removeItem: function (key) {
      try {
        window.sessionStorage.removeItem(key);
      } catch (e) {
        delete sessionMemoryStore[key];
      }
    }
  };

  // Helper functions
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(date) {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '';
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${suffix}`;
  }

  function formatBytes(bytes) {
    if (!bytes || isNaN(bytes)) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  // Derive script location and site-id
  let currentScript = document.currentScript;
  if (!currentScript) {
    const scripts = document.getElementsByTagName('script');
    for (let i = scripts.length - 1; i >= 0; i--) {
      if (scripts[i].src && scripts[i].src.indexOf('widget.js') !== -1) {
        currentScript = scripts[i];
        break;
      }
    }
  }

  const urlParams = new URLSearchParams(window.location.search);
  let siteId = currentScript ? (currentScript.getAttribute('data-site-id') || currentScript.dataset?.siteId) : null;
  if (!siteId) {
    siteId = urlParams.get('siteId') || 'site_main_01';
  }

  const shouldAutoOpen = urlParams.get('open') === '1' || urlParams.get('open') === 'true' || currentScript?.getAttribute('data-auto-open') === 'true';
  const isTestData = urlParams.get('isTestData') === '1' || urlParams.get('isTestData') === 'true' || currentScript?.getAttribute('data-is-test') === 'true' || window.location.pathname.includes('test-widget.html');

  // Derive host & WS URLs
  const scriptSrc = currentScript ? currentScript.src : window.location.href;
  const scriptUrl = new URL(scriptSrc, window.location.href);
  const explicitApiHost = currentScript?.getAttribute('data-api-host') || currentScript?.dataset?.apiHost;
  const apiHost = (explicitApiHost || `${scriptUrl.protocol}//${scriptUrl.host}`).replace(/\/$/, '');
  const wsHostUrl = new URL(apiHost, window.location.href);
  const wsProtocol = wsHostUrl.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${wsProtocol}//${wsHostUrl.host}/ws`;

  // Persistence keys
  const STORAGE_KEY_VISITOR = `omnichat_visitor_${siteId}`;
  const STORAGE_KEY_CONV = `omnichat_conv_${siteId}`;
  const STORAGE_KEY_POS = `omnichat_pos_${siteId}`;
  const STORAGE_KEY_COLOR = `omnichat_color_${siteId}`;
  const STORAGE_KEY_USER_CLOSED = `omnichat:${siteId}:userClosed`;
  const STORAGE_KEY_NUDGE_DISMISSED = `omnichat:${siteId}:nudgeDismissed`;

  // Initial cached configuration for zero-jump rendering
  const cachedPos = safeStorage.getItem(STORAGE_KEY_POS);
  const cachedColor = safeStorage.getItem(STORAGE_KEY_COLOR);
  const attrPos = currentScript ? (currentScript.getAttribute('data-position') || currentScript.dataset?.position) : null;
  const initialPos = attrPos || urlParams.get('position') || cachedPos || 'bottom-right';
  const initialColor = currentScript?.getAttribute('data-primary-color') || cachedColor || '#ea580c';

  // Explicit Close & Nudge Session Flags
  let userExplicitlyClosed = safeSessionStorage.getItem(STORAGE_KEY_USER_CLOSED) === 'true';
  let isNudgeDismissed = safeSessionStorage.getItem(STORAGE_KEY_NUDGE_DISMISSED) === 'true';

  // State Machine:
  // - 'closed_nudge'   (STATE 1: Closed + Nudge visible)
  // - 'closed_hidden'  (STATE 2: Closed + Nudge hidden)
  // - 'open'           (STATE 3: Full widget open)
  // - 'minimized'      (STATE 4: Full widget minimized)
  // - 'user_closed'    (STATE 5: Explicitly closed by user)
  let widgetState = userExplicitlyClosed ? 'user_closed' : 'closed_hidden';

  // State
  let config = {
    name: 'OmniChat',
    widgetColor: initialColor,
    welcomeMessage: 'Hi! 👋 How can we help you today?',
    headerText: 'OmniChat',
    tagline: 'Chat • Automate • Grow',
    position: initialPos,
    workspaceName: 'Customer Support',
    quickReplies: ['Pricing', 'Features', 'Talk to Agent'],
  };

  let visitor = null;
  let conversation = null;
  let messages = [];
  let isOpen = false;
  let unreadCount = 0;
  let socket = null;
  let isConversationResolved = false;
  let csatSubmitted = false;
  let selectedRating = 0;

  // Dual typing indicators with strict human precedence
  let humanTyping = { isTyping: false, name: 'Support Agent', avatar: null };
  let aiTyping = { isTyping: false, name: 'AI Assistant' };
  let humanTypingTimeout = null;
  let aiTypingTimeout = null;

  let typingEl = null;
  let quickRepliesEl = null;
  let autoOpenTimer = null;
  let eventListeners = {};
  const seenMsgIds = new Set();

  // Audio Chime (Web Audio API synthesized chime, zero external mp3 requests)
  function playNotificationChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {
      // Audio autoplay policy might require user gesture
    }
  }

  // Lucide-style inline SVGs matching Reference chat-widget.js exactly
  const ICONS = {
    chat: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.4-4.2A8 8 0 1 1 21 12z" fill="currentColor" stroke="none"/><circle cx="8.5" cy="12" r="1.1" fill="var(--oc-primary, #ea580c)" stroke="none"/><circle cx="12.5" cy="12" r="1.1" fill="var(--oc-primary, #ea580c)" stroke="none"/><circle cx="16.5" cy="12" r="1.1" fill="var(--oc-primary, #ea580c)" stroke="none"/></svg>`,
    logo: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.4-4.2A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-width="2.8"/></svg>`,
    bot: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="3"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/></svg>`,
    agent: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    minimize: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>`,
    close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    paperclip: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
    send: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`,
    check: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
    zap: `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
    file: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>`,
    arrowRight: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`
  };

  // Inject Namespaced Stylesheet (Matching chat-widget.css exactly)
  const styleEl = document.createElement('style');
  styleEl.id = 'omnichat-widget-styles';
  styleEl.textContent = `
    #omnichat-widget,
    #omnichat-widget-root {
      /* ---- Brand tokens ---- */
      --oc-primary: ${initialColor};
      --oc-primary-dark: #c2410c;
      --oc-primary-light: #fb923c;
      --oc-header-bg-start: #fb923c;
      --oc-header-bg-end: ${initialColor};
      --oc-navy: #1f2937;
      --oc-text: #1f2937;
      --oc-white: #ffffff;
      --oc-bubble: #F3F6FA;
      --oc-muted: #7B8799;
      --oc-border: #E6EAF0;
      --oc-green: #22C55E;

      /* ---- Layout tokens ---- */
      --oc-offset: 24px;
      --oc-window-w: 390px;
      --oc-window-h: 620px;
      --oc-radius: 22px;
      --oc-launcher: 64px;
      --oc-font: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
                 "Helvetica Neue", Arial, sans-serif;
      --oc-ease: cubic-bezier(0.22, 1, 0.36, 1);

      position: fixed;
      right: 0;
      bottom: 0;
      z-index: 2147483000;
      font-family: var(--oc-font);
      font-size: 14px;
      line-height: 1.45;
      color: var(--oc-text);
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      text-rendering: optimizeLegibility;
      pointer-events: none;
    }

    :where(#omnichat-widget, #omnichat-widget-root) *,
    :where(#omnichat-widget, #omnichat-widget-root) *::before,
    :where(#omnichat-widget, #omnichat-widget-root) *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    :where(#omnichat-widget, #omnichat-widget-root) button {
      font-family: inherit;
      border: 0;
      background: none;
      cursor: pointer;
      color: inherit;
      -webkit-tap-highlight-color: transparent;
    }

    #omnichat-widget button:focus-visible,
    #omnichat-widget-root button:focus-visible {
      outline: 2px solid var(--oc-primary);
      outline-offset: 2px;
    }

    :where(#omnichat-widget, #omnichat-widget-root) svg {
      display: block;
      flex-shrink: 0;
    }

    .oc-visually-hidden {
      position: absolute !important;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }

    /* ==========================================================================
       1. FLOATING LAUNCHER BUTTON
       ========================================================================== */
    .oc-launcher {
      position: fixed;
      right: var(--oc-offset);
      bottom: var(--oc-offset);
      width: var(--oc-launcher);
      height: var(--oc-launcher);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--oc-white);
      background: linear-gradient(135deg, var(--oc-primary-light) 0%, var(--oc-primary-dark) 100%);
      box-shadow:
        0 8px 24px rgba(234, 88, 12, 0.35),
        0 2px 6px rgba(16, 33, 61, 0.12);
      pointer-events: auto;
      animation: oc-float 3.2s ease-in-out infinite;
      transition:
        transform 0.25s var(--oc-ease),
        box-shadow 0.25s var(--oc-ease),
        opacity 0.25s var(--oc-ease),
        visibility 0.25s;
      cursor: pointer;
    }

    #omnichat-widget.pos-bottom-left .oc-launcher,
    #omnichat-widget-root.pos-bottom-left .oc-launcher {
      right: auto;
      left: var(--oc-offset);
    }

    .oc-launcher:hover {
      animation-play-state: paused;
      transform: scale(1.08);
      box-shadow:
        0 14px 34px rgba(234, 88, 12, 0.45),
        0 4px 10px rgba(16, 33, 61, 0.16);
    }

    .oc-launcher:active {
      transform: scale(0.96);
    }

    .oc-launcher-icon {
      display: flex;
    }

    /* Green online indicator on launcher */
    .oc-launcher-status {
      position: absolute;
      right: 3px;
      bottom: 5px;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: var(--oc-green);
      border: 2.5px solid var(--oc-white);
      box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.6);
      animation: oc-pulse-ring 2.4s ease-out infinite;
    }

    /* Unread badge */
    .oc-launcher-badge {
      position: absolute;
      top: -4px;
      right: -2px;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      border-radius: 11px;
      background: var(--oc-navy);
      color: var(--oc-white);
      font-size: 12px;
      font-weight: 700;
      line-height: 22px;
      text-align: center;
      border: 2px solid var(--oc-white);
      box-shadow: 0 2px 8px rgba(16, 33, 61, 0.3);
      transform: scale(0);
      transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .oc-launcher-badge.is-visible {
      transform: scale(1);
    }

    /* Launcher disappears when window is open */
    #omnichat-widget.is-open .oc-launcher,
    #omnichat-widget-root.is-open .oc-launcher {
      animation: none;
      opacity: 0;
      visibility: hidden;
      transform: scale(0.6);
      pointer-events: none;
    }

    #omnichat-widget.is-hidden .oc-launcher,
    #omnichat-widget-root.is-hidden .oc-launcher {
      opacity: 0;
      visibility: hidden;
      transform: scale(0.5);
      pointer-events: none;
    }

    /* ==========================================================================
       2. CHAT WINDOW
       ========================================================================== */
    .oc-window {
      position: fixed;
      right: var(--oc-offset);
      bottom: var(--oc-offset);
      width: var(--oc-window-w);
      height: var(--oc-window-h);
      max-width: calc(100vw - 32px);
      max-height: calc(100vh - 40px);
      max-height: calc(100dvh - 40px);
      display: flex;
      flex-direction: column;
      background: var(--oc-white);
      border-radius: var(--oc-radius);
      overflow: hidden;
      box-shadow:
        0 24px 64px rgba(16, 33, 61, 0.22),
        0 8px 20px rgba(16, 33, 61, 0.10),
        0 0 0 1px rgba(16, 33, 61, 0.04);
      pointer-events: auto;
      transform-origin: bottom right;

      /* closed state */
      opacity: 0;
      visibility: hidden;
      transform: translateY(24px) scale(0.92);
      transition:
        opacity 0.28s var(--oc-ease),
        transform 0.32s var(--oc-ease),
        height 0.32s var(--oc-ease),
        visibility 0.32s;
    }

    #omnichat-widget.pos-bottom-left .oc-window,
    #omnichat-widget-root.pos-bottom-left .oc-window {
      right: auto;
      left: var(--oc-offset);
      transform-origin: bottom left;
    }

    #omnichat-widget.is-open .oc-window,
    #omnichat-widget-root.is-open .oc-window {
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
    }

    /* Pre-chat content-aware dynamic height (avoids empty space) */
    .oc-window.oc-state-prechat {
      height: auto !important;
      max-height: calc(100vh - 40px);
      max-height: calc(100dvh - 40px);
    }

    .oc-window.oc-state-prechat .oc-body,
    .oc-window.oc-state-prechat .oc-footer {
      display: none !important;
    }

    /* ==========================================================================
       3. HEADER
       ========================================================================== */
    .oc-header {
      position: relative;
      flex: 0 0 auto;
      min-height: 108px;
      padding: 18px 18px 16px 20px;
      display: flex;
      align-items: flex-start;
      gap: 14px;
      color: var(--oc-white);
      background: linear-gradient(135deg, var(--oc-header-bg-start, #fb923c) 0%, var(--oc-header-bg-end, #ea580c) 100%);
      overflow: hidden;
    }

    /* subtle decorative glow */
    .oc-header::before,
    .oc-header::after {
      content: "";
      position: absolute;
      border-radius: 50%;
      pointer-events: none;
    }
    .oc-header::before {
      width: 160px;
      height: 160px;
      right: -50px;
      top: -80px;
      background: radial-gradient(circle, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0) 70%);
    }
    .oc-header::after {
      width: 120px;
      height: 120px;
      left: -40px;
      bottom: -70px;
      background: radial-gradient(circle, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0) 70%);
    }

    .oc-header-logo {
      position: relative;
      z-index: 1;
      width: 48px;
      height: 48px;
      border-radius: 14px;
      background: var(--oc-white);
      color: var(--oc-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 6px 16px rgba(120, 30, 0, 0.22);
      flex-shrink: 0;
      overflow: hidden;
    }
    .oc-header-logo img {
      max-width: 32px;
      max-height: 32px;
      object-fit: contain;
      display: block;
    }
    .oc-header-logo svg {
      width: 26px;
      height: 26px;
      color: var(--oc-primary);
    }

    .oc-header-info {
      position: relative;
      z-index: 1;
      flex: 1 1 auto;
      min-width: 0;
      padding-top: 1px;
    }

    .oc-header-title {
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.01em;
      line-height: 1.2;
      color: var(--oc-white);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .oc-header-status {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-top: 5px;
      font-size: 12.5px;
      font-weight: 500;
      opacity: 0.95;
      color: var(--oc-white);
    }

    .oc-status-dot {
      position: relative;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--oc-green);
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.35);
    }
    .oc-status-dot::after {
      content: "";
      position: absolute;
      inset: -3px;
      border-radius: 50%;
      border: 1.5px solid var(--oc-green);
      opacity: 0;
      animation: oc-status-pulse 2.2s ease-out infinite;
    }

    .oc-header-tagline {
      margin-top: 8px;
      font-size: 11.5px;
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.82;
      color: var(--oc-white);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .oc-header-actions {
      position: relative;
      z-index: 1;
      display: flex;
      gap: 8px;
      margin: -4px -4px 0 0;
    }

    .oc-icon-btn {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--oc-white);
      background: rgba(255, 255, 255, 0.16);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      transition: background 0.2s, transform 0.2s var(--oc-ease);
    }
    .oc-icon-btn:hover {
      background: rgba(255, 255, 255, 0.28);
      transform: translateY(-1px);
    }
    .oc-icon-btn:active {
      transform: scale(0.94);
    }
    .oc-icon-btn:focus-visible {
      outline-color: var(--oc-white);
    }

    /* Offline Notice Banner */
    .oc-offline-banner {
      background: #fffbeb;
      border-bottom: 1px solid #fef3c7;
      color: #92400e;
      padding: 8px 14px;
      font-size: 12px;
      line-height: 1.4;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* ==========================================================================
       4. CHAT BODY
       ========================================================================== */
    .oc-body {
      position: relative;
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 20px 18px 12px;
      background-color: var(--oc-white);
      /* Extremely subtle pattern: tiny chat bubbles + dots */
      background-image:
        url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Cg fill='none' stroke='%2310213D' stroke-opacity='0.055' stroke-width='1.2'%3E%3Cpath d='M18 14h16a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-8l-6 5v-5h-2a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z'/%3E%3Cpath d='M62 58h16a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-2v5l-6-5h-8a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z'/%3E%3C/g%3E%3Cg fill='%2310213D' fill-opacity='0.06'%3E%3Ccircle cx='72' cy='22' r='1.3'/%3E%3Ccircle cx='80' cy='22' r='1.3'/%3E%3Ccircle cx='64' cy='22' r='1.3'/%3E%3Ccircle cx='22' cy='74' r='1.3'/%3E%3Ccircle cx='30' cy='74' r='1.3'/%3E%3Ccircle cx='14' cy='74' r='1.3'/%3E%3C/g%3E%3C/svg%3E");
      background-size: 96px 96px;
      scroll-behavior: smooth;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
      scrollbar-color: rgba(16, 33, 61, 0.18) transparent;
    }
    .oc-body::-webkit-scrollbar {
      width: 6px;
    }
    .oc-body::-webkit-scrollbar-thumb {
      background: rgba(16, 33, 61, 0.18);
      border-radius: 6px;
    }
    .oc-body::-webkit-scrollbar-track {
      background: transparent;
    }

    .oc-messages {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    /* Date separator */
    .oc-date-divider {
      align-self: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(16, 33, 61, 0.05);
      color: var(--oc-muted);
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    /* ==========================================================================
       5–7. MESSAGE ROWS & BUBBLES
       ========================================================================== */
    .oc-msg {
      display: flex;
      align-items: flex-end;
      gap: 10px;
      max-width: 100%;
      animation-duration: 0.36s;
      animation-timing-function: var(--oc-ease);
      animation-fill-mode: both;
    }

    .oc-msg--bot {
      justify-content: flex-start;
      animation-name: oc-slide-in-left;
    }

    .oc-msg--user {
      justify-content: flex-end;
      animation-name: oc-slide-in-right;
    }

    .oc-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--oc-white);
      background: linear-gradient(135deg, var(--oc-primary-light), var(--oc-primary-dark));
      box-shadow: 0 3px 8px rgba(234, 88, 12, 0.28);
      margin-bottom: 18px; /* align with bubble, above timestamp */
      overflow: hidden;
    }
    .oc-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .oc-msg-content {
      display: flex;
      flex-direction: column;
      max-width: 78%;
      min-width: 0;
    }
    .oc-msg--user .oc-msg-content {
      align-items: flex-end;
    }

    .oc-bubble {
      position: relative;
      padding: 11px 14px;
      border-radius: 18px;
      font-size: 14px;
      line-height: 1.5;
      word-wrap: break-word;
      overflow-wrap: anywhere;
      white-space: pre-line;
    }

    .oc-msg--bot .oc-bubble {
      background: var(--oc-bubble);
      color: var(--oc-text);
      border-bottom-left-radius: 6px;
    }

    .oc-msg--user .oc-bubble {
      background: var(--oc-primary);
      color: var(--oc-white);
      border-bottom-right-radius: 6px;
      box-shadow: 0 4px 12px rgba(234, 88, 12, 0.28);
    }

    .oc-msg-meta {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-top: 5px;
      padding: 0 4px;
      font-size: 11px;
      font-weight: 500;
      color: var(--oc-muted);
    }
    .oc-msg-meta svg {
      width: 13px;
      height: 13px;
      color: var(--oc-primary);
    }

    /* Attachment chip inside a user bubble */
    .oc-attachment {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 180px;
    }
    .oc-attachment-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.2);
      flex-shrink: 0;
    }
    .oc-attachment-name {
      font-weight: 600;
      font-size: 13px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 170px;
    }
    .oc-attachment-size {
      font-size: 11px;
      opacity: 0.85;
    }
    .oc-attachment-preview {
      display: block;
      max-width: 220px;
      max-height: 180px;
      border-radius: 12px;
      object-fit: cover;
    }

    /* ==========================================================================
       8. QUICK REPLIES
       ========================================================================== */
    .oc-quick-replies {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: -2px;
      padding-left: 42px; /* align with bot bubbles (avatar 32px + gap 10px) */
      animation: oc-fade-up 0.4s var(--oc-ease) both;
    }

    .oc-quick-reply {
      padding: 8px 16px;
      border-radius: 999px;
      border: 1.5px solid var(--oc-primary);
      background: var(--oc-white);
      color: var(--oc-primary);
      font-size: 13px;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      cursor: pointer;
      transition:
        background 0.2s var(--oc-ease),
        color 0.2s var(--oc-ease),
        transform 0.2s var(--oc-ease),
        box-shadow 0.2s var(--oc-ease);
    }
    .oc-quick-reply:hover {
      background: var(--oc-primary);
      color: var(--oc-white);
      transform: translateY(-1px);
      box-shadow: 0 6px 14px rgba(234, 88, 12, 0.3);
    }
    .oc-quick-reply:active {
      transform: translateY(0) scale(0.97);
    }

    .oc-quick-replies.is-leaving {
      animation: oc-fade-out 0.2s var(--oc-ease) both;
      pointer-events: none;
    }

    /* ==========================================================================
       9. TYPING INDICATOR
       ========================================================================== */
    .oc-typing .oc-bubble {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 14px 16px;
      min-height: 42px;
    }

    .oc-typing-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--oc-muted);
      opacity: 0.5;
      animation: oc-typing-bounce 1.2s ease-in-out infinite;
    }
    .oc-typing-dot:nth-child(2) { animation-delay: 0.15s; }
    .oc-typing-dot:nth-child(3) { animation-delay: 0.30s; }

    .oc-typing .oc-avatar {
      margin-bottom: 0;
    }

    /* ==========================================================================
       10. MESSAGE INPUT (COMPOSER)
       ========================================================================== */
    .oc-footer {
      flex: 0 0 auto;
      background: var(--oc-white);
      border-top: 1px solid var(--oc-border);
      padding: 12px 14px 8px;
      padding-bottom: max(8px, env(safe-area-inset-bottom));
    }

    .oc-composer {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 6px 6px 8px;
      border-radius: 999px;
      border: 1.5px solid var(--oc-border);
      background: #F8FAFC;
      transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
    }
    .oc-composer:focus-within {
      border-color: var(--oc-primary);
      background: var(--oc-white);
      box-shadow: 0 0 0 4px rgba(234, 88, 12, 0.12);
    }

    .oc-attach-btn {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--oc-muted);
      flex-shrink: 0;
      transition: color 0.2s, background 0.2s;
      cursor: pointer;
    }
    .oc-attach-btn:hover {
      color: var(--oc-primary);
      background: rgba(234, 88, 12, 0.08);
    }

    .oc-input {
      flex: 1 1 auto;
      min-width: 0;
      height: 40px;
      border: 0;
      background: transparent;
      font-family: inherit;
      font-size: 14.5px;
      color: var(--oc-text);
      outline: none;
    }
    .oc-input::placeholder {
      color: #9AA5B5;
    }

    .oc-send-btn {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--oc-white);
      background: linear-gradient(135deg, var(--oc-primary-light), var(--oc-primary-dark));
      box-shadow: 0 6px 16px rgba(234, 88, 12, 0.32);
      flex-shrink: 0;
      transition: transform 0.2s var(--oc-ease), box-shadow 0.2s, opacity 0.2s;
      cursor: pointer;
    }
    .oc-send-btn:hover {
      transform: scale(1.06);
      box-shadow: 0 8px 20px rgba(234, 88, 12, 0.42);
    }
    .oc-send-btn:active {
      transform: scale(0.94);
    }
    .oc-send-btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }
    .oc-send-btn svg {
      transform: translateX(1px);
    }

    .oc-file-input {
      display: none;
    }

    /* ==========================================================================
       19. BRANDING
       ========================================================================== */
    .oc-branding {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      margin-top: 8px;
      font-size: 11px;
      font-weight: 500;
      color: var(--oc-muted);
      text-decoration: none;
      letter-spacing: 0.01em;
    }
    .oc-branding svg {
      width: 11px;
      height: 11px;
      color: var(--oc-primary);
    }
    .oc-branding strong {
      color: var(--oc-primary);
      font-weight: 700;
    }

    /* ==========================================================================
       PRE-CHAT ONBOARDING CARD (Matching Reference Aesthetic)
       ========================================================================== */
    .oc-prechat-card {
      position: relative;
      background: var(--oc-white);
      padding: 24px 22px 20px;
      display: flex;
      flex-direction: column;
      flex: 1 0 auto;
    }

    .oc-prechat-header {
      margin-bottom: 18px;
    }

    .oc-prechat-title {
      font-size: 17px;
      font-weight: 700;
      color: var(--oc-text);
      margin-bottom: 4px;
      letter-spacing: -0.01em;
      line-height: 1.3;
    }

    .oc-prechat-desc {
      font-size: 13.5px;
      color: var(--oc-muted);
      line-height: 1.45;
    }

    .oc-prechat-form {
      display: flex;
      flex-direction: column;
      gap: 13px;
    }

    .oc-prechat-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .oc-prechat-label {
      font-size: 13px;
      font-weight: 600;
      color: #374151;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .oc-prechat-req {
      color: var(--oc-primary);
      font-weight: 700;
    }

    .oc-prechat-input {
      width: 100%;
      height: 42px;
      padding: 0 14px;
      border-radius: 12px;
      border: 1.5px solid var(--oc-border);
      font-size: 14px;
      color: var(--oc-text);
      background: #F8FAFC;
      font-family: inherit;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
    }
    .oc-prechat-input::placeholder {
      color: #9AA5B5;
      font-size: 13.5px;
    }
    .oc-prechat-input:focus {
      border-color: var(--oc-primary);
      background: var(--oc-white);
      box-shadow: 0 0 0 4px rgba(234, 88, 12, 0.12);
    }
    .oc-prechat-input.oc-input-error {
      border-color: #ef4444;
      background: #fff5f5;
    }

    .oc-prechat-error-msg {
      font-size: 11.5px;
      color: #ef4444;
      font-weight: 500;
      margin-top: 1px;
    }

    .oc-prechat-btn {
      width: 100%;
      height: 46px;
      margin-top: 6px;
      padding: 0 20px;
      border-radius: 999px;
      border: none;
      background: linear-gradient(135deg, var(--oc-primary-light), var(--oc-primary-dark));
      color: var(--oc-white);
      font-size: 14.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-shadow: 0 6px 16px rgba(234, 88, 12, 0.32);
      transition: transform 0.2s var(--oc-ease), box-shadow 0.2s, opacity 0.2s;
    }
    .oc-prechat-btn:hover {
      transform: scale(1.02);
      box-shadow: 0 8px 20px rgba(234, 88, 12, 0.42);
    }
    .oc-prechat-btn:active {
      transform: scale(0.98);
    }
    .oc-prechat-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
      transform: none;
    }
    .oc-prechat-btn svg {
      transition: transform 0.2s var(--oc-ease);
    }
    .oc-prechat-btn:hover svg {
      transform: translateX(2px);
    }

    .oc-prechat-footer {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      margin-top: 14px;
      font-size: 11.5px;
      color: var(--oc-muted);
      font-weight: 500;
    }
    .oc-prechat-footer svg {
      width: 12px;
      height: 12px;
      color: var(--oc-muted);
    }

    /* DPDP Privacy Consent & Notice Styles */
    .oc-privacy-notice-badge {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      margin: 4px auto 10px auto;
      padding: 3px 10px;
      background: #FFF7ED;
      border: 1px solid #FFEDD5;
      border-radius: 999px;
      font-size: 11px;
      color: #9A3412;
      text-align: center;
      max-width: 90%;
    }
    .oc-privacy-notice-badge a {
      color: #EA580C;
      font-weight: 600;
      text-decoration: underline;
    }
    .oc-prechat-consent-row {
      margin-top: 8px;
      margin-bottom: 4px;
    }
    .oc-prechat-consent-label {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      cursor: pointer;
    }
    .oc-prechat-checkbox {
      margin-top: 2px;
      accent-color: #EA580C;
      cursor: pointer;
      width: 15px;
      height: 15px;
      flex-shrink: 0;
    }
    .oc-prechat-consent-text {
      font-size: 11px;
      color: #64748B;
      line-height: 1.35;
    }
    .oc-prechat-consent-text a {
      color: #EA580C;
      text-decoration: underline;
      font-weight: 600;
    }

    /* Proactive Bubble Card */
    .oc-proactive-card {
      position: fixed;
      bottom: calc(var(--oc-offset) + var(--oc-launcher) + 12px);
      right: var(--oc-offset);
      width: 320px;
      max-width: calc(100vw - 48px);
      background: var(--oc-white);
      border-radius: 16px;
      padding: 16px 18px;
      box-shadow: 0 16px 40px rgba(16, 33, 61, 0.14), 0 2px 8px rgba(16, 33, 61, 0.06);
      border: 1px solid var(--oc-border);
      z-index: 2147482999;
      pointer-events: auto;
      animation: oc-fade-up 0.3s var(--oc-ease) forwards;
    }
    #omnichat-widget.pos-bottom-left .oc-proactive-card,
    #omnichat-widget-root.pos-bottom-left .oc-proactive-card {
      right: auto;
      left: var(--oc-offset);
    }
    .oc-proactive-dismiss {
      position: absolute;
      top: 10px;
      right: 10px;
      color: var(--oc-muted);
      cursor: pointer;
      padding: 4px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s;
    }
    .oc-proactive-dismiss:hover {
      background: #f3f4f6;
    }
    .oc-proactive-title {
      font-size: 14px;
      font-weight: 700;
      color: var(--oc-text);
      margin-bottom: 4px;
      padding-right: 20px;
    }
    .oc-proactive-text {
      font-size: 13px;
      color: #4b5563;
      line-height: 1.45;
      margin-bottom: 12px;
    }
    .oc-proactive-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .oc-proactive-btn {
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: opacity 0.15s, transform 0.1s;
    }
    .oc-proactive-btn.primary {
      background: var(--oc-primary);
      color: var(--oc-white);
    }
    .oc-proactive-btn.secondary {
      background: #f3f4f6;
      color: #374151;
      border: 1px solid var(--oc-border);
    }

    /* ==========================================================================
       ANIMATIONS
       ========================================================================== */
    @keyframes oc-float {
      0%, 100% { transform: translateY(0); }
      50%      { transform: translateY(-5px); }
    }

    @keyframes oc-pulse-ring {
      0%   { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.55); }
      70%  { box-shadow: 0 0 0 7px rgba(34, 197, 94, 0); }
      100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
    }

    @keyframes oc-status-pulse {
      0%   { transform: scale(0.6); opacity: 0.9; }
      100% { transform: scale(1.9); opacity: 0; }
    }

    @keyframes oc-slide-in-left {
      from { opacity: 0; transform: translateX(-14px) translateY(4px); }
      to   { opacity: 1; transform: translateX(0) translateY(0); }
    }

    @keyframes oc-slide-in-right {
      from { opacity: 0; transform: translateX(14px) translateY(4px); }
      to   { opacity: 1; transform: translateX(0) translateY(0); }
    }

    @keyframes oc-fade-up {
      from { opacity: 0; transform: translateY(8px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    @keyframes oc-fade-out {
      from { opacity: 1; transform: translateY(0); }
      to   { opacity: 0; transform: translateY(-4px); }
    }

    @keyframes oc-typing-bounce {
      0%, 60%, 100% { transform: translateY(0); opacity: 0.45; }
      30%           { transform: translateY(-5px); opacity: 1; }
    }

    /* ==========================================================================
       RESPONSIVE & MOBILE
       ========================================================================== */
    /* Tablet — reduced window size */
    @media (max-width: 1024px) and (min-width: 481px) {
      #omnichat-widget,
      #omnichat-widget-root {
        --oc-window-w: 360px;
        --oc-window-h: 560px;
      }
    }

    /* Short viewports on desktop/tablet */
    @media (max-height: 700px) and (min-width: 481px) {
      .oc-window {
        height: calc(100vh - 40px);
        height: calc(100dvh - 40px);
      }
    }

    /* Mobile — launcher shrinks, window fills screen edge-to-edge */
    @media (max-width: 480px) {
      #omnichat-widget,
      #omnichat-widget-root {
        --oc-offset: 16px;
        --oc-launcher: 58px;
      }

      .oc-window,
      #omnichat-widget .oc-window,
      #omnichat-widget-root .oc-window,
      #omnichat-widget-root.pos-bottom-left .oc-window {
        right: 0 !important;
        left: 0 !important;
        bottom: 0 !important;
        top: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        height: 100dvh !important;
        max-width: 100vw !important;
        max-height: 100vh !important;
        max-height: 100dvh !important;
        border-radius: 0 !important;
        transform-origin: center bottom !important;
        transform: translateY(40px) scale(0.98);
      }

      #omnichat-widget.is-open .oc-window,
      #omnichat-widget-root.is-open .oc-window,
      #omnichat-widget-root.pos-bottom-left.is-open .oc-window {
        transform: translateY(0) scale(1) !important;
      }

      .oc-header {
        padding-top: max(18px, env(safe-area-inset-top));
        min-height: 104px;
      }

      .oc-msg-content {
        max-width: 84%;
      }

      .oc-body {
        padding: 18px 14px 12px;
      }

      .oc-footer {
        padding: 10px 12px 8px;
        padding-bottom: max(8px, env(safe-area-inset-bottom));
      }
    }

    body.oc-lock-scroll {
      overflow: hidden !important;
      touch-action: none;
    }

    /* ==========================================================================
       CSAT & RESOLVED STATE (Phase 11C)
       ========================================================================== */
    .oc-resolved-card {
      align-self: center;
      width: 100%;
      max-width: 320px;
      margin: 14px auto 8px auto;
      background: #FFFFFF;
      border: 1px solid #fed7aa;
      border-radius: 16px;
      padding: 16px;
      box-shadow: 0 4px 14px rgba(234, 88, 12, 0.08);
      text-align: center;
      box-sizing: border-box;
      animation: oc-slide-in-left 0.3s ease-out;
    }
    .oc-resolved-title {
      font-size: 13px;
      font-weight: 700;
      color: #9a3412;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin-bottom: 6px;
    }
    .oc-resolved-desc {
      font-size: 12px;
      color: #78716c;
      margin-bottom: 12px;
      line-height: 1.4;
    }
    .oc-csat-stars {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin-bottom: 12px;
    }
    .oc-csat-star-btn {
      background: none;
      border: none;
      padding: 4px;
      font-size: 24px;
      line-height: 1;
      cursor: pointer;
      color: #d1d5db;
      transition: transform 0.15s ease, color 0.15s ease;
    }
    .oc-csat-star-btn:hover,
    .oc-csat-star-btn.is-active {
      color: #f59e0b;
      transform: scale(1.15);
    }
    .oc-csat-comment {
      width: 100%;
      box-sizing: border-box;
      padding: 8px 10px;
      font-size: 12px;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
      resize: none;
      outline: none;
      font-family: inherit;
      color: #1f2937;
      margin-bottom: 10px;
      transition: border-color 0.2s;
    }
    .oc-csat-comment:focus {
      border-color: #ea580c;
    }
    .oc-csat-submit-btn {
      width: 100%;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 700;
      background: #ea580c;
      color: #ffffff;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      transition: background 0.2s, transform 0.1s;
      box-shadow: 0 2px 6px rgba(234, 88, 12, 0.25);
    }
    .oc-csat-submit-btn:hover {
      background: #c2410c;
    }
    .oc-csat-thanks {
      padding: 10px;
      font-size: 13px;
      font-weight: 700;
      color: #15803d;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 10px;
      margin-bottom: 10px;
    }
    .oc-new-chat-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin-top: 8px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      background: #ffffff;
      color: #ea580c;
      border: 1px solid #fed7aa;
      border-radius: 10px;
      cursor: pointer;
      transition: background 0.2s, border-color 0.2s;
    }
    .oc-new-chat-btn:hover {
      background: #fff7ed;
      border-color: #fdba74;
    }

    @media (prefers-reduced-motion: reduce) {
      #omnichat-widget *,
      #omnichat-widget *::before,
      #omnichat-widget *::after,
      #omnichat-widget-root *,
      #omnichat-widget-root *::before,
      #omnichat-widget-root *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
      }
      .oc-launcher {
        animation: none;
      }
    }
  `;
  document.head.appendChild(styleEl);

  // Build Root DOM (namespaced with id="omnichat-widget-root")
  const root = document.createElement('div');
  root.id = 'omnichat-widget-root';
  if (initialPos === 'bottom-left' || initialPos === 'left') {
    root.classList.add('pos-bottom-left');
  }

  root.innerHTML = `
    <!-- Floating Launcher -->
    <button type="button" class="oc-launcher" id="oc-launcher" aria-label="Open chat" aria-expanded="false" aria-controls="oc-window">
      <span class="oc-launcher-icon" id="oc-launcher-icon">${ICONS.chat}</span>
      <span class="oc-launcher-status" aria-hidden="true"></span>
      <span class="oc-launcher-badge" id="oc-badge" aria-live="polite"></span>
    </button>

    <!-- Proactive Card -->
    <div class="oc-proactive-card" id="oc-proactive-card" style="display:none;">
      <button type="button" class="oc-proactive-dismiss" id="oc-proactive-dismiss" aria-label="Dismiss">
        ${ICONS.close}
      </button>
      <div class="oc-proactive-title" id="oc-proactive-title" style="display:none;"></div>
      <div class="oc-proactive-text" id="oc-proactive-text"></div>
      <div class="oc-proactive-actions" id="oc-proactive-actions"></div>
    </div>

    <!-- Chat Window -->
    <section class="oc-window" id="oc-window" role="dialog" aria-modal="false" aria-label="Live chat" aria-hidden="true">
      <header class="oc-header" id="oc-header">
        <div class="oc-header-logo" id="oc-header-logo" aria-hidden="true">${ICONS.logo}</div>
        <div class="oc-header-info">
          <h2 class="oc-header-title" id="oc-header-title">${escapeHtml(config.name)}</h2>
          <div class="oc-header-status">
            <span class="oc-status-dot" id="oc-status-dot" aria-hidden="true"></span>
            <span id="oc-status-text">Online</span>
          </div>
          <p class="oc-header-tagline" id="oc-header-tagline">${escapeHtml(config.tagline)}</p>
        </div>
        <div class="oc-header-actions">
          <button type="button" class="oc-icon-btn" id="oc-minimize" aria-label="Minimize chat" title="Minimize">${ICONS.minimize}</button>
          <button type="button" class="oc-icon-btn" id="oc-close" aria-label="Close chat" title="Close">${ICONS.close}</button>
        </div>
      </header>

      <div id="oc-offline-banner" class="oc-offline-banner" style="display:none;"></div>

      <!-- Pre-Chat Form Card -->
      <div id="oc-prechat-card" class="oc-prechat-card" style="display:none;"></div>

      <div class="oc-body" id="oc-body">
        <div class="oc-messages" id="oc-messages" role="log" aria-live="polite" aria-relevant="additions">
          <span class="oc-date-divider">Today</span>
          <div class="oc-privacy-notice-badge">
            <span>🔒 Messages processed under our <a href="${apiHost}/privacy" target="_blank" rel="noopener">Privacy Notice</a></span>
          </div>
        </div>
        <div class="oc-quick-replies" id="oc-quick-replies" style="display:none;"></div>
      </div>

      <footer class="oc-footer" id="oc-footer">
        <form class="oc-composer" id="oc-form" autocomplete="off">
          <button type="button" class="oc-attach-btn" id="oc-attach" aria-label="Attach a file" title="Attach file">${ICONS.paperclip}</button>
          <input type="file" class="oc-file-input" id="oc-file" accept="image/*,.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
          <label for="oc-input" class="oc-visually-hidden">Type a message</label>
          <input type="text" class="oc-input" id="oc-input" placeholder="Type a message..." maxlength="1000" enterkeyhint="send">
          <button type="submit" class="oc-send-btn" id="oc-send" aria-label="Send message" title="Send">${ICONS.send}</button>
        </form>
        <a class="oc-branding" id="oc-branding" href="${apiHost}/privacy" target="_blank" rel="noopener">
          ${ICONS.zap} Powered by&nbsp;<strong id="oc-branding-name">OmniChat</strong> • <span style="text-decoration: underline;">Privacy</span>
        </a>
      </footer>
    </section>
  `;
  document.body.appendChild(root);

  // DOM Handles
  const launcherEl = document.getElementById('oc-launcher');
  const windowEl = document.getElementById('oc-window');
  const minimizeBtn = document.getElementById('oc-minimize');
  const closeBtn = document.getElementById('oc-close');
  const bodyEl = document.getElementById('oc-body');
  const messagesEl = document.getElementById('oc-messages');
  const quickRepliesContainer = document.getElementById('oc-quick-replies');
  const formEl = document.getElementById('oc-form');
  const inputEl = document.getElementById('oc-input');
  const sendBtn = document.getElementById('oc-send');
  const badgeEl = document.getElementById('oc-badge');
  const attachBtn = document.getElementById('oc-attach');
  const fileInputEl = document.getElementById('oc-file');
  const prechatCard = document.getElementById('oc-prechat-card');
  const offlineBanner = document.getElementById('oc-offline-banner');
  const titleEl = document.getElementById('oc-header-title');
  const taglineEl = document.getElementById('oc-header-tagline');
  const statusTextEl = document.getElementById('oc-status-text');
  const logoEl = document.getElementById('oc-header-logo');
  const brandingNameEl = document.getElementById('oc-branding-name');
  const proactiveCardEl = document.getElementById('oc-proactive-card');
  const proactiveTitleEl = document.getElementById('oc-proactive-title');
  const proactiveTextEl = document.getElementById('oc-proactive-text');
  const proactiveActionsEl = document.getElementById('oc-proactive-actions');
  const proactiveDismissEl = document.getElementById('oc-proactive-dismiss');

  let currentAttachment = null;
  let currentProactiveId = null;

  // Emit helper for events
  function emit(event, payload) {
    (eventListeners[event] || []).forEach(function (fn) {
      try { fn(payload); } catch (e) { console.error('[OmniChat] Listener error:', e); }
    });
    root.dispatchEvent(new CustomEvent(`omnichat:${event}`, { detail: payload, bubbles: true }));
  }

  function scrollToBottom(smooth = true) {
    if (!bodyEl) return;
    requestAnimationFrame(function () {
      bodyEl.scrollTo({ top: bodyEl.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    });
  }

  const isMobile = () => window.matchMedia('(max-width: 480px)').matches;

  function syncViewportHeight() {
    if (!isMobile() || !isOpen) {
      windowEl.style.height = '';
      return;
    }
    const vv = window.visualViewport;
    if (vv) {
      windowEl.style.height = `${Math.round(vv.height)}px`;
      scrollToBottom(false);
    }
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncViewportHeight);
  }
  window.addEventListener('resize', syncViewportHeight);
  window.matchMedia('(max-width: 480px)').addEventListener('change', () => {
    if (isOpen && isMobile()) document.body.classList.add('oc-lock-scroll');
    else document.body.classList.remove('oc-lock-scroll');
    syncViewportHeight();
  });

  // Load configuration from API
  async function loadConfig() {
    try {
      const res = await fetch(`${apiHost}/api/widget/config/${encodeURIComponent(siteId)}`);
      if (res.status === 403) {
        const errData = await res.json().catch(() => ({}));
        if (errData.restricted) {
          root.style.display = 'none';
          return;
        }
      }
      if (res.ok) {
        const data = await res.json();
        config = Object.assign({}, config, data);
        applyConfig();
      }
    } catch (e) {
      console.warn('[OmniChat] Could not load remote widget config:', e);
    }
  }

  // Graceful Header Logo Renderer (Failsafe & Zero Broken Icon)
  function renderHeaderLogo(logoUrl, brandName) {
    if (!logoEl) return;
    logoEl.innerHTML = '';

    const fallbackSvg = () => {
      logoEl.innerHTML = ICONS.logo;
    };

    if (!logoUrl || typeof logoUrl !== 'string' || !logoUrl.trim()) {
      fallbackSvg();
      return;
    }

    const trimmedUrl = logoUrl.trim();

    // Preload image in memory so broken image icon NEVER renders in the DOM
    const testImg = new Image();
    testImg.onload = function () {
      logoEl.innerHTML = '';
      const displayImg = document.createElement('img');
      displayImg.src = trimmedUrl;
      displayImg.alt = ''; // Empty string so raw alt text never shows if image fails later
      displayImg.style.width = '100%';
      displayImg.style.height = '100%';
      displayImg.style.objectFit = 'contain';
      displayImg.style.display = 'block';
      logoEl.appendChild(displayImg);
    };
    testImg.onerror = function () {
      fallbackSvg();
    };

    // Show fallback icon immediately while preloading
    logoEl.innerHTML = ICONS.logo;
    testImg.src = trimmedUrl;
  }

  function applyConfig() {
    const wc = config.widgetConfig || {};

    const primaryColor = wc.primaryColor || config.widgetColor || '#ea580c';
    const headerBg = wc.headerColor || primaryColor;
    const pos = wc.launcherPosition || config.position || 'bottom-right';
    const bRadius = wc.borderRadius !== undefined ? wc.borderRadius : 22;

    // Save cached values
    safeStorage.setItem(STORAGE_KEY_COLOR, primaryColor);
    safeStorage.setItem(STORAGE_KEY_POS, pos);

    // Compute gradient colors for header & primary surfaces
    let lightColor = '#fb923c';
    let darkColor = '#c2410c';
    if (primaryColor !== '#ea580c') {
      lightColor = primaryColor;
      darkColor = primaryColor;
    }

    root.style.setProperty('--oc-primary', primaryColor);
    root.style.setProperty('--oc-primary-dark', darkColor);
    root.style.setProperty('--oc-primary-light', lightColor);
    root.style.setProperty('--oc-header-bg-start', headerBg === primaryColor ? lightColor : headerBg);
    root.style.setProperty('--oc-header-bg-end', headerBg === primaryColor ? darkColor : headerBg);
    root.style.setProperty('--oc-radius', `${bRadius}px`);

    // Launcher size
    const lSize = wc.launcherSize || 'medium';
    if (lSize === 'small') {
      root.style.setProperty('--oc-launcher', '56px');
    } else if (lSize === 'large') {
      root.style.setProperty('--oc-launcher', '72px');
    } else {
      root.style.setProperty('--oc-launcher', '64px');
    }

    // Position class
    if (pos === 'bottom-left' || pos === 'left') {
      root.classList.add('pos-bottom-left');
    } else {
      root.classList.remove('pos-bottom-left');
    }

    // Header branding
    const brandName = wc.brandName || config.name || 'OmniChat';
    titleEl.textContent = brandName;
    windowEl.setAttribute('aria-label', `${brandName} live chat`);
    if (brandingNameEl) brandingNameEl.textContent = brandName;

    const sub = wc.subtitle || config.tagline || (config.isAgentOnline !== false ? 'Reply in 2 min' : 'Chat • Automate • Grow');
    taglineEl.textContent = sub;

    // Header Logo with rock-solid fallback
    const logoUrl = wc.logoUrl || config.workspaceLogo;
    renderHeaderLogo(logoUrl, brandName);

    // Placeholder
    if (wc.placeholderText) {
      inputEl.placeholder = wc.placeholderText;
    }

    // Online Status & Offline Behavior (Phase 11D: all offlineBehavior modes now respected)
    const isOnline = config.isAgentOnline !== false;
    statusTextEl.textContent = isOnline ? 'Online' : 'Offline';

    if (!isOnline) {
      const behavior = wc.offlineBehavior || 'keep_visible';

      if (behavior === 'hide_widget') {
        // Completely hide the widget when all agents are offline
        if (launcherEl) launcherEl.style.display = 'none';
        if (windowEl) windowEl.style.display = 'none';
        root.style.display = 'none';
      } else {
        // Ensure widget is visible for all other modes
        root.style.display = '';
        if (launcherEl) launcherEl.style.display = '';

        if ((behavior === 'show_offline_message' || behavior === 'allow_messages') && offlineBanner) {
          // show_offline_message: banner + input still accessible
          // allow_messages: banner shown but messages still go through to inbox
          offlineBanner.innerHTML = `<span>⚠️</span> <span>${escapeHtml(wc.offlineMessage || 'We are currently offline. Leave a message and we\'ll reply soon.')}</span>`;
          offlineBanner.style.display = 'flex';
        } else if (offlineBanner) {
          // keep_visible or show_contact_form: no banner
          offlineBanner.style.display = 'none';
        }
      }
    } else {
      // Agents online: always fully visible, no offline banner
      root.style.display = '';
      if (launcherEl) launcherEl.style.display = '';
      if (offlineBanner) offlineBanner.style.display = 'none';
    }


    // Pre-chat configuration
    const isPreChatEnabled = Boolean(wc.preChatEnabled || wc.preChatForm?.enabled);
    const storedVisitor = safeStorage.getItem(STORAGE_KEY_VISITOR);
    let vData = null;
    if (storedVisitor) {
      try { vData = JSON.parse(storedVisitor); } catch (e) {}
    }
    const hasVisitorIdentity = Boolean(visitor?.email || vData?.email);

    if (isPreChatEnabled && !hasVisitorIdentity) {
      renderPreChatForm();
    } else {
      showConversationState();
    }

    // Phase 10H: NEVER automatically open the full chat window simply because the website loaded.
    // The full chat window remains CLOSED.
    // If proactive nudge/automation is enabled and not user-closed or dismissed, show small nudge popup.
    if (!isOpen && !userExplicitlyClosed && !isNudgeDismissed) {
      const isProactiveEnabled = wc.proactiveChat?.enabled !== false && wc.proactiveChatEnabled !== false;
      if (isProactiveEnabled) {
        const delay = wc.proactiveNudgeDelaySeconds ? wc.proactiveNudgeDelaySeconds * 1000 : 600;
        if (autoOpenTimer) clearTimeout(autoOpenTimer);
        autoOpenTimer = setTimeout(function () {
          if (!isOpen && !userExplicitlyClosed && !isNudgeDismissed) {
            showProactiveCard({
              title: 'Need help?',
              message: 'Do you need help?',
              buttons: [
                { label: 'Yes', action: 'open_chat' },
                { label: 'No', action: 'dismiss' },
              ],
            });
          }
        }, delay);
      }
    }
  }

  // Pre-Chat Form (Content-Aware, Professional SaaS Onboarding Card)
  function renderPreChatForm() {
    windowEl.classList.add('oc-state-prechat');
    if (prechatCard) prechatCard.style.display = 'flex';
    if (bodyEl) bodyEl.style.display = 'none';
    const footerEl = document.getElementById('oc-footer');
    if (footerEl) footerEl.style.display = 'none';

    const wc = config.widgetConfig || {};
    let title = wc.preChatTitle || wc.preChatForm?.title || 'Start a conversation';
    if (title === 'Start here' || !title.trim()) title = 'Start a conversation';

    let desc = wc.preChatMessage || wc.preChatForm?.description || 'Tell us a little about yourself';
    if (desc === 'Fill details' || !desc.trim()) desc = 'Tell us a little about yourself';

    let btnText = wc.preChatSubmitText || wc.preChatForm?.submitButtonText || 'Start Chat';
    if (btnText === 'Go' || !btnText.trim()) btnText = 'Start Chat';

    const rawFields = wc.preChatFields || wc.preChatForm?.fields || [
      { id: 'name', label: 'Full Name', type: 'text', required: true, enabled: true },
      { id: 'email', label: 'Work Email', type: 'email', required: true, enabled: true },
    ];

    const fields = rawFields.filter(f => f.enabled !== false);

    prechatCard.innerHTML = `
      <div class="oc-prechat-header">
        <div class="oc-prechat-title">${escapeHtml(title)}</div>
        <div class="oc-prechat-desc">${escapeHtml(desc)}</div>
      </div>
      <form class="oc-prechat-form" id="oc-prechat-form" novalidate autocomplete="on">
        ${fields.map(f => {
          const isReq = Boolean(f.required);
          let placeholder = '';
          if (f.id === 'name') placeholder = 'Enter your name';
          else if (f.id === 'email') placeholder = 'Enter your email';
          else if (f.id === 'phone') placeholder = 'Enter your phone number';
          else if (f.id === 'company') placeholder = 'Enter your company';
          else placeholder = `Enter your ${f.label.toLowerCase()}`;

          return `
            <div class="oc-prechat-field">
              <label class="oc-prechat-label" for="oc-prechat-${escapeHtml(f.id)}">
                <span>${escapeHtml(f.label)}</span>
                ${isReq ? '<span class="oc-prechat-req" aria-hidden="true">*</span>' : ''}
              </label>
              <input
                type="${escapeHtml(f.type || 'text')}"
                id="oc-prechat-${escapeHtml(f.id)}"
                name="${escapeHtml(f.id)}"
                class="oc-prechat-input"
                placeholder="${escapeHtml(placeholder)}"
                ${isReq ? 'data-required="true"' : ''}
                autocomplete="${f.id === 'name' ? 'name' : (f.id === 'email' ? 'email' : 'off')}"
              >
              <div class="oc-prechat-error-msg" id="oc-err-${escapeHtml(f.id)}" style="display:none;"></div>
            </div>
          `;
        }).join('')}
        <div class="oc-prechat-field oc-prechat-consent-row">
          <label class="oc-prechat-consent-label" for="oc-prechat-consent">
            <input type="checkbox" id="oc-prechat-consent" name="privacyConsent" checked class="oc-prechat-checkbox">
            <span class="oc-prechat-consent-text">I consent to the collection and processing of my chat conversation and contact details in accordance with the <a href="${apiHost}/privacy" target="_blank" rel="noopener">Privacy Notice</a> (DPDP Act, 2023).</span>
          </label>
          <div class="oc-prechat-error-msg" id="oc-err-consent" style="display:none;"></div>
        </div>
        <button type="submit" class="oc-prechat-btn" id="oc-prechat-submit-btn">
          <span>${escapeHtml(btnText)}</span>
          ${ICONS.arrowRight}
        </button>
      </form>
      <div class="oc-prechat-footer">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        <span>End-to-end encrypted session</span>
      </div>
    `;

    const pForm = document.getElementById('oc-prechat-form');
    if (pForm) {
      pForm.querySelectorAll('.oc-prechat-input').forEach(input => {
        input.addEventListener('input', function () {
          this.classList.remove('oc-input-error');
          const errEl = document.getElementById(`oc-err-${this.name}`);
          if (errEl) errEl.style.display = 'none';
        });
      });

      const consentBox = document.getElementById('oc-prechat-consent');
      if (consentBox) {
        consentBox.addEventListener('change', function () {
          const errEl = document.getElementById('oc-err-consent');
          if (errEl) errEl.style.display = 'none';
        });
      }

      pForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        let hasError = false;

        fields.forEach(f => {
          const input = pForm.querySelector(`[name="${f.id}"]`);
          const errEl = document.getElementById(`oc-err-${f.id}`);
          if (!input) return;
          const val = (input.value || '').trim();

          if (f.required && !val) {
            input.classList.add('oc-input-error');
            if (errEl) {
              errEl.textContent = `${f.label} is required`;
              errEl.style.display = 'block';
            }
            if (!hasError) input.focus();
            hasError = true;
          } else if (f.type === 'email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
            input.classList.add('oc-input-error');
            if (errEl) {
              errEl.textContent = 'Please enter a valid email address';
              errEl.style.display = 'block';
            }
            if (!hasError) input.focus();
            hasError = true;
          }
        });

        const consentCheck = pForm.querySelector('[name="privacyConsent"]');
        if (consentCheck && !consentCheck.checked) {
          const errEl = document.getElementById('oc-err-consent');
          if (errEl) {
            errEl.textContent = 'You must accept the Privacy Notice to start a conversation';
            errEl.style.display = 'block';
          }
          hasError = true;
        }

        if (hasError) return;

        const formData = new FormData(pForm);
        const nameVal = (formData.get('name') || '').trim();
        const emailVal = (formData.get('email') || '').trim();

        const submitBtn = document.getElementById('oc-prechat-submit-btn');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.innerHTML = `<span>Starting Chat...</span>`;
        }

        try {
          await initSession(String(nameVal), String(emailVal));
        } catch (err) {
          console.warn('[OmniChat] Pre-chat init error:', err);
        }

        showConversationState();
      });
    }
  }

  function showConversationState() {
    windowEl.classList.remove('oc-state-prechat');
    if (prechatCard) prechatCard.style.display = 'none';
    if (bodyEl) bodyEl.style.display = 'block';
    const footerEl = document.getElementById('oc-footer');
    if (footerEl) footerEl.style.display = 'block';
    renderMessages();
    scrollToBottom(false);
  }

  // Session Initialization
  async function initSession(customName, customEmail) {
    try {
      const storedVisitor = safeStorage.getItem(STORAGE_KEY_VISITOR);
      let vData = null;
      if (storedVisitor) {
        try { vData = JSON.parse(storedVisitor); } catch (e) {}
      }

      const payload = {
        siteId,
        visitorId: vData?.id,
        name: customName || vData?.name || 'Visitor',
        email: customEmail || vData?.email,
        currentPage: window.location.pathname,
        pageTitle: document.title,
        browser: navigator.userAgent,
        device: window.innerWidth <= 480 ? 'mobile' : (window.innerWidth <= 1024 ? 'tablet' : 'desktop'),
      };

      const res = await fetch(`${apiHost}/api/widget/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        visitor = data.visitor;
        conversation = data.conversation;
        messages = data.messages || [];

        if (conversation && conversation.status === 'closed') {
          isConversationResolved = true;
        } else {
          isConversationResolved = false;
        }

        safeStorage.setItem(STORAGE_KEY_VISITOR, JSON.stringify(visitor));
        safeStorage.setItem(STORAGE_KEY_CONV, conversation?.id || '');

        connectWebSocket();
        renderMessages();
        return true;
      }
    } catch (e) {
      console.warn('[OmniChat] Session init error:', e);
    }
    return false;
  }

  // WebSocket Connection
  function connectWebSocket() {
    if (!visitor || !conversation) return;
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;

    try {
      socket = new WebSocket(wsUrl);

      socket.onopen = function () {
        socket.send(JSON.stringify({
          event: 'visitor:join',
          data: {
            siteId,
            visitorId: visitor.id,
            conversationId: conversation.id,
            isTestData,
          },
        }));
      };

      socket.onmessage = function (e) {
        try {
          const payload = JSON.parse(e.data);
          const type = payload.event || payload.type;
          const data = payload.data || {};

          if (type === 'message:new' || type === 'message') {
            const msg = data.message || data;
            if (!msg || !msg.text) return;

            // Reconcile optimistic visitor message
            if (msg.senderType === 'visitor') {
              const optIdx = messages.findIndex(m => m.clientMsgId && (m.clientMsgId === msg.clientMsgId || m.text === msg.text));
              if (optIdx !== -1) {
                messages[optIdx] = msg;
                renderMessages();
                return;
              }
            }

            // Deduplicate
            if (msg.id && seenMsgIds.has(msg.id)) return;
            if (msg.id) seenMsgIds.add(msg.id);

            if (!messages.some(m => m.id === msg.id)) {
              messages.push(msg);
              renderMessages();

              // When an authoritative response arrives, clear AI typing
              if (msg.senderType === 'bot' || msg.senderType === 'agent') {
                aiTyping.isTyping = false;
                if (aiTypingTimeout) clearTimeout(aiTypingTimeout);
                if (msg.senderType === 'agent') {
                  humanTyping.isTyping = false;
                  if (humanTypingTimeout) clearTimeout(humanTypingTimeout);
                }
                renderTyping();
              }

              if (!isOpen) {
                unreadCount++;
                updateBadge();
                playNotificationChime();
              }
            }
          } else if (
            type === 'agent:typing' ||
            type === 'typing:agent' ||
            type === 'agent_typing_start' ||
            type === 'agent_typing_stop' ||
            type === 'ai_typing_start' ||
            type === 'ai_typing_stop' ||
            type === 'ai_typing'
          ) {
            const evt = (payload && payload.event) || data.event || type;
            const incomingType = data.typingType || (evt.includes('ai') ? 'ai' : 'agent');
            const isTyping = data.isTyping !== undefined
              ? Boolean(data.isTyping)
              : (evt === 'ai_typing_start' || evt === 'agent_typing_start');

            if (incomingType === 'ai' || evt.startsWith('ai_typing')) {
              aiTyping.isTyping = isTyping;
              aiTyping.name = data.agentName || 'AI Assistant';
              if (aiTypingTimeout) clearTimeout(aiTypingTimeout);
              if (isTyping) {
                aiTypingTimeout = setTimeout(function () {
                  aiTyping.isTyping = false;
                  renderTyping();
                }, 10000);
              }
            } else {
              humanTyping.isTyping = isTyping;
              humanTyping.name = data.agentName || 'Support Agent';
              humanTyping.avatar = data.agentAvatar || null;
              if (humanTypingTimeout) clearTimeout(humanTypingTimeout);
              if (isTyping) {
                humanTypingTimeout = setTimeout(function () {
                  humanTyping.isTyping = false;
                  renderTyping();
                }, 6000);
              }
            }
            renderTyping();
          } else if (type === 'automation:show' || type === 'automation:proactive_chat') {
            showProactiveCard(data);
          } else if (type === 'conversation:resolved' || type === 'conversation_resolved') {
            isConversationResolved = true;
            csatSubmitted = false;
            selectedRating = 0;
            renderMessages();
          } else if (type === 'conversation:reopened') {
            isConversationResolved = false;
            renderMessages();
          } else if (type === 'visitor:updated' || type === 'visitor:sync') {
            const upVis = data.visitor || data;
            if (upVis && upVis.name) {
              visitor = { ...(visitor || {}), ...upVis };
              safeStorage.setItem(STORAGE_KEY_VISITOR, JSON.stringify(visitor));
            }
          }
        } catch (err) {
          console.warn('[OmniChat] Socket message error:', err);
        }
      };

      socket.onclose = function () {
        setTimeout(function () {
          if (isOpen || messages.length > 0) connectWebSocket();
        }, 5000);
      };
    } catch (e) {
      console.warn('[OmniChat] WebSocket error:', e);
    }
  }

  // Render Messages
  function renderMessages() {
    messagesEl.innerHTML = '<span class="oc-date-divider">Today</span>';

    // Welcome message if thread is empty
    if (messages.length === 0) {
      const welcomeText = config.welcomeMessage || config.widgetConfig?.welcomeMessage || 'Hi! 👋 How can we help you today?';
      appendMessageElement({
        from: 'bot',
        text: welcomeText,
        time: formatTime(new Date()),
      });
      renderQuickReplies();
    } else {
      messages.forEach(function (msg) {
        const isUser = msg.senderType === 'visitor';
        const isBot = msg.senderType === 'bot' || msg.senderType === 'agent';
        appendMessageElement({
          from: isUser ? 'user' : (isBot ? 'bot' : 'system'),
          text: msg.text,
          time: formatTime(msg.timestamp || new Date()),
          attachment: msg.attachment,
          senderAvatar: msg.senderAvatar,
          senderName: msg.senderName,
          senderType: msg.senderType,
        });
      });

      // Quick replies visible if only 1 welcome message exists
      if (messages.length <= 1) {
        renderQuickReplies();
      } else {
        removeQuickReplies(true);
      }
    }

    // Phase 11C: Render Resolved Banner & CSAT Rating Card
    if (isConversationResolved) {
      renderResolvedCard();
    }

    renderTyping();
    scrollToBottom(true);
  }

  // Phase 11C: Resolved Card & CSAT Rating Prompt
  function renderResolvedCard() {
    const card = document.createElement('div');
    card.className = 'oc-resolved-card';
    card.id = 'oc-resolved-card';

    if (csatSubmitted) {
      card.innerHTML = `
        <div class="oc-resolved-title">
          <span>✓</span> Conversation Ended
        </div>
        <div class="oc-csat-thanks">
          Thank you for your feedback! ⭐
        </div>
        <button type="button" class="oc-new-chat-btn" id="oc-start-new-chat">
          Start a new conversation
        </button>
      `;
    } else {
      let starsHtml = '';
      for (let s = 1; s <= 5; s++) {
        const activeClass = s <= selectedRating ? ' is-active' : '';
        starsHtml += `<button type="button" class="oc-csat-star-btn${activeClass}" data-rating="${s}" aria-label="${s} stars">★</button>`;
      }

      card.innerHTML = `
        <div class="oc-resolved-title">
          This conversation has ended
        </div>
        <div class="oc-resolved-desc">
          How satisfied were you with our support?
        </div>
        <div class="oc-csat-stars" id="oc-csat-stars">
          ${starsHtml}
        </div>
        <textarea class="oc-csat-comment" id="oc-csat-comment" placeholder="Optional comments..." rows="2"></textarea>
        <button type="button" class="oc-csat-submit-btn" id="oc-csat-submit">Submit Feedback</button>
        <div>
          <button type="button" class="oc-new-chat-btn" id="oc-start-new-chat">
            Start a new conversation
          </button>
        </div>
      `;
    }

    messagesEl.appendChild(card);

    const starBtns = card.querySelectorAll('.oc-csat-star-btn');
    starBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedRating = Number(btn.getAttribute('data-rating'));
        starBtns.forEach(function (b) {
          const r = Number(b.getAttribute('data-rating'));
          if (r <= selectedRating) b.classList.add('is-active');
          else b.classList.remove('is-active');
        });
      });
      btn.addEventListener('mouseenter', function () {
        const hoverRating = Number(btn.getAttribute('data-rating'));
        starBtns.forEach(function (b) {
          const r = Number(b.getAttribute('data-rating'));
          if (r <= hoverRating) b.classList.add('is-active');
          else b.classList.remove('is-active');
        });
      });
    });

    const starsWrap = card.querySelector('#oc-csat-stars');
    if (starsWrap) {
      starsWrap.addEventListener('mouseleave', function () {
        starBtns.forEach(function (b) {
          const r = Number(b.getAttribute('data-rating'));
          if (r <= selectedRating) b.classList.add('is-active');
          else b.classList.remove('is-active');
        });
      });
    }

    const submitBtn = card.querySelector('#oc-csat-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        if (!selectedRating) selectedRating = 5;
        const commentEl = card.querySelector('#oc-csat-comment');
        const comment = commentEl ? commentEl.value.trim() : '';
        submitCsatRating(selectedRating, comment);
        csatSubmitted = true;
        renderMessages();
      });
    }

    const newChatBtn = card.querySelector('#oc-start-new-chat');
    if (newChatBtn) {
      newChatBtn.addEventListener('click', function () {
        startNewConversation();
      });
    }
  }

  function submitCsatRating(rating, comment) {
    if (!conversation) return;
    const cid = conversation.id;
    const vid = visitor ? visitor.id : (conversation.visitorId || '');

    fetch(`${apiHost}/api/widget/csat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-visitor-id': vid,
      },
      body: JSON.stringify({
        conversationId: cid,
        visitorId: vid,
        rating: rating,
        comment: comment || undefined,
      }),
    }).catch(function (err) {
      console.warn('[OmniChat] CSAT REST submission error:', err);
    });

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        event: 'csat:submit',
        data: {
          conversationId: cid,
          visitorId: vid,
          rating: rating,
          comment: comment || undefined,
        },
      }));
    }
  }

  async function startNewConversation() {
    isConversationResolved = false;
    csatSubmitted = false;
    selectedRating = 0;
    messages = [];
    conversation = null;
    safeStorage.removeItem(STORAGE_KEY_CONV);

    // Immediately restore composer & clear old resolved messages
    showConversationState();
    messagesEl.innerHTML = '<span class="oc-date-divider">Today</span>';
    const inputEl = document.getElementById('oc-input');
    if (inputEl) inputEl.focus();

    try {
      const storedVisitor = safeStorage.getItem(STORAGE_KEY_VISITOR);
      let vData = null;
      if (storedVisitor) {
        try { vData = JSON.parse(storedVisitor); } catch (e) {}
      }

      const res = await fetch(`${apiHost}/api/widget/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId,
          visitorId: vData?.id,
          startNew: true,
          forceNew: true,
          name: vData?.name || 'Visitor',
          currentPage: window.location.pathname,
          pageTitle: document.title,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        visitor = data.visitor;
        conversation = data.conversation;
        messages = data.messages || [];
        safeStorage.setItem(STORAGE_KEY_CONV, conversation?.id || '');
        connectWebSocket();
      }
    } catch (e) {
      console.warn('[OmniChat] Error starting new conversation:', e);
    }
    renderMessages();
    showConversationState();
  }

  function openLightbox(src) {
    if (!src) return;
    let lightbox = document.getElementById('oc-lightbox-modal');
    if (!lightbox) {
      lightbox = document.createElement('div');
      lightbox.id = 'oc-lightbox-modal';
      lightbox.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999999999;display:flex;align-items:center;justify-content:center;padding:16px;cursor:zoom-out;backdrop-filter:blur(2px);';
      lightbox.innerHTML = `
        <div style="position:relative;max-width:90vw;max-height:90vh;display:flex;align-items:center;justify-content:center;">
          <img id="oc-lightbox-img" src="" style="max-width:100%;max-height:85vh;border-radius:12px;box-shadow:0 20px 40px rgba(0,0,0,0.5);object-fit:contain;" alt="Preview" />
          <button type="button" style="position:absolute;top:-36px;right:0;background:none;border:none;color:#fff;font-size:24px;cursor:pointer;line-height:1;">✕</button>
        </div>
      `;
      lightbox.addEventListener('click', function () {
        lightbox.style.display = 'none';
      });
      document.body.appendChild(lightbox);
    }
    const imgEl = lightbox.querySelector('#oc-lightbox-img');
    if (imgEl) imgEl.src = src;
    lightbox.style.display = 'flex';
  }

  function appendMessageElement({ from, text, time, attachment, senderAvatar, senderName }) {
    const row = document.createElement('article');
    row.className = `oc-msg oc-msg--${from}`;

    let attachmentHtml = '';
    if (attachment) {
      const imgUrl = attachment.dataUrl || attachment.url;
      const isImg = Boolean(
        imgUrl && (
          (attachment.type && attachment.type.startsWith('image/')) ||
          imgUrl.startsWith('data:image/') ||
          /\.(png|jpe?g|webp|gif)($|\?)/i.test(imgUrl)
        )
      );

      if (isImg) {
        attachmentHtml = `
          <div class="oc-attachment-img-wrap" style="margin-bottom:6px;">
            <img src="${escapeHtml(imgUrl)}" class="oc-attachment-preview" alt="${escapeHtml(attachment.name || 'Attachment')}" style="max-width:100%;max-height:200px;border-radius:10px;cursor:pointer;display:block;object-fit:cover;border:1px solid rgba(0,0,0,0.08);" data-lightbox="${escapeHtml(imgUrl)}" />
          </div>
        `;
      } else {
        attachmentHtml = `
          <div class="oc-attachment">
            <span class="oc-attachment-icon">${ICONS.file}</span>
            <div>
              <div class="oc-attachment-name">${escapeHtml(attachment.name || 'Document')}</div>
              <div class="oc-attachment-size">${formatBytes(attachment.size)}</div>
            </div>
          </div>
        `;
      }
    }

    const stamp = time || formatTime(new Date());
    let bodyContent = '';
    if (attachmentHtml) bodyContent += attachmentHtml;
    if (text) {
      bodyContent += (bodyContent ? `<div style="margin-top:6px;">` : `<div>`) + escapeHtml(text) + `</div>`;
    }

    const metaHtml = from === 'user'
      ? `<span class="oc-msg-meta">${escapeHtml(stamp)} ${ICONS.check}</span>`
      : `<span class="oc-msg-meta">${escapeHtml(stamp)}</span>`;

    if (from === 'bot') {
      const avatarHtml = senderAvatar
        ? `<div class="oc-avatar" aria-hidden="true" style="overflow:hidden;background:#f97316;"><img src="${escapeHtml(senderAvatar)}" style="width:100%;height:100%;object-fit:cover;" alt="${escapeHtml(senderName || 'Agent')}" /></div>`
        : `<div class="oc-avatar" aria-hidden="true">${ICONS.bot}</div>`;
      row.innerHTML = `
        ${avatarHtml}
        <div class="oc-msg-content">
          <div class="oc-bubble">${bodyContent}</div>
          ${metaHtml}
        </div>
      `;
    } else if (from === 'user') {
      row.innerHTML = `
        <div class="oc-msg-content">
          <div class="oc-bubble">${bodyContent}</div>
          ${metaHtml}
        </div>
      `;
    } else {
      row.innerHTML = `<div class="oc-bubble">${escapeHtml(text)}</div>`;
    }

    // Attach lightbox click if image
    const imgInBubble = row.querySelector('img[data-lightbox]');
    if (imgInBubble) {
      imgInBubble.addEventListener('click', function () {
        openLightbox(imgInBubble.getAttribute('data-lightbox'));
      });
    }

    messagesEl.appendChild(row);
    scrollToBottom();
    return row;
  }

  // Quick Replies
  function renderQuickReplies(customLabels) {
    removeQuickReplies(true);
    const wc = config.widgetConfig || {};
    const replies = customLabels || wc.quickReplies || config.quickReplies || ['Pricing', 'Features', 'Talk to Agent'];

    if (!replies || replies.length === 0) return;

    const wrap = document.createElement('div');
    wrap.className = 'oc-quick-replies';
    wrap.setAttribute('aria-label', 'Quick replies');

    replies.forEach(function (replyText) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'oc-quick-reply';
      btn.textContent = replyText;
      btn.addEventListener('click', function () {
        removeQuickReplies();
        sendMessage(replyText);
      });
      wrap.appendChild(btn);
    });

    messagesEl.appendChild(wrap);
    quickRepliesEl = wrap;
    scrollToBottom();
  }

  function removeQuickReplies(immediate) {
    if (!quickRepliesEl) return;
    const el = quickRepliesEl;
    quickRepliesEl = null;
    if (immediate) { el.remove(); return; }
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 200);
  }

  // Typing Indicator (Phase 10H: Real-Time Human Agent & AI Presence)
  function renderTyping() {
    if (typingEl) {
      typingEl.remove();
      typingEl = null;
    }

    // Strict Precedence: Human agent typing overrides AI typing
    const isHumanActive = Boolean(humanTyping && humanTyping.isTyping);
    const isAiActive = !isHumanActive && Boolean(aiTyping && aiTyping.isTyping);

    if (isHumanActive || isAiActive) {
      const row = document.createElement('article');
      row.id = 'oc-typing-indicator';
      row.className = 'oc-msg oc-msg--bot oc-typing';

      const labelText = isHumanActive
        ? (humanTyping.name ? `${humanTyping.name} is typing...` : 'Support Agent is typing...')
        : 'AI is typing...';

      let avatarHtml = `<div class="oc-avatar" aria-hidden="true">${ICONS.bot}</div>`;
      if (isHumanActive) {
        if (humanTyping.avatar) {
          avatarHtml = `<div class="oc-avatar" aria-hidden="true" style="overflow:hidden;background:#f97316;"><img src="${escapeHtml(humanTyping.avatar)}" style="width:100%;height:100%;object-fit:cover;" alt="" /></div>`;
        } else {
          avatarHtml = `<div class="oc-avatar" aria-hidden="true" style="background:linear-gradient(135deg, #fb923c, #ea580c);color:#ffffff;">${ICONS.agent}</div>`;
        }
      }

      row.setAttribute('aria-label', labelText);
      row.innerHTML = `
        ${avatarHtml}
        <div class="oc-msg-content">
          <div class="oc-bubble" aria-label="${escapeHtml(labelText)}" style="display:inline-flex;align-items:center;gap:6px;">
            <span style="font-size:12px;font-weight:500;color:#64748b;margin-right:2px;">${escapeHtml(labelText)}</span>
            <span class="oc-typing-dot"></span>
            <span class="oc-typing-dot"></span>
            <span class="oc-typing-dot"></span>
          </div>
        </div>
      `;
      messagesEl.appendChild(row);
      typingEl = row;
      scrollToBottom();
    }
  }

  // Send Message
  async function sendMessage(text) {
    if ((!text || !text.trim()) && !currentAttachment) return;

    if (!visitor || !conversation) {
      const ok = await initSession();
      if (!ok) return;
    }

    const trimmedText = (text || '').trim();
    const now = new Date().toISOString();
    const clientMsgId = 'cmsg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);

    const payload = {
      siteId,
      visitorId: visitor.id,
      conversationId: conversation.id,
      text: trimmedText,
      senderName: visitor.name || 'You',
      clientMsgId,
      attachment: currentAttachment,
    };

    // Optimistic UI update
    const optimisticMsg = {
      id: 'temp_' + clientMsgId,
      conversationId: conversation.id,
      siteId,
      senderType: 'visitor',
      senderId: visitor.id,
      senderName: visitor.name || 'You',
      text: trimmedText,
      timestamp: now,
      clientMsgId,
      attachment: currentAttachment,
    };

    messages.push(optimisticMsg);
    currentAttachment = null;
    renderMessages();

    inputEl.value = '';
    updateSendState();

    // Send through WebSocket or fallback to HTTP
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        event: 'message:send',
        data: payload,
      }));
    } else {
      fetch(`${apiHost}/api/widget/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(function () {});
    }

    emit('message', { text: trimmedText });
  }

  // Proactive Cards
  function showProactiveCard(data) {
    if (isOpen || !data || !data.message) return;
    if (userExplicitlyClosed || isNudgeDismissed) return;

    widgetState = 'closed_nudge';
    currentProactiveId = data.automationId || 'proactive_default';
    if (data.title) {
      proactiveTitleEl.textContent = data.title;
      proactiveTitleEl.style.display = 'block';
    } else {
      proactiveTitleEl.style.display = 'none';
    }

    proactiveTextEl.textContent = data.message;
    proactiveActionsEl.innerHTML = '';

    const buttons = data.buttons || [
      { label: 'Yes', action: 'open_chat' },
      { label: 'No', action: 'dismiss' },
    ];

    buttons.forEach(function (btn, idx) {
      const bEl = document.createElement('button');
      bEl.type = 'button';
      bEl.className = `oc-proactive-btn ${idx === 0 ? 'primary' : 'secondary'}`;
      bEl.textContent = btn.label;
      bEl.addEventListener('click', function () {
        proactiveCardEl.style.display = 'none';
        if (btn.action === 'open_chat' || btn.action === 'custom_message') {
          openWidget();
          if (btn.payload) sendMessage(btn.payload);
        } else {
          isNudgeDismissed = true;
          safeSessionStorage.setItem(STORAGE_KEY_NUDGE_DISMISSED, 'true');
          widgetState = 'closed_hidden';
        }
      });
      proactiveActionsEl.appendChild(bEl);
    });

    proactiveCardEl.style.display = 'block';
    playNotificationChime();
  }

  function updateSendState() {
    sendBtn.disabled = inputEl.value.trim().length === 0 && !currentAttachment;
  }

  // Open / Close / Minimize handlers
  function openWidget() {
    if (isOpen) return;
    isOpen = true;
    widgetState = 'open';
    userExplicitlyClosed = false;
    safeSessionStorage.removeItem(STORAGE_KEY_USER_CLOSED);

    root.classList.remove('is-hidden');
    root.classList.add('is-open');
    launcherEl.setAttribute('aria-expanded', 'true');
    windowEl.setAttribute('aria-hidden', 'false');

    if (proactiveCardEl) proactiveCardEl.style.display = 'none';

    unreadCount = 0;
    updateBadge();

    if (isMobile()) {
      document.body.classList.add('oc-lock-scroll');
    }
    syncViewportHeight();

    const wc = config.widgetConfig || {};
    const isPreChatEnabled = Boolean(wc.preChatEnabled || wc.preChatForm?.enabled);
    const storedVisitor = safeStorage.getItem(STORAGE_KEY_VISITOR);
    let vData = null;
    if (storedVisitor) {
      try { vData = JSON.parse(storedVisitor); } catch (e) {}
    }
    const hasVisitorIdentity = Boolean(visitor?.email || vData?.email);

    if (isPreChatEnabled && !hasVisitorIdentity) {
      renderPreChatForm();
      const firstInput = prechatCard?.querySelector('.oc-prechat-input');
      setTimeout(function () { firstInput?.focus(); }, 150);
    } else {
      showConversationState();
      scrollToBottom(false);
      if (!isMobile()) setTimeout(function () { inputEl?.focus({ preventScroll: true }); }, 320);

      // Initialize session if not active
      if (!visitor || !conversation) {
        initSession();
      }
    }

    emit('open');
  }

  function minimizeWidget() {
    if (!isOpen) return;
    isOpen = false;
    widgetState = 'minimized';
    root.classList.remove('is-open');
    root.classList.remove('is-hidden');
    launcherEl.setAttribute('aria-expanded', 'false');
    windowEl.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('oc-lock-scroll');
    inputEl.blur();
    emit('minimize');
  }

  function closeWidget() {
    isOpen = false;
    userExplicitlyClosed = true;
    safeSessionStorage.setItem(STORAGE_KEY_USER_CLOSED, 'true');
    widgetState = 'user_closed';

    root.classList.remove('is-open');
    root.classList.remove('is-hidden');
    windowEl.setAttribute('aria-hidden', 'true');
    launcherEl.setAttribute('aria-expanded', 'false');

    if (proactiveCardEl) proactiveCardEl.style.display = 'none';
    if (autoOpenTimer) clearTimeout(autoOpenTimer);

    document.body.classList.remove('oc-lock-scroll');
    inputEl.blur();
    emit('close');
  }

  function toggleWidget() {
    if (isOpen) {
      minimizeWidget();
    } else {
      openWidget();
    }
  }

  function updateBadge() {
    if (unreadCount > 0) {
      badgeEl.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
      badgeEl.classList.add('is-visible');
      launcherEl.setAttribute('aria-label', `Open chat, ${unreadCount} unread message${unreadCount > 1 ? 's' : ''}`);
    } else {
      badgeEl.classList.remove('is-visible');
      launcherEl.setAttribute('aria-label', 'Open chat');
    }
  }

  // Attach Event Listeners
  launcherEl.addEventListener('click', toggleWidget);
  minimizeBtn.addEventListener('click', minimizeWidget);
  closeBtn.addEventListener('click', closeWidget);

  if (proactiveDismissEl) {
    proactiveDismissEl.addEventListener('click', function () {
      proactiveCardEl.style.display = 'none';
      isNudgeDismissed = true;
      safeSessionStorage.setItem(STORAGE_KEY_NUDGE_DISMISSED, 'true');
      widgetState = 'closed_hidden';
    });
  }

  // Form submission
  formEl.addEventListener('submit', function (e) {
    e.preventDefault();
    sendMessage(inputEl.value);
  });

  inputEl.addEventListener('input', updateSendState);
  inputEl.addEventListener('focus', () => setTimeout(() => scrollToBottom(false), 150));
  updateSendState();

  // File Attachment Handling
  attachBtn.addEventListener('click', function () {
    fileInputEl.click();
  });

  fileInputEl.addEventListener('change', function () {
    const file = fileInputEl.files && fileInputEl.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert('File size exceeds the 10MB limit.');
      fileInputEl.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
      currentAttachment = {
        name: file.name,
        size: file.size,
        type: file.type,
        dataUrl: e.target?.result,
      };
      updateSendState();
      inputEl.placeholder = `Attachment: ${file.name} (Press send)`;
    };
    reader.readAsDataURL(file);
    fileInputEl.value = '';
  });

  // Keyboard accessibility
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) {
      minimizeWidget();
    }
  });

  // Track page views
  function trackPageView() {
    fetch(`${apiHost}/api/widget/page-view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        siteId,
        visitorId: visitor?.id,
        path: window.location.pathname,
        title: document.title,
      }),
    }).catch(function () {});
  }

  // Public window.OmniChat API
  window.OmniChat = {
    open: openWidget,
    close: closeWidget,
    minimize: minimizeWidget,
    show: function () { root.classList.remove('is-hidden'); root.style.display = 'block'; },
    toggle: toggleWidget,
    sendMessage: sendMessage,
    sendUserMessage: sendMessage,
    receiveMessage: function (text, quickReplies) {
      if (!text) return;
      const msg = {
        id: 'ext_' + Date.now(),
        senderType: 'agent',
        senderName: config.name || 'Support',
        text: String(text),
        timestamp: new Date().toISOString(),
      };
      messages.push(msg);
      renderMessages();
      if (quickReplies) renderQuickReplies(quickReplies);
      if (!isOpen) {
        unreadCount++;
        updateBadge();
        playNotificationChime();
      }
    },
    showTyping: function (name, avatar) {
      humanTyping.isTyping = true;
      if (name) humanTyping.name = name;
      humanTyping.avatar = avatar || null;
      renderTyping();
    },
    hideTyping: function () {
      humanTyping.isTyping = false;
      aiTyping.isTyping = false;
      renderTyping();
    },
    setAiTyping: function (typing, name) {
      aiTyping.isTyping = Boolean(typing);
      if (name) aiTyping.name = name;
      renderTyping();
    },
    setHumanTyping: function (typing, name, avatar) {
      humanTyping.isTyping = Boolean(typing);
      if (name) humanTyping.name = name;
      humanTyping.avatar = avatar || null;
      renderTyping();
    },
    showProactive: showProactiveCard,
    on: function (event, handler) {
      if (!eventListeners[event]) eventListeners[event] = [];
      eventListeners[event].push(handler);
      return function () {
        eventListeners[event] = (eventListeners[event] || []).filter(h => h !== handler);
      };
    },
    get isOpen() { return isOpen; },
    get unread() { return unreadCount; },
    get widgetState() { return widgetState; },
    get humanTyping() { return humanTyping; },
    get aiTyping() { return aiTyping; },
    get isUserClosed() { return userExplicitlyClosed; },
    get isNudgeDismissed() { return isNudgeDismissed; },
  };

  // Start initialization
  loadConfig();
  trackPageView();
})();
