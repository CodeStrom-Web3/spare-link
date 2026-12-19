import React, { useEffect, useState } from 'react';
import { Bike, Clock, MapPin, ShieldCheck, X } from 'lucide-react';
import { DispatchOrder, Part, Zone } from '../types/sparelink';
import { createOrder } from '../lib/api';
import { formatINR } from '../lib/simulators';
import { useToast } from '../contexts/ToastContext';

interface ReservePartModalProps {
  part: Part | null;
  onClose: () => void;
  onOrderCreated: (order: DispatchOrder) => void;
}

export default function ReservePartModal({
  part,
  onClose,
  onOrderCreated,
}: ReservePartModalProps) {
  const { addToast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [buyerFactory, setBuyerFactory] = useState('Nagpur Auto Components Pvt. Ltd.');
  const [buyerGate, setBuyerGate] = useState('Gate 2 · Maintenance Store');
  const [buyerZone, setBuyerZone] = useState<Zone>('MIDC Hingna');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (part) {
      setQuantity(1);
      setBuyerZone(part.zone);
      setError('');
    }
  }, [part]);

  if (!part) return null;

  const maxQty = Math.max(1, part.quantity);
  const totalAmount = quantity * part.price_inr;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerFactory.trim()) {
      setError('Enter your receiving factory name.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const created = await createOrder({
        part_id: part.id,
        part_name: part.part_name,
        part_number: part.part_number,
        category: part.category,
        quantity,
        unit_price_inr: part.price_inr,
        seller_name: part.seller_name,
        seller_phone: part.seller_phone,
        pickup_location: part.pickup_address,
        buyer_factory: buyerFactory.trim(),
        buyer_gate: buyerGate.trim() || 'Main Gate',
        buyer_zone: buyerZone,
        eta_mins: part.eta_mins,
      });
      addToast(
        `Order ${created.order_code} Confirmed`,
        `Bike courier ${created.courier_name} (${created.vehicle_number}) assigned · ETA ${created.eta_mins} mins.`,
        'success'
      );
      onOrderCreated(created);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Could not reserve part');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="bg-[#0F172A] px-5 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950">
              <Bike className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight">
                Reserve & Dispatch Hyperlocal Courier
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Instant stock hold · Simulated Nagpur bike dispatch
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* Part Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900">{part.part_name}</p>
                <p className="text-xs font-mono text-slate-600 mt-0.5">
                  {part.part_number} · {part.condition}
                </p>
              </div>
              <span className="text-sm font-bold font-mono text-slate-900">
                {formatINR(part.price_inr)}
              </span>
            </div>
            <div className="mt-2.5 pt-2.5 border-t border-slate-200 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <ShieldCheck className="h-3.5 w-3.5" />
                {part.seller_name}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {part.distance_km} km ({part.zone})
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#EA580C]">
                <Clock className="h-3.5 w-3.5" />
                ~{part.eta_mins} min ETA
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity (Avail: {part.quantity})
              </label>
              <input
                type="number"
                min={1}
                max={maxQty}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.min(maxQty, Math.max(1, Number(e.target.value) || 1)))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Delivery Zone
              </label>
              <select
                value={buyerZone}
                onChange={(e) => setBuyerZone(e.target.value as Zone)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
              >
                <option value="MIDC Hingna">MIDC Hingna</option>
                <option value="Butibori">Butibori</option>
                <option value="MIHAN">MIHAN</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Receiving Factory / Plant Name *
            </label>
            <input
              type="text"
              value={buyerFactory}
              onChange={(e) => setBuyerFactory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Factory Gate / Receiving Bay *
            </label>
            <input
              type="text"
              value={buyerGate}
              onChange={(e) => setBuyerGate(e.target.value)}
              placeholder="e.g., Gate 2 · Maintenance Store"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
              required
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#0F172A] text-white px-4 py-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Total Payable (UPI / GST Invoice on Delivery)
              </p>
              <p className="text-lg font-bold font-mono">{formatINR(totalAmount)}</p>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-md">
              Bike Courier Included
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EA580C] hover:bg-orange-500 disabled:opacity-60 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer"
            >
              <Bike className="h-4 w-4" />
              {submitting ? 'Dispatching...' : 'Confirm & Dispatch Now'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
