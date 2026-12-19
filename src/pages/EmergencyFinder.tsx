import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertOctagon,
  Bike,
  Camera,
  CheckCircle2,
  Clock,
  Filter,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { Category, DispatchOrder, Part, Zone } from '../types/sparelink';
import {
  SNAP_PRESETS,
  SnapRecognitionResult,
  formatINR,
  simulateSnapAndMatch,
} from '../lib/simulators';
import ReservePartModal from '../components/ReservePartModal';
import ContactSellerModal from '../components/ContactSellerModal';

interface EmergencyFinderProps {
  parts: Part[];
  loading: boolean;
  onOrderCreated: (order: DispatchOrder) => void;
  onOpenBroadcast: (prefill?: {
    query?: string;
    category?: Category;
    zone?: Zone;
  }) => void;
}

const CATEGORIES: Array<Category | 'All'> = [
  'All',
  'Bearings',
  'Belts',
  'Sensors',
  'Valves',
  'Motors',
];
const ZONES: Array<Zone | 'All'> = ['All', 'MIDC Hingna', 'Butibori', 'MIHAN'];

export default function EmergencyFinder({
  parts,
  loading,
  onOrderCreated,
  onOpenBroadcast,
}: EmergencyFinderProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState<Category | 'All'>(
    (searchParams.get('category') as Category | 'All') || 'All'
  );
  const [zone, setZone] = useState<Zone | 'All'>(
    (searchParams.get('zone') as Zone | 'All') || 'All'
  );
  const [sortBy, setSortBy] = useState<'eta' | 'distance' | 'price'>('eta');

  // Snap & Match state
  const [showSnapPanel, setShowSnapPanel] = useState(false);
  const [roughInput, setRoughInput] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [snapResult, setSnapResult] = useState<SnapRecognitionResult | null>(null);

  // Action Modals
  const [reservePart, setReservePart] = useState<Part | null>(null);
  const [contactPart, setContactPart] = useState<Part | null>(null);

  useEffect(() => {
    const qParam = searchParams.get('q');
    const cParam = searchParams.get('category');
    const zParam = searchParams.get('zone');
    if (qParam !== null) setQuery(qParam);
    if (cParam && CATEGORIES.includes(cParam as Category | 'All')) {
      setCategory(cParam as Category | 'All');
    }
    if (zParam && ZONES.includes(zParam as Zone | 'All')) {
      setZone(zParam as Zone | 'All');
    }
  }, [searchParams]);

  const filteredParts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = parts.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (zone !== 'All' && p.zone !== zone) return false;
      if (!needle) return true;
      const blob = [
        p.part_name,
        p.part_number,
        p.brand,
        p.category,
        p.specs,
        p.seller_name,
        p.zone,
      ]
        .join(' ')
        .toLowerCase();
      return blob.includes(needle);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'eta') return a.eta_mins - b.eta_mins;
      if (sortBy === 'distance') return a.distance_km - b.distance_km;
      return a.price_inr - b.price_inr;
    });
  }, [parts, query, category, zone, sortBy]);

  const runSimulatedScan = (text: string, fileName?: string) => {
    setScanning(true);
    setSnapResult(null);
    setTimeout(() => {
      const result = simulateSnapAndMatch(text, fileName);
      setSnapResult(result);
      setScanning(false);
    }, 750);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(String(reader.result));
    reader.readAsDataURL(file);
    runSimulatedScan(roughInput, file.name);
  };

  const applySnapResult = () => {
    if (!snapResult) return;
    setCategory(snapResult.category);
    setQuery(snapResult.searchQuery);
    setShowSnapPanel(false);
  };

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setZone('All');
    setSearchParams({});
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Emergency Part Finder
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Search live Nagpur spare inventory by part number, rough description, or Snap & Match
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSnapPanel((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
              showSnapPanel
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Camera className="h-4 w-4 text-[#EA580C]" />
            Snap & Match (AI Demo)
          </button>
          <button
            onClick={() =>
              onOpenBroadcast({
                query,
                category: category === 'All' ? 'Bearings' : category,
                zone: zone === 'All' ? 'MIDC Hingna' : zone,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-500 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <AlertOctagon className="h-4 w-4" />
            Broadcast 5 km Alert
          </button>
        </div>
      </div>

      {/* Snap & Match Simulated AI Panel */}
      {showSnapPanel && (
        <div className="bg-white rounded-2xl border-2 border-orange-200 shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-orange-100 text-[#EA580C] flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    Snap & Match — Broken Part Identifier
                  </h2>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                    Simulated AI Recognition
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Upload a shop-floor photo or describe imperfect markings to infer probable industrial specs
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowSnapPanel(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Upload + Rough Description */}
            <div className="lg:col-span-7 space-y-3">
              <label className="flex flex-col sm:flex-row items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#EA580C] bg-slate-50 p-4 cursor-pointer transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Uploaded part preview"
                    className="h-16 w-16 rounded-lg object-cover border border-slate-200"
                  />
                ) : (
                  <div className="h-11 w-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500">
                    <Upload className="h-5 w-5" />
                  </div>
                )}
                <div className="text-center sm:text-left">
                  <p className="text-sm font-semibold text-slate-800">
                    {uploadedFileName || 'Upload photo of damaged part or nameplate'}
                  </p>
                  <p className="text-xs text-slate-500">
                    JPG / PNG from phone camera · Auto-runs simulated spec extraction
                  </p>
                </div>
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={roughInput}
                  onChange={(e) => setRoughInput(e.target.value)}
                  placeholder="Or type rough clues: e.g., '25mm conveyor shaft bearing' or 'leaking 5/2 valve'"
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-[#EA580C]"
                />
                <button
                  type="button"
                  onClick={() => runSimulatedScan(roughInput, uploadedFileName)}
                  disabled={scanning || (!roughInput.trim() && !uploadedFileName)}
                  className="px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold shrink-0 cursor-pointer"
                >
                  {scanning ? 'Scanning...' : 'Identify'}
                </button>
              </div>

              {/* Instant Shop-Floor Sample Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">
                  Try sample snap:
                </span>
                {SNAP_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setRoughInput(preset.description);
                      setUploadedFileName(preset.fileName);
                      setPreviewUrl(null);
                      runSimulatedScan(preset.description, preset.fileName);
                    }}
                    className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-orange-100 hover:text-orange-900 text-slate-700 transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated Recognition Output */}
            <div className="lg:col-span-5 rounded-xl bg-slate-900 text-white p-4 flex flex-col justify-between">
              {scanning ? (
                <div className="py-8 text-center space-y-2">
                  <div className="h-8 w-8 rounded-full border-2 border-orange-500 border-t-transparent animate-spin mx-auto" />
                  <p className="text-xs font-mono text-orange-300">
                    Analyzing part geometry & industrial SKU database...
                  </p>
                </div>
              ) : snapResult ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase text-emerald-400">
                      Probable Match Identified
                    </span>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      {snapResult.confidence}% confidence
                    </span>
                  </div>
                  <div>
                    <p className="text-base font-bold leading-snug">
                      {snapResult.probableName}
                    </p>
                    <p className="text-xs font-mono text-orange-300 mt-0.5">
                      Model: {snapResult.partNumber} · {snapResult.category}
                    </p>
                    <p className="text-xs text-slate-300 mt-1.5">{snapResult.specs}</p>
                    <p className="text-[11px] text-slate-400 mt-1.5 italic">
                      {snapResult.reasoning}
                    </p>
                  </div>
                  <button
                    onClick={applySnapResult}
                    className="w-full py-2.5 rounded-lg bg-[#EA580C] hover:bg-orange-500 text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    Apply Specs & Find Nearby Stock →
                  </button>
                </div>
              ) : (
                <div className="py-6 text-center text-slate-400 space-y-1.5">
                  <Camera className="h-7 w-7 mx-auto text-slate-500" />
                  <p className="text-xs font-medium text-slate-300">
                    Waiting for part photo or rough shop-floor description
                  </p>
                  <p className="text-[11px]">
                    Click a sample snap on the left for instant simulated spec extraction
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search part name, SKU (e.g., 6205-2Z, B-52, E2E-X5ME1), brand or seller..."
              className="w-full rounded-xl border border-slate-300 pl-10 pr-9 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15 focus:border-[#0F172A]"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value as Zone | 'All')}
              className="rounded-xl border border-slate-300 px-3 py-2.5 text-xs sm:text-sm font-medium bg-white focus:outline-none focus:border-[#0F172A]"
            >
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {z === 'All' ? 'All Nagpur Zones' : z}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'eta' | 'distance' | 'price')}
              className="rounded-xl border border-slate-300 px-3 py-2.5 text-xs sm:text-sm font-medium bg-white focus:outline-none focus:border-[#0F172A]"
            >
              <option value="eta">Sort: Fastest ETA</option>
              <option value="distance">Sort: Nearest (km)</option>
              <option value="price">Sort: Lowest Price (₹)</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
            <Filter className="h-3.5 w-3.5" />
            Category:
          </span>
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'All'
                ? parts.length
                : parts.filter((p) => p.category === cat).length;
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}{' '}
                <span className={category === cat ? 'text-slate-300' : 'text-slate-500'}>
                  ({count})
                </span>
              </button>
            );
          })}
          {(query || category !== 'All' || zone !== 'All') && (
            <button
              onClick={clearFilters}
              className="ml-auto text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <strong className="text-slate-900">{filteredParts.length}</strong> live
          verified listings
        </span>
        <span className="font-mono">Hyperlocal bike courier ready · Nagpur</span>
      </div>

      {/* Loading Skeleton */}
      {loading && parts.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-48 rounded-2xl bg-white border border-slate-200 animate-pulse p-5"
            />
          ))}
        </div>
      ) : filteredParts.length === 0 ? (
        /* Clean Empty State with Urgent Broadcast CTA */
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center max-w-xl mx-auto">
          <div className="h-12 w-12 rounded-2xl bg-orange-100 text-[#EA580C] flex items-center justify-center mx-auto mb-3">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            Part Not Listed in Current Catalog
          </h3>
          <p className="text-sm text-slate-600 mt-1.5">
            Many MIDC Hingna & Butibori factories keep uncatalogued backup spares in their
            store rooms. Broadcast a Line-Down Alert to ping verified hubs within 5 km now.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              onClick={() =>
                onOpenBroadcast({
                  query,
                  category: category === 'All' ? 'Bearings' : category,
                  zone: zone === 'All' ? 'MIDC Hingna' : zone,
                })
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-500 text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              <AlertOctagon className="h-4 w-4" />
              Broadcast Line-Down Alert (5 km)
            </button>
            <button
              onClick={clearFilters}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              View All Network Stock
            </button>
          </div>
        </div>
      ) : (
        /* Part Results Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredParts.map((part) => {
            const outOfStock = part.quantity <= 0;
            return (
              <article
                key={part.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-md transition-all p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top Badges */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {part.category}
                        </span>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                          {part.condition}
                        </span>
                        <span
                          className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded ${
                            outOfStock
                              ? 'bg-red-50 text-red-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {outOfStock ? 'Out of Stock' : `Qty: ${part.quantity}`}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {part.part_name}
                      </h3>
                      <p className="text-xs font-mono text-slate-600 mt-0.5">
                        Model: <strong className="text-slate-900">{part.part_number}</strong> ·{' '}
                        {part.brand}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-lg sm:text-xl font-extrabold font-mono text-slate-900">
                        {formatINR(part.price_inr)}
                      </p>
                      <p className="text-[11px] text-slate-500">per unit · excl. GST</p>
                    </div>
                  </div>

                  {part.specs && (
                    <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                      {part.specs}
                    </p>
                  )}

                  {/* Seller & Distance Telemetry */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <div>
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                        <span>{part.seller_name}</span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {part.seller_type}
                        </span>
                      </div>
                      <div className="inline-flex items-center gap-1 text-emerald-700 font-medium mt-0.5">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>{part.trust_badge}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 font-mono">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                        <MapPin className="h-3.5 w-3.5 text-slate-500" />
                        {part.distance_km} km · {part.zone}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] font-bold">
                        <Clock className="h-3.5 w-3.5" />
                        {part.eta_mins}m ETA
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    disabled={outOfStock}
                    onClick={() => setReservePart(part)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#EA580C] hover:bg-orange-500 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs sm:text-sm font-bold py-2.5 px-3 transition-colors cursor-pointer"
                  >
                    <Bike className="h-4 w-4 shrink-0" />
                    <span>{outOfStock ? 'Unavailable' : 'Reserve & Dispatch Courier'}</span>
                  </button>
                  <button
                    onClick={() => setContactPart(part)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold py-2.5 px-3.5 transition-colors cursor-pointer"
                  >
                    <Phone className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="hidden xs:inline">Call / WhatsApp</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Always-available Bottom Banner if part not found */}
      {filteredParts.length > 0 && (
        <div className="rounded-2xl bg-slate-900 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-orange-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">
                Still not seeing the exact bearing, belt, or sensor you need?
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Issue a 5 km Line-Down Broadcast to reach unlisted factory spare rooms in MIDC Hingna, Butibori, and MIHAN.
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              onOpenBroadcast({
                query,
                category: category === 'All' ? 'Bearings' : category,
                zone: zone === 'All' ? 'MIDC Hingna' : zone,
              })
            }
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-500 text-xs sm:text-sm font-bold text-white cursor-pointer"
          >
            <AlertOctagon className="h-4 w-4" />
            Broadcast Line-Down Alert
          </button>
        </div>
      )}

      <ReservePartModal
        part={reservePart}
        onClose={() => setReservePart(null)}
        onOrderCreated={(order) => {
          onOrderCreated(order);
          navigate('/orders');
        }}
      />

      <ContactSellerModal part={contactPart} onClose={() => setContactPart(null)} />
    </div>
  );
}
