import { Category, NewPartInput, Zone } from '../types/sparelink';

export interface SnapRecognitionResult {
  probableName: string;
  partNumber: string;
  category: Category;
  brand: string;
  specs: string;
  confidence: number;
  searchQuery: string;
  reasoning: string;
}

export interface OcrExtractedRow extends NewPartInput {
  tempId: string;
  confidence: number;
  rawLine: string;
}

/**
 * SIMULATED AI RECOGNITION (Prototype Demo — Not a live computer vision model)
 * Infers probable industrial part specifications from rough shop-floor descriptions or image filenames.
 */
export function simulateSnapAndMatch(inputText: string, fileName?: string): SnapRecognitionResult {
  const combined = `${inputText || ''} ${fileName || ''}`.toLowerCase();

  if (
    combined.includes('belt') ||
    combined.includes('v-belt') ||
    combined.includes('fenner') ||
    combined.includes('pulley') ||
    combined.includes('b52') ||
    combined.includes('b-52') ||
    combined.includes('conveyor')
  ) {
    return {
      probableName: 'Fenner Classical V-Belt B-52',
      partNumber: 'B-52 / 1320Li',
      category: 'Belts',
      brand: 'Fenner',
      specs: 'B-Section 17mm top width x 11mm height, 1320mm inside length, oil & heat resistant',
      confidence: 92,
      searchQuery: 'B-52',
      reasoning: 'Detected trapezoidal rubber drive profile & B-section pulley geometry cues.',
    };
  }

  if (
    combined.includes('sensor') ||
    combined.includes('prox') ||
    combined.includes('omron') ||
    combined.includes('inductive') ||
    combined.includes('m12') ||
    combined.includes('m18') ||
    combined.includes('pnp') ||
    combined.includes('photo')
  ) {
    return {
      probableName: 'Omron Inductive Proximity Sensor M18',
      partNumber: 'E2E-X5ME1',
      category: 'Sensors',
      brand: 'Omron',
      specs: 'M18 threaded brass barrel, 5mm sensing distance, 12-24V DC NPN NO, 2m cable',
      confidence: 89,
      searchQuery: 'Sensor',
      reasoning: 'Matched cylindrical threaded housing, LED tail cap & 3-wire industrial sensor signature.',
    };
  }

  if (
    combined.includes('valve') ||
    combined.includes('solenoid') ||
    combined.includes('pneumatic') ||
    combined.includes('festo') ||
    combined.includes('hydraulic') ||
    combined.includes('5/2') ||
    combined.includes('coil') ||
    combined.includes('leak')
  ) {
    return {
      probableName: 'Festo 5/2 Way Pneumatic Solenoid Valve',
      partNumber: 'VUVG-L14-M52-AT-G18',
      category: 'Valves',
      brand: 'Festo',
      specs: 'G1/8 port, 24V DC coil, 780 l/min flow rate, manifold/in-line mountable',
      confidence: 91,
      searchQuery: 'Valve',
      reasoning: 'Identified 5-port pneumatic block manifold & 24V DIN solenoid coil profile.',
    };
  }

  if (
    combined.includes('motor') ||
    combined.includes('hp') ||
    combined.includes('kw') ||
    combined.includes('siemens') ||
    combined.includes('abb') ||
    combined.includes('crompton') ||
    combined.includes('winding') ||
    combined.includes('3 phase') ||
    combined.includes('burnt')
  ) {
    return {
      probableName: 'Siemens 3-Phase Induction Motor 5 HP',
      partNumber: '1LE7501-1BB22',
      category: 'Motors',
      brand: 'Siemens',
      specs: '3.7 kW / 5 HP, 1440 RPM, 4-Pole, IE2 Cast Iron Frame 112M, B3 Foot Mounted',
      confidence: 87,
      searchQuery: 'Motor',
      reasoning: 'Matched finned cast-iron stator frame, terminal box & B3 foot mounting bolt pattern.',
    };
  }

  // Default: most common Nagpur line-down emergency — SKF 6205 deep groove bearing
  return {
    probableName: 'SKF Deep Groove Ball Bearing 6205-2Z',
    partNumber: '6205-2Z',
    category: 'Bearings',
    brand: 'SKF',
    specs: 'ID 25mm x OD 52mm x Width 15mm, Double Metal Shielded, C3 clearance',
    confidence: 94,
    searchQuery: '6205',
    reasoning: 'Matched 25mm inner race & dual stamped steel shields common on Hingna conveyors/pumps.',
  };
}

