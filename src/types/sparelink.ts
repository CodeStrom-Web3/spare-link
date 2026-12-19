export type Category = 'Bearings' | 'Belts' | 'Sensors' | 'Valves' | 'Motors';
export type Zone = 'MIDC Hingna' | 'Butibori' | 'MIHAN';

export interface Supplier {
  id: number;
  name: string;
  seller_type: 'Verified Dealer' | 'Factory Surplus' | 'OEM Distributor';
  zone: Zone;
  address: string;
  phone: string;
  whatsapp: string;
  trust_score: number;
  verified: boolean;
  lat: number;
  lng: number;
  avg_dispatch_mins: number;
  created_at?: string;
}

export interface Part {
  id: number;
  part_name: string;
  part_number: string;
  category: Category;
  brand: string;
  specs: string;
  condition: string;
  quantity: number;
  price_inr: number;
  zone: Zone;
  seller_name: string;
  seller_type: 'Verified Dealer' | 'Factory Surplus' | 'OEM Distributor';
  trust_badge: string;
  seller_phone: string;
  seller_whatsapp: string;
  pickup_address: string;
  distance_km: number;
  eta_mins: number;
  source_method?: 'manual' | 'csv' | 'ocr';
  is_active: boolean;
  created_at?: string;
}

export interface LineDownAlert {
  id: number;
  part_query: string;
  part_number: string;
  category: Category;
  zone: Zone;
  requester_factory: string;
  requester_phone: string;
  urgency: string;
  radius_km: number;
  notes: string;
  notified_count: number;
  responses_count: number;
  status: 'BROADCASTING' | 'MATCHED' | 'FULFILLED';
  matched_supplier: string | null;
  lat: number;
  lng: number;
  created_at: string;
}

export interface DispatchOrder {
  id: number;
  order_code: string;
  part_id: number | null;
  part_name: string;
  part_number: string;
  category: Category;
  quantity: number;
  unit_price_inr: number;
  total_inr: number;
  seller_name: string;
  seller_phone: string;
  pickup_location: string;
  buyer_factory: string;
  buyer_gate: string;
  buyer_zone: Zone;
  status_step: 1 | 2 | 3 | 4;
  courier_name: string;
  courier_phone: string;
  vehicle_number: string;
  eta_mins: number;
  estimated_downtime_saved_hrs: number;
  dispatched_at: string;
  created_at: string;
}

export interface NetworkMetrics {
  activeListings: number;
  totalUnits: number;
  avgMatchTimeMins: number;
  avgEtaMins: number;
  estimatedDowntimeSavedHrs: number;
  liveOrderDowntimeHrs: number;
  emergencyRequestsFulfilled: number;
  liveOrdersCount: number;
  deliveredOrdersCount: number;
  activeBroadcasts: number;
  verifiedSuppliersCount: number;
  fillRatePercent: number;
}

export interface CategoryDemandItem {
  category: Category;
  requests: number;
  liveListings: number;
}

export interface ZoneStatItem {
  zone: Zone;
  stage: string;
  suppliers: number;
  listings: number;
  activeAlerts: number;
  avgEtaMins: number;
}

export interface NetworkPayload {
  suppliers: Supplier[];
  metrics: NetworkMetrics;
  categoryDemand: CategoryDemandItem[];
  zoneStats: ZoneStatItem[];
}

export interface NewPartInput {
  part_name: string;
  part_number: string;
  category: Category;
  brand: string;
  specs: string;
  condition: string;
  quantity: number;
  price_inr: number;
  zone: Zone;
  seller_name: string;
  seller_type?: 'Verified Dealer' | 'Factory Surplus' | 'OEM Distributor';
  seller_phone?: string;
  seller_whatsapp?: string;
  pickup_address?: string;
  source_method?: 'manual' | 'csv' | 'ocr';
}
