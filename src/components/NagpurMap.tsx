import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Clock,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { LineDownAlert, Part, Supplier, Zone } from '../types/sparelink';
import { timeAgo } from '../lib/simulators';

interface NagpurMapProps {
  suppliers: Supplier[];
  alerts: LineDownAlert[];
  parts: Part[];
  selectedZone: Zone | 'All';
  onSelectZone: (zone: Zone | 'All') => void;
  onExploreZoneParts: (zone: Zone) => void;
  onSearchAlertPart: (query: string, zone: Zone) => void;
}

// Convert Nagpur lat/lng into clean stylized SVG coordinates (viewBox 0 0 640 380)
function projectNagpur(lat: number, lng: number): { x: number; y: number } {
  // Bounds cover MIDC Hingna (NW), MIHAN (Center-East), Butibori (South)
  const minLng = 78.94;
  const maxLng = 79.10;
  const minLat = 20.89;
  const maxLat = 21.15;
  const x = 60 + ((lng - minLng) / (maxLng - minLng)) * 520;
  const y = 340 - ((lat - minLat) / (maxLat - minLat)) * 290;
  return {
    x: Math.max(45, Math.min(595, x)),
    y: Math.max(40, Math.min(340, y)),
  };
}

export default function NagpurMap({
  suppliers,
  alerts,
  parts,
  selectedZone,
  onSelectZone,
  onExploreZoneParts,
  onSearchAlertPart,
}: NagpurMapProps) {
  const [selectedPin, setSelectedPin] = useState<
    | { type: 'supplier'; data: Supplier }
    | { type: 'alert'; data: LineDownAlert }
    | null
  >(null);

  const visibleSuppliers = useMemo(
    () =>
      selectedZone === 'All'
        ? suppliers
        : suppliers.filter((s) => s.zone === selectedZone),
    [suppliers, selectedZone]
  );

  const visibleAlerts = useMemo(
    () =>
      alerts.filter(
        (a) =>
          a.status === 'BROADCASTING' &&
          (selectedZone === 'All' || a.zone === selectedZone)
      ),
    [alerts, selectedZone]
  );

  const hubMeta: Array<{
    zone: Zone;
    x: number;
    y: number;
    r: number;
    subtitle: string;
  }> = [
    { zone: 'MIDC Hingna', x: 205, y: 98, r: 66, subtitle: 'Anchor Hub · 18m ETA' },
    { zone: 'MIHAN', x: 422, y: 168, r: 58, subtitle: 'SEZ Corridor · 24m ETA' },
    { zone: 'Butibori', x: 278, y: 302, r: 64, subtitle: '5-Star MIDC · 31m ETA' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      {/* Header + Zone Filter */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-[#EA580C]" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Nagpur Industrial Corridor — Live Hyperlocal Map
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any verified factory/dealer pin or pulsing Line-Down alert to inspect stock & ETA
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(['All', 'MIDC Hingna', 'MIHAN', 'Butibori'] as const).map((z) => (
            <button
              key={z}
              onClick={() => {
                onSelectZone(z);
                setSelectedPin(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                selectedZone === z
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {z === 'All' ? 'All Hubs' : z}
            </button>
          ))}
        </div>
      </div>

      {/* Stylized Interactive SVG Map */}
      <div className="relative bg-[#F1F5F9] select-none">
        <svg
          viewBox="0 0 640 380"
          className="w-full h-[300px] sm:h-[360px] block"
          role="img"
          aria-label="Interactive Nagpur industrial map showing MIDC Hingna, MIHAN, and Butibori"
        >
          {/* Subtle technical grid */}
          <defs>
            <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="0.6"
                strokeOpacity="0.65"
              />
            </pattern>
            <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0F172A" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#0F172A" stopOpacity="0.01" />
            </radialGradient>
            <radialGradient id="hubActiveGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#EA580C" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#EA580C" stopOpacity="0.02" />
            </radialGradient>
          </defs>

          <rect width="640" height="380" fill="url(#grid)" />

          {/* Stylized Nagpur arterial highways */}
          {/* Hingna Road */}
          <path
            d="M 90 105 Q 190 95 315 80 T 465 55"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="5"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />
          <text
            x="275"
            y="66"
            className="fill-slate-500 text-[9px] font-mono uppercase tracking-wider"
          >
            Hingna Rd · Wadi Link
          </text>

          {/* Wardha Road (NH-44) */}
          <path
            d="M 465 45 Q 430 140 390 205 T 268 355"
            fill="none"
            stroke="#64748B"
            strokeWidth="6"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />
          <text
            x="432"
            y="108"
            transform="rotate(-63 432 108)"
            className="fill-slate-600 text-[9px] font-mono font-semibold"
          >
            NH-44 WARDHA RD
          </text>

          {/* Outer Ring Road / Jamtha Bypass */}
          <path
            d="M 165 110 C 170 215, 215 265, 275 305 C 340 280, 420 225, 445 165"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="4"
            strokeDasharray="6 4"
          />
          <text
            x="130"
            y="220"
            className="fill-slate-500 text-[9px] font-mono"
          >
            Outer Ring Corridor
          </text>

          {/* Nagpur City Center Reference */}
          <g transform="translate(495, 48)">
            <circle r="5" fill="#475569" />
            <text
              x="10"
              y="4"
              className="fill-slate-600 text-[10px] font-semibold"
            >
              Nagpur Zero Mile
            </text>
          </g>

          {/* 5 km Hyperlocal Industrial Hub Zones */}
          {hubMeta.map((hub) => {
            const isHighlighted = selectedZone === hub.zone;
            return (
              <g
                key={hub.zone}
                onClick={() => onSelectZone(selectedZone === hub.zone ? 'All' : hub.zone)}
                className="cursor-pointer"
              >
                <circle
                  cx={hub.x}
                  cy={hub.y}
                  r={hub.r}
                  fill={isHighlighted ? 'url(#hubActiveGlow)' : 'url(#hubGlow)'}
                  stroke={isHighlighted ? '#EA580C' : '#64748B'}
                  strokeWidth={isHighlighted ? 2 : 1.2}
                  strokeDasharray="5 4"
                />
                <rect
                  x={hub.x - 54}
                  y={hub.y + hub.r - 12}
                  width="108"
                  height="22"
                  rx="6"
                  fill={isHighlighted ? '#0F172A' : '#FFFFFF'}
                  stroke={isHighlighted ? '#0F172A' : '#CBD5E1'}
                  strokeWidth="1"
                />
                <text
                  x={hub.x}
                  y={hub.y + hub.r + 3}
                  textAnchor="middle"
                  className={`text-[10px] font-bold ${
                    isHighlighted ? 'fill-white' : 'fill-slate-800'
                  }`}
                >
                  {hub.zone}
                </text>
              </g>
            );
          })}

          {/* Verified Supplier / Factory Pins (Emerald Green) */}
          {visibleSuppliers.map((sup) => {
            const { x, y } = projectNagpur(sup.lat, sup.lng);
            const isSelected =
              selectedPin?.type === 'supplier' && selectedPin.data.id === sup.id;
            return (
              <g
                key={`sup-${sup.id}`}
                transform={`translate(${x}, ${y})`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPin({ type: 'supplier', data: sup });
                }}
                className="cursor-pointer group"
              >
                {isSelected && (
                  <circle
                    r="16"
                    fill="#10B981"
                    fillOpacity="0.22"
                    stroke="#10B981"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  r={isSelected ? 9 : 7.5}
                  fill="#10B981"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <title>{`${sup.name} (${sup.zone})`}</title>
              </g>
            );
          })}

          {/* Emergency Line-Down Alert Pins (Pulsing Signal Orange) */}
          {visibleAlerts.map((alert) => {
            const { x, y } = projectNagpur(alert.lat || 21.1, alert.lng || 78.99);
            const isSelected =
              selectedPin?.type === 'alert' && selectedPin.data.id === alert.id;
            return (
              <g
                key={`alert-${alert.id}`}
                transform={`translate(${x}, ${y})`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPin({ type: 'alert', data: alert });
                }}
                className="cursor-pointer"
              >
                <circle r="18" fill="#EA580C" fillOpacity="0.2" className="animate-pulse" />
                <circle
                  r={isSelected ? 10 : 8.5}
                  fill="#EA580C"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <text
                  y="3.5"
                  textAnchor="middle"
                  className="fill-white text-[10px] font-bold pointer-events-none"
                >
                  !
                </text>
                <title>{`LINE DOWN: ${alert.part_query} — ${alert.requester_factory}`}</title>
              </g>
            );
          })}
        </svg>

        {/* Map Legend */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 bg-white/95 backdrop-blur border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
            Verified Supplier ({visibleSuppliers.length})
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C] ring-2 ring-orange-200" />
            Line-Down Alert ({visibleAlerts.length})
          </span>
        </div>

        {/* Selected Pin Floating Inspector */}
        {selectedPin && (
          <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 sm:w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-3.5 z-10">
            <button
              onClick={() => setSelectedPin(null)}
              className="absolute top-2.5 right-2.5 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Close map details"
            >
              <X className="h-4 w-4" />
            </button>

            {selectedPin.type === 'supplier' ? (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 mb-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{selectedPin.data.seller_type}</span>
                  <span>·</span>
                  <span>★ {Number(selectedPin.data.trust_score).toFixed(1)}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 pr-6">
                  {selectedPin.data.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 flex items-start gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                  <span>{selectedPin.data.address}</span>
                </p>
                <div className="mt-2.5 flex items-center gap-3 text-xs font-mono text-slate-700 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200/80">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#EA580C]" />
                    ~{selectedPin.data.avg_dispatch_mins}m dispatch
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-slate-500" />
                    {parts.filter((p) => p.seller_name === selectedPin.data.name).length} SKUs
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={() => onExploreZoneParts(selectedPin.data.zone)}
                    className="flex-1 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold py-2 px-3 rounded-lg transition-colors cursor-pointer"
                  >
                    Browse {selectedPin.data.zone} Stock
                  </button>
                  <a
                    href={`tel:${selectedPin.data.phone}`}
                    className="inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                    title="Call Supplier"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#EA580C] mb-1 uppercase tracking-wide">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Line-Down Broadcast · {timeAgo(selectedPin.data.created_at)}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 pr-6">
                  {selectedPin.data.part_query}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {selectedPin.data.requester_factory} ·{' '}
                  <span className="font-semibold">{selectedPin.data.zone}</span>
                </p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {selectedPin.data.notes}
                </p>
                <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-slate-600 bg-orange-50 border border-orange-200 rounded-lg px-2.5 py-1.5">
                  <span>{selectedPin.data.radius_km} km alert radius</span>
                  <span>{selectedPin.data.notified_count} hubs pinged</span>
                </div>
                <button
                  onClick={() =>
                    onSearchAlertPart(selectedPin.data.category, selectedPin.data.zone)
                  }
                  className="mt-3 w-full bg-[#EA580C] hover:bg-orange-500 text-white text-xs font-semibold py-2 px-3 rounded-lg transition-colors cursor-pointer"
                >
                  Search Matching {selectedPin.data.category}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
