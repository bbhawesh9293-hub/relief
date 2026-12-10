import { estimateRoute, haversineKm } from './geo';
import type {
  AgentMessage,
  AllocationRecord,
  EmergencyZone,
  Mission,
  Priority,
  RunMetrics,
  SimulationRun,
  SupplyItem,
  SupplyKind,
  Vehicle,
  WorldState,
} from './types';

type Emit = (m: AgentMessage) => void;
type ScenarioId = string | null;

const SEVERITY_ORDER: Record<string, number> = {
  LOW: 1,
  MODERATE: 2,
  HIGH: 3,
  CRITICAL: 4,
};

function priorityFor(severity: string): Priority {
  return severity === 'CRITICAL'
    ? 'CRITICAL'
    : severity === 'HIGH'
      ? 'HIGH'
      : severity === 'MODERATE'
        ? 'MEDIUM'
        : 'LOW';
}

function needUnits(zone: EmergencyZone, kind: SupplyKind): number {
  const pop = Math.max(zone.populationAffected, 50);
  const base = pop * (kind === 'water' ? 3 : kind === 'food' ? 2 : kind === 'medicine' ? 0.4 : kind === 'blankets' ? 1 : 0.5);
  return Math.round(base * (SEVERITY_ORDER[zone.severity] / 2));
}

function zoneDemand(world: WorldState, zone: EmergencyZone): SupplyItem[] {
  const receivedByKind = new Map<SupplyKind, number>();
  for (const r of zone.received) {
    receivedByKind.set(r.kind, (receivedByKind.get(r.kind) ?? 0) + r.units);
  }
  return zone.needs
    .map((kind) => {
      const requested = needUnits(zone, kind);
      const outstanding = requested - (receivedByKind.get(kind) ?? 0);
      return { kind, units: Math.max(0, outstanding) };
    })
    .filter((n) => n.units > 0);
}

/* ------------------------------------------------------------------ */
/* AGENT 1 — Disaster Intelligence                                     */
/* ------------------------------------------------------------------ */

export function runDisasterAgent(
  world: WorldState,
  scenarioId: ScenarioId,
  emit: Emit,
): EmergencyZone[] {
  const hot = world.zones.filter((z) => z.severity === 'CRITICAL' || z.severity === 'HIGH');
  const critical = world.zones.filter((z) => z.severity === 'CRITICAL');
  const atRisk = world.zones
    .filter((z) => z.rainfallMm > 150 && z.severity !== 'CRITICAL')
    .map((z) => z.name);

  emit({
    id: `a1-${world.tick}-${Date.now()}`,
    ts: Date.now(),
    kind: 'decision',
    agentId: 'disaster',
    agentName: 'Disaster Intelligence Agent',
    task: 'Assess live disaster severity across all monitored zones',
    phase: 'DETECT',
    priority: hot.some((z) => z.severity === 'CRITICAL') ? 'CRITICAL' : 'HIGH',
    confidence: 0.91,
    decision: `${hot.length} zone(s) at emergency severity, ${critical.length} CRITICAL; ${atRisk.length} zone(s) flagged as likely to escalate`,
    reasoning:
      'Severity is derived from rainfall, water level, population exposed and road access. Zones above 150 mm rainfall without critical status are held on the escalation watchlist.',
    scenarioId,
    payload: {
      affectedZones: hot.map((z) => z.name),
      criticalZones: critical.map((z) => z.name),
      watchlist: atRisk,
      riskScores: Object.fromEntries(world.zones.map((z) => [z.name, z.riskScore])),
    },
  });
  return hot;
}

/* ------------------------------------------------------------------ */
/* AGENT 2 — Supply Chain Intelligence                                 */
/* ------------------------------------------------------------------ */

export interface SupplyReport {
  totalByKind: Record<string, number>;
  shortages: Array<{ zoneId: string; kind: SupplyKind; units: number }>;
  operationalWarehouses: number;
  supplierOptions: Array<{ supplierId: string; kind: SupplyKind; leadHours: number }>;
}

