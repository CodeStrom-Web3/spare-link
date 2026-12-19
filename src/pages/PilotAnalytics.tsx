import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { LineDownAlert, NetworkPayload } from '../types/sparelink';
import { timeAgo } from '../lib/simulators';

interface PilotAnalyticsProps {
  network: NetworkPayload | null;
  alerts: LineDownAlert[];
  loading: boolean;
  onResolveAlert: (id: number) => void;
}

export default function PilotAnalytics({
  network,
  alerts,
  loading,
  onResolveAlert,
}: PilotAnalyticsProps) {
  const metrics = network?.metrics;
  const categories = network?.categoryDemand || [];
  const zones = network?.zoneStats || [];
  const suppliers = network?.suppliers || [];

  const maxCatReq = Math.max(1, ...categories.map((c) => c.requests));

  if (loading && !network) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-72 bg-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Admin & Nagpur Ecosystem Pilot View
            </h1>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
              Pilot Baseline + Live DB Metrics
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Demonstrating hyperlocal spare-parts liquidity scaling from MIDC Hingna to Butibori and MIHAN
          </p>
        </div>
      </div>

      {/* Executive KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-[#0F172A] text-white rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Downtime Saved
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono mt-2">
            {metrics?.estimatedDowntimeSavedHrs ?? 312} hrs
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Includes +{metrics?.liveOrderDowntimeHrs ?? 0}h from live session orders
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Requests Fulfilled
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900 mt-2">
            {metrics?.emergencyRequestsFulfilled ?? 68}
          </p>
          <p className="text-[11px] text-emerald-700 font-medium mt-1">
            {metrics?.fillRatePercent ?? 91.4}% hyperlocal fill rate
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Verified Partners
            </span>
            <Building2 className="h-4 w-4 text-slate-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900 mt-2">
            {metrics?.verifiedSuppliersCount ?? suppliers.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Dealers & factory surplus stores
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Median Match Speed
            </span>
            <Zap className="h-4 w-4 text-[#EA580C]" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900 mt-2">
            {metrics?.avgMatchTimeMins ?? 4.2} min
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Avg delivery ETA: {metrics?.avgEtaMins ?? 22} min
          </p>
        </div>
      </section>

      {/* Two-Column Analytics: Top Requested Categories + Zone Rollout Scale */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Top Requested Categories */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#EA580C]" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Top Requested Emergency Categories
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500">Nagpur Pilot</span>
          </div>

          <div className="space-y-3.5">
            {categories.map((item) => {
              const pct = Math.round((item.requests / maxCatReq) * 100);
              return (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{item.category}</span>
                    <div className="flex items-center gap-3 font-mono">
                      <span className="text-slate-500">
                        {item.liveListings} live SKUs
                      </span>
                      <span className="font-bold text-slate-900">
                        {item.requests} reqs
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0F172A] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Zone Scale Rollout: MIDC Hingna -> Butibori -> MIHAN */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Hub Scale-Out: Hingna → Greater Nagpur
              </h2>
            </div>
            <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
              3 Active Clusters
            </span>
          </div>

          <div className="space-y-3">
            {zones.map((z) => (
              <div
                key={z.zone}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{z.zone}</p>
                    <span className="text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                      {z.stage}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {z.suppliers} verified partners · {z.listings} active SKUs
                  </p>
                </div>

                <div className="flex items-center gap-2.5 font-mono text-xs shrink-0">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 font-semibold">
                    <Clock className="h-3.5 w-3.5 text-emerald-600" />
                    {z.avgEtaMins}m ETA
                  </span>
                  {z.activeAlerts > 0 && (
                    <span className="px-2 py-1 rounded-lg bg-orange-100 text-orange-800 font-bold">
                      {z.activeAlerts} alert
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Nagpur Businesses Directory */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Verified Nagpur Industrial Partners
            </h2>
            <p className="text-xs text-slate-500">
              Seeded dealers and participating factory surplus stores powering SpareLink
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-mono uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Business Name</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Industrial Hub</th>
                <th className="px-4 py-2.5">Avg Dispatch</th>
                <th className="px-4 py-2.5">Trust Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {suppliers.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{s.name}</p>
                    <p className="text-[11px] text-slate-500">{s.address}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                      {s.seller_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{s.zone}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                    ~{s.avg_dispatch_mins} min
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-mono font-bold">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {Number(s.trust_score).toFixed(1)} / 5.0
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Coordinator Alert Resolution Log */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Line-Down Emergency Alert Log ({alerts.length})
          </h2>
          <p className="text-xs text-slate-500">
            Dispatch coordinator view to close resolved 5 km broadcasts
          </p>
        </div>
        <div className="divide-y divide-slate-100">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    alert.status === 'FULFILLED' ? 'text-emerald-600' : 'text-[#EA580C]'
                  }`}
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">{alert.part_query}</p>
                  <p className="text-xs text-slate-500">
                    {alert.requester_factory} · {alert.zone} · {alert.category} ·{' '}
                    {timeAgo(alert.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full ${
                    alert.status === 'FULFILLED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-orange-100 text-orange-800'
                  }`}
                >
                  {alert.status}
                </span>
                {alert.status !== 'FULFILLED' && (
                  <button
                    onClick={() => onResolveAlert(alert.id)}
                    className="px-3 py-1 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Mark Fulfilled
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
