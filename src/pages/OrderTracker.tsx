import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  Phone,
  Search,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { DispatchOrder } from '../types/sparelink';
import { updateOrderStep } from '../lib/api';
import { formatINR, timeAgo } from '../lib/simulators';
import { useToast } from '../contexts/ToastContext';

interface OrderTrackerProps {
  orders: DispatchOrder[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

const STEPS = [
  {
    step: 1 as const,
    title: 'Request Confirmed',
    subtitle: 'Stock reserved & seller notified via WhatsApp',
  },
  {
    step: 2 as const,
    title: 'Seller Packed Part',
    subtitle: 'Counter verification & GST bill sealed',
  },
  {
    step: 3 as const,
    title: 'Hyperlocal Bike Courier Dispatched',
    subtitle: 'En route via Nagpur industrial corridor',
  },
  {
    step: 4 as const,
    title: 'Delivered to Factory Gate',
    subtitle: 'Handed over to plant maintenance desk',
  },
];

export default function OrderTracker({
  orders,
  loading,
  onRefresh,
}: OrderTrackerProps) {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const selectedOrder =
    orders.find((o) => o.id === selectedId) || orders[0] || null;

  // Live ticking countdown timer for the selected active order
  useEffect(() => {
    if (!selectedOrder) return;
    if (selectedOrder.status_step >= 4) {
      setSecondsLeft(0);
      return;
    }

    const baseMins = Math.max(
      2,
      Math.round(selectedOrder.eta_mins * (1 - (selectedOrder.status_step - 1) * 0.28))
    );
    setSecondsLeft(baseMins * 60);

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [selectedOrder?.id, selectedOrder?.status_step, selectedOrder?.eta_mins]);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleAdvanceStep = async (order: DispatchOrder) => {
    if (order.status_step >= 4) return;
    const nextStep = (order.status_step + 1) as 1 | 2 | 3 | 4;
    const nextEta =
      nextStep === 4 ? 0 : Math.max(4, Math.round(order.eta_mins * 0.65));
    setAdvancing(true);
    try {
      await updateOrderStep(order.id, nextStep, nextEta);
      await onRefresh();
      const stepLabel = STEPS.find((s) => s.step === nextStep)?.title || 'Updated';
      addToast(
        `${order.order_code}: ${stepLabel}`,
        nextStep === 4
          ? `Delivered to ${order.buyer_factory} (${order.buyer_gate}). Est. ${order.estimated_downtime_saved_hrs}h downtime saved.`
          : `Live status progressed to step ${nextStep} of 4.`,
        'success'
      );
    } catch (err: any) {
      addToast('Update Failed', err?.message || 'Could not advance step.', 'error');
    } finally {
      setAdvancing(false);
    }
  };

  if (loading && orders.length === 0) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-64 bg-slate-200 rounded-xl animate-pulse" />
        <div className="h-80 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Order & Hyperlocal Dispatch Tracker
            </h1>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
              Simulated Bike Courier Telemetry
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time factory gate delivery tracking with Nagpur two-wheeler courier dispatch
          </p>
        </div>

        <button
          onClick={() => navigate('/finder')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold cursor-pointer self-start sm:self-auto"
        >
          <Search className="h-4 w-4" />
          Source Another Part
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-lg mx-auto">
          <Bike className="h-10 w-10 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">No Active Dispatches Yet</h2>
          <p className="text-sm text-slate-500 mt-1">
            Reserve any spare part from the Emergency Part Finder to dispatch a hyperlocal bike courier and track it live here.
          </p>
          <button
            onClick={() => navigate('/finder')}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-500 text-white text-sm font-bold cursor-pointer"
          >
            Go to Emergency Part Finder
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Order List */}
          <div className="lg:col-span-4 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
              Recent Emergency Orders ({orders.length})
            </p>
            {orders.map((order) => {
              const active = selectedOrder?.id === order.id;
              return (
                <button
                  key={order.id}
                  onClick={() => setSelectedId(order.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-md'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold">{order.order_code}</span>
                    <span
                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                        order.status_step === 4
                          ? active
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-emerald-100 text-emerald-800'
                          : active
                          ? 'bg-orange-500/25 text-orange-300'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {order.status_step === 4
                        ? 'Delivered'
                        : `Step ${order.status_step}/4`}
                    </span>
                  </div>
                  <p className="text-sm font-bold mt-1 line-clamp-1">{order.part_name}</p>
                  <div
                    className={`mt-1.5 flex items-center justify-between text-xs ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    <span className="truncate">{order.buyer_factory}</span>
                    <span className="font-mono font-semibold shrink-0 ml-2">
                      {formatINR(order.total_inr)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Live Selected Order Command View */}
          {selectedOrder && (
            <div className="lg:col-span-8 space-y-4">
              {/* Top Status & Live Countdown Banner */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-[#0F172A] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/10 text-orange-300">
                        {selectedOrder.order_code}
                      </span>
                      <span className="text-xs text-slate-400">
                        Created {timeAgo(selectedOrder.created_at)}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold mt-1.5">
                      {selectedOrder.part_name}
                    </h2>
                    <p className="text-xs font-mono text-slate-300 mt-0.5">
                      SKU: {selectedOrder.part_number} · Qty {selectedOrder.quantity} ·{' '}
                      {formatINR(selectedOrder.total_inr)}
                    </p>
                  </div>

                  {/* Live Countdown Timer */}
                  <div className="rounded-xl bg-slate-800/90 border border-slate-700 px-4 py-3 text-center shrink-0 min-w-[155px]">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center justify-center gap-1">
                      <Timer className="h-3.5 w-3.5 text-orange-400" />
                      {selectedOrder.status_step === 4
                        ? 'Delivery Status'
                        : 'Live Gate ETA'}
                    </p>
                    <p
                      className={`text-2xl font-extrabold font-mono mt-0.5 ${
                        selectedOrder.status_step === 4
                          ? 'text-emerald-400'
                          : 'text-orange-400'
                      }`}
                    >
                      {selectedOrder.status_step === 4
                        ? 'ARRIVED'
                        : formatCountdown(secondsLeft)}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Est. {selectedOrder.estimated_downtime_saved_hrs}h downtime saved
                    </p>
                  </div>
                </div>

                {/* 4-Step Interactive Timeline */}
                <div className="p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      4-Step Hyperlocal Dispatch Timeline
                    </h3>
                    {selectedOrder.status_step < 4 ? (
                      <button
                        disabled={advancing}
                        onClick={() => handleAdvanceStep(selectedOrder)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-500 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                      >
                        <Bike className="h-4 w-4" />
                        {advancing
                          ? 'Updating...'
                          : `Simulate Next Step (${selectedOrder.status_step + 1}/4) →`}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                        <CheckCircle2 className="h-4 w-4" />
                        Delivered & Verified at Gate
                      </span>
                    )}
                  </div>

                  {/* Stepper Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    {STEPS.map((s) => {
                      const done = selectedOrder.status_step > s.step;
                      const current = selectedOrder.status_step === s.step;
                      return (
                        <div
                          key={s.step}
                          className={`rounded-xl border p-3.5 transition-all ${
                            done
                              ? 'bg-emerald-50/70 border-emerald-200'
                              : current
                              ? 'bg-orange-50 border-orange-300 ring-2 ring-orange-500/15'
                              : 'bg-slate-50 border-slate-200 opacity-65'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span
                              className={`h-6 w-6 rounded-full text-xs font-mono font-bold flex items-center justify-center ${
                                done
                                  ? 'bg-emerald-500 text-white'
                                  : current
                                  ? 'bg-[#EA580C] text-white'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {done ? '✓' : s.step}
                            </span>
                            {current && selectedOrder.status_step < 4 && (
                              <span className="text-[10px] font-mono font-bold uppercase text-[#EA580C] animate-pulse">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-900 leading-snug">
                            {s.title}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                            {s.subtitle}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Visual Route Bar */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                      <span className="truncate max-w-[45%]">
                        Pickup: {selectedOrder.seller_name}
                      </span>
                      <span className="truncate max-w-[45%] text-right">
                        Drop: {selectedOrder.buyer_factory}
                      </span>
                    </div>
                    <div className="relative h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          selectedOrder.status_step === 4
                            ? 'bg-emerald-500'
                            : 'bg-[#EA580C]'
                        }`}
                        style={{
                          width: `${(selectedOrder.status_step / 4) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Courier & Pickup Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Assigned Bike Courier
                    </span>
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                      {selectedOrder.vehicle_number}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-xl bg-orange-100 text-[#EA580C] flex items-center justify-center shrink-0">
                      <Bike className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {selectedOrder.courier_name}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        SpareLink Rapid Rider · Nagpur RTO
                      </p>
                    </div>
                  </div>
                  <a
                    href={`tel:${selectedOrder.courier_phone}`}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800"
                  >
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    Call Rider ({selectedOrder.courier_phone})
                  </a>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                    Pickup & Delivery Points
                  </span>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-start gap-2">
                      <PackageCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-slate-900">
                          Seller Pickup: {selectedOrder.seller_name}
                        </p>
                        <p className="text-slate-500">{selectedOrder.pickup_location}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-[#EA580C] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-slate-900">
                          Factory Gate: {selectedOrder.buyer_factory}
                        </p>
                        <p className="text-slate-500">
                          {selectedOrder.buyer_gate} · {selectedOrder.buyer_zone}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500 pt-1">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Seller Desk: {selectedOrder.seller_phone}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
