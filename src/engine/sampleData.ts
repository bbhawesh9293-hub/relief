import type {
  EmergencyZone,
  RoadSegment,
  Supplier,
  Vehicle,
  Warehouse,
  ScenarioDef,
  SimulationParams,
  SupplyItem,
} from './types';

export const DEFAULT_PARAMS: SimulationParams = {
  severityBoost: 0,
  affectedMultiplier: 1,
  vehicleCount: 10,
  inventoryMultiplier: 1,
  roadsOpenPct: 100,
};

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'flood',
    name: 'Scenario A — Major Flood',
    tagline: 'Multi-region flooding, blocked roads, warehouse shortage',
    description:
      'Heavy rainfall floods three districts. Two major roads become impassable, drinking water demand surges and the Central Depot runs short of water. Agents must find alternative suppliers and safe routes.',
    kind: 'flood',
  },
  {
    id: 'cyclone',
    name: 'Scenario B — Cyclone Emergency',
    tagline: 'Coastal cyclone, medical priority, fuel-constrained fleet',
    description:
      'A cyclone warning hits the coast. Field hospitals request urgent medical supplies while most vehicles are refuelling. The swarm must prioritise critical medical missions under a tight fuel budget.',
    kind: 'cyclone',
  },
  {
    id: 'supply_failure',
    name: 'Scenario C — Supply Chain Failure',
    tagline: 'Regional warehouse goes offline mid-operation',
    description:
      'The Northpoint Distribution Centre loses power and drops out of the network. Missions relying on it must be re-sourced from alternate warehouses and suppliers without duplicating orders.',
    kind: 'supply_failure',
  },
  {
    id: 'breakdown',
    name: 'Scenario D — Live Mission Failure',
    tagline: 'Vehicle breakdown triggers automatic reassignment',
    description:
      'An active delivery vehicle breaks down en route. The Fleet Agent flags the failure, the Commander frees the vehicle, the Route Agent recalculates from the replacement position and a replacement mission is dispatched.',
    kind: 'breakdown',
  },
];

