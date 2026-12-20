import React, { useState } from 'react';
import { AlertTriangle, BookmarkPlus, Trash2, Calculator } from 'lucide-react';
import type { RodtepCalculation } from '../types';
import { PRODUCT_CATEGORIES } from '../data/demoData';
import { FIELD_LIMITS, formatINR, formatShortDate } from '../utils/format';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface RodtepPageProps {
  calculations: RodtepCalculation[];
  isDemoMode: boolean;
  onSaveCalculation: (calc: Omit<RodtepCalculation, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteCalculation: (calcId: string) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const RodtepPage: React.FC<RodtepPageProps> = ({
  calculations,
  isDemoMode,
  onSaveCalculation,
  onDeleteCalculation,
  onNotify,
}) => {
  const [category, setCategory] = useState<string>(PRODUCT_CATEGORIES[0]);
  const [exportValueInput, setExportValueInput] = useState('100000');
  const [rateInput, setRateInput] = useState('1.5');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<RodtepCalculation | null>(null);

  const exportValue = Number(exportValueInput);
  const rate = Number(rateInput);
  const isValidInput =
    Number.isFinite(exportValue) &&
    exportValue >= 0 &&
    Number.isFinite(rate) &&
    rate >= 0 &&
    rate <= 100;

  // Formula: Estimated RoDTEP Benefit = Export Value × Applicable Rate / 100
  const estimatedBenefit = isValidInput ? (exportValue * rate) / 100 : 0;

  const totalSavedEstimate = calculations.reduce(
    (sum, item) => sum + item.estimatedBenefitInr,
    0
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!Number.isFinite(exportValue) || exportValue <= 0 || exportValue > FIELD_LIMITS.maxValueInr) {
      setError('Enter a valid positive Export Value in INR.');
      return;
    }
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      setError('Enter an Applicable RoDTEP Rate between 0% and 100%.');
      return;
    }

    setSaving(true);
    try {
      await onSaveCalculation({
        category,
        exportValueInr: Math.round(exportValue * 100) / 100,
        ratePercent: Math.round(rate * 1000) / 1000,
        estimatedBenefitInr: Math.round(estimatedBenefit * 100) / 100,
        note: note.trim().slice(0, FIELD_LIMITS.rodtepNote),
      });
      setNote('');
      onNotify('success', 'RoDTEP estimate saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await onDeleteCalculation(deleteTarget.id);
    onNotify('info', 'Saved estimate removed.');
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Official Verification Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
          <span className="font-semibold">Estimation Tool Only: </span>
          ExportMitra does not hardcode or supply official government RoDTEP rates.
          Actual eligibility, applicable HS-code rates, value caps, and conditions must be
          verified against the latest official DGFT notifications before claiming benefits.
        </p>
      </div>

      {/* Calculator & Result Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-semibold text-[#0B2545]">
              Calculate Estimated RoDTEP Benefit
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your shipment value and the rate verified from the latest DGFT schedule.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="rodtep-cat" className="block text-xs font-medium text-slate-700 mb-1.5">
                Product Category
              </label>
              <select
                id="rodtep-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rodtep-value" className="block text-xs font-medium text-slate-700 mb-1.5">
                Export Value (INR)
              </label>
              <input
                id="rodtep-value"
                type="number"
                min="0"
                step="any"
                value={exportValueInput}
                onChange={(e) => setExportValueInput(e.target.value)}
                placeholder="e.g. 100000"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="rodtep-rate" className="block text-xs font-medium text-slate-700 mb-1.5">
                Applicable RoDTEP Rate (%) — Entered by You
              </label>
              <input
                id="rodtep-rate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                placeholder="e.g. 1.5"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="rodtep-note" className="block text-xs font-medium text-slate-700 mb-1.5">
                Reference Note (Optional)
              </label>
              <input
                id="rodtep-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. HS 63041910 — provisional quote for US order"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Formula: Export Value × Rate ÷ 100
            </p>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-medium hover:bg-[#133660] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Estimate'}
            </button>
          </div>
        </form>

        {/* Result Panel */}
        <div className="lg:col-span-5 bg-[#0B2545] text-white rounded-xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-teal-300">
              <Calculator className="w-4 h-4" />
              <span>Estimated Benefit Output</span>
            </div>
            <div>
              <p className="text-xs text-slate-300 mb-1">Estimated RoDTEP Benefit</p>
              <p className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-white">
                {formatINR(estimatedBenefit)}
              </p>
            </div>
            <div className="pt-4 border-t border-white/15 space-y-2 text-xs text-slate-200 font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Category</span>
                <span className="font-sans">{category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Export Value</span>
                <span>{formatINR(isValidInput ? exportValue : 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">User-Entered Rate</span>
                <span>{isValidInput ? rate.toFixed(2) : '0.00'}%</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/15 text-[11px] text-slate-300 leading-relaxed">
            Illustrative calculation only. Does not account for DGFT per-unit value caps or
            ineligible export categories. Verify with official DGFT notifications.
          </div>
        </div>
      </section>

      {/* Saved Estimates History */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#0B2545]">
              Saved Estimates {isDemoMode ? '(Includes Sample Data)' : ''}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cumulative estimated benefit across saved records:{' '}
              <span className="font-mono font-semibold text-[#0F766E] tabular-nums">
                {formatINR(totalSavedEstimate)}
              </span>
            </p>
          </div>
        </div>

        {calculations.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No saved calculations yet. Enter an export value and verified rate above to save an estimate.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Category</th>
                  <th className="py-3 px-4">Reference Note</th>
                  <th className="py-3 px-4 text-right">Export Value</th>
                  <th className="py-3 px-4 text-right">Rate</th>
                  <th className="py-3 px-4 text-right">Estimated Benefit</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {calculations.map((calc) => (
                  <tr key={calc.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-5 font-medium text-slate-900 whitespace-nowrap">
                      {calc.category}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 max-w-[260px] truncate">
                      {calc.note || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      {formatINR(calc.exportValueInr)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      {calc.ratePercent.toFixed(2)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#0F766E] tabular-nums whitespace-nowrap">
                      {formatINR(calc.estimatedBenefitInr)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {formatShortDate(calc.createdAt)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(calc)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                        aria-label="Delete estimate"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Saved Estimate?"
        description="Are you sure you want to remove this saved RoDTEP estimate?"
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
