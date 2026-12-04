# 💬 OnliChat Live Support

<p align="center">
  <strong>Open-source live chat and AI-powered customer support platform</strong><br/>
  Real-time conversations · Embeddable website widget · Team inbox · Visitor monitoring
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-blue.svg"/>
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white"/>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white"/>
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white"/>
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white"/>
</p>

<p align="center">
  <a href="https://omnichat.cv/"><strong>🌐 Live Demo / Official Website</strong></a>
  &nbsp; · &nbsp;
  <a href="https://omnichat.cv/documentation/"><strong>📚 Official Documentation</strong></a>
</p>


OnliChat is an open-source, multi-tenant live chat and customer-support platform. It brings website visitor conversations, team inbox workflows, knowledge resources, automation, analytics, and AI-assisted support into a workspace-oriented application.

> **Project status:** Community source release. This repository is not a hosted service. Review and configure authentication, tenant isolation, Firebase rules, and provider integrations before production use or processing real customer data.

## 🔗 Official Links\n\n- **Live Demo / Website:** https://omnichat.cv/\n- **Documentation:** https://omnichat.cv/documentation/\n- **GitHub Repository:** https://github.com/arupkumarbanik/OnliChat\n\n## Contents\n
- [Highlights](#-highlights)
- [Feature Overview](#-feature-overview)
- [Technology Stack](#-technology-stack)
- [Architecture](#-architecture)
- [Getting Started](#-getting-started)
- [Configuration](#-configuration)
- [Firebase Setup and Security](#-firebase-setup-and-security)
- [AI Provider Setup](#-ai-provider-setup)
- [Project Structure](#-project-structure)
- [Scripts](#-scripts)
- [Testing](#-testing)
- [Deployment Checklist](#-deployment-checklist)
- [Security](#-security)
- [Contributing](#-contributing)
- [License](#-license)

## ✨ Highlights

- Multi-workspace support with role-based team access
- Real-time customer conversations and agent inbox
- Website chat widget that can be embedded on customer websites
- Visitor monitoring and lead capture
- Knowledge base articles, FAQs, and source management
- AI-assisted responses with configurable providers
- Conversation routing, automations, and analytics
- Workspace settings and platform administration views

Feature availability may depend on Firebase, backend, and provider configuration.

## 🧩 Feature Overview

### Live Chat and Team Inbox
- Real-time conversations between website visitors and support agents
- Workspace-oriented management and role-based access
- Conversation inbox and agent-facing workflow

### Website Chat Widget
- Embeddable chat experience for websites
- Visitor conversations and lead capture
- Widget-related source and preview assets

### Visitor and Lead Management
- Visitor monitoring
- Lead views and analytics
- Website/workspace management

### Knowledge Base
- Knowledge sources, articles, and FAQs
- Knowledge resources for customer support workflows

### AI and Automation
- AI-assisted support using supported provider integrations
- Automation builder and logs
- Conversation routing and analytics

### Administration
- Platform administration views
- Workspace settings, visitors, conversations, AI usage, and abuse/safety controls

## 🛠️ Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4 |
| Backend | Node.js, Express |
| Real-time communication | WebSocket (`ws`) |
| Authentication and data | Firebase Authentication, Cloud Firestore |
| AI integration | Google GenAI SDK and configurable provider APIs |
| Build tooling | Vite, esbuild, TypeScript |
| Email | Nodemailer (optional SMTP configuration) |

## 🏗️ Architecture

The following is a high-level, illustrative view of the application components:

```mermaid
flowchart TD
    Visitor[Website Visitor] --> Widget[Embeddable Chat Widget]
    Widget --> API[OnliChat Backend API]
    Agent[Support Agent Dashboard] --> API
    API --> Realtime[WebSocket Real-time Layer]
    API --> Auth[Firebase Authentication]
    API --> DB[Cloud Firestore]
    API --> AI[Configured AI Provider]
    API --> Mail[Optional SMTP Email]
    API --> Admin[Workspace / Platform Administration]
```

The diagram is conceptual. Actual deployment behavior depends on the local environment and service configuration.

## 🚀 Getting Started

### Requirements

- Node.js 22 (or a compatible recent LTS release)
- npm
- A Firebase project with Authentication and Cloud Firestore enabled
- An AI provider API key only if you plan to enable AI features

### 1. Download or clone

```bash
git clone https://github.com/arupkumarbanik/OnliChat.git
cd OnliChat
```

Alternatively, download the repository ZIP from GitHub and extract it.

### 2. Install dependencies

```bash
npm install
```

### 3. Create your local environment file

macOS/Linux:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `.env` with your local configuration. Never commit this file or place secrets in frontend source code.

### 4. Configure Firebase

Copy the example configuration:

macOS/Linux:
```bash
cp firebase-applet-config.example.json firebase-applet-config.json
```

Windows PowerShell:
```powershell
Copy-Item firebase-applet-config.example.json firebase-applet-config.json
```

Add your own Firebase web app configuration to the local file. The real configuration file is ignored by Git.

### 5. Run in development

```bash
npm run dev
```

Open the local URL printed in your terminal.

### 6. Build and run

```bash
npm run build
npm start
```

The build output is generated in `dist/`. Build output should not be committed.

## ⚙️ Configuration

Environment variables are documented in `.env.example`. Configuration may include:

- Server port and runtime environment
- Firebase configuration
- AI provider and model selection
- SMTP settings for optional email delivery
- API endpoint and provider configuration

Use only your own credentials. Keep private keys and service credentials on the server side.

## 🔐 Firebase Setup and Security

1. Create a Firebase project that you control.
2. Enable the Authentication methods required by your deployment.
3. Create a Cloud Firestore database.
4. Configure your local `firebase-applet-config.json` using your project's web app values.
5. Define and test authenticated, workspace/tenant-aware Firestore security rules for the application's data model.

**Important:** The committed `firestore.rules` file is intentionally deny-all. It is a secure starter configuration, not a ready-to-run application policy. Do not deploy permissive open-access rules. Never expose Firebase Admin service-account credentials.

## 🤖 AI Provider Setup

OnliChat supports provider configuration where implemented by the application. Provider setup is controlled by environment variables documented in `.env.example`.

| Provider | Configuration |
|---|---|
| OpenRouter | `AI_PROVIDER`, `OPENROUTER_API_KEY` or `AI_PROVIDER_API_KEY`, `AI_MODEL` |
| Gemini | `AI_PROVIDER`, `GEMINI_API_KEY`, optional `GEMINI_MODEL` |
| NVIDIA | `AI_PROVIDER`, `NVIDIA_API_KEY`, optional `NVIDIA_ENDPOINT_URL`, `AI_MODEL` |
| Custom endpoint | `AI_ENDPOINT_URL`, `AI_PROVIDER_API_KEY`, `AI_MODEL` |

Provider usage may incur fees or have quotas. This repository does not include API keys or guarantee free provider access. Review each provider's pricing, policies, and terms.

## ✉️ Optional Email

Email transcript or SMTP-related functionality requires an SMTP service and account. Configure it locally using the settings in `.env.example`. Do not commit SMTP usernames, passwords, or tokens.

## 📁 Project Structure

```text
.
├── src/                         # React frontend, pages, components, contexts, services
├── server/                      # Express backend modules
├── public/                       # Public assets and widget-related files
├── chat widget/                  # Chat widget source and preview
├── omnichat-documentation/       # Project documentation
├── scripts/                      # Development and verification scripts
├── tests/                        # Test and verification files
├── server.ts                     # Server entry point
├── vite.config.ts                 # Vite configuration
├── package.json                  # Dependencies and npm scripts
├── .env.example                  # Environment variable template
├── firebase-applet-config.example.json
├── firestore.rules               # Deny-all starter rules
├── SECURITY.md                   # Security policy
├── CONTRIBUTING.md               # Contribution guidance
└── LICENSE                       # MIT License
```

## 🧪 Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build frontend and bundle the server |
| `npm start` | Run the production server bundle |
| `npm run lint` | Run TypeScript type checking |
| `npm run clean` | Remove generated build artifacts |

Some standalone verification scripts may require a running app, Firebase configuration, or credentials. Use synthetic accounts and test data. Do not run tests against production systems unless you understand their effects.

## 🚢 Deployment Checklist

Before deploying:

- [ ] Configure production environment variables and set `NODE_ENV=production`
- [ ] Enable HTTPS and configure production URLs
- [ ] Keep API keys and service credentials private and server-side
- [ ] Review Firebase Authentication and tenant-aware Firestore rules
- [ ] Test workspace/tenant isolation and authorization boundaries
- [ ] Review CORS, CSP, rate limiting, uploads, and safe logging
- [ ] Configure process supervision and monitoring
- [ ] Update dependencies and complete a security review
- [ ] Use synthetic test accounts before handling real customer data

This repository does not provide a one-click production deployment or hosted service. Confirm your environment-specific setup and tests before going live.

## 🛡️ Security

Please do not report secrets, personal information, customer records, or exploit details in public issues.

Read [SECURITY.md](SECURITY.md) for the reporting policy and deployment security guidance. If a credential was accidentally exposed, revoke or rotate it immediately.

## 🤝 Contributing

Contributions, bug reports, and documentation improvements are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a pull request.

## 📄 License

OnliChat is distributed under the [MIT License](LICENSE).

---

<p align="center">
  Made for teams building better customer-support experiences.
</p>
