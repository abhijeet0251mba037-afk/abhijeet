import React, { useState } from 'react';
import { Truck, Clock, AlertTriangle, SearchCheck } from 'lucide-react';
import { EXPORT_COUNTRIES, INDIAN_ORIGIN_CITIES } from '../data/demoData';
import { computeIllustrativeShippingQuotes, formatINR } from '../utils/format';

export const ShippingPage: React.FC = () => {
  const [originCity, setOriginCity] = useState<string>('Jaipur');
  const [destinationCountry, setDestinationCountry] = useState<string>('United States');
  const [weightInput, setWeightInput] = useState<string>('12');
  const [error, setError] = useState('');

  const [comparison, setComparison] = useState(() => ({
    originCity: 'Jaipur',
    destinationCountry: 'United States',
    weightKg: 12,
    quotes: computeIllustrativeShippingQuotes('Jaipur', 'United States', 12),
  }));

  const handleCompare = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedWeight = Number(weightInput);
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0 || parsedWeight > 5000) {
      setError('Please enter a package weight between 0.5 kg and 5,000 kg.');
      return;
    }

    setComparison({
      originCity,
      destinationCountry,
      weightKg: parsedWeight,
      quotes: computeIllustrativeShippingQuotes(originCity, destinationCountry, parsedWeight),
    });
  };

  const lowestCost = Math.min(...comparison.quotes.map((q) => q.estimatedCostInr));

  return (
    <div className="space-y-6">
      {/* Illustrative Quote Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
          <span className="font-semibold">Illustrative Sample Rates: </span>
          All prices, transit windows, and tracking labels below are sample figures for
          comparison planning only. They are not live courier quotes and ExportMitra does not
          book shipments automatically. Confirm exact tariffs, fuel surcharges, and volumetric
          weight directly with each carrier.
        </p>
      </div>

      {/* Route & Weight Input Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-base font-semibold text-[#0B2545] mb-1">
          Compare Sample Shipping Options
        </h2>
        <p className="text-xs text-slate-500 mb-5">
          Enter your dispatch hub, destination market, and estimated parcel weight.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleCompare} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="ship-origin" className="block text-xs font-medium text-slate-700 mb-1.5">
              Origin City (India)
            </label>
            <select
              id="ship-origin"
              value={originCity}
              onChange={(e) => setOriginCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
            >
              {INDIAN_ORIGIN_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ship-dest" className="block text-xs font-medium text-slate-700 mb-1.5">
              Destination Country
            </label>
            <select
              id="ship-dest"
              value={destinationCountry}
              onChange={(e) => setDestinationCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
            >
              {EXPORT_COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ship-weight" className="block text-xs font-medium text-slate-700 mb-1.5">
              Package Weight (kg)
            </label>
            <input
              id="ship-weight"
              type="number"
              min="0.5"
              max="5000"
              step="0.5"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              placeholder="e.g. 12"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-medium hover:bg-[#133660] transition-colors cursor-pointer whitespace-nowrap"
          >
            <SearchCheck className="w-4 h-4" />
            Compare Shipping Options
          </button>
        </form>
      </section>

      {/* Route Context Heading */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold text-[#0B2545]">
          Sample Comparison: {comparison.originCity} → {comparison.destinationCountry}
        </h3>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          Weight: {comparison.weightKg} kg · Illustrative demo pricing
        </span>
      </div>

      {/* Provider Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {comparison.quotes.map((option) => {
          const isLowest = option.estimatedCostInr === lowestCost;
          return (
            <div
              key={option.id}
              className={`bg-white border rounded-xl p-6 flex flex-col justify-between gap-5 ${
                isLowest ? 'border-[#0D9488]' : 'border-slate-200'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-lg font-semibold text-[#0B2545]">
                      {option.provider}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">{option.serviceName}</p>
                  </div>
                  <Truck
                    className={`w-5 h-5 shrink-0 ${
                      isLowest ? 'text-[#0D9488]' : 'text-slate-400'
                    }`}
                  />
                </div>

                <div>
                  <p className="text-xs text-slate-500">Estimated Sample Cost</p>
                  <p className="text-2xl font-semibold text-[#0B2545] font-mono tabular-nums mt-1">
                    {formatINR(option.estimatedCostInr)}
                  </p>
                  {isLowest && (
                    <p className="text-xs font-medium text-[#0F766E] mt-1">
                      Lowest illustrative estimate
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <Clock className="w-3.5 h-3.5" />
                      Delivery Time
                    </span>
                    <span className="font-medium text-slate-900">{option.deliveryDays}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Tracking Status</span>
                    <span className="font-medium text-slate-900">{option.trackingStatus}</span>
                  </div>
                </div>
              </div>

              <p className="pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                Best for: {option.bestFor}
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
};
