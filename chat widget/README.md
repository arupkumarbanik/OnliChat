# OmniChat — Embeddable Chat Widget

> **Chat • Automate • Grow**

A premium, self-contained, customer-facing live-chat widget built with **HTML5, CSS3 and vanilla JavaScript** (Lucide-style inline SVG icons). This project contains **only the frontend widget component** — it is designed to be dropped into an existing chatbot / live-chat SaaS website. No backend, dashboard, auth, or other pages are included by design.

---

## Files

| File | Purpose |
|------|---------|
| `chat-widget.css` | All widget styles (namespaced under `#omnichat-widget` / `.oc-*`) |
| `chat-widget.js` | Widget logic — injects its own markup, handles state, demo conversation, public API |
| `chat-widget.html` | Preview / integration example page (stands in for your existing site) |

## Integration (2 lines)

Add to any page of your existing website:

```html
<link rel="stylesheet" href="chat-widget.css">
<script src="chat-widget.js" defer></script>
```

The script creates `<div id="omnichat-widget">` in `<body>` automatically — no extra HTML required. Optionally auto-open: `<script src="chat-widget.js" data-auto-open="800" defer></script>` (ms delay).

Recommended (for the intended typography): load the **Inter** font from Google Fonts, otherwise the system font stack is used.

## Public JavaScript API — `window.OmniChat`

Use these to connect the widget to your real chat transport (WebSocket / REST / AI backend):

| Method | Description |
|--------|-------------|
| `OmniChat.open()` | Open the chat window |
| `OmniChat.minimize()` | Collapse back to the floating button |
| `OmniChat.close()` | Hide the widget completely |
| `OmniChat.show()` | Re-show the launcher after `close()` |
| `OmniChat.toggle()` | Open / minimize |
| `OmniChat.sendUserMessage(text)` | Post a user message (triggers demo bot reply) |
| `OmniChat.receiveMessage(text, [quickReplies])` | Push a bot / agent message into the thread (increments unread badge when minimized) |
| `OmniChat.showTyping()` / `hideTyping()` | Control the typing indicator |
| `OmniChat.on(event, fn)` | Subscribe to `'open'`, `'minimize'`, `'close'`, `'message'` (returns an unsubscribe fn). Also dispatched as DOM events `omnichat:<event>` |
| `OmniChat.isOpen`, `OmniChat.unread` | Read-only state getters |

To replace the demo logic with your backend, edit `getBotResponse()` / `sendUserMessage()` in `chat-widget.js`, or listen to `OmniChat.on('message', …)` and call `OmniChat.receiveMessage()` with real replies.

## Completed Features

1. **Floating launcher** — 64px (desktop) / 58px (mobile), orange gradient, white chat-bubble icon, pulsing green online dot, floating animation, hover scale + stronger shadow
2. **Chat window** — 390×620px, 22px radius, premium layered shadow, fade + scale + slide-up open/close animation
3. **Header** — ~108px orange gradient (`#FF6A00 → #FF4D00`), white rounded-square logo, "OmniChat", ● Online (pulse), tagline, translucent minimize & close buttons
4. **Chat body** — white, ultra-subtle SVG chat-icon/dot pattern, only this area scrolls, thin custom scrollbar
5. **Bot messages** — circular gradient avatar, `#F3F6FA` bubble, navy text, 18px radius, timestamp
6. **User messages** — right-aligned `#FF5A1F` bubble, white text, timestamp with ✓
7. **Scripted demo conversation** — "Hi! 👋 How can I help you today?" → "Do you deliver to Delhi?" → typing → delivery reply
8. **Quick replies** — "Yes, please!", "Tell me more", "Pricing", "Features", "Talk to Agent" — white/orange pills that invert on hover and wrap on small screens
9. **Typing indicator** — three sequentially animated dots in a bot bubble
10. **Composer** — rounded input container, attachment icon, "Type a message...", 48px orange circular send button (disabled when empty), Enter to send
11. **Attachments** — opens native file picker (images, PDF, DOC, DOCX); images preview inline, documents render as a file chip with size (frontend demo, 10 MB limit)
12. **Auto-scroll** to the latest message; header & input stay fixed
13. **Message animations** — bot slides in from left, user from right
14. **Talk to Agent** — replies "Sure! I'll connect you with a human agent." then "An agent will join the conversation shortly."
15. **Responsive** — tablet reduced size (360×560); ≤480px: `100vw × 100dvh`, no radius, safe-area insets; no horizontal scroll; `visualViewport` resizing keeps the input above the mobile keyboard; host-page scroll locked while full-screen
16. **Minimize / Close** — minimize collapses to launcher; close hides everything; launcher reopens; Esc minimizes
17. **Unread badge** — new message while minimized shows a "1" badge (9+ cap); cleared on open. Demo proactive nudge fires 7s after minimizing
18. **Online status** with subtle green pulse
19. **⚡ Powered by OmniChat** branding with orange brand name
20. Accessibility — ARIA labels/roles, `aria-live` log, focus-visible rings, `prefers-reduced-motion` support

## Not Implemented (by design)

- No backend, database, authentication, dashboard, admin panel, or additional site pages
- Bot replies are frontend demo logic (keyword matching); attachments are not uploaded anywhere

## Recommended Next Steps

1. Wire `sendUserMessage` / `receiveMessage` to your real WebSocket or REST chat API
2. Upload attachments to your storage endpoint in `handleFile()`
3. Persist conversation history (e.g. `localStorage` or your session API) so it survives page reloads
4. Make brand name, colors and greeting configurable via `data-*` attributes on the script tag for multi-tenant embedding

## Data & Storage

None — the widget is purely client-side and stores no data.
