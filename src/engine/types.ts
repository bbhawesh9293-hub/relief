/* Shared domain types for the RELIEF-X agent engine. */

export type Severity = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type AgentId =
  | 'disaster'
  | 'supply'
  | 'fleet'
  | 'route'
  | 'negotiation'
  | 'commander'
  | 'verification';

export type Phase =
  | 'DETECT'
  | 'ANALYSE'
  | 'COORDINATE'
  | 'OPTIMISE'
  | 'DISPATCH'
  | 'VERIFY';

export type EventKind =
  | 'status'
  | 'detection'
  | 'decision'
  | 'handoff'
  | 'alert'
  | 'mission'
  | 'mission_update'
  | 'verification'
  | 'log';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface SupplyItem {
  kind: 'food' | 'water' | 'medicine' | 'blankets' | 'kits';
  units: number;
}

export type SupplyKind = SupplyItem['kind'];

export interface EmergencyZone {
  id: string;
  name: string;
  position: GeoPoint;
  populationAffected: number;
  severity: Severity;
  rainfallMm: number;
  waterLevelM: number;
  needs: SupplyKind[];
  received: SupplyItem[];
  campName: string;
  riskScore: number;
}

export interface Warehouse {
  id: string;
  name: string;
  position: GeoPoint;
  operational: boolean;
  inventory: SupplyItem[];
  region: string;
}

export interface Supplier {
  id: string;
  name: string;
  position: GeoPoint;
  region: string;
  leadTimeHours: number;
  catalogue: SupplyKind[];
  reliability: number;
}

export interface Vehicle {
  id: string;
  name: string;
  kind: 'truck' | 'van' | 'boat' | 'helicopter';
  position: GeoPoint;
  homeBase: string;
  capacityUnits: number;
  fuelPct: number;
  status: 'idle' | 'en_route' | 'loading' | 'returning' | 'breakdown';
  missionId: string | null;
  progress: number;
}

export interface RoadSegment {
  id: string;
  name: string;
  from: GeoPoint;
  to: GeoPoint;
  status: 'open' | 'damaged' | 'blocked';
  baselineMinutes: number;
  baselineKm: number;
}

export interface MissionRoutePoint {
  lat: number;
  lng: number;
  label: string;
}

export interface Mission {
  id: string;
  scenarioId: string | null;
  zoneId: string;
  zoneName: string;
  priority: Priority;
  status: 'pending_approval' | 'approved' | 'rejected' | 'dispatched' | 'en_route' | 'completed' | 'failed' | 'reassigned';
  supplies: SupplyItem[];
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  warehouseName: string;
  vehicleId: string;
  vehicleName: string;
  route: MissionRoutePoint[];
  distanceKm: number;
  etaMinutes: number;
  riskScore: number;
  reasoning: string;
  createdAt: number;
  updatedAt: number;
  approval?: 'approved' | 'rejected' | null;
}

export interface AgentMessage {
  id: string;
  ts: number;
  kind: EventKind;
  agentId: AgentId | 'system';
  agentName: string;
  task: string;
  phase: Phase;
  priority: Priority;
  confidence: number;
  decision: string;
  reasoning: string;
  payload?: Record<string, unknown>;
  scenarioId: string | null;
}

export interface AgentState {
  id: AgentId;
  name: string;
  role: string;
  online: boolean;
  currentTask: string;
  lastDecision: string;
  status: 'idle' | 'working' | 'alert';
  messages: AgentMessage[];
  lastActiveTs: number;
}

export interface SimulationParams {
  severityBoost: number;
  affectedMultiplier: number;
  vehicleCount: number;
  inventoryMultiplier: number;
  roadsOpenPct: number;
}

export interface ScenarioDef {
  id: string;
  name: string;
  tagline: string;
  description: string;
  kind: 'flood' | 'cyclone' | 'supply_failure' | 'breakdown';
}

export interface RunMetrics {
  missionsCreated: number;
  missionsCompleted: number;
  missionsFailed: number;
  avgEtaMinutes: number;
  unitsDelivered: number;
  populationReached: number;
  routeRiskReductionPct: number;
  baselineAvgEta: number;
  responseSeconds: number;
}

export interface SimulationRun {
  id: string;
  scenarioId: string;
  scenarioName: string;
  params: SimulationParams;
  startedAt: number;
  status: 'running' | 'completed' | 'reassessing';
  metrics: RunMetrics;
}

export interface AllocationRecord {
  id: string;
  zoneId: string;
  zoneName: string;
  supplyKind: SupplyKind;
  unitsAllocated: number;
  unitsRequested: number;
  priorityScore: number;
  rationale: string;
  ts: number;
}

export interface WorldState {
  zones: EmergencyZone[];
  warehouses: Warehouse[];
  suppliers: Supplier[];
  vehicles: Vehicle[];
  roads: RoadSegment[];
  missions: Mission[];
  allocations: AllocationRecord[];
  params: SimulationParams;
  activeScenario: string | null;
  run: SimulationRun | null;
  baseline: { avgEtaMinutes: number; avgRisk: number } | null;
  paused: boolean;
  tick: number;
  eventIdCounter: number;
}
