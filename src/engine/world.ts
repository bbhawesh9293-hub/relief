import type {
  AllocationRecord,
  AgentMessage,
  EmergencyZone,
  Mission,
  RoadSegment,
  SimulationParams,
  SimulationRun,
  Supplier,
  Vehicle,
  Warehouse,
  AgentId,
  WorldState,
} from './types';
import {
  initialRoads,
  initialSuppliers,
  initialVehicles,
  initialWarehouses,
  initialZones,
} from './sampleData';

export type { WorldState };

export function createWorld(params: SimulationParams): WorldState {
  const vehicles = initialVehicles().slice(0, params.vehicleCount);
  const zones = initialZones().map((z) => ({
    ...z,
    populationAffected: Math.round(z.populationAffected * params.affectedMultiplier),
    severity: boostSeverity(z.severity, params.severityBoost),
  }));
  const warehouses = initialWarehouses().map((w) => ({
    ...w,
    inventory: w.inventory.map((i) => ({
      kind: i.kind,
      units: Math.round(i.units * params.inventoryMultiplier),
    })),
  }));
  const roads = applyRoadClosure(initialRoads(), params.roadsOpenPct);
  return {
    zones,
    warehouses,
    suppliers: initialSuppliers(),
    vehicles,
    roads,
    missions: [],
    allocations: [],
    params,
    activeScenario: null,
    run: null,
    baseline: null,
    paused: false,
    tick: 0,
    eventIdCounter: 0,
  };
}

function boostSeverity(base: EmergencyZone['severity'], boost: number) {
  const order = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'];
  const idx = Math.min(order.length - 1, Math.max(0, order.indexOf(base) + boost));
  return order[idx] as EmergencyZone['severity'];
}

function applyRoadClosure(roads: RoadSegment[], openPct: number): RoadSegment[] {
  const openCount = Math.ceil((openPct / 100) * roads.length);
  return roads.map((r, i) =>
    i < openCount ? r : { ...r, status: 'damaged' as const },
  );
}

/** Applies scenario-specific mutations before agents run. */
export function applyScenarioEvent(
  world: WorldState,
  scenarioId: string,
): AgentMessage[] {
  switch (scenarioId) {
    case 'flood':
      return mutateFlood(world);
    case 'cyclone':
      return mutateCyclone(world);
    case 'supply_failure':
      return mutateSupplyFailure(world);
    case 'breakdown':
      return mutateBreakdown(world);
    default:
      return [];
  }
}

function msg(
  world: WorldState,
  kind: AgentMessage['kind'],
  agentId: AgentId | 'system',
  agentName: string,
  task: string,
  phase: AgentMessage['phase'],
  priority: AgentMessage['priority'],
  confidence: number,
  decision: string,
  reasoning: string,
  scenarioId: string | null,
  payload?: Record<string, unknown>,
): AgentMessage {
  world.eventIdCounter += 1;
  return {
    id: `evt-${world.eventIdCounter}-${Date.now()}`,
    ts: Date.now(),
    kind,
    agentId,
    agentName,
    task,
    phase,
    priority,
    confidence,
    decision,
    reasoning,
    scenarioId,
    payload,
  };
}

