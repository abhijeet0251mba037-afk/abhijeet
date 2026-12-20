import React, { useEffect, useState } from 'react';
import { Save, RotateCcw } from 'lucide-react';
import type { UserProfile } from '../types';
import { FIELD_LIMITS } from '../utils/format';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ProfilePageProps {
  profile: UserProfile;
  isDemoMode: boolean;
  onSaveProfile: (
    fields: Pick<
      UserProfile,
      'businessName' | 'ownerName' | 'email' | 'phone' | 'city' | 'gstNumber' | 'iecNumber'
    >
  ) => Promise<void>;
  onResetDemoData: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const PROFILE_IMAGE = '/src/assets/images/artisan_workshop_profile_1797776138913.jpg';

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  isDemoMode,
  onSaveProfile,
  onResetDemoData,
  onNotify,
}) => {
  const [businessName, setBusinessName] = useState(profile.businessName);
  const [ownerName, setOwnerName] = useState(profile.ownerName);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [city, setCity] = useState(profile.city);
  const [gstNumber, setGstNumber] = useState(profile.gstNumber);
  const [iecNumber, setIecNumber] = useState(profile.iecNumber);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setBusinessName(profile.businessName);
    setOwnerName(profile.ownerName);
    setEmail(profile.email);
    setPhone(profile.phone);
    setCity(profile.city);
    setGstNumber(profile.gstNumber);
    setIecNumber(profile.iecNumber);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (businessName.trim().length < 2) {
      setError('Please enter your business name.');
      return;
    }
    if (email.trim() && !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile({
        businessName: businessName.trim().slice(0, FIELD_LIMITS.businessName),
        ownerName: ownerName.trim().slice(0, FIELD_LIMITS.ownerName),
        email: email.trim().slice(0, FIELD_LIMITS.email),
        phone: phone.trim().slice(0, FIELD_LIMITS.phone),
        city: city.trim().slice(0, FIELD_LIMITS.city),
        gstNumber: gstNumber.trim().toUpperCase().slice(0, FIELD_LIMITS.gstNumber),
        iecNumber: iecNumber.trim().toUpperCase().slice(0, FIELD_LIMITS.iecNumber),
      });
      onNotify('success', 'Business profile saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Summary Card */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
              {!imgFailed ? (
                <img
                  src={PROFILE_IMAGE}
                  alt="Indian textile swatches and brass craft tools"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#0B2545] text-white font-semibold text-lg">
                  {(businessName || 'EM').slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#0B2545] truncate">
                {profile.businessName || 'Your Business'}
              </h2>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {profile.city || 'India'} · {isDemoMode ? 'Demo Data' : 'Cloud Synced'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Account Mode</span>
              <span className="font-medium text-[#0B2545]">
                {isDemoMode ? 'Demo (This Device)' : 'Google Account Sync'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">GSTIN</span>
              <span className="font-mono text-slate-800">{profile.gstNumber || 'Not set'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">IEC Code</span>
              <span className="font-mono text-slate-800">{profile.iecNumber || 'Not set'}</span>
            </div>
          </div>

          {isDemoMode && (
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <p className="text-xs text-slate-500 leading-relaxed">
                You are viewing illustrative demo data. No real personal or company records are used.
              </p>
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Sample Demo Data
              </button>
            </div>
          )}
        </aside>

        {/* Editable Business Details Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <h3 className="text-base font-semibold text-[#0B2545]">
              Business &amp; Registration Details
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Used to pre-fill headers on your printable export documentation checklists.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prof-business" className="block text-xs font-medium text-slate-700 mb-1.5">
                Business Name *
              </label>
              <input
                id="prof-business"
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Jaipur Handloom Studio"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prof-owner" className="block text-xs font-medium text-slate-700 mb-1.5">
                Owner Name
              </label>
              <input
                id="prof-owner"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                Email
              </label>
              <input
                id="prof-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="business@example.in"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                Phone Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 90000 00000"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="prof-city" className="block text-xs font-medium text-slate-700 mb-1.5">
                City
              </label>
              <input
                id="prof-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Jaipur"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prof-gst" className="block text-xs font-medium text-slate-700 mb-1.5">
                GST Number (GSTIN)
              </label>
              <input
                id="prof-gst"
                type="text"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value)}
                placeholder="15-character GSTIN"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono uppercase"
              />
            </div>

            <div>
              <label htmlFor="prof-iec" className="block text-xs font-medium text-slate-700 mb-1.5">
                IEC Number (DGFT)
              </label>
              <input
                id="prof-iec"
                type="text"
                value={iecNumber}
                onChange={(e) => setIecNumber(e.target.value)}
                placeholder="10-character IEC"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono uppercase"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-medium hover:bg-[#133660] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Business Profile'}
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Sample Demo Data?"
        description="This will restore the default 12 sample export orders, 4 illustrative RoDTEP calculations, and demo business profile in your browser."
        confirmLabel="Reset Demo Data"
        isDestructive={false}
        onConfirm={() => {
          onResetDemoData();
          setConfirmReset(false);
          onNotify('info', 'Sample demo data restored.');
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
