# OmniChat Documentation Portal

A standalone, framework-free documentation website for **OmniChat** — the AI-powered customer communication platform.

Built with **HTML5**, **CSS3**, and **Vanilla JavaScript**. No build step, no npm, no React, no Tailwind, and no external runtime dependencies required.

---

## 📁 1. File Structure

```text
documentation/
├── index.html       # Standalone documentation HTML with header, sidebar, main view, search modal, and footer
├── styles.css       # Clean, modern SaaS stylesheet adhering to OmniChat brand guidelines (#ea580c, #faf9f6, #1f2937)
├── script.js        # Pure Vanilla JS application: all 76 articles, client-side search engine, TOC tracker, and hash router
└── README.md        # Comprehensive integration and deployment instructions
```

---

## 🚀 2. How to Run Locally

Because this documentation portal is built strictly with web standards (HTML5/CSS3/Vanilla JS), you can run it immediately without compiling or installing packages:

### Method A: Direct Browser File (Double Click)
1. Navigate to the `documentation/` folder on your computer.
2. Double-click `index.html` (or right-click → **Open With** → Chrome / Safari / Firefox / Edge).
3. The documentation loads and works offline, including search, hash navigation, and code copying.

### Method B: Any Local Static HTTP Server
If you prefer testing with `http://localhost`:
```bash
# Using Python 3
cd documentation
python3 -m http.server 8080

# Using Node (npx)
cd documentation
npx serve .

# Using PHP
cd documentation
php -S localhost:8080
```
Open your browser at `http://localhost:8080`.

---

## 🌐 3. How to Integrate into https://omnichat.example

You can easily integrate this documentation into your existing OmniChat website in one of three ways:

### Option A: Subdirectory Route (Recommended: `https://omnichat.example/docs` or `/documentation`)
1. Create a folder named `docs` or `documentation` in your website's public HTML document root (e.g. `public/docs/` or `dist/documentation/`).
2. Copy `index.html`, `styles.css`, and `script.js` into that folder.
3. Your documentation will be live at:
   - `https://omnichat.example/docs/` or `https://omnichat.example/documentation/`
4. Deep links and bookmarked articles will work out of the box with hash routes:
   - `https://omnichat.example/docs/#installing-the-chat-widget`
   - `https://omnichat.example/docs/#smart-response-routing`

### Option B: Subdomain Route (`https://docs.omnichat.example`)
1. Set up a DNS CNAME record for `docs.omnichat.example` pointing to your web host (e.g. Cloudflare Pages, Vercel, Netlify, AWS S3, or NGINX).
2. Point the document root of the subdomain directly to the `documentation/` directory containing `index.html`, `styles.css`, and `script.js`.
3. Visitors can access the docs at `https://docs.omnichat.example`.

### Option C: Reverse Proxy (NGINX / Apache / Cloudflare Workers)
If your primary website is a Next.js or Laravel application:
```nginx
# NGINX Configuration Example
location /documentation/ {
    alias /var/www/omnichat-docs/;
    index index.html;
    try_files $uri $uri/ /documentation/index.html;
}
```

---

## 📦 4. Which Files to Upload to Your Hosting

When publishing to your web hosting server or static CDN, you only need to upload the files inside the `documentation/` directory:

| File | Purpose | Required |
| :--- | :--- | :--- |
| `index.html` | Page markup, header, sidebar, article container, modals, and footer | **YES** |
| `styles.css` | Complete stylesheet, typography, brand colors (#ea580c), and responsive media queries | **YES** |
| `script.js` | All 76 documentation articles, search engine, copy buttons, hash routing, and TOC tracker | **YES** |

*(You can omit `README.md` from production hosting unless you want it for internal team reference).*

---

## 🎨 Design & Product Specifications

- **Brand Colors**:
  - Primary Orange: `#ea580c`
  - Hover Orange: `#c2410c`
  - Light Orange accents: `#fff7ed` / `#ffedd5` / `#fed7aa`
  - Dark text: `#1f2937`
  - Light sections / cards: `#faf9f6`
  - Pure white background: `#ffffff`
  - Light gray borders: `#e5e7eb`
- **Typography**: Clean, readable modern sans (`Plus Jakarta Sans`) with monospace for code snippets (`JetBrains Mono`).
- **Response Tiers Defined**:
  1. *Deterministic Fast-Path* (0ms latency, zero API tokens)
  2. *Knowledge-Grounded AI* (Strict factual retrieval from verified Knowledge Base)
  3. *OpenRouter LLM* (Multi-turn conversational reasoning)
  4. *Live Human Agent* (Seamless human handoff)
- **Features Included**:
  - Fast client-side fuzzy search with `<mark>` keyword highlighting (Cmd+K / Ctrl+K / `/`).
  - Expandable category sidebar with active article state.
  - Table of Contents with active heading spy on scroll.
  - Code blocks with one-click "Copy" feedback.
  - Interactive "Was this article helpful?" feedback tracker.
  - Responsive mobile drawer navigation with smooth touch overlay.
  - Top reading progress bar and floating Back to Top button.
  - Exact OmniChat footer specifications with legal, company, solutions, and product links.