function mutateFlood(world: WorldState): AgentMessage[] {
  const out: AgentMessage[] = [];
  for (const z of world.zones) {
    if (z.id === 'z1' || z.id === 'z3' || z.id === 'z5') {
      z.severity = 'CRITICAL';
      z.rainfallMm += 120;
      z.waterLevelM += 1.2;
      z.populationAffected = Math.round(z.populationAffected * 1.3);
      if (!z.needs.includes('water')) z.needs.push('water');
    }
  }
  const r1 = world.roads.find((r) => r.id === 'r1');
  const r3 = world.roads.find((r) => r.id === 'r3');
  if (r1) r1.status = 'blocked';
  if (r3) r3.status = 'blocked';

  const central = world.warehouses.find((w) => w.id === 'w1');
  if (central) {
    const water = central.inventory.find((i) => i.kind === 'water');
    if (water) water.units = Math.round(water.units * 0.35);
  }
  out.push(
    msg(
      world,
      'detection',
      'disaster',
      'Disaster Intelligence Agent',
      'Ingest flood telemetry across all districts',
      'DETECT',
      'CRITICAL',
      0.93,
      'Flood emergency confirmed in Riverside, Northfield and Eastport',
      'Rainfall exceeded 300 mm in 24 h and water levels rose above 2.8 m at three gauges; severity escalated to CRITICAL in line with national flood thresholds.',
      'flood',
      { zones: ['z1', 'z3', 'z5'] },
    ),
  );
  return out;
}

function mutateCyclone(world: WorldState): AgentMessage[] {
  const coastal = world.zones.filter((z) => ['z2', 'z5'].includes(z.id));
  for (const z of coastal) {
    z.severity = 'HIGH';
    z.needs = ['medicine', 'water', 'food'];
    z.populationAffected = Math.round(z.populationAffected * 1.25);
  }
  const z3 = world.zones.find((z) => z.id === 'z3');
  if (z3) {
    z3.needs = Array.from(new Set([...z3.needs, 'medicine'])) as typeof z3.needs;
  }
  for (const v of world.vehicles) {
    if (v.kind === 'truck') v.fuelPct = Math.min(v.fuelPct, 38);
  }
  const r2 = world.roads.find((r) => r.id === 'r2');
  if (r2) r2.status = 'damaged';
  return [
    msg(
      world,
      'detection',
      'disaster',
      'Disaster Intelligence Agent',
      'Track cyclone trajectory and coastal wind field',
      'DETECT',
      'HIGH',
      0.9,
      'Cyclone landfall projected within 14 h; coastal zones escalate',
      'Storm-track model places landfall 40 km south of Coastal Bend with sustained winds of 130 km/h; medical surge expected at shelter clinics.',
      'cyclone',
    ),
  ];
}

function mutateSupplyFailure(world: WorldState): AgentMessage[] {
  const w2 = world.warehouses.find((w) => w.id === 'w2');
  if (w2) w2.operational = false;
  for (const v of world.vehicles) {
    if (v.homeBase === 'Northpoint Distribution Centre') {
      v.status = 'idle';
      v.missionId = null;
    }
  }
  const r3 = world.roads.find((r) => r.id === 'r3');
  if (r3) r3.status = 'damaged';
  return [
    msg(
      world,
      'alert',
      'system',
      'System Monitor',
      'Watch warehouse heartbeat signals',
      'DETECT',
      'HIGH',
      0.99,
      'Northpoint Distribution Centre offline — inventory frozen',
      'Warehouse heartbeat lost for 6 consecutive polls and local operator confirmed a power fault. All stock is quarantined until the fault clears.',
      'supply_failure',
    ),
  ];
}

function mutateBreakdown(world: WorldState): AgentMessage[] {
  const busy = world.vehicles.find((v) => v.status === 'en_route' && v.missionId);
  if (!busy) return [];
  busy.status = 'breakdown';
  const mission = world.missions.find((m) => m.id === busy.missionId);
  if (mission) {
    mission.status = 'failed';
    mission.updatedAt = Date.now();
  }
  return [
    msg(
      world,
      'alert',
      'fleet',
      'Fleet Intelligence Agent',
      'Monitor live vehicle telemetry',
      'DETECT',
      'CRITICAL',
      0.97,
      `Vehicle ${busy.id} breakdown detected on active delivery`,
      'Engine temperature alarm followed by zero GPS movement for 4 minutes on an active mission leg; vehicle marked unavailable and its mission flagged for reassignment.',
      'breakdown',
      { vehicleId: busy.id, missionId: mission?.id ?? null },
    ),
  ];
}