export const SNAP_PRESETS = [
  {
    label: 'Broken 25mm Shaft Bearing',
    description: 'Seized ball bearing on packing conveyor shaft, ~25mm bore, metal shield',
    fileName: 'shopfloor_bearing_6205.jpg',
  },
  {
    label: 'Snapped Drive V-Belt',
    description: 'Snapped rubber V-belt on blower pulley, looks like B-52 Fenner belt',
    fileName: 'blower_vbelt_snapped.jpg',
  },
  {
    label: 'Faulty M18 Proximity Sensor',
    description: 'M18 threaded inductive proximity sensor not triggering PLC input 24V',
    fileName: 'plc_prox_sensor_m18.jpg',
  },
  {
    label: 'Leaking 5/2 Solenoid Valve',
    description: 'Pneumatic 5/2 solenoid valve leaking air on press cylinder 24V coil',
    fileName: 'press_solenoid_valve.jpg',
  },
];

/**
 * Generates downloadable sample CSV content for bulk stock upload testing.
 */
export function generateSampleStockCsv(): string {
  const rows = [
    [
      'Part Name',
      'Part Number',
      'Category',
      'Brand',
      'Quantity',
      'Price INR',
      'Zone',
      'Condition',
      'Seller Name',
      'Specs',
    ],
    [
      'SKF Tapered Roller Bearing 30206',
      '30206-J2/Q',
      'Bearings',
      'SKF',
      '14',
      '840',
      'MIDC Hingna',
      'New OEM',
      'Patel Engineering Tools',
      '30x62x17.25mm single row tapered roller',
    ],
    [
      'Fenner Cogged V-Belt SPA-1400',
      'SPA-1400',
      'Belts',
      'Fenner',
      '18',
      '520',
      'Butibori',
      'New Sealed',
      'Vidarbha Bearings',
      'Wedge raw-edge cogged belt 1400mm pitch length',
    ],
    [
      'Sick Photoelectric Retro-Reflective Sensor',
      'WL12-3P2431',
      'Sensors',
      'SICK',
      '4',
      '4850',
      'MIHAN',
      'Factory Surplus (Unused)',
      'MIHAN Agro Tech',
      'PNP output 10-30V DC M12 4-pin connector',
    ],
    [
      'Janatics 3/2 Pneumatic Pilot Valve',
      'DS245SR61',
      'Valves',
      'Janatics',
      '9',
      '1650',
      'MIDC Hingna',
      'New OEM',
      'Hingna Precision Works',
      '1/4 inch BSP port 24V DC spring return',
    ],
  ];

  return rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
}

/**
 * Simple RFC-4180 compliant CSV parser for browser file uploads.
 */
export function parseCsvText(csvText: string): { headers: string[]; rows: string[][] } {
  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c.length > 0)) {
          lines.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((c) => c.length > 0)) {
      lines.push(currentRow);
    }
  }

  if (lines.length === 0) return { headers: [], rows: [] };
  return { headers: lines[0], rows: lines.slice(1) };
}

/**
 * SIMULATED OCR EXTRACTION (Prototype Demo — Not a live OCR engine)
 * Simulates digitizing a handwritten Nagpur stock ledger or parts shelf photo into editable rows.
 */