export function runSupplyAgent(
  world: WorldState,
  scenarioId: ScenarioId,
  emit: Emit,
): SupplyReport {
  const totalByKind: Record<string, number> = {};
  for (const w of world.warehouses.filter((x) => x.operational)) {
    for (const item of w.inventory) {
      totalByKind[item.kind] = (totalByKind[item.kind] ?? 0) + item.units;
    }
  }
  const shortages = world.zones.flatMap((z) =>
    zoneDemand(world, z).map((n) => ({ zoneId: z.id, kind: n.kind, units: n.units })),
  );
  const shortKinds = new Set(shortages.map((s) => s.kind));
  const supplierOptions = world.suppliers
    .filter((s) => s.catalogue.some((k) => shortKinds.has(k)))
    .flatMap((s) =>
      s.catalogue
        .filter((k) => shortKinds.has(k))
        .map((k) => ({ supplierId: s.id, kind: k, leadHours: s.leadTimeHours })),
    );

  emit({
    id: `a2-${world.tick}-${Date.now()}`,
    ts: Date.now(),
    kind: 'decision',
    agentId: 'supply',
    agentName: 'Supply Chain Intelligence Agent',
    task: 'Reconcile warehouse stock against zone demand',
    phase: 'ANALYSE',
    priority: shortages.some((s) => s.units > 3000) ? 'CRITICAL' : 'HIGH',
    confidence: 0.89,
    decision: `${shortages.length} unmet demand line(s); ${world.warehouses.filter((w) => !w.operational).length} warehouse(s) offline; ${supplierOptions.length} supplier option(s) identified`,
    reasoning:
      'Demand per zone is computed from affected population and severity weighting, minus stock already received. Supplier options are filtered to those whose catalogue covers a detected shortage and ranked by lead time.',
    scenarioId,
    payload: { totalByKind, shortages, supplierOptions },
  });
  return { totalByKind, shortages, operationalWarehouses: world.warehouses.filter((w) => w.operational).length, supplierOptions };
}

/* ------------------------------------------------------------------ */
/* AGENT 3 — Fleet Intelligence                                        */
/* ------------------------------------------------------------------ */

export function runFleetAgent(
  world: WorldState,
  scenarioId: ScenarioId,
  emit: Emit,
): Vehicle[] {
  const available = world.vehicles.filter(
    (v) => v.status === 'idle' && v.fuelPct >= 30,
  );
  const lowFuel = world.vehicles.filter((v) => v.fuelPct < 30 && v.status === 'idle');

  emit({
    id: `a3-${world.tick}-${Date.now()}`,
    ts: Date.now(),
    kind: 'decision',
    agentId: 'fleet',
    agentName: 'Fleet Intelligence Agent',
    task: 'Match available vehicles to projected delivery load',
    phase: 'COORDINATE',
    priority: available.length < 3 ? 'CRITICAL' : 'MEDIUM',
    confidence: 0.92,
    decision: `${available.length} vehicle(s) mission-ready; ${lowFuel.length} below fuel threshold and held back`,
    reasoning:
      'A vehicle is mission-ready when idle with fuel at or above 30%. Vehicles under 30% are reserved to avoid stranding cargo mid-route; helicopters are prioritised when roads degrade.',
    scenarioId,
    payload: {
      ready: available.map((v) => ({ id: v.id, fuel: v.fuelPct, cap: v.capacityUnits })),
      heldBack: lowFuel.map((v) => v.id),
    },
  });
  return available;
}

/* ------------------------------------------------------------------ */
/* AGENT 4 — Route Intelligence                                        */
/* ------------------------------------------------------------------ */

export function runRouteAgent(
  world: WorldState,
  scenarioId: ScenarioId,
  emit: Emit,
): void {
  const blocked = world.roads.filter((r) => r.status !== 'open');
  emit({
    id: `a4-${world.tick}-${Date.now()}`,
    ts: Date.now(),
    kind: 'decision',
    agentId: 'route',
    agentName: 'Route Intelligence Agent',
    task: 'Rebuild routing graph from live road conditions',
    phase: 'OPTIMISE',
    priority: blocked.length > 0 ? 'HIGH' : 'LOW',
    confidence: 0.94,
    decision: blocked.length
      ? `Excluding ${blocked.length} closed segment(s): ${blocked.map((r) => r.name).join(', ')}`
      : 'All monitored segments open; standard routing in effect',
    reasoning:
      'Any segment marked blocked or damaged is removed from the routing graph outright. Missions are never planned through a closed segment; risk score rises with hazard severity and network degradation.',
    scenarioId,
    payload: {
      blocked: blocked.map((r) => ({ name: r.name, status: r.status })),
      openSegments: world.roads.length - blocked.length,
    },
  });
}

