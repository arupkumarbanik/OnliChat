# GitHub Repository Setup

## Suggested repository name
`OnliChat`

## Short description
Open-source multi-tenant live chat and AI customer support platform with an embeddable widget, team inbox, visitor monitoring, and knowledge base.

## Topics
`live-chat` `customer-support` `chat-widget` `react` `typescript` `nodejs` `express` `firebase` `ai-chatbot` `open-source`

## Settings
Public visibility. Enable Issues/Discussions only if you intend to maintain community support. Configure a private security contact and branch protection. Do not add `.env` or actual `firebase-applet-config.json`.

## First push (run in extracted project folder)
```bash
git init
git add .
git status
git diff --cached
git commit -m "Prepare OnliChat for public release"
git branch -M main
git remote add origin https://github.com/arupkumarbanik/OnliChat.git
git push -u origin main
```
Before `git add`, inspect status and ensure no secrets or personal data are staged.

## Official website links\n- Live Demo: https://omnichat.cv/\n- Documentation: https://omnichat.cv/documentation/\n