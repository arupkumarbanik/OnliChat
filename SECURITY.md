# Security Policy

## Supported versions
Security reports should target the latest source in the default branch. This is a community source project; no hosted service or guaranteed support window is provided.

## Reporting
Use a private security contact configured on the GitHub repository. Do not include API keys, passwords, personal data, customer records, or production credentials in public issues or pull requests.

## Deployment checklist
- Rotate any credential that may have been exposed.
- Keep `.env`, Firebase service-account files, SMTP credentials, private keys, and provider API keys out of Git.
- Configure Firestore rules to enforce authentication and workspace/tenant isolation.
- Do not use permissive Firestore rules in production.
- Use HTTPS and secure production settings.
- Use synthetic test accounts and data.
- Review tenant isolation, authorization, uploads, webhook/email integrations, and logs before handling real customer data.
