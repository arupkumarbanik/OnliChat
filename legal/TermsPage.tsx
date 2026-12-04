import React from 'react';
import { LegalLayout } from './LegalLayout';
import { useRouter } from '../../router/router';
import { FileText, ShieldAlert, Cpu, CheckCircle } from 'lucide-react';

export const TermsPage: React.FC = () => {
  const { navigate } = useRouter();

  return (
    <LegalLayout
      title="Terms of Service"
      subtitle="Standard terms and conditions governing the access to and usage of OmniChat live customer support, AI agents, and CRM infrastructure."
      lastUpdated="September 2026"
      activeTab="terms"
    >
      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          1. Acceptance of Terms
        </h2>
        <p>
          By creating an account, embedding our live chat widget, or utilizing the OmniChat software platform (&ldquo;Service&rdquo;), you agree to be legally bound by these Terms of Service (&ldquo;Terms&rdquo;) and our Privacy Policy. If you are entering into this agreement on behalf of a company or other legal entity, you represent that you possess the authority to bind such entity.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          2. Platform Services &amp; AI Integration
        </h2>
        <p>
          OmniChat provides live visitor monitoring, multichannel customer support messaging, CRM lead tracking, automated workflows, and artificial intelligence copilots.
        </p>
        <div className="p-4 rounded-xl bg-orange-50/50 border border-orange-200/70 space-y-2 text-[13.5px] text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-orange-950">
            <Cpu className="w-4 h-4 text-orange-600" />
            <span>AI Assistant Terms of Use</span>
          </div>
          <p className="leading-relaxed">
            AI Agent answers are generated using large language models grounded on the customer information and knowledge base articles supplied by the workspace administrator. While OmniChat enforces safety killswitches and prompt guardrails, AI responses should be audited by human support personnel for high-stakes business decisions.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          3. Data Protection Roles: Fiduciary &amp; Processor
        </h2>
        <p>
          Under the Digital Personal Data Protection Act, 2023 (DPDP Act):
        </p>
        <ul className="list-disc list-inside space-y-2 text-[13.5px] text-slate-600">
          <li>
            <strong>Workspace Customers as Data Fiduciaries:</strong> When you embed the OmniChat widget on your website to interact with your visitors, you are the Data Fiduciary determining the purpose and means of collecting your visitors&rsquo; personal data. You are responsible for displaying appropriate privacy notices and obtaining visitor consent.
          </li>
          <li>
            <strong>OmniChat as Data Processor:</strong> OmniChat acts as a Data Processor on behalf of the customer for website visitor data, processing messages strictly in accordance with your workspace settings and our data processing agreements.
          </li>
          <li>
            <strong>OmniChat as Data Fiduciary:</strong> OmniChat acts as a Data Fiduciary for the account management data of registered workspace owners, agents, and administrators.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          4. Prohibited Uses &amp; Minor Safety
        </h2>
        <p>You agree not to use the Service to:</p>
        <ul className="list-disc list-inside space-y-1.5 text-[13.5px] text-slate-600">
          <li>Track, profile, or direct targeted advertising toward children under the age of 18 years, in strict adherence to Section 9 of the DPDP Act.</li>
          <li>Transmit unauthorized spam, abusive messages, malicious code, or fraudulent financial solicitations.</li>
          <li>Attempt to circumvent authentication rate limiting, inspect platform source code, or reverse engineer proprietary AI grounding mechanics.</li>
          <li>Harvest personal data from other tenants in violation of multitenant isolation boundaries.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          5. Account Security &amp; Credentials
        </h2>
        <p>
          You are responsible for maintaining the confidentiality of your account credentials. You must immediately notify OmniChat of any unauthorized use or suspected data breach. OmniChat employs cryptographically secure scrypt password hashing and per-IP rate limiting to safeguard user accounts.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          6. Governing Law &amp; Dispute Resolution
        </h2>
        <p>
          These Terms shall be governed by and construed in accordance with the laws of India. Any disputes arising out of or related to these Terms shall be subject to the exclusive jurisdiction of the competent courts in India, subject to statutory provisions and appellate pathways before the Data Protection Board of India (DPBI) and the Telecom Disputes Settlement and Appellate Tribunal (TDSAT) as provided under the DPDP Act 2023.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          7. Contact Information
        </h2>
        <p className="text-[13.5px] text-slate-600">
          For any inquiries concerning these Terms of Service, contact our team at{' '}
          <a href="mailto:help@omnichat.example" className="text-orange-600 font-medium hover:underline">help@omnichat.example</a>{' '}

        </p>
      </section>
    </LegalLayout>
  );
};
