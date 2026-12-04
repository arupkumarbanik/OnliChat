import React, { useState, useEffect } from 'react';
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Save,
  Clock,
  Mail,
  MapPin,
  DollarSign,
  Package,
  Layers,
  Sparkles,
  RefreshCw,
  Info,
} from 'lucide-react';
import { api } from '../../services/api';

interface BusinessInfoTabProps {
  siteId: string;
}

export const BusinessInfoTab: React.FC<BusinessInfoTabProps> = ({ siteId }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  // Structured fields
  const [businessName, setBusinessName] = useState('');
  const [description, setDescription] = useState('');
  const [services, setServices] = useState('');
  const [products, setProducts] = useState('');
  const [pricing, setPricing] = useState('');
  const [openingHours, setOpeningHours] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [address, setAddress] = useState('');
  const [policies, setPolicies] = useState('');

  const loadBusinessInfo = async () => {
    try {
      setLoading(true);
      const res = await api.getBusinessInfo(siteId);
      if (res.businessInfo) {
        const info = res.businessInfo.metadata?.businessInfo || {};
        setBusinessName(info.businessName || res.businessInfo.title?.replace(/ - Core Information$/, '') || '');
        setDescription(info.description || '');
        setServices(info.services || '');
        setProducts(info.products || '');
        setPricing(info.pricing || '');
        setOpeningHours(info.openingHours || '');
        setContactInfo(info.contactEmail || info.contactInfo || '');
        setAddress(info.location || info.address || '');
        setPolicies(info.policies || '');
        setUpdatedAt(res.businessInfo.updatedAt);
      } else {
        // Defaults
        setBusinessName('');
        setDescription('');
        setServices('');
        setProducts('');
        setPricing('');
        setOpeningHours('');
        setContactInfo('');
        setAddress('');
        setPolicies('');
        setUpdatedAt(null);
      }
    } catch (err) {
      console.error('Failed to load business info:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBusinessInfo();
  }, [siteId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.saveBusinessInfo({
        siteId,
        businessName: businessName.trim(),
        description: description.trim(),
        services: services.trim(),
        products: products.trim(),
        pricing: pricing.trim(),
        openingHours: openingHours.trim(),
        contactInfo: contactInfo.trim(),
        address: address.trim(),
        policies: policies.trim(),
      });
      setUpdatedAt(res.article.updatedAt);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save business information:', err);
      alert('Failed to save business information.');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { label: 'Business Name', value: businessName, icon: Building2 },
    { label: 'Company Description', value: description, icon: Info },
    { label: 'Services', value: services, icon: Layers },
    { label: 'Products', value: products, icon: Package },
    { label: 'Pricing Information', value: pricing, icon: DollarSign },
    { label: 'Opening Hours', value: openingHours, icon: Clock },
    { label: 'Contact Information', value: contactInfo, icon: Mail },
    { label: 'Physical Address', value: address, icon: MapPin },
    { label: 'Company Policies', value: policies, icon: ShieldCheck },
  ];

  const configuredCount = fields.filter((f) => f.value.trim().length > 0).length;

  return (
    <div className="space-y-6">
      {/* Priority Banner */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-orange-600">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-slate-900">
                Tier 1 Authority – Higher Priority AI Knowledge
              </span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 uppercase font-bold tracking-wider">
                Max Priority
              </span>
            </div>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Business information has first-priority weighting in the AI grounding engine. When visitors ask about hours, contact details, pricing, or company policies, this data takes precedence.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 text-sm flex-shrink-0">
          <span className="text-slate-500 font-medium">Status:</span>
          <span className="font-bold text-slate-800">
            {configuredCount} of {fields.length} Configured
          </span>
        </div>
      </div>

      {/* Field Completion Status Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <div className="text-sm font-bold text-slate-800 mb-2.5 flex items-center justify-between">
          <span>Field Verification Summary</span>
          <span className="text-slate-500 font-semibold text-xs">
            {Math.round((configuredCount / fields.length) * 100)}% Complete
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {fields.map((f, idx) => {
            const isFilled = f.value.trim().length > 0;
            return (
              <div
                key={idx}
                className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 transition-colors ${
                  isFilled
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-500 font-medium'
                }`}
              >
                {isFilled ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                )}
                <span className="truncate">{f.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Structured Editor Form */}
      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-orange-600" />
              Core Business Profile
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Keep these details updated so AI answers visitor inquiries with 100% factual fidelity.
            </p>
          </div>
          {updatedAt && (
            <div className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Last synced: {new Date(updatedAt).toLocaleString()}</span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-orange-500" />
            Loading business data...
          </div>
        ) : (
          <div className="space-y-5">
            {/* Business Name & Hours */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Business Name *</span>
                  {businessName.trim() ? (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Configured</span>
                  ) : (
                    <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">Empty</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acme Cloud Platform"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Opening Hours</span>
                  {openingHours.trim() ? (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Configured</span>
                  ) : (
                    <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">Empty</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Monday-Friday, 9 AM-6 PM PST"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center justify-between">
                <span>Business Description & Value Proposition</span>
                {description.trim() ? (
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Configured</span>
                ) : (
                  <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">Empty</span>
                )}
              </label>
              <textarea
                rows={3}
                placeholder="Describe your company, what you specialize in, and what distinguishes your offerings..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-y"
              />
            </div>

            {/* Services & Products */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Services Offered</span>
                  {services.trim() ? (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Configured</span>
                  ) : (
                    <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">Empty</span>
                  )}
                </label>
                <textarea
                  rows={3}
                  placeholder="List of primary services e.g. Cloud hosting, database clusters, SSL certificates, load balancing..."
                  value={services}
                  onChange={(e) => setServices(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-y"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Products Catalog</span>
                  {products.trim() ? (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Configured</span>
                  ) : (
                    <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">Empty</span>
                  )}
                </label>
                <textarea
                  rows={3}
                  placeholder="List of products or packages e.g. Starter VPS, Pro Cluster, Enterprise Dedicated..."
                  value={products}
                  onChange={(e) => setProducts(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-y"
                />
              </div>
            </div>

            {/* Pricing Information */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center justify-between">
                <span>Pricing Information & Tier Structure</span>
                {pricing.trim() ? (
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Configured</span>
                ) : (
                  <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">Empty</span>
                )}
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Basic Plan: $10/mo (1 CPU, 2GB RAM). Pro Plan: $25/mo (2 CPUs, 8GB RAM). Annual discounts: 20% off."
                value={pricing}
                onChange={(e) => setPricing(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-y"
              />
            </div>

            {/* Contact Information & Physical Address */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Contact Information</span>
                  {contactInfo.trim() ? (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Configured</span>
                  ) : (
                    <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">Empty</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="e.g. support-70@example.com, +1 (555) 019-2834"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Physical Address / Office Location</span>
                  {address.trim() ? (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Configured</span>
                  ) : (
                    <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">Empty</span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="e.g. 100 Technology Plaza, San Francisco, CA 94105, USA"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* Policies */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center justify-between">
                <span>Important Policies, SLA, and Terms</span>
                {policies.trim() ? (
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">Configured</span>
                ) : (
                  <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">Empty</span>
                )}
              </label>
              <textarea
                rows={3}
                placeholder="e.g. 99.9% SLA uptime guarantee. 30-day refund policy on all annual plans. Fair usage bandwidth policy applies."
                value={policies}
                onChange={(e) => setPolicies(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-y"
              />
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div className="text-sm text-slate-500 flex items-center gap-1.5 font-normal">
            <Sparkles className="w-4 h-4 text-orange-500" />
            <span>Updates immediately synchronize with AI assistant grounding</span>
          </div>

          <div className="flex items-center gap-3">
            {savedSuccess && (
              <span className="text-sm font-bold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Saved & Synchronized!
              </span>
            )}
            <button
              type="submit"
              disabled={saving || loading}
              className="px-5 py-2.5 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-600 hover:from-orange-600 hover:to-amber-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-orange-glow transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving Changes...' : 'Save Business Information'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
