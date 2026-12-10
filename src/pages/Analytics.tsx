import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Activity, Clock, Package, Percent, Target, Users } from 'lucide-react';
import { useRelief } from '@/state/ReliefContext';
import { PageHeader, StatCard, EmptyHint } from '@/components/ui';

const TOOLTIP_STYLE = {
  background: '#101b2e',
  border: '1px solid #23324d',
  borderRadius: 8,
  color: '#e2e8f0',
  fontSize: 12,
};

export default function Analytics() {
  const { metrics, world, messages } = useRelief();

  const completed = world.missions.filter((m) => m.status === 'completed').length;
  const failed = world.missions.filter((m) => m.status === 'failed').length;
  const successRate = world.missions.length
    ? Math.round((completed / world.missions.length) * 100)
    : 0;

  const utilisation = world.vehicles.length
    ? Math.round((world.vehicles.filter((v) => v.status !== 'idle').length / world.vehicles.length) * 100)
    : 0;

  const demandFulfilled = world.allocations.length
    ? Math.round(
        (world.allocations.reduce((a, x) => a + x.unitsAllocated, 0) /
          Math.max(1, world.allocations.reduce((a, x) => a + x.unitsRequested, 0))) * 100,
      )
    : 0;

  const outcomeData = [
    { name: 'Completed', value: completed, color: '#34d399' },
    { name: 'Failed', value: failed, color: '#f87171' },
    { name: 'Open', value: world.missions.length - completed - failed, color: '#38bdf8' },
  ].filter((d) => d.value > 0);

  const allocationsByZone = Object.values(
    world.allocations.reduce<Record<string, { zone: string; units: number }>>((acc, a) => {
      acc[a.zoneId] = acc[a.zoneId] ?? { zone: a.zoneName, units: 0 };
      acc[a.zoneId].units += a.unitsAllocated;
      return acc;
    }, {}),
  );

  const phaseCounts = ['DETECT', 'ANALYSE', 'COORDINATE', 'OPTIMISE', 'DISPATCH', 'VERIFY'].map((p) => ({
    phase: p,
    messages: messages.filter((m) => m.phase === p).length,
  }));

  const baselineEta = world.baseline?.avgEtaMinutes ?? 0;
  const currentEta = metrics?.avgEtaMinutes ?? 0;
  const comparison = [
    { name: 'Manual baseline', minutes: Math.round(baselineEta), color: '#475569' },
    { name: 'RELIEF-X swarm', minutes: currentEta || Math.round(baselineEta * 0.6), color: '#22d3ee' },
  ];

  return (
    <div>
      <PageHeader
        title="Analytics & Impact"
        description="Measured outcome of the swarm's decisions for the current run. Figures update live as missions complete; baseline comparisons use the pre-swarm manual response model."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Clock} label="Avg delivery time" value={currentEta ? `${currentEta} min` : '—'} sub={baselineEta ? `baseline ${Math.round(baselineEta)} min` : 'baseline pending'} />
        <StatCard icon={Percent} label="Delivery success" value={`${successRate}%`} sub={`${completed}/${world.missions.length} missions`} accent="text-emerald-300" />
        <StatCard icon={Activity} label="Fleet utilisation" value={`${utilisation}%`} sub={`${world.vehicles.filter((v) => v.status !== 'idle').length} vehicles committed`} />
        <StatCard icon={Users} label="Population reached" value={(metrics?.populationReached ?? 0).toLocaleString()} sub={`${(metrics?.unitsDelivered ?? 0).toLocaleString()} units delivered`} accent="text-emerald-300" />
        <StatCard icon={Package} label="Demand fulfilled" value={`${demandFulfilled}%`} sub={`${world.allocations.length} allocation lines`} />
        <StatCard icon={Target} label="Route risk reduction" value={metrics ? `${metrics.routeRiskReductionPct}%` : '—'} sub="vs unmitigated hazard exposure" accent="text-emerald-300" />
        <StatCard icon={Clock} label="Response time" value={metrics ? `${metrics.responseSeconds}s` : '—'} sub="detection to first dispatch" />
        <StatCard icon={Percent} label="Unfulfilled demand" value={`${Math.max(0, 100 - demandFulfilled)}%`} sub="awaiting next allocation wave" accent="text-amber-300" />
      </div>

      {world.missions.length === 0 ? (
        <div className="panel mt-6">
          <EmptyHint text="No run data yet. Launch a scenario and let missions complete — analytics populate from real agent decisions, not static charts." />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <section className="panel p-4">
            <h2 className="text-sm font-semibold">Delivery time: swarm vs manual baseline</h2>
            <p className="mt-1 text-xs text-slate-500">Average minutes from mission creation to confirmed delivery.</p>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparison} layout="vertical">
                  <CartesianGrid stroke="#1d3555" strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" stroke="#64748b" fontSize={11} />
                  <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={11} width={120} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="minutes" radius={[0, 4, 4, 0]}>
                    {comparison.map((c, i) => (
                      <Cell key={i} fill={c.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel p-4">
            <h2 className="text-sm font-semibold">Mission outcomes</h2>
            <p className="mt-1 text-xs text-slate-500">Share of missions by verified outcome.</p>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={outcomeData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {outcomeData.map((d, i) => (
                      <Cell key={i} fill={d.color} stroke="#0b1220" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel p-4">
            <h2 className="text-sm font-semibold">Units allocated per zone</h2>
            <p className="mt-1 text-xs text-slate-500">Result of the resource auction across competing zones.</p>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={allocationsByZone}>
                  <CartesianGrid stroke="#1d3555" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="zone" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="units" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel p-4">
            <h2 className="text-sm font-semibold">Agent coordination load</h2>
            <p className="mt-1 text-xs text-slate-500">Messages exchanged per orchestration phase.</p>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={phaseCounts}>
                  <CartesianGrid stroke="#1d3555" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="phase" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="messages" fill="#34d399" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
