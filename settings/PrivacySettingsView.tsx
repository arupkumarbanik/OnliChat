import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../router/router';
import { api } from '../../services/api';
import {
  Shield,
  UserCheck,
  Download,
  Trash2,
  AlertTriangle,
  Check,
  Save,
  RotateCcw,
  Mail,
  Scale,
  Clock,
  ExternalLink,
} from 'lucide-react';

export const PrivacySettingsView: React.FC = () => {
  const { user, refreshAuth, logout } = useAuth();
  const { navigate } = useRouter();

  // Profile correction state
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Consent state
  const [isWithdrawingConsent, setIsWithdrawingConsent] = useState(false);
  const [consentMsg, setConsentMsg] = useState<string | null>(null);

  // Retention cleanup state
  const [retentionDays, setRetentionDays] = useState(90);
  const [isPurging, setIsPurging] = useState(false);
  const [purgeSuccess, setPurgeSuccess] = useState<string | null>(null);

  // Account deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Handle Profile Correction
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    if (!name.trim() || !email.trim()) {
      setProfileError('Name and email are required');
      return;
    }

    setIsUpdatingProfile(true);
    try {
      const res = await api.put<any>('/api/auth/me', {
        name: name.trim(),
        email: email.trim(),
      });
      if (res.user) {
        await refreshAuth();
        setProfileSuccess('Profile successfully updated in accordance with DPDP Section 12.');
        setTimeout(() => setProfileSuccess(null), 3500);
      }
    } catch (err: any) {
      setProfileError(err.message || 'Failed to update profile');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Handle Data Export
  const handleExportData = async () => {
    try {
      const token = api.getToken();
      const res = await fetch('/api/auth/me/export', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Export request failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `omnichat-dpdp-export-${user?.id || 'data'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'Failed to download personal data export.');
    }
  };

  // Handle Consent Withdrawal
  const handleWithdrawConsent = async () => {
    if (!window.confirm('Are you sure you want to withdraw consent? Non-essential personal data processing will be suspended.')) {
      return;
    }
    setIsWithdrawingConsent(true);
    try {
      const res = await api.post<any>('/api/auth/consent/withdraw', {});
      if (res.success) {
        await refreshAuth();
        setConsentMsg('Consent has been withdrawn successfully.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to withdraw consent');
    } finally {
      setIsWithdrawingConsent(false);
    }
  };

  // Handle Retention Purge
  const handlePurgeTelemetry = async () => {
    if (!window.confirm(`Permanently purge all visitor telemetry older than ${retentionDays} days?`)) {
      return;
    }
    setIsPurging(true);
    setPurgeSuccess(null);
    try {
      const res = await api.post<any>('/api/privacy/retention/cleanup', { retentionDays });
      if (res.success) {
        setPurgeSuccess(`Purged ${res.purgedSessions || 0} visitor sessions and ${res.purgedEvents || 0} telemetry events older than ${retentionDays} days.`);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to run retention cleanup');
    } finally {
      setIsPurging(false);
    }
  };

  // Handle Account Erasure
  const handleDeleteAccount = async () => {
    if (confirmText !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm erasure.');
      return;
    }
    setIsDeletingAccount(true);
    setDeleteError(null);
    try {
      const res = await api.delete<any>('/api/auth/me');
      if (res.success) {
        await logout();
        navigate('/');
      }
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete account');
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-transparent p-5 rounded-2xl border border-orange-200/80">
        <div className="flex items-center gap-2 text-xs font-semibold text-orange-800 uppercase tracking-wider mb-1">
          <Shield className="w-4 h-4 text-orange-600" />
          Digital Personal Data Protection Act, 2023
        </div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          Privacy Rights &amp; Data Governance Center
        </h2>
        <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
          Manage your personal data rights under the DPDP Act 2023, including right to access, right to correction, right to erasure, consent withdrawal, and statutory grievance mechanisms.
        </p>
      </div>

      {/* Grid: Profile Correction & Consent */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Correction (Section 12) */}
        <form onSubmit={handleUpdateProfile} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-orange-600" />
              Profile Correction (Section 12)
            </h3>
            <span className="text-[11px] text-slate-400">Right to Update</span>
          </div>

          {profileSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{profileSuccess}</span>
            </div>
          )}

          {profileError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {profileError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Account Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>

          <button
            type="submit"
            disabled={isUpdatingProfile}
            className="w-full py-2 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isUpdatingProfile ? 'Updating Profile...' : 'Save Profile Changes'}</span>
          </button>
        </form>

        {/* Consent Record & Withdrawal (Section 6) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-orange-600" />
              Consent Record &amp; Withdrawal (Section 6)
            </h3>
            <span className="text-[11px] text-slate-400">Section 6(4)</span>
          </div>

          {consentMsg && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              {consentMsg}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Consent Status:</span>
              {user?.consentRecord?.withdrawnAt ? (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold text-[11px]">
                  Withdrawn
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[11px]">
                  Active &amp; Granted
                </span>
              )}
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span className="text-slate-500">Notice Version:</span>
              <span className="font-mono text-slate-800 font-medium">DPDP-v{user?.consentRecord?.version || '1.0'}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span className="text-slate-500">Recorded At:</span>
              <span className="font-mono text-slate-800">
                {user?.consentRecord?.givenAt ? new Date(user.consentRecord.givenAt).toLocaleDateString() : 'At Registration'}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Under Section 6(4) of the DPDP Act, you may withdraw consent as easily as it was given. Non-essential processing of your personal data will cease immediately.
          </p>

          <button
            type="button"
            onClick={handleWithdrawConsent}
            disabled={isWithdrawingConsent || Boolean(user?.consentRecord?.withdrawnAt)}
            className="w-full py-2 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors disabled:opacity-50"
          >
            {user?.consentRecord?.withdrawnAt ? 'Consent Withdrawn' : isWithdrawingConsent ? 'Processing...' : 'Withdraw Consent'}
          </button>
        </div>
      </div>

      {/* Grid: Personal Data Export & Configurable Retention */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Data Portability / Export (Section 11) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-orange-600" />
              Personal Data Export (Section 11)
            </h3>
            <span className="text-[11px] text-slate-400">Machine-Readable</span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Obtain a complete, portable JSON export containing your user profile, workspace memberships, recorded consent entries, and registered identifiers.
          </p>

          <button
            type="button"
            onClick={handleExportData}
            className="inline-flex items-center gap-2 py-2 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download My Data (JSON)</span>
          </button>
        </div>

        {/* Data Retention & Cleanup (Section 8) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-600" />
              Configurable Data Retention (Section 8)
            </h3>
            <span className="text-[11px] text-slate-400">Retention Limit</span>
          </div>

          {purgeSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              {purgeSuccess}
            </div>
          )}

          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-700">Purge Telemetry Older Than:</label>
            <select
              value={retentionDays}
              onChange={(e) => setRetentionDays(Number(e.target.value))}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-orange-500/20"
            >
              <option value={30}>30 Days</option>
              <option value={60}>60 Days</option>
              <option value={90}>90 Days (Recommended)</option>
              <option value={180}>180 Days</option>
              <option value={365}>365 Days</option>
            </select>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Data Fiduciaries must erase personal data once the specified purpose has been fulfilled. Purges visitor telemetry and logs.
          </p>

          <button
            type="button"
            onClick={handlePurgeTelemetry}
            disabled={isPurging}
            className="py-2 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors disabled:opacity-50"
          >
            {isPurging ? 'Purging Old Data...' : 'Execute Retention Purge'}
          </button>
        </div>
      </div>

      {/* Grievance Mechanism & DPBI */}
      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 shadow-xs space-y-3">
        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <Scale className="w-4 h-4 text-orange-600" />
          Statutory Grievance Redressal (Section 13)
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          If you have concerns regarding your digital personal data, you may submit a formal complaint to our Designated Grievance Officer, who is obligated under DPDP Rules to address grievances within 30 days.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate('/grievance')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 hover:text-orange-800 bg-orange-100 hover:bg-orange-200/80 px-3.5 py-1.5 rounded-lg transition-colors border border-orange-200"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Open Grievance Form</span>
            <ExternalLink className="w-3 h-3 ml-0.5" />
          </button>
          <span className="text-xs text-slate-500">
            DPO Contact: <strong className="text-slate-700">dpo@omnichat.example</strong>
          </span>
        </div>
      </div>

      {/* Danger Zone: Right to Erasure / Account Deletion (Section 12) */}
      <div className="bg-rose-50/50 rounded-2xl p-6 border border-rose-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-rose-200 pb-3">
          <h3 className="font-bold text-sm text-rose-900 flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-rose-600" />
            Right to Erasure &amp; Account Deletion (Section 12)
          </h3>
          <span className="text-[11px] font-semibold text-rose-600 uppercase">Irreversible</span>
        </div>

        <p className="text-xs text-rose-800/90 leading-relaxed">
          Permanently delete your user account, workspace memberships, and all associated personal data from OmniChat servers. This action cannot be undone.
        </p>

        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          className="py-2 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors shadow-xs"
        >
          Request Total Account Erasure
        </button>
      </div>

      {/* Deletion Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <AlertTriangle className="w-6 h-6" />
              <h4 className="text-base font-bold text-slate-900">Confirm Complete Account Erasure</h4>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              In accordance with Section 12 of the DPDP Act 2023, this will immediately and irrevocably erase your credentials, profile, session tokens, and personal records.
            </p>

            {deleteError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {deleteError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Type <strong className="text-rose-600">DELETE</strong> to confirm:
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setConfirmText('');
                  setDeleteError(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeletingAccount || confirmText !== 'DELETE'}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
              >
                {isDeletingAccount ? 'Erasing Data...' : 'Permanently Erase Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
