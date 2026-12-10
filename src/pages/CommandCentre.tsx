import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FlaskConical,
  Package,
  Radio,
  Truck,
  Users,
} from 'lucide-react';
import { useRelief } from '@/state/ReliefContext';
import { PageHeader, StatCard, EmptyHint } from '@/components/ui';
import { badgeClass, severityBadge, statusBadge, SUPPLY_LABEL, timeAgo } from '@/lib/format';

export default function CommandCentre() {
  const { world, messages, agents, launchScenario, running } = useRelief();

  const affected = world.zones.reduce((a, z) => a + z.populationAffected, 0);
  const criticalZones = world.zones.filter((z) => z.severity === 'CRITICAL').length;
  const activeMissions = world.missions.filter(
    (m) => m.status !== 'completed' && m.status !== 'rejected' && m.status !== 'failed',
  ).length;
  const completed = world.missions.filter((m) => m.status === 'completed').length;
  const availableVehicles = world.vehicles.filter((v) => v.status === 'idle').length;
  const totalUnits = world.warehouses
    .filter((w) => w.operational)
    .reduce((a, w) => a + w.inventory.reduce((x, i) => x + i.units, 0), 0);
  const criticalAlerts = messages.filter((m) => m.priority === 'CRITICAL').slice(-4);
  const recent = [...messages].reverse().slice(0, 8);

  return (
    <div>
      <PageHeader
        title="Command Centre"
        description="Live overview of the autonomous relief swarm. Launch a scenario from the Simulation Lab or the quick actions below to see agents detect, negotiate and dispatch."
        actions={
          <>
            <button
              className="btn-primary"
              onClick={() => launchScenario('flood')}
              disabled={running}
            >
              <FlaskConical className="h-4 w-4" /> Run Major Flood Demo
            </button>
            <Link to="/simulation" className="btn-ghost">
              Simulation Lab <ArrowRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Users} label="Affected population" value={affected.toLocaleString()} sub={`${world.zones.length} monitored zones`} />
        <StatCard icon={AlertTriangle} label="Active disaster zones" value={world.zones.filter((z) => z.severity !== 'LOW').length} sub={`${criticalZones} critical`} accent="text-orange-300" />
        <StatCard icon={Radio} label="Active relief missions" value={activeMissions} sub={`${completed} completed`} />
        <StatCard icon={Truck} label="Vehicles available" value={availableVehicles} sub={`${world.vehicles.length} in fleet`} accent="text-emerald-300" />
        <StatCard icon={Package} label="Supplies in network" value={totalUnits.toLocaleString()} sub={`${world.warehouses.filter((w) => w.operational).length}/${world.warehouses.length} warehouses online`} />
        <StatCard icon={CheckCircle2} label="Successful deliveries" value={completed} accent="text-emerald-300" />
        <StatCard icon={Clock} label="Pending deliveries" value={world.missions.filter((m) => m.status === 'pending_approval' || m.status === 'approved' || m.status === 'en_route').length} accent="text-amber-300" />
        <StatCard icon={AlertTriangle} label="Critical alerts" value={criticalAlerts.length} sub="last 60 s" accent="text-red-300" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="panel lg:col-span-2">
          <div className="panel-header">
            <h2 className="text-sm font-semibold">Live agent activity</h2>
            <Link to="/agents" className="text-xs text-cyan-400 hover:text-cyan-300">Open Control Room</Link>
          </div>
          {recent.length === 0 ? (
            <EmptyHint text="No agent messages yet. Launch a scenario and the swarm will start reporting here in real time." />
          ) : (
            <ul className="divide-y divide-navy-700/50">
              {recent.map((m) => (
                <li key={m.id} className="flex items-start gap-3 px-4 py-3">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${m.priority === 'CRITICAL' ? 'bg-red-400' : m.priority === 'HIGH' ? 'bg-orange-400' : 'bg-cyan-400'}`} />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-200">
                      <span className="font-medium">{m.agentName}</span>
                      <span className="text-slate-500"> — {m.decision}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{timeAgo(m.ts)} · {m.phase}</p>
                  </div>
                  <span className={`ml-auto ${badgeClass(m.priority)}`}>{m.priority}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="text-sm font-semibold">Critical alerts</h2>
          </div>
          {criticalAlerts.length === 0 ? (
            <EmptyHint text="No critical alerts. The swarm is in standby." />
          ) : (
            <ul className="space-y-3 p-4">
              {criticalAlerts.map((m) => (
                <li key={m.id} className="rounded-lg border border-red-500/25 bg-red-500/5 p-3">
                  <p className="text-sm font-medium text-red-300">{m.decision}</p>
                  <p className="mt-1 text-xs text-slate-400">{m.reasoning}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{m.agentName} · {timeAgo(m.ts)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="panel">
          <div className="panel-header">
            <h2 className="text-sm font-semibold">Zone severity board</h2>
            <Link to="/map" className="text-xs text-cyan-400 hover:text-cyan-300">View map</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-700/60">
                  <th className="table-th">Zone</th>
                  <th className="table-th">Severity</th>
                  <th className="table-th">Affected</th>
                  <th className="table-th">Needs</th>
                  <th className="table-th">Risk</th>
                </tr>
              </thead>
              <tbody>
                {[...world.zones]
                  .sort((a, b) => b.riskScore - a.riskScore)
                  .map((z) => (
                    <tr key={z.id} className="border-b border-navy-800/60 last:border-0">
                      <td className="table-td font-medium text-slate-200">{z.name}</td>
                      <td className="table-td"><span className={severityBadge(z.severity)}>{z.severity}</span></td>
                      <td className="table-td">{z.populationAffected.toLocaleString()}</td>
                      <td className="table-td text-xs text-slate-400">
                        {z.needs.map((n) => SUPPLY_LABEL[n]).join(', ')}
                      </td>
                      <td className="table-td tabular-nums">{z.riskScore}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 className="text-sm font-semibold">Missions in flight</h2>
            <Link to="/missions" className="text-xs text-cyan-400 hover:text-cyan-300">Mission Control</Link>
          </div>
          {world.missions.length === 0 ? (
            <EmptyHint text="No missions yet. Missions appear here the moment the Mission Commander issues them." />
          ) : (
            <ul className="divide-y divide-navy-700/50">
              {[...world.missions].reverse().slice(0, 6).map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-200">
                      {m.id} → {m.zoneName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {m.vehicleName} · {m.etaMinutes} min ETA · risk {m.riskScore}
                    </p>
                  </div>
                  <span className={`ml-auto ${badgeClass(m.priority)}`}>{m.priority}</span>
                  <span className={statusBadge(m.status)}>{m.status.replace('_', ' ')}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
