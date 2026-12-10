import type { AgentMessage, Mission, RunMetrics, SimulationParams } from '@/engine/types';
import { supabase } from './supabase';

/** Fire-and-forget persistence — the demo keeps working if the DB is unreachable. */
export async function persistEvent(m: AgentMessage): Promise<void> {
  try {
    const { error } = await supabase.from('agent_events').insert({
      event_kind: m.kind,
      agent_id: m.agentId,
      agent_name: m.agentName,
      task: m.task,
      phase: m.phase,
      priority: m.priority,
      confidence: m.confidence,
      decision: m.decision,
      reasoning: m.reasoning,
      payload: m.payload ?? {},
      scenario_id: m.scenarioId,
    });
    if (error) console.warn('agent_events insert failed', error.message);
  } catch (e) {
    console.warn('agent_events unreachable', e);
  }
}

export async function persistMission(m: Mission): Promise<void> {
  try {
    const { error } = await supabase.from('missions').insert({
      sim_mission_id: m.id,
      scenario_id: m.scenarioId,
      zone_id: m.zoneId,
      zone_name: m.zoneName,
      priority: m.priority,
      status: m.status,
      supplier_id: m.supplierId,
      supplier_name: m.supplierName,
      warehouse_id: m.warehouseId,
      warehouse_name: m.warehouseName,
      vehicle_id: m.vehicleId,
      vehicle_name: m.vehicleName,
      distance_km: m.distanceKm,
      eta_minutes: m.etaMinutes,
      risk_score: m.riskScore,
      supplies: m.supplies,
      route: m.route,
      reasoning: m.reasoning,
    });
    if (error) console.warn('missions insert failed', error.message);
  } catch (e) {
    console.warn('missions unreachable', e);
  }
}

export async function updateMissionStatus(m: Mission): Promise<void> {
  try {
    const { error } = await supabase
      .from('missions')
      .update({ status: m.status, updated_at: new Date().toISOString() })
      .eq('sim_mission_id', m.id);
    if (error) console.warn('missions update failed', error.message);
  } catch (e) {
    console.warn('missions unreachable', e);
  }
}

export async function persistRun(run: {
  scenarioId: string;
  scenarioName: string;
  params: SimulationParams;
  metrics: RunMetrics;
}): Promise<void> {
  try {
    const { error } = await supabase.from('simulation_runs').insert({
      scenario_id: run.scenarioId,
      scenario_name: run.scenarioName,
      parameters: run.params,
      metrics: run.metrics,
      notes: `units delivered ${run.metrics.unitsDelivered}; population reached ${run.metrics.populationReached}`,
    });
    if (error) console.warn('simulation_runs insert failed', error.message);
  } catch (e) {
    console.warn('simulation_runs unreachable', e);
  }
}
