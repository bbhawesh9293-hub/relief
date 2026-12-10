import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  AgentId,
  AgentState,
  AgentMessage,
  RunMetrics,
  SimulationParams,
  WorldState,
} from '@/engine/types';
import { Orchestrator } from '@/engine/orchestrator';
import { DEFAULT_PARAMS } from '@/engine/sampleData';
import { persistEvent, persistMission, persistRun, updateMissionStatus } from '@/lib/persistence';

const AGENT_META: Array<{ id: AgentId; name: string; role: string }> = [
  { id: 'disaster', name: 'Disaster Intelligence Agent', role: 'Detects and grades disasters' },
  { id: 'supply', name: 'Supply Chain Intelligence Agent', role: 'Tracks stock and shortages' },
  { id: 'fleet', name: 'Fleet Intelligence Agent', role: 'Manages vehicles and readiness' },
  { id: 'route', name: 'Route Intelligence Agent', role: 'Plans safe delivery routes' },
  { id: 'negotiation', name: 'Resource Negotiation Agent', role: 'Auctions scarce supplies' },
  { id: 'commander', name: 'Mission Commander Agent', role: 'Issues coordinated missions' },
  { id: 'verification', name: 'Delivery Verification Agent', role: 'Confirms deliveries' },
];

export interface ReliefContextValue {
  world: WorldState;
  messages: AgentMessage[];
  agents: AgentState[];
  metrics: RunMetrics | null;
  params: SimulationParams;
  running: boolean;
  activeScenario: string | null;
  launchScenario: (id: string, overrides?: Partial<SimulationParams>) => void;
  updateParams: (p: Partial<SimulationParams>) => void;
  approveMission: (id: string) => void;
  rejectMission: (id: string) => void;
  reassignMission: (id: string) => void;
  completeMissionNow: (id: string) => void;
  blockRoad: (roadId: string) => void;
  breakVehicle: (vehicleId: string) => void;
  finishRun: () => void;
  resetSimulation: () => void;
  togglePause: () => void;
  paused: boolean;
}

const ReliefContext = createContext<ReliefContextValue | null>(null);

export function ReliefProvider({ children }: { children: ReactNode }) {
  const orchestratorRef = useRef<Orchestrator | null>(null);
  const [world, setWorld] = useState<WorldState | null>(null);
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [metrics, setMetrics] = useState<RunMetrics | null>(null);
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);

  const ensureOrchestrator = useCallback(() => {
    if (!orchestratorRef.current) {
      orchestratorRef.current = new Orchestrator(params, {
        onMessage: (m) => setMessages((prev) => [...prev.slice(-400), m]),
        onWorld: (w) => setWorld({ ...w, zones: [...w.zones], missions: [...w.missions], vehicles: [...w.vehicles], warehouses: [...w.warehouses], roads: [...w.roads], allocations: [...w.allocations] }),
        onMetrics: (m) => setMetrics(m),
        persistEvent: (m) => void persistEvent(m),
        persistMission: (m) => void persistMission(m),
        persistRun: (r) => void persistRun(r),
      });
    }
    return orchestratorRef.current;
  }, [params]);

  // Initialise a baseline world immediately so pages render real data.
  useEffect(() => {
    const o = ensureOrchestrator();
    setWorld({ ...o.state });
  }, [ensureOrchestrator]);

  const launchScenario = useCallback(
    (id: string, overrides?: Partial<SimulationParams>) => {
      const merged = { ...params, ...overrides };
      setParams(merged);
      const o = ensureOrchestrator();
      if (overrides) o.whatIf(merged);
      setMessages([]);
      o.launchScenario(id);
      o.start();
      setRunning(true);
      setPaused(false);
    },
    [params, ensureOrchestrator],
  );

  const updateParams = useCallback(
    (p: Partial<SimulationParams>) => {
      const merged = { ...params, ...p };
      setParams(merged);
      const o = ensureOrchestrator();
      o.whatIf(merged);
      setRunning(false);
    },
    [params, ensureOrchestrator],
  );

  const resetSimulation = useCallback(() => {
    orchestratorRef.current?.stop();
    orchestratorRef.current = null;
    setMessages([]);
    setMetrics(null);
    setRunning(false);
    setPaused(false);
    setParams(DEFAULT_PARAMS);
    const o = ensureOrchestrator();
    setWorld({ ...o.state });
  }, [ensureOrchestrator]);

  const value = useMemo<ReliefContextValue>(() => {
    const o = orchestratorRef.current;
    return {
      world: world as WorldState,
      messages,
      agents: AGENT_META.map((meta) => {
        const agentMsgs = messages.filter((m) => m.agentId === meta.id);
        const last = agentMsgs[agentMsgs.length - 1];
        const recent = Date.now() - (last?.ts ?? 0) < 8000;
        return {
          id: meta.id,
          name: meta.name,
          role: meta.role,
          online: true,
          currentTask: last?.task ?? 'Standing by',
          lastDecision: last?.decision ?? 'Awaiting first assessment cycle',
          status: !last ? 'idle' : recent ? (m2status(last.priority)) : 'idle',
          messages: agentMsgs.slice(-30),
          lastActiveTs: last?.ts ?? 0,
        };
      }),
      metrics,
      params,
      running,
      activeScenario: world?.activeScenario ?? null,
      launchScenario,
      updateParams,
      approveMission: (id) => o?.approveMission(id),
      rejectMission: (id) => o?.rejectMission(id),
      reassignMission: (id) => o?.reassignMission(id),
      completeMissionNow: (id) => {
        o?.completeMissionNow(id);
        const m = o?.state.missions.find((x) => x.id === id);
        if (m) void updateMissionStatus(m);
      },
      blockRoad: (id) => o?.blockRoad(id),
      breakVehicle: (id) => {
        o?.breakVehicle(id);
        const recovered = o?.state.missions.find(
          (x) => x.status === 'en_route' && Date.now() - x.updatedAt < 3000,
        );
        if (recovered) void updateMissionStatus(recovered);
      },
      finishRun: () => o?.finishRun(),
      resetSimulation,
      togglePause: () => {
        if (!o) return;
        if (paused) {
          o.resume();
          o.start();
          setPaused(false);
        } else {
          o.pause();
          setPaused(true);
        }
      },
      paused,
    };
  }, [world, messages, metrics, params, running, paused, launchScenario, updateParams, resetSimulation]);

  if (!world) {
    return <ReliefContext.Provider value={null}>{null}</ReliefContext.Provider>;
  }

  return <ReliefContext.Provider value={value}>{children}</ReliefContext.Provider>;
}

function m2status(p: string): 'idle' | 'working' | 'alert' {
  if (p === 'CRITICAL') return 'alert';
  if (p === 'HIGH' || p === 'MEDIUM') return 'working';
  return 'idle';
}

export function useRelief(): ReliefContextValue {
  const ctx = useContext(ReliefContext);
  if (!ctx) throw new Error('useRelief must be used inside ReliefProvider');
  return ctx;
}

export { updateMissionStatus };
