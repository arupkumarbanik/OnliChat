/* ==========================================================================
   OmniChat — Embeddable Live-Chat Widget (frontend only)
   Chat • Automate • Grow
   --------------------------------------------------------------------------
   Usage (host page):
     <link rel="stylesheet" href="chat-widget.css">
     <script src="chat-widget.js" defer></script>

   The script injects its own markup into <body>, so no extra HTML is needed.
   Public API (window.OmniChat):
     OmniChat.open()            OmniChat.minimize()      OmniChat.close()
     OmniChat.show()            OmniChat.toggle()
     OmniChat.sendUserMessage(text)
     OmniChat.receiveMessage(text)      // push a bot/agent message from your own system
     OmniChat.on(event, handler)        // 'open' | 'minimize' | 'close' | 'message'
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     CONFIG — safe to tweak
     ------------------------------------------------------------------------ */
  const CONFIG = {
    brand: "OmniChat",
    tagline: "Chat • Automate • Grow",
    placeholder: "Type a message...",
    acceptedFiles: "image/*,.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    maxFileSizeMB: 10,
    autoOpenDelay: 0,             // ms; 0 = don't auto-open (or add data-auto-open to the script tag)
    proactiveNudgeDelay: 7000,    // ms after minimizing to send a demo proactive message (shows unread badge)
    quickActions: ["Pricing", "Features", "Talk to Agent"],
    typingDelay: [900, 1500]      // min / max ms typing before bot replies
  };

  const SCRIPT_EL = document.currentScript;

  /* ------------------------------------------------------------------------
     ICONS (Lucide-style inline SVG)
     ------------------------------------------------------------------------ */
  const ICONS = {
    chat: `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.4-4.2A8 8 0 1 1 21 12z" fill="currentColor" stroke="none"/><circle cx="8.5" cy="12" r="1.1" fill="#FF5A1F" stroke="none"/><circle cx="12.5" cy="12" r="1.1" fill="#FF5A1F" stroke="none"/><circle cx="16.5" cy="12" r="1.1" fill="#FF5A1F" stroke="none"/></svg>`,
    logo: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.4-4.2A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-width="2.8"/></svg>`,
    bot: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="3"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/></svg>`,
    minimize: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>`,
    close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
    paperclip: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
    send: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
    zap: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
    file: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>`
  };

  /* ------------------------------------------------------------------------
     MARKUP
     ------------------------------------------------------------------------ */
  function buildMarkup() {
    return `
      <button type="button" class="oc-launcher" id="oc-launcher"
              aria-label="Open chat" aria-expanded="false" aria-controls="oc-window">
        <span class="oc-launcher-icon">${ICONS.chat}</span>
        <span class="oc-launcher-status" aria-hidden="true"></span>
        <span class="oc-launcher-badge" id="oc-badge" aria-live="polite"></span>
      </button>

      <section class="oc-window" id="oc-window" role="dialog" aria-modal="false"
               aria-label="${CONFIG.brand} live chat" aria-hidden="true">

        <header class="oc-header">
          <div class="oc-header-logo" aria-hidden="true">${ICONS.logo}</div>
          <div class="oc-header-info">
            <h2 class="oc-header-title">${CONFIG.brand}</h2>
            <div class="oc-header-status">
              <span class="oc-status-dot" aria-hidden="true"></span>
              <span>Online</span>
            </div>
            <p class="oc-header-tagline">${CONFIG.tagline}</p>
          </div>
          <div class="oc-header-actions">
            <button type="button" class="oc-icon-btn" id="oc-minimize" aria-label="Minimize chat" title="Minimize">${ICONS.minimize}</button>
            <button type="button" class="oc-icon-btn" id="oc-close" aria-label="Close chat" title="Close">${ICONS.close}</button>
          </div>
        </header>

        <div class="oc-body" id="oc-body">
          <div class="oc-messages" id="oc-messages" role="log" aria-live="polite" aria-relevant="additions">
            <span class="oc-date-divider">Today</span>
          </div>
        </div>

        <footer class="oc-footer">
          <form class="oc-composer" id="oc-form" autocomplete="off">
            <button type="button" class="oc-attach-btn" id="oc-attach" aria-label="Attach a file" title="Attach file">${ICONS.paperclip}</button>
            <input type="file" class="oc-file-input" id="oc-file" accept="${CONFIG.acceptedFiles}">
            <label for="oc-input" class="oc-visually-hidden">Type a message</label>
            <input type="text" class="oc-input" id="oc-input" placeholder="${CONFIG.placeholder}" maxlength="1000" enterkeyhint="send">
            <button type="submit" class="oc-send-btn" id="oc-send" aria-label="Send message" title="Send">${ICONS.send}</button>
          </form>
          <a class="oc-branding" href="#" rel="noopener" onclick="return false;">
            ${ICONS.zap} Powered by&nbsp;<strong>${CONFIG.brand}</strong>
          </a>
        </footer>
      </section>`;
  }

  /* ------------------------------------------------------------------------
     STATE
     ------------------------------------------------------------------------ */
  const state = {
    isOpen: false,
    isHidden: false,
    hasPlayedIntro: false,
    unread: 0,
    typingEl: null,
    quickRepliesEl: null,
    nudgeTimer: null,
    nudgeSent: false,
    busy: false,
    listeners: {}
  };

  let root, launcher, windowEl, bodyEl, messagesEl, inputEl, sendBtn, badgeEl, fileInput;

  /* ------------------------------------------------------------------------
     UTILITIES
     ------------------------------------------------------------------------ */
  const isMobile = () => window.matchMedia("(max-width: 480px)").matches;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function formatTime(date) {
    let h = date.getHours();
    const m = String(date.getMinutes()).padStart(2, "0");
    const suffix = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${suffix}`;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (min, max) => Math.floor(min + Math.random() * (max - min));

  function scrollToBottom(smooth = true) {
    if (!bodyEl) return;
    requestAnimationFrame(() => {
      bodyEl.scrollTo({ top: bodyEl.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    });
  }

  function emit(event, payload) {
    (state.listeners[event] || []).forEach((fn) => {
      try { fn(payload); } catch (e) { console.error("[OmniChat] listener error", e); }
    });
    root.dispatchEvent(new CustomEvent(`omnichat:${event}`, { detail: payload, bubbles: true }));
  }

  /* ------------------------------------------------------------------------
     MESSAGE RENDERING
     ------------------------------------------------------------------------ */
  function appendMessage({ from, html, text, time }) {
    const row = document.createElement("article");
    row.className = `oc-msg oc-msg--${from}`;

    const stamp = time || formatTime(new Date());
    const content = html !== undefined ? html : escapeHtml(text);
    const meta = from === "user"
      ? `<span class="oc-msg-meta">${stamp} ${ICONS.check}</span>`
      : `<span class="oc-msg-meta">${stamp}</span>`;

    row.innerHTML = `
      ${from === "bot" ? `<div class="oc-avatar" aria-hidden="true">${ICONS.bot}</div>` : ""}
      <div class="oc-msg-content">
        <div class="oc-bubble">${content}</div>
        ${meta}
      </div>`;

    messagesEl.appendChild(row);
    scrollToBottom();

    if (from === "bot" && !state.isOpen) incrementUnread();
    emit("message", { from, text: text || "", time: stamp });
    return row;
  }

  function showTyping() {
    if (state.typingEl) return;
    const row = document.createElement("div");
    row.className = "oc-msg oc-msg--bot oc-typing";
    row.setAttribute("aria-label", `${CONFIG.brand} is typing`);
    row.innerHTML = `
      <div class="oc-avatar" aria-hidden="true">${ICONS.bot}</div>
      <div class="oc-msg-content">
        <div class="oc-bubble">
          <span class="oc-typing-dot"></span><span class="oc-typing-dot"></span><span class="oc-typing-dot"></span>
        </div>
      </div>`;
    messagesEl.appendChild(row);
    state.typingEl = row;
    scrollToBottom();
  }

  function hideTyping() {
    if (state.typingEl) {
      state.typingEl.remove();
      state.typingEl = null;
    }
  }

  function renderQuickReplies(labels) {
    removeQuickReplies(true);
    if (!labels || !labels.length) return;
    const wrap = document.createElement("div");
    wrap.className = "oc-quick-replies";
    wrap.setAttribute("aria-label", "Quick replies");
    labels.forEach((label) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "oc-quick-reply";
      btn.textContent = label;
      btn.addEventListener("click", () => sendUserMessage(label));
      wrap.appendChild(btn);
    });
    messagesEl.appendChild(wrap);
    state.quickRepliesEl = wrap;
    scrollToBottom();
  }

  function removeQuickReplies(immediate) {
    const el = state.quickRepliesEl;
    if (!el) return;
    state.quickRepliesEl = null;
    if (immediate) { el.remove(); return; }
    el.classList.add("is-leaving");
    setTimeout(() => el.remove(), 200);
  }

  /** Bot reply with realistic typing delay. Accepts a string or an array of strings. */
  async function botReply(messages, quickReplies) {
    const list = Array.isArray(messages) ? messages : [messages];
    state.busy = true;
    for (let i = 0; i < list.length; i++) {
      showTyping();
      await wait(rand(CONFIG.typingDelay[0], CONFIG.typingDelay[1]));
      hideTyping();
      appendMessage({ from: "bot", text: list[i] });
      if (i < list.length - 1) await wait(350);
    }
    state.busy = false;
    if (quickReplies) {
      await wait(250);
      renderQuickReplies(quickReplies);
    }
  }

  /* ------------------------------------------------------------------------
     DEMO CONVERSATION LOGIC (replace with your real transport)
     ------------------------------------------------------------------------ */
  function getBotResponse(rawText) {
    const text = rawText.toLowerCase().trim();
    const QA = CONFIG.quickActions;

    if (/\b(agent|human|person|representative|support team)\b/.test(text)) {
      return {
        messages: ["Sure! I'll connect you with a human agent.", "An agent will join the conversation shortly."],
        quick: null
      };
    }
    if (/\bpric(e|ing)|cost|plan|subscription\b/.test(text)) {
      return {
        messages: [
          "Our plans start at ₹999/month for the Starter plan, with Growth and Enterprise tiers for larger teams.\nAll plans include a 14-day free trial — no credit card required."
        ],
        quick: ["Start free trial", "Compare plans", "Talk to Agent"]
      };
    }
    if (/\bfeature|what can you do|capabilit\b/.test(text)) {
      return {
        messages: [
          "OmniChat gives you:\n• AI chatbot with your own knowledge base\n• Live-agent handoff\n• WhatsApp, Instagram & web channels\n• Automations & analytics"
        ],
        quick: QA
      };
    }
    if (/^(yes|yes,? please!?|sure|ok(ay)?|yeah|yep)\b/.test(text) || /tell me more|delivery time|how long/.test(text)) {
      return {
        messages: [
          "Standard delivery to Delhi takes 2–3 business days. Express delivery is available and arrives the next day. 🚚"
        ],
        quick: QA
      };
    }
    if (/\b(start free trial|trial|sign ?up)\b/.test(text)) {
      return { messages: ["Awesome! You can start your free trial from your dashboard in under a minute. Anything else I can help with?"], quick: QA };
    }
    if (/compare plans/.test(text)) {
      return { messages: ["Starter is perfect for one website, Growth adds WhatsApp & Instagram with 5 agent seats, and Enterprise includes SSO, SLAs and unlimited seats."], quick: QA };
    }
    if (/\b(hi|hello|hey|good (morning|afternoon|evening))\b/.test(text)) {
      return { messages: ["Hello! 👋 Great to see you. What can I help you with today?"], quick: QA };
    }
    if (/\b(thank|thanks|thx|great|awesome|perfect)\b/.test(text)) {
      return { messages: ["You're welcome! 😊 Let me know if there's anything else I can help with."], quick: QA };
    }
    if (/\b(bye|goodbye|see you)\b/.test(text)) {
      return { messages: ["Goodbye! Have a great day. 👋"], quick: null };
    }
    return {
      messages: ["Thanks for your message! I've noted it down. Would you like me to connect you with a team member for more details?"],
      quick: ["Yes, please!", "No, thanks", "Talk to Agent"]
    };
  }

  async function playIntro() {
    if (state.hasPlayedIntro) return;
    state.hasPlayedIntro = true;

    appendMessage({ from: "bot", text: "Hi! 👋\nHow can I help you today?", time: "10:24 AM" });
    await wait(900);
    appendMessage({ from: "user", text: "Do you deliver to Delhi?", time: "10:25 AM" });

    showTyping();
    await wait(1400);
    hideTyping();
    appendMessage({
      from: "bot",
      text: "Yes! We deliver across India including Delhi.\nWould you like to know about our delivery time?",
      time: "10:25 AM"
    });
    await wait(300);
    renderQuickReplies(["Yes, please!", "Tell me more", ...CONFIG.quickActions]);
  }

  /* ------------------------------------------------------------------------
     SENDING
     ------------------------------------------------------------------------ */
  function sendUserMessage(text) {
    const value = String(text || "").trim();
    if (!value) return;
    removeQuickReplies();
    appendMessage({ from: "user", text: value });
    inputEl.value = "";
    updateSendState();

    const { messages, quick } = getBotResponse(value);
    botReply(messages, quick);
  }

  function handleFile(file) {
    if (!file) return;
    if (file.size > CONFIG.maxFileSizeMB * 1024 * 1024) {
      botReply([`That file is a bit too large. Please attach a file under ${CONFIG.maxFileSizeMB} MB.`], CONFIG.quickActions);
      return;
    }
    removeQuickReplies();

    const isImage = file.type.startsWith("image/");
    let html;
    if (isImage) {
      const url = URL.createObjectURL(file);
      html = `<img class="oc-attachment-preview" src="${url}" alt="${escapeHtml(file.name)}">`;
    } else {
      html = `
        <div class="oc-attachment">
          <div class="oc-attachment-icon">${ICONS.file}</div>
          <div>
            <div class="oc-attachment-name">${escapeHtml(file.name)}</div>
            <div class="oc-attachment-size">${formatBytes(file.size)}</div>
          </div>
        </div>`;
    }
    appendMessage({ from: "user", html, text: `[Attachment] ${file.name}` });
    botReply([`Got it — I've received "${file.name}". Our team will take a look shortly. 📎`], CONFIG.quickActions);
  }

  function updateSendState() {
    sendBtn.disabled = inputEl.value.trim().length === 0;
  }

  /* ------------------------------------------------------------------------
     UNREAD BADGE
     ------------------------------------------------------------------------ */
  function incrementUnread() {
    state.unread += 1;
    badgeEl.textContent = state.unread > 9 ? "9+" : String(state.unread);
    badgeEl.classList.add("is-visible");
    launcher.setAttribute("aria-label", `Open chat, ${state.unread} unread message${state.unread > 1 ? "s" : ""}`);
  }

  function clearUnread() {
    state.unread = 0;
    badgeEl.classList.remove("is-visible");
    launcher.setAttribute("aria-label", "Open chat");
  }

  /* ------------------------------------------------------------------------
     OPEN / MINIMIZE / CLOSE
     ------------------------------------------------------------------------ */
  function open() {
    if (state.isOpen) return;
    state.isHidden = false;
    state.isOpen = true;
    root.classList.remove("is-hidden");
    root.classList.add("is-open");
    launcher.setAttribute("aria-expanded", "true");
    windowEl.setAttribute("aria-hidden", "false");
    clearUnread();
    cancelNudge();
    if (isMobile()) document.body.classList.add("oc-lock-scroll");
    syncViewportHeight();

    if (!state.hasPlayedIntro) {
      setTimeout(playIntro, 350);
    } else {
      scrollToBottom(false);
    }
    // Focus input on desktop only (avoid forcing keyboard open on phones)
    if (!isMobile()) setTimeout(() => inputEl.focus({ preventScroll: true }), 320);
    emit("open");
  }

  function minimize() {
    if (!state.isOpen) return;
    state.isOpen = false;
    root.classList.remove("is-open");
    launcher.setAttribute("aria-expanded", "false");
    windowEl.setAttribute("aria-hidden", "true");
    document.body.classList.remove("oc-lock-scroll");
    inputEl.blur();
    scheduleNudge();
    emit("minimize");
  }

  function close() {
    minimize();
    state.isHidden = true;
    root.classList.add("is-hidden");
    cancelNudge();
    emit("close");
  }

  function show() {
    state.isHidden = false;
    root.classList.remove("is-hidden");
  }

  function toggle() {
    state.isOpen ? minimize() : open();
  }

  /* Demo: after minimizing, a proactive message arrives once → unread badge */
  function scheduleNudge() {
    cancelNudge();
    if (state.nudgeSent || !state.hasPlayedIntro) return;
    state.nudgeTimer = setTimeout(() => {
      if (state.isOpen || state.isHidden) return;
      state.nudgeSent = true;
      appendMessage({ from: "bot", text: "Still there? I'm happy to help whenever you're ready. 😊" });
    }, CONFIG.proactiveNudgeDelay);
  }

  function cancelNudge() {
    if (state.nudgeTimer) {
      clearTimeout(state.nudgeTimer);
      state.nudgeTimer = null;
    }
  }

  /* ------------------------------------------------------------------------
     MOBILE KEYBOARD HANDLING
     Keeps the composer visible when the on-screen keyboard is open by sizing
     the window to the visual viewport.
     ------------------------------------------------------------------------ */
  function syncViewportHeight() {
    if (!isMobile() || !state.isOpen) {
      windowEl.style.height = "";
      return;
    }
    const vv = window.visualViewport;
    if (vv) {
      windowEl.style.height = `${Math.round(vv.height)}px`;
      scrollToBottom(false);
    }
  }

  /* ------------------------------------------------------------------------
     INIT
     ------------------------------------------------------------------------ */
  function init() {
    if (document.getElementById("omnichat-widget")) return; // already mounted

    root = document.createElement("div");
    root.id = "omnichat-widget";
    root.innerHTML = buildMarkup();
    document.body.appendChild(root);

    launcher   = root.querySelector("#oc-launcher");
    windowEl   = root.querySelector("#oc-window");
    bodyEl     = root.querySelector("#oc-body");
    messagesEl = root.querySelector("#oc-messages");
    inputEl    = root.querySelector("#oc-input");
    sendBtn    = root.querySelector("#oc-send");
    badgeEl    = root.querySelector("#oc-badge");
    fileInput  = root.querySelector("#oc-file");

    // Launcher / header controls
    launcher.addEventListener("click", toggle);
    root.querySelector("#oc-minimize").addEventListener("click", minimize);
    root.querySelector("#oc-close").addEventListener("click", close);

    // Composer
    root.querySelector("#oc-form").addEventListener("submit", (e) => {
      e.preventDefault();
      sendUserMessage(inputEl.value);
    });
    inputEl.addEventListener("input", updateSendState);
    inputEl.addEventListener("focus", () => setTimeout(() => scrollToBottom(false), 150));
    updateSendState();

    // Attachments
    root.querySelector("#oc-attach").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      handleFile(fileInput.files && fileInput.files[0]);
      fileInput.value = "";
    });

    // Keyboard: Esc minimizes
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.isOpen) minimize();
    });

    // Viewport / keyboard changes
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncViewportHeight);
    }
    window.addEventListener("resize", syncViewportHeight);
    window.matchMedia("(max-width: 480px)").addEventListener("change", () => {
      if (state.isOpen && isMobile()) document.body.classList.add("oc-lock-scroll");
      else document.body.classList.remove("oc-lock-scroll");
      syncViewportHeight();
    });

    const autoOpenAttr = SCRIPT_EL && SCRIPT_EL.hasAttribute("data-auto-open");
    if (autoOpenAttr) {
      setTimeout(open, Number(SCRIPT_EL.getAttribute("data-auto-open")) || 400);
    } else if (CONFIG.autoOpenDelay > 0) {
      setTimeout(open, CONFIG.autoOpenDelay);
    }
  }

  /* ------------------------------------------------------------------------
     PUBLIC API
     ------------------------------------------------------------------------ */
  window.OmniChat = {
    open, minimize, close, show, toggle,
    sendUserMessage,
    receiveMessage(text, quickReplies) {
      appendMessage({ from: "bot", text: String(text) });
      if (quickReplies) renderQuickReplies(quickReplies);
    },
    showTyping, hideTyping,
    on(event, handler) {
      (state.listeners[event] = state.listeners[event] || []).push(handler);
      return () => { state.listeners[event] = state.listeners[event].filter((h) => h !== handler); };
    },
    get isOpen() { return state.isOpen; },
    get unread() { return state.unread; }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