export function scenarioById(id: string): ScenarioDef {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

export function initialZones(): EmergencyZone[] {
  return [
    {
      id: 'z1',
      name: 'Riverside District',
      position: { lat: 6.9271, lng: 79.8612 },
      populationAffected: 2400,
      severity: 'HIGH',
      rainfallMm: 180,
      waterLevelM: 2.4,
      needs: ['water', 'food'],
      received: [],
      campName: 'Riverside Relief Camp',
      riskScore: 72,
    },
    {
      id: 'z2',
      name: 'Coastal Bend',
      position: { lat: 6.05, lng: 80.22 },
      populationAffected: 1800,
      severity: 'MODERATE',
      rainfallMm: 95,
      waterLevelM: 1.1,
      needs: ['food', 'kits'],
      received: [],
      campName: 'Coastal Bend Shelter',
      riskScore: 48,
    },
    {
      id: 'z3',
      name: 'Northfield Valley',
      position: { lat: 7.29, lng: 80.63 },
      populationAffected: 3100,
      severity: 'CRITICAL',
      rainfallMm: 240,
      waterLevelM: 3.2,
      needs: ['water', 'medicine', 'blankets'],
      received: [],
      campName: 'Northfield Camp Alpha',
      riskScore: 91,
    },
    {
      id: 'z4',
      name: 'Hillcrest Slopes',
      position: { lat: 7.05, lng: 81.05 },
      populationAffected: 900,
      severity: 'LOW',
      rainfallMm: 40,
      waterLevelM: 0.3,
      needs: ['kits'],
      received: [],
      campName: 'Hillcrest Assembly Point',
      riskScore: 22,
    },
    {
      id: 'z5',
      name: 'Eastport Flats',
      position: { lat: 6.65, lng: 80.7 },
      populationAffected: 1500,
      severity: 'MODERATE',
      rainfallMm: 110,
      waterLevelM: 1.4,
      needs: ['water', 'food'],
      received: [],
      campName: 'Eastport Community Hall',
      riskScore: 55,
    },
  ];
}

export function initialWarehouses(): Warehouse[] {
  return [
    {
      id: 'w1',
      name: 'Central Relief Depot',
      position: { lat: 6.95, lng: 79.9 },
      operational: true,
      region: 'Western',
      inventory: [
        { kind: 'water', units: 900 },
        { kind: 'food', units: 750 },
        { kind: 'medicine', units: 220 },
        { kind: 'blankets', units: 400 },
        { kind: 'kits', units: 260 },
      ],
    },
    {
      id: 'w2',
      name: 'Northpoint Distribution Centre',
      position: { lat: 7.25, lng: 80.55 },
      operational: true,
      region: 'Central',
      inventory: [
        { kind: 'water', units: 600 },
        { kind: 'food', units: 520 },
        { kind: 'medicine', units: 180 },
        { kind: 'blankets', units: 310 },
        { kind: 'kits', units: 150 },
      ],
    },
    {
      id: 'w3',
      name: 'Harbour Logistics Hub',
      position: { lat: 6.03, lng: 80.28 },
      operational: true,
      region: 'Southern',
      inventory: [
        { kind: 'water', units: 700 },
        { kind: 'food', units: 640 },
        { kind: 'medicine', units: 150 },
        { kind: 'blankets', units: 260 },
        { kind: 'kits', units: 200 },
      ],
    },
    {
      id: 'w4',
      name: 'Inland Reserve Warehouse',
      position: { lat: 7.08, lng: 80.9 },
      operational: true,
      region: 'Eastern',
      inventory: [
        { kind: 'water', units: 480 },
        { kind: 'food', units: 430 },
        { kind: 'medicine', units: 120 },
        { kind: 'blankets', units: 350 },
        { kind: 'kits', units: 180 },
      ],
    },
  ];
}

export function initialSuppliers(): Supplier[] {
  return [
    {
      id: 's1',
      name: 'AquaPure Bottling',
      position: { lat: 6.85, lng: 79.95 },
      region: 'Western',
      leadTimeHours: 6,
      catalogue: ['water'],
      reliability: 0.94,
    },
    {
      id: 's2',
      name: 'Harvest Foods Ltd',
      position: { lat: 7.12, lng: 79.98 },
      region: 'Western',
      leadTimeHours: 8,
      catalogue: ['food', 'kits'],
      reliability: 0.9,
    },
    {
      id: 's3',
      name: 'MediCore Pharmaceuticals',
      position: { lat: 6.98, lng: 80.2 },
      region: 'Central',
      leadTimeHours: 10,
      catalogue: ['medicine'],
      reliability: 0.97,
    },
    {
      id: 's4',
      name: 'Highland Textiles',
      position: { lat: 7.2, lng: 80.75 },
      region: 'Central',
      leadTimeHours: 12,
      catalogue: ['blankets', 'kits'],
      reliability: 0.86,
    },
    {
      id: 's5',
      name: 'Coastal Provisions',
      position: { lat: 6.1, lng: 80.35 },
      region: 'Southern',
      leadTimeHours: 7,
      catalogue: ['food', 'water'],
      reliability: 0.88,
    },
    {
      id: 's6',
      name: 'Eastern Relief Supply',
      position: { lat: 7.15, lng: 81.0 },
      region: 'Eastern',
      leadTimeHours: 9,
      catalogue: ['food', 'water', 'medicine'],
      reliability: 0.91,
    },
  ];
}

export function initialVehicles(): Vehicle[] {
  const base = { lat: 6.95, lng: 79.9 };
  const defs: Array<[string, Vehicle['kind'], GeoPointInput, number, number]> = [
    ['TRK-01', 'truck', { lat: 6.95, lng: 79.9 }, 320, 92],
    ['TRK-02', 'truck', { lat: 7.25, lng: 80.55 }, 300, 88],
    ['TRK-03', 'truck', { lat: 6.03, lng: 80.28 }, 280, 95],
    ['TRK-04', 'truck', { lat: 7.08, lng: 80.9 }, 260, 74],
    ['VAN-05', 'van', { lat: 6.98, lng: 80.1 }, 140, 81],
    ['VAN-06', 'van', { lat: 7.18, lng: 80.6 }, 140, 66],
    ['VAN-07', 'van', { lat: 6.07, lng: 80.3 }, 120, 90],
    ['BT-08', 'boat', { lat: 6.93, lng: 79.87 }, 90, 100],
    ['BT-09', 'boat', { lat: 6.06, lng: 80.24 }, 80, 95],
    ['HELI-10', 'helicopter', { lat: 7.0, lng: 79.95 }, 110, 78],
  ];
  return defs.map(([id, kind, pos, cap, fuel], i) => ({
    id,
    name: id,
    kind,
    position: pos,
    homeBase: i % 2 === 0 ? 'Central Relief Depot' : 'Northpoint Distribution Centre',
    capacityUnits: cap,
    fuelPct: fuel,
    status: 'idle' as const,
    missionId: null,
    progress: 0,
  }));
}

type GeoPointInput = { lat: number; lng: number };

export function initialRoads(): RoadSegment[] {
  return [
    {
      id: 'r1',
      name: 'Riverside Expressway',
      from: { lat: 6.93, lng: 79.86 },
      to: { lat: 7.0, lng: 80.05 },
      status: 'open',
      baselineMinutes: 32,
      baselineKm: 26,
    },
    {
      id: 'r2',
      name: 'Coastal Highway 2',
      from: { lat: 6.05, lng: 80.22 },
      to: { lat: 6.4, lng: 80.45 },
      status: 'open',
      baselineMinutes: 58,
      baselineKm: 51,
    },
    {
      id: 'r3',
      name: 'Northfield Link Road',
      from: { lat: 7.1, lng: 80.4 },
      to: { lat: 7.29, lng: 80.63 },
      status: 'open',
      baselineMinutes: 44,
      baselineKm: 39,
    },
    {
      id: 'r4',
      name: 'Hillcrest Pass',
      from: { lat: 7.05, lng: 80.85 },
      to: { lat: 7.05, lng: 81.05 },
      status: 'open',
      baselineMinutes: 51,
      baselineKm: 44,
    },
    {
      id: 'r5',
      name: 'Eastport Corridor',
      from: { lat: 6.65, lng: 80.55 },
      to: { lat: 6.65, lng: 80.7 },
      status: 'open',
      baselineMinutes: 37,
      baselineKm: 30,
    },
    {
      id: 'r6',
      name: 'Central Bypass',
      from: { lat: 6.95, lng: 79.9 },
      to: { lat: 7.1, lng: 80.3 },
      status: 'open',
      baselineMinutes: 40,
      baselineKm: 35,
    },
  ];
}

export function emptySupplies(): SupplyItem[] {
  return [];
}
