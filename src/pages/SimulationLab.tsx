import { useState } from 'react';
import { AlertOctagon, Car, Play, RotateCcw, Construction, Swords, Timer, Users } from 'lucide-react';
import { useRelief } from '@/state/ReliefContext';
import { PageHeader } from '@/components/ui';
import { SCENARIOS } from '@/engine/sampleData';

export default function SimulationLab() {
  const { params, updateParams, launchScenario, world, running, activeScenario, finishRun, resetSimulation, breakVehicle, blockRoad } = useRelief();
  const [selected, setSelected] = useState<string>('flood');

  const activeDef = SCENARIOS.find((s) => s.id === activeScenario);
  const enRoute = world.vehicles.filter((v) => v.status === 'en_route');

  return (
    <div>
      <PageHeader
        title="Simulation Lab"
        description="Launch a disaster scenario, tune the world with the What-If Predictor, then watch the swarm respond on every page. Inject faults mid-run to test recovery."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-4">
          <h2 className="text-sm font-semibold">Scenarios</h2>
          <div className="mt-3 space-y-2">
            {SCENARIOS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelected(s.id)}
                className={`w-full rounded-lg border p-3 text-left transition-colors ${
                  selected === s.id
                    ? 'border-cyan-400/50 bg-cyan-500/5'
                    : 'border-navy-700 hover:border-navy-500'
                }`}
              >
                <p className="text-sm font-medium text-slate-200">{s.name}</p>
                <p className="text-xs text-cyan-300/80">{s.tagline}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{s.description}</p>
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button className="btn-primary flex-1" onClick={() => launchScenario(selected)} disabled={running}>
              <Play className="h-4 w-4" /> Launch selected scenario
            </button>
            <button className="btn-ghost" onClick={resetSimulation} title="Reset the world and all missions">
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
          </div>
          {activeDef && (
            <p className="mt-3 text-xs text-amber-300">
              Running: {activeDef.name}. Missions appear in Mission Control; agents report in the Control Room.
            </p>
          )}
        </section>

        <section className="panel p-4">
          <h2 className="text-sm font-semibold">What-If Disaster Predictor</h2>
          <p className="mt-1 text-xs text-slate-500">
            Changes rebuild the world and re-run a full agent assessment cycle immediately.
          </p>
          <div className="mt-4 space-y-4">
            <Slider
              icon={<Swords className="h-4 w-4 text-cyan-300" />}
              label="Disaster severity escalation"
              value={params.severityBoost}
              min={0} max={2} step={1}
              format={(v) => (v === 0 ? 'baseline' : `+${v} level(s)`)}
              onChange={(v) => updateParams({ severityBoost: v })}
            />
            <Slider
              icon={<Users className="h-4 w-4 text-cyan-300" />}
              label="People affected"
              value={params.affectedMultiplier}
              min={0.5} max={2.5} step={0.1}
              format={(v) => `${Math.round(v * 100)}% of baseline`}
              onChange={(v) => updateParams({ affectedMultiplier: v })}
            />
            <Slider
              icon={<Car className="h-4 w-4 text-cyan-300" />}
              label="Fleet size"
              value={params.vehicleCount}
              min={2} max={10} step={1}
              format={(v) => `${v} vehicles`}
              onChange={(v) => updateParams({ vehicleCount: v })}
            />
            <Slider
              icon={<Construction className="h-4 w-4 text-cyan-300" />}
              label="Roads open"
              value={params.roadsOpenPct}
              min={20} max={100} step={20}
              format={(v) => `${v}%`}
              onChange={(v) => updateParams({ roadsOpenPct: v })}
            />
          </div>
          <div className="mt-4 rounded-lg border border-navy-700 bg-navy-800/40 p-3 text-xs text-slate-400">
            <p className="font-medium text-slate-300">Current run</p>
            <p className="mt-1">
              Missions {world.missions.length} · allocations {world.allocations.length} ·
              warehouses online {world.warehouses.filter((w) => w.operational).length}/{world.warehouses.length} ·
              roads closed {world.roads.filter((r) => r.status !== 'open').length}
            </p>
          </div>
        </section>
      </div>

      <section className="panel mt-6 p-4">
        <h2 className="text-sm font-semibold">Mid-run fault injection</h2>
        <p className="mt-1 text-xs text-slate-500">
          Prove the swarm recovers on its own: break an active vehicle or close a road and watch reassignment and route recovery happen without human input.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {enRoute.length === 0 && (
            <p className="text-xs text-slate-500">
              No vehicle currently en route. Launch a scenario first — {activeDef ? 'missions are still being dispatched' : ''}.
            </p>
          )}
          {enRoute.map((v) => (
            <button key={v.id} className="btn-danger" onClick={() => breakVehicle(v.id)}>
              <AlertOctagon className="h-4 w-4" /> Break down {v.id}
            </button>
          ))}
          {world.roads
            .filter((r) => r.status === 'open')
            .slice(0, 3)
            .map((r) => (
              <button key={r.id} className="btn-ghost" onClick={() => blockRoad(r.id)}>
                <Construction className="h-4 w-4" /> Close {r.name}
              </button>
            ))}
          {running && (
            <button className="btn-success ml-auto" onClick={finishRun}>
              <Timer className="h-4 w-4" /> End run & verify deliveries
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function Slider({
  icon, label, value, min, max, step, format, onChange,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-center gap-2 text-xs font-medium text-slate-300">
        {icon} {label}
        <span className="ml-auto tabular-nums text-cyan-300">{format(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-cyan-400"
      />
    </label>
  );
}