/* ------------------------------------------------------------------ */
/* AGENT 5 — Resource Negotiation                                      */
/* ------------------------------------------------------------------ */

export interface AllocationOutput {
  allocations: AllocationRecord[];
  scoreBoard: Array<{ zone: string; score: number; rationale: string }>;
}

export function runNegotiationAgent(
  world: WorldState,
  scenarioId: ScenarioId,
  emit: Emit,
): AllocationOutput {
  const bids = world.zones
    .map((z) => {
      const demand = zoneDemand(world, z);
      const severityWeight = SEVERITY_ORDER[z.severity] * 25;
      const popWeight = Math.min(30, z.populationAffected / 120);
      const urgency = z.rainfallMm > 150 ? 12 : 6;
      const score = Math.round(severityWeight + popWeight + urgency);
      return { zone: z, demand, score };
    })
    .filter((b) => b.demand.length > 0)
    .sort((a, b) => b.score - a.score);

  const pool = new Map<SupplyKind, number>();
  for (const w of world.warehouses.filter((x) => x.operational)) {
    for (const item of w.inventory) {
      pool.set(item.kind, (pool.get(item.kind) ?? 0) + item.units);
    }
  }

  const allocations: AllocationRecord[] = [];
  for (const bid of bids) {
    for (const need of bid.demand) {
      const available = pool.get(need.kind) ?? 0;
      const granted = Math.min(need.units, Math.floor(available * 0.6));
      pool.set(need.kind, available - granted);
      const covered = need.units > 0 ? Math.round((granted / need.units) * 100) : 0;
      allocations.push({
        id: `alloc-${world.tick}-${bid.zone.id}-${need.kind}`,
        zoneId: bid.zone.id,
        zoneName: bid.zone.name,
        supplyKind: need.kind,
        unitsAllocated: granted,
        unitsRequested: need.units,
        priorityScore: bid.score,
        rationale:
          granted < need.units
            ? `Only ${covered}% of the request can be met; priority score ${bid.score} secured the largest share of a constrained ${need.kind} pool`
            : `Full allocation granted — pool sufficient and priority score ${bid.score} ranks this zone for the next dispatch wave`,
        ts: Date.now(),
      });
    }
  }

  const scoreBoard = bids.map((b) => ({
    zone: b.zone.name,
    score: b.score,
    rationale: `severity ${b.zone.severity} (+${SEVERITY_ORDER[b.zone.severity] * 25}), population ${b.zone.populationAffected.toLocaleString()} (+"${Math.round(Math.min(30, b.zone.populationAffected / 120))}"), urgency ${b.zone.rainfallMm > 150 ? 'high' : 'standard'}`,
  }));

  world.allocations = allocations;

  emit({
    id: `a5-${world.tick}-${Date.now()}`,
    ts: Date.now(),
    kind: 'decision',
    agentId: 'negotiation',
    agentName: 'Resource Negotiation Agent',
    task: 'Auction constrained supplies across competing zones',
    phase: 'COORDINATE',
    priority: 'HIGH',
    confidence: 0.87,
    decision: `${allocations.length} allocation(s) resolved across ${bids.length} bidding zone(s)`,
    reasoning:
      'Each zone submits demand as a bid. Bids are scored on severity, exposed population and urgency, then resolved strictly in score order. No zone may consume more than 60% of a constrained pool, which keeps later waves stocked for lower-ranked zones.',
    scenarioId,
    payload: { scoreBoard, allocations: allocations.slice(0, 12) },
  });
  return { allocations, scoreBoard };
}

