import React from 'react';
import { LegalLayout } from './LegalLayout';
import { Cookie, ShieldCheck, Settings } from 'lucide-react';

export const CookiePolicyPage: React.FC = () => {
  return (
    <LegalLayout
      title="Cookie & Local Storage Policy"
      subtitle="Details of cookies, session tokens, and local web storage utilized across the OmniChat web application and embedded chat widget."
      lastUpdated="September 2026"
      activeTab="cookies"
    >
      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          1. Understanding Cookies &amp; Web Storage
        </h2>
        <p>
          Cookies and web storage technologies (such as HTML5 `localStorage` and `sessionStorage`) are small data files placed on your device to enable application security, persist your login session, and allow continuous conversation thread continuity on the customer support widget.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          2. Inventory of Cookies &amp; Storage Keys
        </h2>
        <p>
          Below is a complete inventory of storage keys utilized across OmniChat services:
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                <th className="py-3 px-3.5 text-xs font-semibold">Storage Key</th>
                <th className="py-3 px-3.5 text-xs font-semibold">Type / Category</th>
                <th className="py-3 px-3.5 text-xs font-semibold">Purpose</th>
                <th className="py-3 px-3.5 text-xs font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600">
              <tr className="hover:bg-slate-50/50">
                <td className="py-3 px-3.5 font-mono text-[12.5px] text-slate-900 font-semibold">omnichat_token</td>
                <td className="py-3 px-3.5">
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[11px] font-medium inline-block">
                    Strictly Necessary
                  </span>
                </td>
                <td className="py-3 px-3.5 text-[13px]">Bearer session authorization token for authenticated dashboard admins and agents.</td>
                <td className="py-3 px-3.5 text-[13px] whitespace-nowrap">30 Days</td>
              </tr>
              <tr className="hover:bg-slate-50/50">
                <td className="py-3 px-3.5 font-mono text-[12.5px] text-slate-900 font-semibold">omnichat_workspace_id</td>
                <td className="py-3 px-3.5">
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[11px] font-medium inline-block">
                    Strictly Necessary
                  </span>
                </td>
                <td className="py-3 px-3.5 text-[13px]">Maintains active workspace context across tenant operations.</td>
                <td className="py-3 px-3.5 text-[13px] whitespace-nowrap">Persistent</td>
              </tr>
              <tr className="hover:bg-slate-50/50">
                <td className="py-3 px-3.5 font-mono text-[12.5px] text-slate-900 font-semibold">omnichat_visitor_id</td>
                <td className="py-3 px-3.5">
                  <span className="bg-orange-50 text-orange-700 border border-orange-200 px-2 py-0.5 rounded text-[11px] font-medium inline-block">
                    Widget Functionality
                  </span>
                </td>
                <td className="py-3 px-3.5 text-[13px]">Identifies returning chat visitors to maintain continuous conversation history.</td>
                <td className="py-3 px-3.5 text-[13px] whitespace-nowrap">30 Days</td>
              </tr>
              <tr className="hover:bg-slate-50/50">
                <td className="py-3 px-3.5 font-mono text-[12.5px] text-slate-900 font-semibold">omnichat_audio_pref</td>
                <td className="py-3 px-3.5">
                  <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded text-[11px] font-medium inline-block">
                    User Preference
                  </span>
                </td>
                <td className="py-3 px-3.5 text-[13px]">Remembers agent mute/unmute notification chime setting.</td>
                <td className="py-3 px-3.5 text-[13px] whitespace-nowrap">Persistent</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-[16px] sm:text-[17px] font-bold text-slate-900 border-b border-slate-100 pb-2">
          3. Managing &amp; Clearing Cookies
        </h2>
        <p>
          You can configure your browser to reject all cookies or notify you when a cookie is set. However, blocking strictly necessary session cookies will prevent login to the dashboard and disrupt message delivery.
        </p>
        <p className="text-[13px] text-slate-500">
          To reset your widget tracking data immediately, you may clear site data for your domain in your browser settings.
        </p>
      </section>
    </LegalLayout>
  );
};
