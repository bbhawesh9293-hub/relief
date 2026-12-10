import {
  runDisasterAgent,
  runFleetAgent,
  runMissionCommander,
  runNegotiationAgent,
  runRouteAgent,
  runSupplyAgent,
  runVerificationAgent,
} from './agents';
import { scenarioById } from './sampleData';
import { applyScenarioEvent, createWorld } from './world';
import type {
  AgentMessage,
  Mission,
  RunMetrics,
  SimulationParams,
  WorldState,
} from './types';

export interface OrchestratorCallbacks {
  onMessage: (m: AgentMessage) => void;
  onWorld: (w: WorldState) => void;
  onMetrics: (m: RunMetrics) => void;
  onMissionCreated?: (m: Mission) => void;
  onMissionStatus?: (m: Mission) => void;
  persistEvent?: (m: AgentMessage) => void;
  persistMission?: (m: Mission) => void;
  persistRun?: (run: { scenarioId: string; scenarioName: string; params: SimulationParams; metrics: RunMetrics }) => void;
}

const TICK_MS = 4000;

export class Orchestrator {
  private world: WorldState;
  private cb: OrchestratorCallbacks;
  private timer: number | null = null;
  private phaseIndex = 0;
  private metrics: RunMetrics | null = null;

  constructor(params: SimulationParams, cb: OrchestratorCallbacks) {
    this.world = createWorld(params);
    this.cb = cb;
  }

  get state(): WorldState {
    return this.world;
  }