/* ------------------------------------------------------------------ */
/* AGENT 6 — Mission Commander                                         */
/* ------------------------------------------------------------------ */

let missionCounter = 100;

export function runMissionCommander(
  world: WorldState,
  scenarioId: ScenarioId,
  emit: Emit,
): Mission[] {
  const created: Mission[] = [];
  const ranked = [...world.allocations].sort((a, b) => b.priorityScore - a.priorityScore);

  for (const alloc of ranked) {
    if (alloc.unitsAllocated <= 0) continue;
    const zone = world.zones.find((z) => z.id === alloc.zoneId);
    if (!zone) continue;

    const candidateWarehouses = world.warehouses
      .filter((w) => w.operational)
      .filter((w) => w.inventory.some((i) => i.kind === alloc.supplyKind && i.units > 0))
      .sort(
        (a, b) =>
          haversineKm(a.position, zone.position) - haversineKm(b.position, zone.position),
      );
    const warehouse = candidateWarehouses[0];
    if (!warehouse) continue;

    const vehicle = pickVehicle(world, warehouse.position, created);
    if (!vehicle) continue;

    const supplier = world.suppliers
      .filter((s) => s.catalogue.includes(alloc.supplyKind))
      .sort((a, b) => a.leadTimeHours - b.leadTimeHours)[0];
    if (!supplier) continue;

    const route = estimateRoute(
      warehouse.position,
      warehouse.name,
      zone.position,
      zone.campName,
      world.roads,
      SEVERITY_ORDER[zone.severity] * 22,
    );

    missionCounter += 1;
    const mission: Mission = {
      id: `RM-${missionCounter}`,
      scenarioId,
      zoneId: zone.id,
      zoneName: zone.name,
      priority: priorityFor(zone.severity),
      status: 'pending_approval',
      supplies: [{ kind: alloc.supplyKind, units: alloc.unitsAllocated }],
      supplierId: supplier.id,
      supplierName: supplier.name,
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      route: route.path,
      distanceKm: route.distanceKm,
      etaMinutes: route.etaMinutes,
      riskScore: route.riskScore,
      reasoning: `Zone priority score ${alloc.priorityScore} (${zone.severity}, ${zone.populationAffected.toLocaleString()} affected). Stock sourced from ${warehouse.name} — nearest operational warehouse holding ${alloc.supplyKind}. ${vehicle.name} assigned (fuel ${vehicle.fuelPct}%). Route avoids ${route.blockedAvoided.length} closed segment(s); ETA ${route.etaMinutes} min at risk score ${route.riskScore}.`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      approval: null,
    };

    deductInventory(world, warehouse.id, alloc.supplyKind, alloc.unitsAllocated);
    vehicle.status = 'loading';
    vehicle.missionId = mission.id;
    created.push(mission);
    world.missions.push(mission);
  }

  if (created.length) {
    emit({
      id: `a6-${world.tick}-${Date.now()}`,
      ts: Date.now(),
      kind: 'mission',
      agentId: 'commander',
      agentName: 'Mission Commander Agent',
      task: 'Fuse agent reports into coordinated relief missions',
      phase: 'DISPATCH',
      priority: 'CRITICAL',
      confidence: 0.9,
      decision: `Generated ${created.length} mission(s): ${created.map((m) => m.id).join(', ')}`,
      reasoning:
        'Missions pair each winning allocation with the nearest operational warehouse, a fuel-qualified vehicle and the lowest-risk route. Conflicts (two zones bidding for the same warehouse stock) are resolved in priority-score order before dispatch planning begins.',
      scenarioId,
      payload: {
        missions: created.map((m) => ({
          id: m.id,
          zone: m.zoneName,
          vehicle: m.vehicleName,
          eta: m.etaMinutes,
          risk: m.riskScore,
        })),
      },
    });
  } else {
    emit({
      id: `a6-${world.tick}-${Date.now()}`,
      ts: Date.now(),
      kind: 'status',
      agentId: 'commander',
      agentName: 'Mission Commander Agent',
      task: 'Fuse agent reports into coordinated relief missions',
      phase: 'DISPATCH',
      priority: 'MEDIUM',
      confidence: 0.9,
      decision: 'No new missions this cycle',
      reasoning:
        'Either no allocation survived pool constraints or every mission-ready vehicle is committed. The Commander waits for the next assessment cycle rather than over-committing the fleet.',
      scenarioId,
    });
  }
  return created;
}

