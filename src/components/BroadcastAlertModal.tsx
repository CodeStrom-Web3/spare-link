import React, { useEffect, useState } from 'react';
import { AlertOctagon, Radio, X } from 'lucide-react';
import { Category, Zone } from '../types/sparelink';
import { createAlert } from '../lib/api';
import { useToast } from '../contexts/ToastContext';

interface BroadcastAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
  initialCategory?: Category;
  initialZone?: Zone;
  onAlertCreated: () => void;
}

const CATEGORIES: Category[] = ['Bearings', 'Belts', 'Sensors', 'Valves', 'Motors'];
const ZONES: Zone[] = ['MIDC Hingna', 'Butibori', 'MIHAN'];

export default function BroadcastAlertModal({
  isOpen,
  onClose,
  initialQuery = '',
  initialCategory = 'Bearings',
  initialZone = 'MIDC Hingna',
  onAlertCreated,
}: BroadcastAlertModalProps) {
  const { addToast } = useToast();
  const [partQuery, setPartQuery] = useState(initialQuery);
  const [partNumber, setPartNumber] = useState('');
  const [category, setCategory] = useState<Category>(initialCategory);
  const [zone, setZone] = useState<Zone>(initialZone);
  const [requesterFactory, setRequesterFactory] = useState('');
  const [requesterPhone, setRequesterPhone] = useState('+91 98230 ');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPartQuery(initialQuery);
      setCategory(initialCategory);
      setZone(initialZone);
      setError('');
    }
  }, [isOpen, initialQuery, initialCategory, initialZone]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partQuery.trim()) {
      setError('Describe the required spare part or model.');
      return;
    }
    if (!requesterFactory.trim()) {
      setError('Enter your factory or plant name so nearby suppliers can verify.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const created = await createAlert({
        part_query: partQuery.trim(),
        part_number: partNumber.trim() || 'Visual / Spec Match Needed',
        category,
        zone,
        requester_factory: requesterFactory.trim(),
        requester_phone: requesterPhone.trim(),
        notes:
          notes.trim() ||
          'Machine line stopped. Immediate hyperlocal bike pickup authorized.',
        radius_km: 5,
      });
      addToast(
        'Line-Down Alert Broadcasted!',
        `Pinged ${created.notified_count} verified factories & dealers within 5 km of ${zone}.`,
        'urgent'
      );
      setPartQuery('');
      setPartNumber('');
      setRequesterFactory('');
      setNotes('');
      onAlertCreated();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to broadcast alert');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="bg-[#0F172A] px-5 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[#EA580C] flex items-center justify-center">
              <AlertOctagon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight">
                Broadcast Line-Down Alert (5 km Radius)
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Instant ping to nearby MIDC factories & spare dealers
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Part Needed / Failure Description *
            </label>
            <input
              type="text"
              value={partQuery}
              onChange={(e) => setPartQuery(e.target.value)}
              placeholder="e.g., SKF 6308-2RS Bearing or 3HP Crompton Motor"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-[#EA580C]"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Part Number / Model (Optional)
              </label>
              <input
                type="text"
                value={partNumber}
                onChange={(e) => setPartNumber(e.target.value)}
                placeholder="e.g., 6308-2RS1 / B-54"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-[#EA580C]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Your Industrial Zone (5 km Ping) *
              </label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as Zone)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-[#EA580C]"
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Maintenance Contact Phone *
              </label>
              <input
                type="tel"
                value={requesterPhone}
                onChange={(e) => setRequesterPhone(e.target.value)}
                placeholder="+91 98230 11223"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-[#EA580C]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Your Factory / Plant Name & Plot *
            </label>
            <input
              type="text"
              value={requesterFactory}
              onChange={(e) => setRequesterFactory(e.target.value)}
              placeholder="e.g., Vidarbha Packaging Unit 2, Plot K-18"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-[#EA580C]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Shop-Floor Notes / Tolerance
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Equivalent FAG/NTN acceptable. Gate pass ready for immediate bike courier."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-[#EA580C]"
            />
          </div>

          <div className="rounded-lg bg-orange-50 border border-orange-200 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-orange-900">
            <Radio className="h-4 w-4 text-[#EA580C] shrink-0 animate-pulse" />
            <span>
              Alert broadcasts to verified dealers & idle factory stores within{' '}
              <strong>5 km of {zone}</strong>. Median first response: ~4 min.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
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
              <AlertOctagon className="h-4 w-4" />
              {submitting ? 'Broadcasting...' : 'Broadcast Urgent Alert'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
