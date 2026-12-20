import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  ArrowUpRight,
  Plus,
  FileCheck2,
  Calculator,
  ClipboardList,
  Clock,
  IndianRupee,
  Truck,
  Globe2,
  Sparkles,
} from 'lucide-react';
import type { ExportOrder, PageRoute, RodtepCalculation } from '../types';
import {
  AMAZON_ONBOARDING_STEPS,
  MONTHLY_DEMO_PERFORMANCE,
} from '../data/demoData';
import { formatINR, formatShortDate } from '../utils/format';
import { DocStatusLabel, ShipmentStatusLabel } from '../components/StatusText';
import { GoogleIcon } from '../components/GoogleIcon';

interface DashboardPageProps {
  ownerName: string;
  businessName: string;
  orders: ExportOrder[];
  rodtepCalculations: RodtepCalculation[];
  completedOnboardingSteps: string[];
  isDemoMode: boolean;
  signingIn: boolean;
  onGoogleSignIn: () => void;
  onNavigate: (page: PageRoute) => void;
  onSelectOrderForDocs: (orderId: string) => void;
}

const HERO_IMAGE = '/src/assets/images/export_handicraft_hero_1797776137518.jpg';

const SHIPMENT_COLORS: Record<string, string> = {
  Delivered: '#0D9488',
  'In Transit': '#0B2545',
  'Customs Clearance': '#D97706',
  Preparing: '#94A3B8',
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  ownerName,
  businessName,
  orders,
  rodtepCalculations,
  completedOnboardingSteps,
  isDemoMode,
  signingIn,
  onGoogleSignIn,
  onNavigate,
  onSelectOrderForDocs,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const totalOrders = orders.length;
  const pendingDocs = orders.filter((o) => o.docStatus === 'Pending').length;
  const estimatedRevenue = orders.reduce((sum, o) => sum + o.orderValueInr, 0);
  const estimatedRodtep = rodtepCalculations.reduce(
    (sum, c) => sum + c.estimatedBenefitInr,
    0
  );
  const activeShipments = orders.filter(
    (o) =>
      o.shipmentStatus === 'In Transit' ||
      o.shipmentStatus === 'Customs Clearance'
  ).length;

  const onboardingProgressPct = Math.round(
    (AMAZON_ONBOARDING_STEPS.filter((s) =>
      completedOnboardingSteps.includes(s.id)
    ).length /
      AMAZON_ONBOARDING_STEPS.length) *
      100
  );

  // Shipment status distribution derived from orders
  const statusCounts = ['Delivered', 'In Transit', 'Customs Clearance', 'Preparing']
    .map((status) => ({
      name: status,
      value: orders.filter((o) => o.shipmentStatus === status).length,
    }))
    .filter((entry) => entry.value > 0);

  const monthlyData = isDemoMode
    ? MONTHLY_DEMO_PERFORMANCE
    : (() => {
        const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const totals = new Map<string, { revenue: number; orders: number }>();
        months.forEach((m) => totals.set(m, { revenue: 0, orders: 0 }));
        orders.forEach((o) => {
          const d = new Date(o.shipmentDate || o.createdAt || '');
          if (!Number.isNaN(d.getTime())) {
            const label = d.toLocaleDateString('en-IN', { month: 'short' });
            const current = totals.get(label) || { revenue: 0, orders: 0 };
            totals.set(label, {
              revenue: current.revenue + o.orderValueInr,
              orders: current.orders + 1,
            });
          }
        });
        return Array.from(totals.entries()).map(([month, v]) => ({
          month,
          revenue: v.revenue,
          orders: v.orders,
        }));
      })();

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Attractive Welcome Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden bg-[#0B2545] text-white border border-slate-200/60 shadow-sm">
        {!heroImgFailed && (
          <img
            src={HERO_IMAGE}
            alt="Indian handloom textiles and brass handicrafts packed for export"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#06172B]/95 via-[#0B2545]/88 to-[#0D9488]/45"
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-medium text-teal-300">
              {isDemoMode
                ? 'Demo Workspace · Sample Indian Handicraft & Textile Data'
                : `${businessName} · ExportMitra Workspace`}
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight [text-wrap:balance]">
              Welcome back, {ownerName || 'Exporter'}
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed max-w-xl">
              Your gateway to global markets. Track shipments, prepare customs checklists,
              estimate RoDTEP benefits, and get ready for Amazon Global Selling.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('documentation')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D9488] text-white text-sm font-medium hover:bg-[#0F766E] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <FileCheck2 className="w-4 h-4" />
              Prepare Docs
            </button>
            {isDemoMode ? (
              <button
                type="button"
                disabled={signingIn}
                onClick={onGoogleSignIn}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-slate-900 text-sm font-semibold hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
              >
                <GoogleIcon className="w-4 h-4 shrink-0" />
                {signingIn ? 'Signing in...' : 'Sign in with Google'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('rodtep')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/15 border border-white/25 text-white text-sm font-medium hover:bg-white/25 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Calculator className="w-4 h-4" />
                Estimate RoDTEP
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 5 Visually Polished KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Total Export Orders</p>
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#0B2545] flex items-center justify-center group-hover:bg-[#0B2545] group-hover:text-white transition-colors">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#0B2545] mt-3 font-mono tabular-nums">
            {totalOrders}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isDemoMode ? 'Sample orders loaded' : 'Saved to your account'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('documentation')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-amber-300 hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Pending Documents</p>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-amber-700 mt-3 font-mono tabular-nums">
            {pendingDocs}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Checklists awaiting review
          </p>
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Estimated Revenue</p>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-[#0B2545] flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#0B2545] mt-3 font-mono tabular-nums">
            {formatINR(estimatedRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isDemoMode ? 'Illustrative export value' : 'Total order value'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('rodtep')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300 hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Estimated RoDTEP</p>
            <div className="w-9 h-9 rounded-lg bg-teal-50 text-[#0F766E] flex items-center justify-center group-hover:bg-[#0D9488] group-hover:text-white transition-colors">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#0F766E] mt-3 font-mono tabular-nums">
            {formatINR(estimatedRodtep)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Verify with DGFT rates
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer group sm:col-span-2 lg:col-span-1"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Active Shipments</p>
            <div className="w-9 h-9 rounded-lg bg-sky-50 text-[#0B2545] flex items-center justify-center group-hover:bg-[#0B2545] group-hover:text-white transition-colors">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-semibold text-[#0B2545] mt-3 font-mono tabular-nums">
            {activeShipments}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            In transit &amp; customs
          </p>
        </button>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Monthly Export Performance Area Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-semibold text-[#0B2545]">
                Monthly Export Performance
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isDemoMode
                  ? 'Illustrative demo revenue trend in INR (Jul – Dec)'
                  : 'Order value grouped by shipment month (INR)'}
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[#0F766E] bg-teal-50 px-2.5 py-1 rounded-md tabular-nums">
              {formatINR(estimatedRevenue)} total
            </span>
          </div>

          <div className="h-[265px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="exportRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => [formatINR(Number(value ?? 0)), 'Export Value']}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#0B2545"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#exportRevenueGrad)"
                  activeDot={{ r: 5, fill: '#0D9488', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Shipment Status Breakdown Donut Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="mb-3">
            <h3 className="text-base font-semibold text-[#0B2545]">
              Shipment Status Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live stage distribution across your orders
            </p>
          </div>

          {statusCounts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <p className="text-sm text-slate-500 mb-3">
                Add your first export order to see shipment stages here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('documentation')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Export Order
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="relative h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusCounts}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={84}
                      paddingAngle={3}
                    >
                      {statusCounts.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={SHIPMENT_COLORS[entry.name] || '#64748B'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [`${val} order(s)`, 'Count']}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-semibold text-[#0B2545] font-mono tabular-nums">
                    {totalOrders}
                  </span>
                  <span className="text-[11px] text-slate-500">Orders</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-slate-100">
                {statusCounts.map((entry) => (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 text-slate-600 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{
                          backgroundColor: SHIPMENT_COLORS[entry.name] || '#64748B',
                        }}
                        aria-hidden="true"
                      />
                      {entry.name}
                    </span>
                    <span className="font-mono font-semibold text-[#0B2545] tabular-nums ml-2">
                      {entry.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Quick Export Workspace Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('documentation')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#0D9488] hover:shadow-sm transition-all cursor-pointer flex items-start justify-between gap-4"
        >
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#0B2545]">
              Export Document Checklist
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Prepare commercial invoices, packing lists, shipping bills &amp; print instantly.
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-teal-50 text-[#0F766E] flex items-center justify-center shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('amazon')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#0D9488] hover:shadow-sm transition-all cursor-pointer space-y-3"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0B2545]">
                Amazon Global Readiness
              </p>
              <p className="text-xs text-slate-500">
                Onboarding checklist progress: {onboardingProgressPct}%
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-[#0B2545] flex items-center justify-center shrink-0">
              <Globe2 className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0D9488] rounded-full transition-all duration-200"
              style={{ width: `${onboardingProgressPct}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('shipping')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#0D9488] hover:shadow-sm transition-all cursor-pointer flex items-start justify-between gap-4"
        >
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#0B2545]">
              Compare Sample Shipping
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Check illustrative DHL, FedEx &amp; India Post estimates by weight and hub.
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
        </button>
      </section>

      {/* Recent Export Activity */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B2545]">
              Recent Export Activity
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isDemoMode
                ? 'Showing illustrative sample MSME shipments'
                : 'Your latest export orders and documentation status'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#0B2545] transition-colors cursor-pointer whitespace-nowrap"
          >
            View All Orders
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              No export orders recorded yet
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Start by adding your first handicraft or textile shipment to generate a guided
              export documentation checklist.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('documentation')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-medium hover:bg-[#133660] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First Export Order
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Order ID</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Destination</th>
                  <th className="py-3 px-4 text-right">Order Value</th>
                  <th className="py-3 px-4">Documentation</th>
                  <th className="py-3 px-4">Shipment</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#0B2545] whitespace-nowrap">
                      {order.orderCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900 truncate max-w-[230px]">
                        {order.productName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {order.category} · {formatShortDate(order.shipmentDate)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {order.destinationCountry}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatINR(order.orderValueInr)}
                    </td>
                    <td className="py-3.5 px-4">
                      <DocStatusLabel status={order.docStatus} />
                    </td>
                    <td className="py-3.5 px-4">
                      <ShipmentStatusLabel status={order.shipmentStatus} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectOrderForDocs(order.id)}
                        className="text-xs font-medium text-[#0F766E] hover:text-[#0B2545] cursor-pointer whitespace-nowrap"
                      >
                        Open Checklist
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
