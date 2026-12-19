import React from 'react';
import { Copy, MapPin, MessageCircle, Phone, ShieldCheck, X } from 'lucide-react';
import { Part } from '../types/sparelink';
import { formatINR } from '../lib/simulators';
import { useToast } from '../contexts/ToastContext';

interface ContactSellerModalProps {
  part: Part | null;
  onClose: () => void;
}

export default function ContactSellerModal({ part, onClose }: ContactSellerModalProps) {
  const { addToast } = useToast();
  if (!part) return null;

  const waMessage = encodeURIComponent(
    `Hi ${part.seller_name}, urgent Line-Down inquiry via SpareLink Nagpur for ${part.part_name} (${part.part_number}) listed at ${formatINR(part.price_inr)}. Is ${part.quantity} unit(s) ready for immediate pickup from ${part.zone}?`
  );
  const waUrl = `https://wa.me/${part.seller_whatsapp || '919822341890'}?text=${waMessage}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(part.seller_phone);
    addToast('Phone Number Copied', part.seller_phone, 'info');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Contact Seller Directly</h3>
            <p className="text-xs text-slate-500">Verify physical stock before courier pickup</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              <span>{part.trust_badge}</span>
            </div>
            <p className="text-base font-bold text-slate-900 mt-1">{part.seller_name}</p>
            <p className="text-xs text-slate-500 mt-1 flex items-start gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
              <span>{part.pickup_address}</span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                Direct Dispatch Desk
              </p>
              <p className="text-base font-mono font-bold text-slate-900 mt-0.5">
                {part.seller_phone}
              </p>
            </div>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <a
              href={`tel:${part.seller_phone}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold py-3 transition-colors"
            >
              <Phone className="h-4 w-4" />
              Call Desk
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold py-3 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
