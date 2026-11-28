export type UserRole = 'admin' | 'auditor' | 'technician';

export interface User {
  id: number;
  username: string;
  role: UserRole;
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  loaded_at: string;
  loaded_by_username: string;
}

export interface WarehouseLocation {
  code: string;
  col: string;
  row: number;
  location_type: 'transfer' | 'storage';
  is_occupied: boolean;
  pallet: Pallet | null;
}

export interface FloorSummary {
  total_storage: number;
  occupied_count: number;
  free_count: number;
  transfer_point: string;
}

export interface FloorResponse {
  locations: WarehouseLocation[];
  summary: FloorSummary;
  server_time: string;
}

export interface ShuttleStatus {
  identifier: string;
  status: string;
  battery_percent: number;
  current_location: string;
  updated_at: string;
}

export interface DailyOccupancyPoint {
  date: string;
  occupied_count: number;
  free_count: number;
  total_capacity: number;
  is_synthetic: boolean;
  is_live_today: boolean;
}

export interface MovementEvent {
  id: number;
  event_type: 'LOAD' | 'UNLOAD';
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  performed_by_username: string;
  created_at: string;
}

export interface AuditDashboardResponse {
  summary: {
    total_storage: number;
    occupied_count: number;
    free_count: number;
    utilization_percent: number;
    total_units: number;
  };
  history: DailyOccupancyPoint[];
  history_definition: string;
  active_pallets: Pallet[];
  recent_movements: MovementEvent[];
}