  start() {
    if (this.timer !== null) return;
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  pause() {
    this.world.paused = true;
  }

  resume() {
    this.world.paused = false;
  }

  isPaused() {
    return this.world.paused;
  }

  launchScenario(scenarioId: string) {
    const sc = scenarioById(scenarioId);
    this.world.activeScenario = scenarioId;
    this.world.run = {
      id: `run-${Date.now()}`,
      scenarioId,
      scenarioName: sc.name,
      params: { ...this.world.params },
      startedAt: Date.now(),
      status: 'running',
      metrics: {
        missionsCreated: 0,
        missionsCompleted: 0,
        missionsFailed: 0,
        avgEtaMinutes: 0,
        unitsDelivered: 0,
        populationReached: 0,
        routeRiskReductionPct: 0,
        baselineAvgEta: 0,
        responseSeconds: 0,
      },
    };
    if (!this.world.baseline) {
      const risks = [62, 48, 70];
      const etas = [78, 65, 90];
      this.world.baseline = {
        avgRisk: risks.reduce((a, b) => a + b, 0) / risks.length,
        avgEtaMinutes: etas.reduce((a, b) => a + b, 0) / etas.length,
      };
    }

    const msgs = applyScenarioEvent(this.world, scenarioId);
    for (const m of msgs) {
      this.cb.onMessage(m);
      this.cb.persistEvent?.(m);
    }
    this.runAllAgents(scenarioId);
    this.cb.onWorld(this.world);
    this.start();
  }

  whatIf(params: SimulationParams) {
    this.world.params = params;
    const next = createWorld(params);
    this.world.zones = next.zones;
    this.world.warehouses = next.warehouses;
    this.world.vehicles = next.vehicles;
    this.world.roads = next.roads;
    this.world.missions = [];
    this.world.allocations = [];
    this.world.activeScenario = null;
    this.cb.onWorld(this.world);
    this.runAllAgents(null);
    this.cb.onWorld(this.world);
  }

  approveMission(id: string) {
    const m = this.world.missions.find((x) => x.id === id);
    if (!m) return;
    m.approval = 'approved';
    m.status = 'approved';
    m.updatedAt = Date.now();
    const v = this.world.vehicles.find((x) => x.id === m.vehicleId);
    if (v) v.status = 'en_route';
    this.emitSystem(
      `Commander override: mission ${id} approved for dispatch`,
      'Human-in-the-loop approval recorded; vehicle released to route.',
    );
    this.cb.onWorld(this.world);
  }

  rejectMission(id: string) {
    const m = this.world.missions.find((x) => x.id === id);
    if (!m) return;
    m.approval = 'rejected';
    m.status = 'rejected';
    m.updatedAt = Date.now();
    const v = this.world.vehicles.find((x) => x.id === m.vehicleId);
    if (v) {
      v.status = 'idle';
      v.missionId = null;
    }
    const w = this.world.warehouses.find((x) => x.id === m.warehouseId);
    if (w) {
      for (const s of m.supplies) {
        const item = w.inventory.find((i) => i.kind === s.kind);
        if (item) item.units += s.units;
      }
    }
    this.emitSystem(
      `Commander override: mission ${id} rejected and stock returned`,
      'Supplies were credited back to the source warehouse so the negotiation agent can re-bid them in the next cycle.',
    );
    this.cb.onWorld(this.world);
  }

  reassignMission(id: string) {
    const m = this.world.missions.find((x) => x.id === id);
    if (!m) return;
    const oldVehicle = m.vehicleId;
    const candidate = this.world.vehicles.find(
      (v) => v.status === 'idle' && v.fuelPct >= 30 && v.id !== oldVehicle,
    );
    if (!candidate) {
      this.emitSystem(
        `Reassignment of ${id} deferred — no relief vehicle available`,
        'The Commander holds the mission open rather than splitting a load across two under-fuelled vehicles.',
      );
      return;
    }
    const v = this.world.vehicles.find((x) => x.id === oldVehicle);
    if (v) {
      v.status = 'idle';
      v.missionId = null;
    }
    candidate.status = 'en_route';
    candidate.missionId = m.id;
    m.vehicleId = candidate.id;
    m.vehicleName = candidate.name;
    m.status = 'en_route';
    m.updatedAt = Date.now();
    this.emitSystem(
      `Mission ${id} reassigned to ${candidate.id} after commander request`,
      'Commander triggered reassignment; route recalculated from the replacement vehicle position.',
    );
    this.cb.onWorld(this.world);
  }

  blockRoad(roadId: string) {
    const r = this.world.roads.find((x) => x.id === roadId);
    if (!r) return;
    r.status = 'blocked';
    const affected = this.world.missions.filter(
      (m) => m.status === 'en_route' || m.status === 'approved',
    );
    this.emitSystem(
      `Road closed: ${r.name} — ${affected.length} active mission(s) under review`,
      'Route Intelligence Agent re-runs path planning; affected missions are re-sourced if their route becomes unsafe.',
    );
    this.runAllAgents(this.world.activeScenario);
    this.cb.onWorld(this.world);
  }

  completeMissionNow(id: string) {
    const m = this.world.missions.find((x) => x.id === id);
    if (!m) return;
    m.status = 'en_route';
    const metrics = runVerificationAgent(this.world, this.world.activeScenario, (msg) => {
      this.cb.onMessage(msg);
      this.cb.persistEvent?.(msg);
    });
    this.metrics = metrics;
    this.cb.onMetrics(metrics);
    this.cb.onWorld(this.world);
  }

  breakVehicle(vehicleId: string) {
    const v = this.world.vehicles.find((x) => x.id === vehicleId);
    if (!v || v.status !== 'en_route') return;
    v.status = 'breakdown';
    const mission = this.world.missions.find((m) => m.id === v.missionId);
    if (mission) {
      mission.status = 'failed';
      mission.updatedAt = Date.now();
      this.cb.onMissionStatus?.(mission);
      // Immediate autonomous recovery: replacement vehicle + recalculated route.
      const relief = this.world.vehicles.find(
        (x) => x.status === 'idle' && x.fuelPct >= 30 && x.id !== vehicleId,
      );
      if (relief) {
        relief.status = 'en_route';
        relief.missionId = mission.id;
        mission.vehicleId = relief.id;
        mission.vehicleName = relief.name;
        mission.status = 'en_route';
        mission.reasoning = `Original vehicle ${vehicleId} broke down en route. Fleet Agent quarantined it, Supply Agent re-verified stock availability, and ${relief.id} took over the run after the Route Agent recalculated from ${relief.homeBase}.`;
        this.emitSystem(
          `Mission ${mission.id} recovered: ${relief.id} replaces ${vehicleId}`,
          'Fleet Agent flagged the breakdown; the Commander re-bid the mission to the nearest idle relief vehicle and the Route Agent re-planned from its position.',
        );
      }
    }
    this.cb.onWorld(this.world);
  }

  finishRun() {
    if (!this.world.run) return;
    const metrics = runVerificationAgent(this.world, this.world.activeScenario, (msg) => {
      this.cb.onMessage(msg);
      this.cb.persistEvent?.(msg);
    });
    this.world.run.metrics = metrics;
    this.world.run.status = 'completed';
    this.cb.persistRun?.({
      scenarioId: this.world.run.scenarioId,
      scenarioName: this.world.run.scenarioName,
      params: this.world.params,
      metrics,
    });
    this.emitSystem(
      `Simulation run complete: ${this.world.run.scenarioName}`,
      'Final verification pass finished; metrics persisted for analytics.',
    );
    this.cb.onMetrics(metrics);
    this.cb.onWorld(this.world);
  }

  private emitSystem(decision: string, reasoning: string) {
    const m: AgentMessage = {
      id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ts: Date.now(),
      kind: 'log',
      agentId: 'system',
      agentName: 'Orchestrator',
      task: 'Coordinate agent phases and human-in-the-loop overrides',
      phase: 'COORDINATE',
      priority: 'HIGH',
      confidence: 1,
      decision,
      reasoning,
      scenarioId: this.world.activeScenario,
    };
    this.cb.onMessage(m);
    this.cb.persistEvent?.(m);
  }

  private runAllAgents(scenarioId: string | null) {
    runDisasterAgent(this.world, scenarioId, (m) => {
      this.cb.onMessage(m);
      this.cb.persistEvent?.(m);
    });
    runSupplyAgent(this.world, scenarioId, (m) => {
      this.cb.onMessage(m);
      this.cb.persistEvent?.(m);
    });
    runFleetAgent(this.world, scenarioId, (m) => {
      this.cb.onMessage(m);
      this.cb.persistEvent?.(m);
    });
    runRouteAgent(this.world, scenarioId, (m) => {
      this.cb.onMessage(m);
      this.cb.persistEvent?.(m);
    });
    runNegotiationAgent(this.world, scenarioId, (m) => {
      this.cb.onMessage(m);
      this.cb.persistEvent?.(m);
    });
    const created = runMissionCommander(this.world, scenarioId, (m) => {
      this.cb.onMessage(m);
      this.cb.persistEvent?.(m);
    });
    for (const m of created) this.cb.persistMission?.(m);
    const metrics = runVerificationAgent(this.world, scenarioId, (m) => {
      this.cb.onMessage(m);
      this.cb.persistEvent?.(m);
    });
    this.metrics = metrics;
    if (this.world.run) this.world.run.metrics = metrics;
    this.cb.onMetrics(metrics);
  }

  private tick() {
    if (this.world.paused) return;
    this.world.tick += 1;

    // Advance active deliveries.
    for (const v of this.world.vehicles) {
      if (v.status === 'en_route') {
        v.progress = Math.min(100, v.progress + 12);
      } else if (v.status === 'loading') {
        v.progress = Math.min(100, v.progress + 25);
        if (v.progress >= 100) v.status = 'en_route';
      }
      const m = this.world.missions.find((x) => x.id === v.missionId);
      if (m && v.status === 'en_route') {
        m.status = 'en_route';
        m.updatedAt = Date.now();
        if (v.progress >= 100) {
          const metrics = runVerificationAgent(this.world, this.world.activeScenario, (msg) => {
            this.cb.onMessage(msg);
            this.cb.persistEvent?.(msg);
          });
          this.metrics = metrics;
          if (this.world.run) this.world.run.metrics = metrics;
          this.cb.onMetrics(metrics);
        }
      }
    }
    this.cb.onWorld(this.world);
  }

  metricsSnapshot(): RunMetrics | null {
    return this.metrics;
  }
}
