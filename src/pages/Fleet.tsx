import { Fuel, Gauge, MapPin, Wrench } from 'lucide-react';
import { useRelief } from '@/state/ReliefContext';
import { PageHeader } from '@/components/ui';
import { statusBadge } from '@/lib/format';

export default function Fleet() {
  const { world } = useRelief();

  return (
    <div>
      <PageHeader
        title="Fleet Management"
        description="Live vehicle readiness, assignments and movement. Vehicles progress along their route each simulation tick; the Fleet Intelligence Agent holds back anything below 30% fuel."
      />

      <div className="panel overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-navy-700/60">
              <th className="table-th">Vehicle</th>
              <th className="table-th">Type</th>
              <th className="table-th">Base</th>
              <th className="table-th">Capacity</th>
              <th className="table-th">Fuel</th>
              <th className="table-th">Status</th>
              <th className="table-th">Mission</th>
              <th className="table-th">Progress / ETA</th>
            </tr>
          </thead>
          <tbody>
            {world.vehicles.map((v) => {
              const m = world.missions.find((x) => x.id === v.missionId);
              return (
                <tr key={v.id} className="border-b border-navy-800/60 last:border-0">
                  <td className="table-td font-medium text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-500" /> {v.name}
                    </span>
                  </td>
                  <td className="table-td capitalize">{v.kind}</td>
                  <td className="table-td text-xs text-slate-400">{v.homeBase}</td>
                  <td className="table-td tabular-nums">{v.capacityUnits}</td>
                  <td className="table-td">
                    <span className="inline-flex items-center gap-1.5">
                      <Fuel className={`h-3.5 w-3.5 ${v.fuelPct < 30 ? 'text-red-400' : v.fuelPct < 50 ? 'text-amber-400' : 'text-emerald-400'}`} />
                      <span className="tabular-nums">{v.fuelPct}%</span>
                    </span>
                  </td>
                  <td className="table-td"><span className={statusBadge(v.status)}>{v.status.replace('_', ' ')}</span></td>
                  <td className="table-td text-xs text-slate-400">
                    {m ? `${m.id} → ${m.zoneName}` : '—'}
                  </td>
                  <td className="table-td">
                    {v.status === 'en_route' || v.status === 'loading' ? (
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded bg-navy-700">
                          <div
                            className="h-full rounded bg-cyan-400 transition-all duration-500"
                            style={{ width: `${v.progress}%` }}
                          />
                        </div>
                        <span className="text-xs tabular-nums text-slate-400">
                          {m ? `${m.etaMinutes}m` : ''}
                        </span>
                      </div>
                    ) : v.status === 'breakdown' ? (
                      <span className="inline-flex items-center gap-1 text-xs text-red-300">
                        <Wrench className="h-3.5 w-3.5" /> awaiting recovery
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Gauge className="h-3.5 w-3.5" /> ready
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