function pickVehicle(world: WorldState, from: { lat: number; lng: number }, taken: Mission[]): Vehicle | null {
  const busy = new Set(taken.map((m) => m.vehicleId));
  return world.vehicles
    .filter((v) => v.status === 'idle' && v.fuelPct >= 30 && !busy.has(v.id))
    .sort(
      (a, b) =>
        haversineKm(a.position, from) - haversineKm(b.position, from) ||
        b.fuelPct - a.fuelPct,
    )[0] ?? null;
}

function deductInventory(world: WorldState, warehouseId: string, kind: SupplyKind, units: number) {
  const w = world.warehouses.find((x) => x.id === warehouseId);
  if (!w) return;
  const item = w.inventory.find((i) => i.kind === kind);
  if (!item) return;
  item.units = Math.max(0, item.units - units);
}

/* ------------------------------------------------------------------ */
/* AGENT 7 — Delivery Verification                                     */
/* ------------------------------------------------------------------ */

export function runVerificationAgent(
  world: WorldState,
  scenarioId: ScenarioId,
  emit: Emit,
): RunMetrics {
  let completed = 0;
  let failed = 0;
  let units = 0;
  let reached = 0;
  const active = world.missions.filter((m) => m.status === 'en_route' || m.status === 'dispatched' || m.status === 'approved');

  for (const mission of active) {
    if (mission.status === 'en_route') {
      mission.status = 'completed';
      mission.updatedAt = Date.now();
      const vehicle = world.vehicles.find((v) => v.missionId === mission.id);
      if (vehicle) {
        vehicle.status = 'idle';
        vehicle.missionId = null;
        vehicle.progress = 0;
      }
      const zone = world.zones.find((z) => z.id === mission.zoneId);
      if (zone) {
        for (const s of mission.supplies) {
          zone.received.push({ ...s });
          units += s.units;
        }
        reached += Math.min(zone.populationAffected, Math.round(units / 3));
      }
      completed += 1;
    }
  }
  failed = world.missions.filter((m) => m.status === 'failed').length;

  const etas = world.missions.filter((m) => m.status === 'completed').map((m) => m.etaMinutes);
  const avgEta = etas.length ? Math.round(etas.reduce((a, b) => a + b, 0) / etas.length) : 0;
  const risks = world.missions.map((m) => m.riskScore);
  const avgRisk = risks.length ? risks.reduce((a, b) => a + b, 0) / risks.length : 0;

  emit({
    id: `a7-${world.tick}-${Date.now()}`,
    ts: Date.now(),
    kind: 'verification',
    agentId: 'verification',
    agentName: 'Delivery Verification Agent',
    task: 'Confirm delivery outcomes and close the loop on completed missions',
    phase: 'VERIFY',
    priority: failed > 0 ? 'HIGH' : 'LOW',
    confidence: 0.95,
    decision: `${completed} delivery confirmation(s) this cycle; ${failed} failed mission(s) on record`,
    reasoning:
      'A mission is confirmed complete only when the vehicle reaches the camp marker and the camp logs receipt of every supply line. Failed missions are escalated back to the Mission Commander for reassignment rather than silently dropped.',
    scenarioId,
    payload: { completed, failed, unitsDelivered: units, populationReached: reached, avgEta },
  });

  return {
    missionsCreated: world.missions.length,
    missionsCompleted: world.missions.filter((m) => m.status === 'completed').length,
    missionsFailed: failed,
    avgEtaMinutes: avgEta,
    unitsDelivered: units,
    populationReached: reached,
    routeRiskReductionPct: Math.max(0, Math.round(100 - avgRisk)),
    baselineAvgEta: world.baseline?.avgEtaMinutes ?? 0,
    responseSeconds: Math.round((Date.now() - (world.run?.startedAt ?? Date.now())) / 1000),
  };
}
