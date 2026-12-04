import React, { useState } from 'react';
import { LegalLayout } from './LegalLayout';
import { api } from '../../services/api';
import { AlertCircle, CheckCircle, Send, Scale, Clock, ShieldCheck, Mail } from 'lucide-react';

export const GrievancePage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<'access' | 'correction' | 'erasure' | 'consent_withdrawal' | 'unauthorized_processing' | 'other'>('access');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<{ id: string; message: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !email.trim() || !subject.trim() || !description.trim()) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post<any>('/api/grievance', {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        category,
        subject: subject.trim(),
        description: description.trim(),
      });

      if (res.success && res.ticketId) {
        setSubmittedTicket({
          id: res.ticketId,
          message: res.message || 'Your grievance has been submitted successfully.',
        });
      } else {
        throw new Error(res.error || 'Failed to submit grievance');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while submitting your grievance. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <LegalLayout
      title="DPDP Grievance Redressal Portal"
      subtitle="Statutory grievance redressal mechanism established under Section 13 of the Digital Personal Data Protection Act, 2023."
      lastUpdated="September 2026"
      activeTab="grievance"
    >
      {/* Statutory Info Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 p-4 rounded-xl bg-orange-50/60 border border-orange-200/80 text-[13px]">
        <div className="flex items-start gap-2.5 text-slate-700">
          <Clock className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-900 block text-[13.5px]">30-Day Resolution</span>
            Statutory redressal within 30 days under DPDP rules.
          </div>
        </div>
        <div className="flex items-start gap-2.5 text-slate-700">
          <Mail className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-900 block text-[13.5px]">Direct DPO Email</span>
            <a href="mailto:dpo@omnichat.example" className="text-orange-700 underline font-medium">dpo@omnichat.example</a>
          </div>
        </div>
        <div className="flex items-start gap-2.5 text-slate-700">
          <Scale className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-900 block text-[13.5px]">DPBI Escalation</span>
            Right to appeal to Data Protection Board of India.
          </div>
        </div>
      </div>

      {submittedTicket ? (
        <div className="p-7 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3.5">
          <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Grievance Registered Successfully</h3>
          <p className="text-[13.5px] text-slate-600 max-w-lg mx-auto leading-relaxed">
            {submittedTicket.message}
          </p>
          <div className="inline-block px-4 py-2 bg-white border border-emerald-300 rounded-lg text-sm font-mono font-bold text-emerald-800 shadow-xs">
            Tracking Ticket ID: {submittedTicket.id}
          </div>
          <p className="text-xs text-slate-500">
            A copy of this notice has been transmitted to our Designated Grievance Officer. You may reference this ticket ID in any subsequent correspondence.
          </p>
          <div className="pt-2">
            <button
              onClick={() => {
                setSubmittedTicket(null);
                setSubject('');
                setDescription('');
              }}
              className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
            >
              Submit another grievance
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4.5">
          <div>
            <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 mb-1">
              Submit a Data Protection Grievance or Request
            </h2>
            <p className="text-[13px] text-slate-500">
              Please provide precise information so our Data Protection Officer can identify your records and address your concern.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                Your Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full text-[13.5px] px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                Registered Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. rahul-57@example.com"
                className="w-full text-[13.5px] px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                Contact Phone Number (Optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full text-[13.5px] px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                Grievance Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e: any) => setCategory(e.target.value)}
                className="w-full text-[13.5px] px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-white"
              >
                <option value="access">Right to Access Personal Data (Section 11)</option>
                <option value="correction">Right to Correction / Updating (Section 12)</option>
                <option value="erasure">Right to Erasure / Deletion (Section 12)</option>
                <option value="consent_withdrawal">Withdrawal of Consent (Section 6)</option>
                <option value="unauthorized_processing">Report Unauthorized Data Processing</option>
                <option value="other">Other Data Protection Inquiry</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
              Subject Summary <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Request complete deletion of conversation history"
              className="w-full text-[13.5px] px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
              Detailed Description of Grievance <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please provide details, URLs, workspace names, or relevant chat interaction timestamps..."
              className="w-full text-[13.5px] px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Submitted under the provisions of the Digital Personal Data Protection Act, 2023.
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-semibold text-[13.5px] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Submitting Grievance...' : 'Submit Official Grievance'}</span>
            </button>
          </div>
        </form>
      )}

      {/* DPBI Statutory Notice */}
      <section className="mt-7 pt-5 border-t border-slate-200 text-[13px] text-slate-600 space-y-2">
        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-[13.5px]">
          <Scale className="w-4 h-4 text-orange-600" />
          <span>Escalation to the Data Protection Board of India (DPBI)</span>
        </h3>
        <p className="text-slate-600 leading-relaxed">
          In accordance with Section 13(3) of the DPDP Act 2023, if you have exhausted the grievance redressal mechanism provided by OmniChat and your grievance has not been resolved within thirty (30) days from the date of submission, or if you are dissatisfied with the manner in which the grievance was addressed, you have the statutory right to file a complaint directly with the Data Protection Board of India.
        </p>
      </section>
    </LegalLayout>
  );
};
