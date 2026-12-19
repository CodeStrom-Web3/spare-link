import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Minus,
  PackagePlus,
  Plus,
  ScanLine,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { Category, NewPartInput, Part, Zone } from '../types/sparelink';
import {
  createPart,
  createPartsBulk,
  deletePart,
  updatePart,
} from '../lib/api';
import {
  OcrExtractedRow,
  formatINR,
  generateSampleStockCsv,
  normalizeCategory,
  normalizeZone,
  parseCsvText,
  simulateLedgerOcr,
} from '../lib/simulators';
import { useToast } from '../contexts/ToastContext';

interface SellerInventoryProps {
  parts: Part[];
  onRefresh: () => Promise<void>;
}

type IntakeTab = 'manual' | 'csv' | 'ocr';

const CATEGORIES: Category[] = ['Bearings', 'Belts', 'Sensors', 'Valves', 'Motors'];
const ZONES: Zone[] = ['MIDC Hingna', 'Butibori', 'MIHAN'];
const CONDITIONS = [
  'New OEM',
  'New Sealed',
  'Factory Surplus (Unused)',
  'Refurbished Tested',
];

export default function SellerInventory({ parts, onRefresh }: SellerInventoryProps) {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<IntakeTab>('manual');

  // --- TAB 1: Manual Form ---
  const [manual, setManual] = useState({
    part_name: '',
    part_number: '',
    category: 'Bearings' as Category,
    brand: '',
    condition: 'Factory Surplus (Unused)',
    quantity: '4',
    price_inr: '',
    zone: 'MIDC Hingna' as Zone,
    seller_name: 'Hingna Precision Works',
    seller_type: 'Factory Surplus' as 'Verified Dealer' | 'Factory Surplus' | 'OEM Distributor',
    seller_phone: '+91 98223 41890',
    specs: '',
  });
  const [manualError, setManualError] = useState('');
  const [manualSaving, setManualSaving] = useState(false);

  // --- TAB 2: CSV Upload & Mapping ---
  const [csvFileName, setCsvFileName] = useState('');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [columnMap, setColumnMap] = useState<Record<string, number>>({
    part_name: 0,
    part_number: 1,
    category: 2,
    brand: 3,
    quantity: 4,
    price_inr: 5,
    zone: 6,
    condition: 7,
    seller_name: 8,
    specs: 9,
  });
  const [csvPublishing, setCsvPublishing] = useState(false);

  // --- TAB 3: Paper Ledger / Shelf OCR ---
  const [ocrScanning, setOcrScanning] = useState(false);
  const [ocrFileName, setOcrFileName] = useState('');
  const [ocrRows, setOcrRows] = useState<OcrExtractedRow[]>([]);
  const [ocrPublishing, setOcrPublishing] = useState(false);

  // --- Catalog Manager ---
  const [catalogSearch, setCatalogSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manual.part_name.trim()) {
      setManualError('Part name is required.');
      return;
    }
    const priceNum = Number(manual.price_inr);
    if (!priceNum || priceNum <= 0) {
      setManualError('Enter a valid price in INR (₹).');
      return;
    }
    setManualError('');
    setManualSaving(true);
    try {
      await createPart({
        part_name: manual.part_name.trim(),
        part_number: manual.part_number.trim() || `SL-${Math.floor(1000 + Math.random() * 9000)}`,
        category: manual.category,
        brand: manual.brand.trim() || 'Industrial OEM',
        condition: manual.condition,
        quantity: Math.max(1, Number(manual.quantity) || 1),
        price_inr: Math.round(priceNum),
        zone: manual.zone,
        seller_name: manual.seller_name.trim() || 'Hingna Precision Works',
        seller_type: manual.seller_type,
        seller_phone: manual.seller_phone.trim(),
        seller_whatsapp: manual.seller_phone.replace(/\D/g, ''),
        specs: manual.specs.trim() || 'Ready for immediate counter/gate pickup',
        source_method: 'manual',
      });
      await onRefresh();
      addToast(
        'Spare Part Listed Live',
        `${manual.part_name} is now searchable across ${manual.zone} & Nagpur.`,
        'success'
      );
      setManual((prev) => ({
        ...prev,
        part_name: '',
        part_number: '',
        brand: '',
        quantity: '2',
        price_inr: '',
        specs: '',
      }));
    } catch (err: any) {
      setManualError(err?.message || 'Failed to publish part');
    } finally {
      setManualSaving(false);
    }
  };

  // CSV Helpers
  const handleDownloadSampleCsv = () => {
    const csv = generateSampleStockCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sparelink_nagpur_sample_stock.csv';
    link.click();
    URL.revokeObjectURL(url);
    addToast('Sample CSV Downloaded', 'Drop it into the upload zone to test bulk mapping.', 'info');
  };

  const loadCsvContent = (text: string, name: string) => {
    const parsed = parseCsvText(text);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      addToast('Invalid CSV File', 'Could not detect header and data rows.', 'error');
      return;
    }
    setCsvFileName(name);
    setCsvHeaders(parsed.headers);
    setCsvRows(parsed.rows);

    // Auto-match headers smartly
    const findIdx = (keywords: string[], fallback: number) => {
      const idx = parsed.headers.findIndex((h) =>
        keywords.some((k) => h.toLowerCase().includes(k))
      );
      return idx >= 0 ? idx : Math.min(fallback, parsed.headers.length - 1);
    };

    setColumnMap({
      part_name: findIdx(['part name', 'name', 'item', 'description'], 0),
      part_number: findIdx(['part number', 'sku', 'model', 'code'], 1),
      category: findIdx(['category', 'type', 'group'], 2),
      brand: findIdx(['brand', 'make', 'oem'], 3),
      quantity: findIdx(['qty', 'quantity', 'stock', 'count'], 4),
      price_inr: findIdx(['price', 'rate', 'inr', 'rs', 'cost'], 5),
      zone: findIdx(['zone', 'hub', 'location', 'midc'], 6),
      condition: findIdx(['condition', 'state'], 7),
      seller_name: findIdx(['seller', 'company', 'factory', 'dealer'], 8),
      specs: findIdx(['spec', 'detail', 'note'], 9),
    });
  };

  const handleCsvFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => loadCsvContent(String(reader.result || ''), file.name);
    reader.readAsText(file);
  };

  const handlePublishCsv = async () => {
    if (csvRows.length === 0) return;
    setCsvPublishing(true);
    try {
      const items: NewPartInput[] = csvRows
        .map((row) => ({
          part_name: row[columnMap.part_name] || 'Unnamed Spare Part',
          part_number: row[columnMap.part_number] || `CSV-${Math.floor(1000 + Math.random() * 9000)}`,
          category: normalizeCategory(row[columnMap.category] || ''),
          brand: row[columnMap.brand] || 'Industrial OEM',
          quantity: Math.max(1, Number(row[columnMap.quantity]) || 1),
          price_inr: Math.max(50, Number(String(row[columnMap.price_inr] || '500').replace(/[^\d.]/g, '')) || 500),
          zone: normalizeZone(row[columnMap.zone] || ''),
          condition: row[columnMap.condition] || 'New OEM',
          seller_name: row[columnMap.seller_name] || 'Patel Engineering Tools',
          specs: row[columnMap.specs] || 'Imported via bulk stock spreadsheet',
          source_method: 'csv' as const,
        }))
        .filter((item) => item.part_name.trim().length > 0);

      await createPartsBulk(items);
      await onRefresh();
      addToast(
        `Published ${items.length} Parts via CSV`,
        'Bulk inventory is now live in the Nagpur Emergency Part Finder.',
        'success'
      );
      setCsvFileName('');
      setCsvHeaders([]);
      setCsvRows([]);
    } catch (err: any) {
      addToast('Bulk Publish Failed', err?.message || 'Please check mapped columns.', 'error');
    } finally {
      setCsvPublishing(false);
    }
  };

  // OCR Helpers
  const runSimulatedOcr = (mode: 'ledger' | 'shelf' | 'upload', fileName?: string) => {
    setOcrScanning(true);
    setOcrFileName(
      fileName ||
        (mode === 'ledger' ? 'hingna_stock_register_page4.jpg' : 'warehouse_bearing_rack.jpg')
    );
    setTimeout(() => {
      setOcrRows(simulateLedgerOcr(mode, fileName));
      setOcrScanning(false);
    }, 850);
  };

  const updateOcrCell = (
    tempId: string,
    field: keyof OcrExtractedRow,
    value: string | number
  ) => {
    setOcrRows((prev) =>
      prev.map((r) => (r.tempId === tempId ? { ...r, [field]: value } : r))
    );
  };

  const handlePublishOcr = async () => {
    if (ocrRows.length === 0) return;
    setOcrPublishing(true);
    try {
      const items: NewPartInput[] = ocrRows.map(
        ({ tempId: _t, confidence: _c, rawLine: _r, ...rest }) => ({
          ...rest,
          quantity: Math.max(1, Number(rest.quantity) || 1),
          price_inr: Math.max(50, Number(rest.price_inr) || 500),
          source_method: 'ocr',
        })
      );
      await createPartsBulk(items);
      await onRefresh();
      addToast(
        `Published ${items.length} Digitized Parts`,
        'Paper register items are now searchable in SpareLink.',
        'success'
      );
      setOcrRows([]);
      setOcrFileName('');
    } catch (err: any) {
      addToast('OCR Publish Failed', err?.message || 'Please retry.', 'error');
    } finally {
      setOcrPublishing(false);
    }
  };

  // Catalog Manager Mutations
  const handleAdjustQty = async (part: Part, delta: number) => {
    const nextQty = Math.max(0, part.quantity + delta);
    setUpdatingId(part.id);
    try {
      await updatePart(part.id, { quantity: nextQty });
      await onRefresh();
      addToast('Stock Updated', `${part.part_number} quantity set to ${nextQty}.`, 'info');
    } catch (err: any) {
      addToast('Update Failed', err?.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeletePart = async (part: Part) => {
    setUpdatingId(part.id);
    try {
      await deletePart(part.id);
      await onRefresh();
      addToast('Listing Removed', `${part.part_name} removed from network.`, 'info');
    } catch (err: any) {
      addToast('Delete Failed', err?.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredCatalog = parts.filter((p) => {
    if (!catalogSearch.trim()) return true;
    const s = catalogSearch.toLowerCase();
    return (
      p.part_name.toLowerCase().includes(s) ||
      p.part_number.toLowerCase().includes(s) ||
      p.seller_name.toLowerCase().includes(s) ||
      p.zone.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          Seller Inventory & Rapid Stock Intake
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Built for imperfect factory stock data — add spare parts manually, via Tally/Excel CSV, or by snapping a paper stock register
        </p>
      </div>

      {/* Three Intake Mode Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-slate-200 bg-slate-50">
          {[
            {
              id: 'manual' as const,
              title: '1. Quick Manual Entry',
              desc: 'Single-screen shop-floor form',
              icon: PackagePlus,
            },
            {
              id: 'csv' as const,
              title: '2. CSV / Excel Bulk Upload',
              desc: 'Column mapping + sample CSV',
              icon: FileSpreadsheet,
            },
            {
              id: 'ocr' as const,
              title: '3. Paper Ledger / Shelf OCR',
              desc: 'Simulated photo-to-table scan',
              icon: ScanLine,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3.5 text-left transition-colors border-b-2 cursor-pointer ${
                  active
                    ? 'bg-white border-[#EA580C] text-slate-900'
                    : 'border-transparent text-slate-600 hover:bg-slate-100/70'
                }`}
              >
                <div
                  className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-orange-100 text-[#EA580C]' : 'bg-slate-200/70 text-slate-500'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight">{tab.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{tab.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Manual Form */}
        {activeTab === 'manual' && (
          <form onSubmit={handleManualSubmit} className="p-5 space-y-4">
            {manualError && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs font-medium text-red-700">
                {manualError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Part Name *
                </label>
                <input
                  type="text"
                  value={manual.part_name}
                  onChange={(e) => setManual({ ...manual, part_name: e.target.value })}
                  placeholder="e.g., SKF Deep Groove Ball Bearing 6306-2RS"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-[#EA580C]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Part Number / Model
                </label>
                <input
                  type="text"
                  value={manual.part_number}
                  onChange={(e) => setManual({ ...manual, part_number: e.target.value })}
                  placeholder="e.g., 6306-2RS1"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category *
                </label>
                <select
                  value={manual.category}
                  onChange={(e) =>
                    setManual({ ...manual, category: e.target.value as Category })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#EA580C]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Quantity *
                </label>
                <input
                  type="number"
                  min={1}
                  value={manual.quantity}
                  onChange={(e) => setManual({ ...manual, quantity: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unit Price (₹ INR) *
                </label>
                <input
                  type="number"
                  min={1}
                  value={manual.price_inr}
                  onChange={(e) => setManual({ ...manual, price_inr: e.target.value })}
                  placeholder="e.g., 1250"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Industrial Zone *
                </label>
                <select
                  value={manual.zone}
                  onChange={(e) => setManual({ ...manual, zone: e.target.value as Zone })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#EA580C]"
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
                  Condition
                </label>
                <select
                  value={manual.condition}
                  onChange={(e) => setManual({ ...manual, condition: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#EA580C]"
                >
                  {CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Brand / Make
                </label>
                <input
                  type="text"
                  value={manual.brand}
                  onChange={(e) => setManual({ ...manual, brand: e.target.value })}
                  placeholder="SKF, Fenner, Omron..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Seller / Factory Name *
                </label>
                <input
                  type="text"
                  value={manual.seller_name}
                  onChange={(e) => setManual({ ...manual, seller_name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#EA580C]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Seller Type
                </label>
                <select
                  value={manual.seller_type}
                  onChange={(e) =>
                    setManual({
                      ...manual,
                      seller_type: e.target.value as
                        | 'Verified Dealer'
                        | 'Factory Surplus'
                        | 'OEM Distributor',
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#EA580C]"
                >
                  <option value="Factory Surplus">Factory Surplus</option>
                  <option value="Verified Dealer">Verified Dealer</option>
                  <option value="OEM Distributor">OEM Distributor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dispatch Phone
                </label>
                <input
                  type="tel"
                  value={manual.seller_phone}
                  onChange={(e) => setManual({ ...manual, seller_phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Technical Specs / Notes (Optional)
                </label>
                <input
                  type="text"
                  value={manual.specs}
                  onChange={(e) => setManual({ ...manual, specs: e.target.value })}
                  placeholder="e.g., ID 30mm x OD 72mm x W 19mm, sealed box, idle spare from Line 3"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                type="submit"
                disabled={manualSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold shadow-xs cursor-pointer"
              >
                <PackagePlus className="h-4 w-4 text-emerald-400" />
                {manualSaving ? 'Publishing...' : 'Publish Spare Part Live'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: CSV / Spreadsheet Upload */}
        {activeTab === 'csv' && (
          <div className="p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Bulk CSV / Tally Export Upload
                </h2>
                <p className="text-xs text-slate-500">
                  Drop any spreadsheet export, map columns to SpareLink fields, and publish in one click
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    loadCsvContent(generateSampleStockCsv(), 'sparelink_nagpur_sample_stock.csv')
                  }
                  className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  Load Sample CSV Instant
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Sample CSV
                </button>
              </div>
            </div>

            {/* Drag and Drop Zone */}
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleCsvFile(e.dataTransfer.files?.[0]);
              }}
              className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 hover:border-[#EA580C] bg-slate-50 p-7 cursor-pointer transition-colors"
            >
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleCsvFile(e.target.files?.[0])}
                className="hidden"
              />
              <UploadCloud className="h-8 w-8 text-slate-400 mb-2" />
              <p className="text-sm font-bold text-slate-800">
                {csvFileName
                  ? `Loaded: ${csvFileName} (${csvRows.length} rows)`
                  : 'Drag & drop your .CSV stock sheet here, or click to browse'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports messy ERP/Tally exports — column mapper lets you fix headers before publishing
              </p>
            </label>

            {/* Column Mapping + Preview */}
            {csvHeaders.length > 0 && csvRows.length > 0 && (
              <div className="space-y-4">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
                    Column Mapping ({csvHeaders.length} detected headers)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {(
                      [
                        ['part_name', 'Part Name *'],
                        ['part_number', 'Part Number'],
                        ['category', 'Category'],
                        ['brand', 'Brand'],
                        ['quantity', 'Quantity'],
                        ['price_inr', 'Price (₹)'],
                        ['zone', 'Zone'],
                        ['condition', 'Condition'],
                        ['seller_name', 'Seller Name'],
                        ['specs', 'Specs'],
                      ] as const
                    ).map(([field, label]) => (
                      <div key={field}>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          {label}
                        </label>
                        <select
                          value={columnMap[field] ?? 0}
                          onChange={(e) =>
                            setColumnMap((prev) => ({
                              ...prev,
                              [field]: Number(e.target.value),
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                        >
                          {csvHeaders.map((h, idx) => (
                            <option key={`${h}-${idx}`} value={idx}>
                              {h || `Col ${idx + 1}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Preview Table */}
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600 uppercase font-mono">
                      <tr>
                        <th className="px-3 py-2">Part Name</th>
                        <th className="px-3 py-2">Model</th>
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2">Qty</th>
                        <th className="px-3 py-2">Price</th>
                        <th className="px-3 py-2">Zone</th>
                        <th className="px-3 py-2">Seller</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {csvRows.slice(0, 8).map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-semibold text-slate-900">
                            {row[columnMap.part_name]}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-600">
                            {row[columnMap.part_number]}
                          </td>
                          <td className="px-3 py-2">
                            {normalizeCategory(row[columnMap.category] || '')}
                          </td>
                          <td className="px-3 py-2 font-mono">{row[columnMap.quantity]}</td>
                          <td className="px-3 py-2 font-mono">
                            ₹{row[columnMap.price_inr]}
                          </td>
                          <td className="px-3 py-2">
                            {normalizeZone(row[columnMap.zone] || '')}
                          </td>
                          <td className="px-3 py-2">{row[columnMap.seller_name]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setCsvFileName('');
                      setCsvHeaders([]);
                      setCsvRows([]);
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Clear Upload
                  </button>
                  <button
                    type="button"
                    onClick={handlePublishCsv}
                    disabled={csvPublishing}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-bold shadow-xs cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {csvPublishing
                      ? 'Publishing Catalog...'
                      : `Publish ${csvRows.length} Parts to Network`}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Paper Ledger / Shelf Photo OCR */}
        {activeTab === 'ocr' && (
          <div className="p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    Paper Ledger & Shelf Rack Photo Digitizer
                  </h2>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                    Simulated OCR Demo
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Snap a handwritten register or parts bin label — review & edit extracted rows before publishing
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => runSimulatedOcr('ledger')}
                  className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  Load Sample Stock Ledger
                </button>
                <button
                  type="button"
                  onClick={() => runSimulatedOcr('shelf')}
                  className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  Load Sample Shelf Photo
                </button>
              </div>
            </div>

            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 hover:border-[#EA580C] bg-slate-50 p-6 cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) runSimulatedOcr('upload', file.name);
                }}
                className="hidden"
              />
              <Camera className="h-8 w-8 text-slate-400 mb-2" />
              <p className="text-sm font-bold text-slate-800">
                {ocrFileName
                  ? `Scanned: ${ocrFileName}`
                  : 'Upload photo of paper ledger, invoice, or shelf rack'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Simulated OCR converts messy lines into an editable catalog table
              </p>
            </label>

            {ocrScanning && (
              <div className="rounded-xl bg-slate-900 text-white p-6 text-center space-y-2">
                <div className="h-7 w-7 rounded-full border-2 border-orange-500 border-t-transparent animate-spin mx-auto" />
                <p className="text-xs font-mono text-orange-300">
                  Running simulated OCR line segmentation & SKU extraction...
                </p>
              </div>
            )}

            {!ocrScanning && ocrRows.length > 0 && (
              <div className="space-y-4">
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600 font-mono uppercase">
                      <tr>
                        <th className="px-3 py-2">Conf.</th>
                        <th className="px-3 py-2 min-w-[200px]">Part Name (Editable)</th>
                        <th className="px-3 py-2 min-w-[120px]">Model</th>
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2 w-20">Qty</th>
                        <th className="px-3 py-2 w-24">Price (₹)</th>
                        <th className="px-3 py-2">Zone</th>
                        <th className="px-3 py-2 text-right">Drop</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {ocrRows.map((row) => (
                        <tr key={row.tempId}>
                          <td className="px-3 py-2 font-mono">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                              {row.confidence}%
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              value={row.part_name}
                              onChange={(e) =>
                                updateOcrCell(row.tempId, 'part_name', e.target.value)
                              }
                              className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-semibold"
                            />
                            <p className="text-[10px] font-mono text-slate-400 mt-0.5 truncate max-w-[220px]">
                              Raw: {row.rawLine}
                            </p>
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              value={row.part_number}
                              onChange={(e) =>
                                updateOcrCell(row.tempId, 'part_number', e.target.value)
                              }
                              className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-mono"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <select
                              value={row.category}
                              onChange={(e) =>
                                updateOcrCell(row.tempId, 'category', e.target.value)
                              }
                              className="rounded border border-slate-200 px-1.5 py-1 text-xs bg-white"
                            >
                              {CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={1}
                              value={row.quantity}
                              onChange={(e) =>
                                updateOcrCell(row.tempId, 'quantity', Number(e.target.value))
                              }
                              className="w-16 rounded border border-slate-200 px-2 py-1 text-xs font-mono"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={1}
                              value={row.price_inr}
                              onChange={(e) =>
                                updateOcrCell(row.tempId, 'price_inr', Number(e.target.value))
                              }
                              className="w-20 rounded border border-slate-200 px-2 py-1 text-xs font-mono"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <select
                              value={row.zone}
                              onChange={(e) =>
                                updateOcrCell(row.tempId, 'zone', e.target.value)
                              }
                              className="rounded border border-slate-200 px-1.5 py-1 text-xs bg-white"
                            >
                              {ZONES.map((z) => (
                                <option key={z} value={z}>
                                  {z}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setOcrRows((prev) =>
                                  prev.filter((item) => item.tempId !== row.tempId)
                                )
                              }
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              aria-label="Remove OCR row"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setOcrRows([])}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={handlePublishOcr}
                    disabled={ocrPublishing}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-bold shadow-xs cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {ocrPublishing
                      ? 'Publishing...'
                      : `Approve & Publish ${ocrRows.length} Items`}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Network Stock Manager */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Live Published Catalog ({parts.length} SKUs)
            </h2>
            <p className="text-xs text-slate-500">
              Adjust live stock counts or remove sold-out listings in real time
            </p>
          </div>
          <input
            type="text"
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
            placeholder="Filter catalog by SKU, seller, or zone..."
            className="sm:w-72 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:border-[#0F172A]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-mono border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Part & Model</th>
                <th className="px-4 py-2.5">Seller & Zone</th>
                <th className="px-4 py-2.5">Source</th>
                <th className="px-4 py-2.5">Price</th>
                <th className="px-4 py-2.5">Live Qty</th>
                <th className="px-4 py-2.5 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCatalog.map((part) => (
                <tr key={part.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{part.part_name}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {part.part_number} · {part.category}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{part.seller_name}</p>
                    <p className="text-[11px] text-slate-500">{part.zone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="uppercase font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {part.source_method || 'manual'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">
                    {formatINR(part.price_inr)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="inline-flex items-center gap-1.5 bg-slate-100 rounded-lg p-0.5">
                      <button
                        disabled={updatingId === part.id || part.quantity <= 0}
                        onClick={() => handleAdjustQty(part, -1)}
                        className="p-1 rounded hover:bg-white text-slate-700 disabled:opacity-40 cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono font-bold text-slate-900">
                        {part.quantity}
                      </span>
                      <button
                        disabled={updatingId === part.id}
                        onClick={() => handleAdjustQty(part, 1)}
                        className="p-1 rounded hover:bg-white text-slate-700 disabled:opacity-40 cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      disabled={updatingId === part.id}
                      onClick={() => handleDeletePart(part)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      aria-label="Delete listing"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredCatalog.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No inventory items match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
