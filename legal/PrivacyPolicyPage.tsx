import React from 'react';
import { LegalLayout } from './LegalLayout';
import { useRouter } from '../../router/router';
import { ShieldCheck, UserCheck, Trash2, Download, AlertTriangle, Scale, Lock, HeartHandshake } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  const { navigate } = useRouter();

  return (
    <LegalLayout
      title="Privacy Policy & Notice"
      subtitle="Detailed notice on how OmniChat collects, processes, protects, and stores personal data under the Digital Personal Data Protection Act, 2023 (DPDP Act) and DPDP Rules, 2025."
      lastUpdated="September 2026"
      activeTab="privacy"
    >
      {/* Overview Notice */}
      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          1. Statutory Notice Under DPDP Act, 2023
        </h2>
        <p>
          This Privacy Notice is issued by <strong>OmniChat Technologies Private Limited</strong> (&ldquo;OmniChat&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) in compliance with Section 5 of the Digital Personal Data Protection Act, 2023 (DPDP Act) and the Digital Personal Data Protection Rules, 2025.
        </p>
        <p>
          This Notice applies to all Data Principals whose digital personal data is processed by OmniChat through our website, web application, live chat widget, visitor tracking telemetry, customer relationship management (CRM) workflows, and AI customer support infrastructure.
        </p>
      </section>

      {/* Personal Data Collected */}
      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          2. Personal Data We Collect &amp; Process
        </h2>
        <p>
          We only collect personal data that is strictly necessary for specified, explicit, and lawful business purposes:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
            <h3 className="font-semibold text-[13.5px] text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-600"></span>
              Platform Users &amp; Workspace Admins
            </h3>
            <ul className="list-disc list-inside space-y-1.5 text-[13px] text-slate-600">
              <li>Full Name and Account Email Address</li>
              <li>Encrypted Password Hash (scrypt KDF with cryptographically random salt)</li>
              <li>Workspace details, business website URLs, and configuration settings</li>
              <li>Audit logs of administrative actions, team member invitations, and login timestamps</li>
            </ul>
          </div>
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
            <h3 className="font-semibold text-[13.5px] text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-600"></span>
              Website Visitors &amp; Chat Participants
            </h3>
            <ul className="list-disc list-inside space-y-1.5 text-[13px] text-slate-600">
              <li>Visitor Pseudonymous Identifier (stored in first-party browser storage)</li>
              <li>Chat transcript text, queries, and conversational feedback</li>
              <li>Voluntarily submitted contact details (name, email, phone number, company)</li>
              <li>Technical telemetry: Device category, browser/OS version, IP address, and page URL</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Specific Purposes of Processing */}
      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          3. Specific Purposes of Processing (Section 5 &amp; 6)
        </h2>
        <p>We process your digital personal data solely for the following specified purposes:</p>
        <ul className="list-disc list-inside space-y-2 text-[13.5px] text-slate-600">
          <li><strong>Real-Time Customer Communication:</strong> Delivering messages between website visitors, autonomous AI agents, and human support desk staff.</li>
          <li><strong>Account Management &amp; Access Control:</strong> Authenticating legitimate users, preventing unauthorized workspace access, and maintaining multi-tenant isolation.</li>
          <li><strong>CRM &amp; Lead Inquiries:</strong> Enabling workspace administrators to respond to sales inquiries and customer support tickets requested by visitors.</li>
          <li><strong>Security &amp; Abuse Prevention:</strong> Enforcing rate limiting, detecting malicious automated attacks, and preserving system audit logs.</li>
        </ul>
      </section>

      {/* Rights of the Data Principal */}
      <section className="space-y-3.5">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          4. Your Rights Under the DPDP Act, 2023
        </h2>
        <p>
          As a Data Principal, you possess statutory rights enforceable under Chapter III of the DPDP Act, 2023:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-orange-100 bg-orange-50/40 space-y-1.5">
            <div className="flex items-center gap-2 text-[13.5px] text-orange-900 font-semibold">
              <Download className="w-4 h-4 text-orange-600 shrink-0" />
              <span>Right to Access Information (Section 11)</span>
            </div>
            <p className="text-[13px] text-slate-600 leading-relaxed">
              You have the right to request a summary of your personal data being processed, the identities of all data processors, and a machine-readable data export via your account settings.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-orange-100 bg-orange-50/40 space-y-1.5">
            <div className="flex items-center gap-2 text-[13.5px] text-orange-900 font-semibold">
              <UserCheck className="w-4 h-4 text-orange-600 shrink-0" />
              <span>Right to Correction &amp; Updating (Section 12)</span>
            </div>
            <p className="text-[13px] text-slate-600 leading-relaxed">
              You can correct, complete, or update any inaccurate or misleading personal data through the Profile settings or by contacting our Grievance Officer.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-orange-100 bg-orange-50/40 space-y-1.5">
            <div className="flex items-center gap-2 text-[13.5px] text-orange-900 font-semibold">
              <Trash2 className="w-4 h-4 text-orange-600 shrink-0" />
              <span>Right to Erasure (Section 12)</span>
            </div>
            <p className="text-[13px] text-slate-600 leading-relaxed">
              You may request total deletion of your personal data when it is no longer necessary for the purpose for which it was processed.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-orange-100 bg-orange-50/40 space-y-1.5">
            <div className="flex items-center gap-2 text-[13.5px] text-orange-900 font-semibold">
              <HeartHandshake className="w-4 h-4 text-orange-600 shrink-0" />
              <span>Right of Grievance Redressal (Section 13)</span>
            </div>
            <p className="text-[13px] text-slate-600 leading-relaxed">
              You have the right to accessible grievance redressal provided by our designated Grievance Officer, with resolution guaranteed within statutory timelines.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-slate-100/90 border border-slate-200 text-[13px] text-slate-600 leading-relaxed">
          <strong>Right to Nominate (Section 14):</strong> You have the right to nominate an individual who, in the event of your death or incapacity, shall exercise your rights as a Data Principal. You may register nominations by submitting a written request to our Grievance Officer.
        </div>
      </section>

      {/* Consent & Withdrawal */}
      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          5. Notice &amp; Withdrawal of Consent (Section 6)
        </h2>
        <p>
          Processing of personal data is carried out based on clear, affirmative, and itemized consent. In accordance with Section 6(4) of the DPDP Act, you have the right to withdraw your consent at any time as easily as it was given.
        </p>
        <p className="text-[13.5px] text-slate-600 leading-relaxed">
          Withdrawal of consent can be triggered directly in your user settings or by visitors clearing widget cookies. Following consent withdrawal, OmniChat will cease processing of the relevant personal data, unless such processing is required or authorized under applicable law.
        </p>
      </section>

      {/* Protection of Children and Minors */}
      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          6. Protection of Children &amp; Minors (Section 9)
        </h2>
        <div className="flex items-start gap-3.5 p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-[13.5px]">
            <p className="font-semibold text-amber-950">Strict Prohibition on Minor Tracking &amp; Profiling</p>
            <p className="leading-relaxed text-slate-600 text-[13px]">
              OmniChat services are intended for professional and business use by individuals aged 18 and older. We do not knowingly collect personal data of children (individuals under 18 years of age) without verifiable parental consent. In accordance with Section 9 of the DPDP Act, OmniChat strictly prohibits tracking, behavioral monitoring, or targeted advertising directed at children.
            </p>
          </div>
        </div>
      </section>

      {/* Third Party Processors */}
      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          7. Third-Party Data Processors
        </h2>
        <p>
          We engage reputable cloud service and AI API providers as Data Processors bound by contractual data protection agreements:
        </p>
        <ul className="list-disc list-inside space-y-1.5 text-[13.5px] text-slate-600">
          <li><strong>Large Language Model AI APIs:</strong> OpenAI, Anthropic, and Google Gemini (processing message text solely to generate customer responses in real time without training on customer data).</li>
          <li><strong>Cloud Infrastructure &amp; Database:</strong> Firebase / Google Cloud Platform (hosted in secure regional facilities with TLS 1.3 encryption in transit and AES-256 encryption at rest).</li>
        </ul>
      </section>

      {/* Grievance Redressal and DPBI */}
      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          8. Grievance Officer &amp; Complaint Procedure
        </h2>
        <p>
          If you have questions, grievances, or wish to exercise your rights under the DPDP Act 2023, please contact our designated Grievance Officer:
        </p>

        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-[13px]">
          <div>
            <span className="font-semibold text-slate-900">Designated Grievance Officer:</span>{' '}
            <span className="text-slate-700">[Designated Grievance Officer]</span>
          </div>
          <div>
            <span className="font-semibold text-slate-900">Email:</span>{' '}
            <a href="mailto:dpo@omnichat.example" className="text-orange-600 font-medium hover:underline">dpo@omnichat.example</a>
          </div>
          <div>
            <span className="font-semibold text-slate-900">Organization:</span>{' '}
            <span className="text-slate-700">OmniChat Technologies Private Limited [Configuration Placeholder]</span>
          </div>
          <div>
            <span className="font-semibold text-slate-900">Resolution Timeframe:</span>{' '}
            <span className="text-slate-700">Grievances are acknowledged within 24 hours and addressed within 30 days under statutory rules.</span>
          </div>
          <div className="pt-2">
            <button
              onClick={() => navigate('/grievance')}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-white bg-orange-600 hover:bg-orange-700 px-3.5 py-2 rounded-lg transition-colors cursor-pointer shadow-xs"
            >
              Open Online Grievance Form
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-slate-100/90 border border-slate-200 text-[13px] text-slate-600 mt-2">
          <Scale className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <p>
            <strong>Complaint to the Data Protection Board of India (DPBI):</strong> If your grievance is not resolved by our Grievance Officer within 30 days, or if you are dissatisfied with the resolution, you have the right to lodge a complaint with the Data Protection Board of India under Section 13(3) of the DPDP Act.
          </p>
        </div>
      </section>
    </LegalLayout>
  );
};
