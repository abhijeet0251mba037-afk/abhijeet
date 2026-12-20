import React, { useState } from 'react';
import { ExternalLink, Check, Info } from 'lucide-react';
import { AMAZON_MARKETPLACES, AMAZON_ONBOARDING_STEPS } from '../data/demoData';

interface AmazonGlobalPageProps {
  selectedMarketplaces: string[];
  completedSteps: string[];
  onToggleMarketplace: (code: string) => Promise<void>;
  onToggleStep: (stepId: string) => Promise<void>;
}

const BANNER_IMAGE = '/src/assets/images/global_logistics_banner_1797776138190.jpg';

export const AmazonGlobalPage: React.FC<AmazonGlobalPageProps> = ({
  selectedMarketplaces,
  completedSteps,
  onToggleMarketplace,
  onToggleStep,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const completedCount = AMAZON_ONBOARDING_STEPS.filter((s) =>
    completedSteps.includes(s.id)
  ).length;
  const progressPct = Math.round(
    (completedCount / AMAZON_ONBOARDING_STEPS.length) * 100
  );

  return (
    <div className="space-y-6">
      {/* Intro Hero Banner */}
      <section className="relative rounded-xl overflow-hidden bg-[#0B2545] text-white border border-slate-200">
        {!imgFailed && (
          <img
            src={BANNER_IMAGE}
            alt="International export cartons and woven Indian textile samples"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#06172B]/95 via-[#0B2545]/85 to-[#0B2545]/50"
          aria-hidden="true"
        />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight [text-wrap:balance]">
              Prepare for Amazon Global Selling
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              Amazon Global Selling allows Indian MSMEs to list handicraft and textile products
              directly on international Amazon marketplaces. Use this workspace to organize your
              prerequisites before starting your official seller registration.
            </p>
          </div>
          <div className="shrink-0">
            <a
              href="https://sell.amazon.in/global-selling"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D9488] text-white text-sm font-medium hover:bg-[#0F766E] transition-colors whitespace-nowrap"
            >
              Visit Amazon Global Selling
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Honest Scope Notice */}
      <div className="bg-[#F0FDFA] border border-teal-200 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          <span className="font-semibold text-[#0B2545]">Important: </span>
          ExportMitra is a readiness checklist only and cannot create or verify Amazon seller
          accounts automatically. Complete registration directly on Amazon&apos;s official portal.
        </p>
      </div>

      {/* International Marketplace Selection */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#0B2545]">
              International Marketplace Selection
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select the target countries you plan to sell into ({selectedMarketplaces.length} selected).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {AMAZON_MARKETPLACES.map((mp) => {
            const isSelected = selectedMarketplaces.includes(mp.code);
            return (
              <button
                key={mp.code}
                type="button"
                onClick={() => onToggleMarketplace(mp.code)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#F0FDFA] border-[#0D9488] text-[#0B2545]'
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                }`}
                aria-pressed={isSelected}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-semibold text-slate-500">
                    {mp.code} · {mp.currency}
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                      isSelected
                        ? 'bg-[#0D9488] border-[#0D9488] text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0B2545]">{mp.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">{mp.domain}</p>
                <p className="text-[11px] text-slate-400 mt-1">{mp.region}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Onboarding Checklist with Progress Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#0B2545]">
              Seller Onboarding Checklist
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mark each preparation step complete as you gather documents.
            </p>
          </div>
          <span className="text-sm font-mono font-semibold text-[#0F766E] tabular-nums whitespace-nowrap">
            {completedCount} / {AMAZON_ONBOARDING_STEPS.length} completed ({progressPct}%)
          </span>
        </div>

        {/* Progress Bar */}
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#0D9488] rounded-full transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="divide-y divide-slate-100">
          {AMAZON_ONBOARDING_STEPS.map((step, index) => {
            const done = completedSteps.includes(step.id);
            return (
              <div
                key={step.id}
                onClick={() => onToggleStep(step.id)}
                role="checkbox"
                aria-checked={done}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    void onToggleStep(step.id);
                  }
                }}
                className="py-4 flex items-start gap-4 cursor-pointer hover:bg-slate-50/70 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div
                  className={`w-6 h-6 rounded-md flex items-center justify-center border shrink-0 mt-0.5 transition-colors ${
                    done
                      ? 'bg-[#0D9488] border-[#0D9488] text-white'
                      : 'bg-white border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-semibold ${
                      done ? 'text-slate-500 line-through' : 'text-[#0B2545]'
                    }`}
                  >
                    {index + 1}. {step.title}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {step.description}
                  </p>
                </div>
                <span
                  className={`text-xs font-medium shrink-0 whitespace-nowrap ${
                    done ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {done ? 'Ready' : 'Pending'}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
