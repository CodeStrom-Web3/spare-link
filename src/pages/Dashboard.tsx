import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  Layers,
  PackagePlus,
  Radio,
  Search,
  ShieldCheck,
  TrendingUp,
  Zap,
} from 'lucide-react';
import NagpurMap from '../components/NagpurMap';
import {
  DispatchOrder,
  LineDownAlert,
  NetworkPayload,
  Part,
  Zone,
} from '../types/sparelink';
import { formatINR, timeAgo } from '../lib/simulators';

interface DashboardProps {
  network: NetworkPayload | null;
  parts: Part[];
  alerts: LineDownAlert[];
  orders: DispatchOrder[];
  loading: boolean;
  onOpenBroadcast: () => void;
  onResolveAlert: (id: number) => void;
}

export default function Dashboard({
  network,
  parts,
  alerts,
  orders,
  loading,
  onOpenBroadcast,
  onResolveAlert,
}: DashboardProps) {
  const navigate = useNavigate();
  const [selectedZone, setSelectedZone] = useState<Zone | 'All'>('All');

  const metrics = network?.metrics;
  const activeAlerts = alerts.filter((a) => a.status === 'BROADCASTING');
  const recentParts = (
    selectedZone === 'All' ? parts : parts.filter((p) => p.zone === selectedZone)
  ).slice(0, 4);

  const handleExploreZoneParts = (zone: Zone) => {
    navigate(`/finder?zone=${encodeURIComponent(zone)}`);
  };

  const handleSearchAlertPart = (category: string, zone: Zone) => {
    navigate(
      `/finder?category=${encodeURIComponent(category)}&zone=${encodeURIComponent(zone)}`
    );
  };

  return (
    <div className="space-y-6">
      {/* Command Hero Banner */}
      <section className="rounded-2xl bg-[#0F172A] text-white p-5 sm:p-7 border border-slate-800 shadow-md relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, #EA580C 0%, transparent 45%), radial-gradient(circle at 15% 90%, #10B981 0%, transparent 40%)',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-mono text-emerald-300 mb-3">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              NAGPUR HYPERLOCAL SPARES EXCHANGE · MIDC HINGNA · BUTIBORI · MIHAN
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Stop Machine Downtime in Minutes, Not Days.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 mt-2 leading-relaxed">
              Source emergency bearings, belts, sensors, valves, and motors from verified
              Nagpur dealers and neighboring factory surplus stores—with instant hyperlocal
              bike courier dispatch.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 shrink-0">
            <button
              onClick={() => navigate('/finder')}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-500 active:scale-[0.99] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-950/30 transition-all cursor-pointer"
            >
              <AlertOctagon className="h-5 w-5 shrink-0" />
              <span>Need a Part Urgently (Line Down)</span>
            </button>
            <button
              onClick={() => navigate('/inventory')}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-white hover:bg-slate-100 active:scale-[0.99] px-5 py-3.5 text-sm font-bold text-[#0F172A] shadow-sm transition-all cursor-pointer"
            >
              <PackagePlus className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>List Spare / Idle Stock</span>
            </button>
          </div>
        </div>
      </section>

      {/* Live Network Telemetry Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Active Listings
            </span>
            <Layers className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900">
              {loading && !metrics ? '—' : metrics?.activeListings ?? parts.length}
            </span>
            <span className="text-xs font-medium text-emerald-600">
              {metrics?.totalUnits ?? 0} units ready
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Live DB stock across 3 Nagpur hubs
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Avg Match Time
            </span>
            <Zap className="h-4 w-4 text-[#EA580C]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900">
              {metrics?.avgMatchTimeMins ?? 4.2}m
            </span>
            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
              Pilot Avg
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            From Line-Down search to verified hold
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Bike Delivery ETA
            </span>
            <Bike className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900">
              {metrics?.avgEtaMins ?? 22}m
            </span>
            <span className="text-xs font-medium text-emerald-600">5 km core</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Hyperlocal two-wheeler dispatch avg
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Downtime Saved
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900">
              {metrics?.estimatedDowntimeSavedHrs ?? 312}h
            </span>
            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
              Est. Pilot
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics?.emergencyRequestsFulfilled ?? 68} urgent requests resolved
          </p>
        </div>
      </section>

      {/* Main Map + Live Broadcast / Dispatch Column */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <NagpurMap
            suppliers={network?.suppliers || []}
            alerts={alerts}
            parts={parts}
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
            onExploreZoneParts={handleExploreZoneParts}
            onSearchAlertPart={handleSearchAlertPart}
          />
        </div>

        {/* Live Line-Down Feed & Active Couriers */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Active Line-Down Broadcasts */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex-1 flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-[#EA580C] animate-pulse" />
                <h2 className="text-sm font-bold text-slate-900">
                  Live Line-Down Broadcasts
                </h2>
              </div>
              <button
                onClick={onOpenBroadcast}
                className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
              >
                + Issue Alert
              </button>
            </div>

            <div className="p-3.5 space-y-2.5 flex-1 overflow-y-auto max-h-[260px]">
              {activeAlerts.length === 0 ? (
                <div className="text-center py-6 px-3">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-800">
                    All Lines Running Smoothly
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    No unresolved 5 km line-down broadcasts right now.
                  </p>
                </div>
              ) : (
                activeAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-xl border border-orange-200 bg-orange-50/60 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-[#EA580C]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C]" />
                          {alert.zone} · {timeAgo(alert.created_at)}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 leading-snug mt-0.5">
                          {alert.part_query}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {alert.requester_factory}
                        </p>
                      </div>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-orange-200 text-orange-800 shrink-0">
                        {alert.notified_count} pinged
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        onClick={() =>
                          handleSearchAlertPart(alert.category, alert.zone)
                        }
                        className="flex-1 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer"
                      >
                        Match Stock
                      </button>
                      <button
                        onClick={() => onResolveAlert(alert.id)}
                        className="text-xs font-semibold bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer"
                      >
                        Mark Fulfilled
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Active Courier Mini-Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <Bike className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">Active Dispatches</h2>
              </div>
              <button
                onClick={() => navigate('/orders')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#EA580C] cursor-pointer"
              >
                Track All <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {orders.length === 0 ? (
              <p className="text-xs text-slate-500">
                No active bike couriers yet. Reserve a part in Part Finder to launch live tracking.
              </p>
            ) : (
              <div className="space-y-2">
                {orders.slice(0, 2).map((order) => (
                  <button
                    key={order.id}
                    onClick={() => navigate('/orders')}
                    className="w-full text-left rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/70 p-2.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-slate-900">
                        {order.order_code}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                          order.status_step === 4
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {order.status_step === 4
                          ? 'Delivered'
                          : `Step ${order.status_step}/4 · ${order.eta_mins}m`}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 truncate mt-1">
                      {order.part_name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {order.courier_name} ({order.vehicle_number}) → {order.buyer_factory}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Ready-for-Pickup Featured Stock Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Immediate Pickup Stock{' '}
              {selectedZone !== 'All' && (
                <span className="text-[#EA580C]">in {selectedZone}</span>
              )}
            </h2>
            <p className="text-xs text-slate-500">
              Verified inventory currently available for rapid bike dispatch
            </p>
          </div>
          <button
            onClick={() => navigate('/finder')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0F172A] hover:text-[#EA580C] cursor-pointer"
          >
            <Search className="h-4 w-4" />
            Open Full Part Finder
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {recentParts.map((part) => (
            <div
              key={part.id}
              onClick={() =>
                navigate(`/finder?q=${encodeURIComponent(part.part_number)}`)
              }
              className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-sm p-4 transition-all cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {part.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#EA580C]">
                    <Clock className="h-3 w-3" />
                    {part.eta_mins}m
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                  {part.part_name}
                </h3>
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  {part.part_number} · Qty {part.quantity}
                </p>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-emerald-700 truncate flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{part.seller_name}</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {part.zone} · {part.distance_km} km
                  </p>
                </div>
                <span className="text-sm font-extrabold font-mono text-slate-900 shrink-0">
                  {formatINR(part.price_inr)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
