import React, { useState } from 'react';
import {
  LayoutDashboard,
  FileCheck2,
  ClipboardList,
  Calculator,
  Globe2,
  Truck,
  Building2,
  Menu,
  X,
  LogOut,
  LogIn,
  MailWarning,
  RefreshCw,
} from 'lucide-react';
import type { PageRoute } from '../types';
import { LEGAL_DISCLAIMER } from '../data/demoData';
import { GoogleIcon } from './GoogleIcon';

interface LayoutProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  isDemoMode: boolean;
  userEmail: string | null;
  userDisplayName: string | null;
  userPhotoURL: string | null;
  signingIn: boolean;
  businessName: string;
  needsEmailVerification: boolean;
  onResendVerification: () => void;
  onRefreshVerification: () => void;
  onGoogleSignIn: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onNewOrder: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: PageRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'documentation', label: 'Documentation', icon: FileCheck2 },
  { id: 'orders', label: 'Export Orders', icon: ClipboardList },
  { id: 'rodtep', label: 'RoDTEP Estimator', icon: Calculator },
  { id: 'amazon', label: 'Amazon Global', icon: Globe2 },
  { id: 'shipping', label: 'Shipping Compare', icon: Truck },
  { id: 'profile', label: 'Business Profile', icon: Building2 },
];

const PAGE_TITLES: Record<PageRoute, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Overview Dashboard',
    subtitle: 'Track export orders, documentation readiness, and estimated benefits.',
  },
  documentation: {
    title: 'Export Documentation Guide',
    subtitle: 'Create an order dossier and verify commonly required Indian export documents.',
  },
  orders: {
    title: 'Export Order Management',
    subtitle: 'Search, review, update status, and manage your export order register.',
  },
  rodtep: {
    title: 'RoDTEP Benefit Estimator',
    subtitle: 'Estimate potential benefit using your own verified DGFT notification rate.',
  },
  amazon: {
    title: 'Amazon Global Selling',
    subtitle: 'Select target international stores and prepare your seller onboarding checklist.',
  },
  shipping: {
    title: 'Shipping Comparison',
    subtitle: 'Compare illustrative sample courier options across origin hubs and weights.',
  },
  profile: {
    title: 'Business Profile & Settings',
    subtitle: 'Manage your MSME details, GSTIN, IEC reference, and account settings.',
  },
};

export const Layout: React.FC<LayoutProps> = ({
  activePage,
  onNavigate,
  isDemoMode,
  userEmail,
  userDisplayName,
  userPhotoURL,
  signingIn,
  businessName,
  needsEmailVerification,
  onResendVerification,
  onRefreshVerification,
  onGoogleSignIn,
  onOpenAuth,
  onLogout,
  onNewOrder,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (page: PageRoute) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const pageMeta = PAGE_TITLES[activePage];

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B2545] text-white flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 lg:static lg:shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Block */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
          >
            <div className="w-8 h-8 rounded-lg bg-[#14B8A6]/15 border border-[#14B8A6]/40 flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                aria-hidden="true"
              >
                <path d="M4 17L12 5L20 17H16.2L12 10.6L7.8 17H4Z" fill="#FFFFFF" />
                <path
                  d="M8.5 19.5H15.5"
                  stroke="#14B8A6"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span className="text-[17px] font-bold tracking-tight text-white truncate">
              ExportMitra
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-300 hover:text-white rounded-md cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0D9488] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Account Summary */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            {!isDemoMode && userPhotoURL ? (
              <img
                src={userPhotoURL}
                alt={userDisplayName || 'Account'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full border border-white/20 object-cover shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-xs font-semibold text-teal-200 shrink-0">
                {(isDemoMode ? 'EM' : (userDisplayName || userEmail || 'U')).slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-white truncate">
                {isDemoMode ? businessName || 'Demo Workspace' : userDisplayName || businessName}
              </p>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {isDemoMode ? 'Viewing sample data' : userEmail || 'Signed in with Google'}
              </p>
            </div>
          </div>

          {isDemoMode ? (
            <div className="space-y-2">
              <button
                type="button"
                disabled={signingIn}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGoogleSignIn();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
                {signingIn ? 'Signing in...' : 'Sign in with Google'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3 h-3" />
                Email Sign In
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onLogout();
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-[#0B2545] rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-base sm:text-lg font-semibold text-[#0B2545] truncate">
                  {pageMeta.title}
                </h1>
                {isDemoMode && (
                  <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tracking-wide rounded bg-amber-100 text-amber-900 border border-amber-200 whitespace-nowrap shrink-0">
                    DEMO MODE
                  </span>
                )}
              </div>
              <p className="hidden md:block text-xs text-slate-500 truncate">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isDemoMode && (
              <button
                type="button"
                disabled={signingIn}
                onClick={onGoogleSignIn}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs sm:text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <GoogleIcon className="w-4 h-4 shrink-0" />
                {signingIn ? 'Signing in...' : 'Sign in with Google'}
              </button>
            )}
            <button
              type="button"
              onClick={onNewOrder}
              className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs sm:text-sm font-medium hover:bg-[#133660] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              New Export Order
            </button>
          </div>
        </header>

        {/* Email verification notice for newly created email/password accounts */}
        {!isDemoMode && needsEmailVerification && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-amber-900">
              <MailWarning className="w-4 h-4 shrink-0 text-amber-700" />
              <span>
                Please verify your email address ({userEmail}) to save your changes to your account.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onResendVerification}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-amber-300 text-amber-900 rounded-md hover:bg-amber-100 cursor-pointer whitespace-nowrap"
              >
                Resend Link
              </button>
              <button
                type="button"
                onClick={onRefreshVerification}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-amber-800 text-white rounded-md hover:bg-amber-900 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                I&apos;ve Verified
              </button>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        {/* Legal & Compliance Disclaimer Footer */}
        <footer className="mt-auto border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-5 no-print">
          <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
            <p className="leading-relaxed max-w-4xl">
              <span className="font-semibold text-slate-700">Disclaimer: </span>
              {LEGAL_DISCLAIMER}
            </p>
            <p className="text-slate-400 whitespace-nowrap shrink-0">
              ExportMitra · Your Gateway to Global Markets.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};