export function simulateLedgerOcr(
  sampleType: 'ledger' | 'shelf' | 'upload',
  fileName?: string
): OcrExtractedRow[] {
  const lower = (fileName || '').toLowerCase();
  const isShelf = sampleType === 'shelf' || lower.includes('shelf') || lower.includes('rack');

  if (isShelf) {
    return [
      {
        tempId: `ocr-${Date.now()}-1`,
        part_name: 'FAG Spherical Roller Bearing 22210-E1',
        part_number: '22210-E1-XL',
        category: 'Bearings',
        brand: 'FAG',
        specs: '50x90x23mm cylindrical bore, brass cage (Shelf Bin B-04)',
        condition: 'Factory Surplus (Unused)',
        quantity: 6,
        price_inr: 3450,
        zone: 'MIDC Hingna',
        seller_name: 'Hingna Precision Works',
        seller_type: 'Factory Surplus',
        source_method: 'ocr',
        confidence: 95,
        rawLine: 'BIN B-04 | FAG 22210-E1-XL | QTY 6 NOS | RS 3450',
      },
      {
        tempId: `ocr-${Date.now()}-2`,
        part_name: 'Gates PowerGrip Timing Belt HTD 8M-1120',
        part_number: '1120-8M-30',
        category: 'Belts',
        brand: 'Gates',
        specs: '8mm pitch, 140 teeth, 30mm width, fiberglass cord',
        condition: 'New Sealed',
        quantity: 11,
        price_inr: 1280,
        zone: 'MIDC Hingna',
        seller_name: 'Hingna Precision Works',
        seller_type: 'Factory Surplus',
        source_method: 'ocr',
        confidence: 88,
        rawLine: 'RACK 2 | GATES 1120-8M-30 TIMING BELT | 11 PCS | 1280/-',
      },
      {
        tempId: `ocr-${Date.now()}-3`,
        part_name: 'Autonics Capacitive Proximity Sensor M30',
        part_number: 'CR30-15DN',
        category: 'Sensors',
        brand: 'Autonics',
        specs: 'M30 non-flush, 15mm sensing, 12-24V DC NPN NO',
        condition: 'Factory Surplus (Unused)',
        quantity: 3,
        price_inr: 2150,
        zone: 'MIDC Hingna',
        seller_name: 'Hingna Precision Works',
        seller_type: 'Factory Surplus',
        source_method: 'ocr',
        confidence: 84,
        rawLine: 'BOX 12 | AUTONICS CR30-15DN M30 SENSOR | 3 NOS | 2150',
      },
    ];
  }

  return [
    {
      tempId: `ocr-${Date.now()}-1`,
      part_name: 'SKF Pillow Block Bearing Unit UCP 207',
      part_number: 'UCP-207',
      category: 'Bearings',
      brand: 'SKF',
      specs: '35mm shaft dia, cast iron plummer block housing with grease nipple',
      condition: 'New OEM',
      quantity: 8,
      price_inr: 1390,
      zone: 'MIDC Hingna',
      seller_name: 'Patel Engineering Tools',
      seller_type: 'Verified Dealer',
      source_method: 'ocr',
      confidence: 93,
      rawLine: '1) SKF UCP 207 Pillow Block - 8 pcs - Rs 1390/ea',
    },
    {
      tempId: `ocr-${Date.now()}-2`,
      part_name: 'Rexroth 4/3 Hydraulic Directional Valve',
      part_number: '4WE6J6X/EG24N9K4',
      category: 'Valves',
      brand: 'Bosch Rexroth',
      specs: 'NG6 CETOP 3 subplate mount, 24V DC wet-pin solenoid, max 350 bar',
      condition: 'Factory Surplus (Unused)',
      quantity: 2,
      price_inr: 8900,
      zone: 'Butibori',
      seller_name: 'Patel Engineering Tools',
      seller_type: 'Verified Dealer',
      source_method: 'ocr',
      confidence: 86,
      rawLine: '2) Rexroth 4WE6J 24V Hyd Valve - 2 nos - 8900',
    },
    {
      tempId: `ocr-${Date.now()}-3`,
      part_name: 'Crompton Greaves 2 HP Foot Mounted Motor',
      part_number: 'ND90L-4P-2HP',
      category: 'Motors',
      brand: 'CG Power',
      specs: '1.5 kW / 2 HP, 415V 3-phase, 1440 RPM, IP55 TEFC',
      condition: 'New OEM',
      quantity: 2,
      price_inr: 9400,
      zone: 'MIHAN',
      seller_name: 'MIHAN Agro Tech',
      seller_type: 'Factory Surplus',
      source_method: 'ocr',
      confidence: 91,
      rawLine: '3) CG 2HP 4P Foot Motor ND90L - Qty 2 - Rs 9400',
    },
  ];
}

export function normalizeCategory(raw: string): Category {
  const s = (raw || '').toLowerCase();
  if (s.includes('belt')) return 'Belts';
  if (s.includes('sensor') || s.includes('prox') || s.includes('switch')) return 'Sensors';
  if (s.includes('valve') || s.includes('solenoid') || s.includes('pneum')) return 'Valves';
  if (s.includes('motor') || s.includes('drive') || s.includes('pump')) return 'Motors';
  return 'Bearings';
}

export function normalizeZone(raw: string): Zone {
  const s = (raw || '').toLowerCase();
  if (s.includes('butibori')) return 'Butibori';
  if (s.includes('mihan')) return 'MIHAN';
  return 'MIDC Hingna';
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function timeAgo(iso?: string): string {
  if (!iso) return 'just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}
