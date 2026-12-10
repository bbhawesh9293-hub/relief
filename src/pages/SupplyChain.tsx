import { PackageCheck, Warehouse, Truck } from 'lucide-react';
import { useRelief } from '@/state/ReliefContext';
import { PageHeader, EmptyHint } from '@/components/ui';
import { SUPPLY_LABEL, severityBadge } from '@/lib/format';
import type { SupplyKind } from '@/engine/types';

export default function SupplyChain() {
  const { world } = useRelief();

  const kinds: SupplyKind[] = ['water', 'food', 'medicine', 'blankets', 'kits'];
  const networkStock: Record<string, number> = {};
  for (const w of world.warehouses.filter((x) => x.operational)) {
    for (const i of w.inventory) {
      networkStock[i.kind] = (networkStock[i.kind] ?? 0) + i.units;
    }
  }

  const demandByKind: Record<string, number> = {};
  for (const a of world.allocations) {
    demandByKind[a.supplyKind] = (demandByKind[a.supplyKind] ?? 0) + a.unitsRequested;
  }

  const shortages = Object.entries(demandByKind)
    .map(([k, demand]) => ({ kind: k, demand, stock: networkStock[k] ?? 0 }))
    .filter((r) => r.demand > r.stock);

  return (
    <div>
      <PageHeader
        title="Supply Chain Management"
        description="Warehouse stock, supplier network and live shortage detection. Inventory changes as the Mission Commander commits stock to missions and returns it on rejection."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="panel lg:col-span-2">
          <div className="panel-header">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Warehouse className="h-4 w-4 text-cyan-400" /> Warehouse inventory
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-700/60">
                  <th className="table-th">Warehouse</th>
                  <th className="table-th">Region</th>
                  <th className="table-th">Status</th>
                  {kinds.map((k) => (
                    <th key={k} className="table-th">{SUPPLY_LABEL[k].split(' ')[0]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {world.warehouses.map((w) => (
                  <tr key={w.id} className={`border-b border-navy-800/60 last:border-0 ${!w.operational ? 'opacity-50' : ''}`}>
                    <td className="table-td font-medium text-slate-200">{w.name}</td>
                    <td className="table-td">{w.region}</td>
                    <td className="table-td">
                      <span className={w.operational ? severityBadge('LOW') : severityBadge('CRITICAL')}>
                        {w.operational ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    {kinds.map((k) => {
                      const item = w.inventory.find((i) => i.kind === k);
                      return (
                        <td key={k} className="table-td tabular-nums">{item?.units ?? 0}</td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <PackageCheck className="h-4 w-4 text-cyan-400" /> Shortage board
          </h2>
          {shortages.length === 0 ? (
            <EmptyHint text="No shortages detected against committed demand." />
          ) : (
            <ul className="mt-3 space-y-2">
              {shortages.map((s) => (
                <li key={s.kind} className="rounded-lg border border-orange-500/25 bg-orange-500/5 p-3 text-xs">
                  <p className="font-medium text-orange-300">{SUPPLY_LABEL[s.kind]} shortfall</p>
                  <p className="mt-1 text-slate-400">
                    Demand {s.demand.toLocaleString()} vs stock {s.stock.toLocaleString()} — the Resource
                    Negotiation Agent will cap grants and spread the pool across priority waves.
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel mt-6">
        <div className="panel-header">
          <h2 className="text-sm font-semibold">Supplier network</h2>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {world.suppliers.map((s) => (
            <div key={s.id} className="rounded-lg border border-navy-700 bg-navy-800/40 p-3">
              <p className="text-sm font-medium text-slate-200">{s.name}</p>
              <p className="mt-0.5 text-xs text-slate-500">{s.region} · lead {s.leadTimeHours} h</p>
              <p className="mt-1 text-xs text-slate-400">
                Supplies: {s.catalogue.map((c) => SUPPLY_LABEL[c]).join(', ')}
              </p>
              <p className="mt-1 text-xs text-cyan-300">Reliability {Math.round(s.reliability * 100)}%</p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel mt-6">
        <div className="panel-header">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Truck className="h-4 w-4 text-cyan-400" /> Allocation recommendations
          </h2>
          <span className="text-xs text-slate-500">from the Resource Negotiation Agent</span>
        </div>
        {world.allocations.length === 0 ? (
          <EmptyHint text="No allocations yet. Launch a scenario to trigger the resource auction." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-navy-700/60">
                  <th className="table-th">Zone</th>
                  <th className="table-th">Supply</th>
                  <th className="table-th">Requested</th>
                  <th className="table-th">Allocated</th>
                  <th className="table-th">Priority score</th>
                  <th className="table-th">Rationale</th>
                </tr>
              </thead>
              <tbody>
                {[...world.allocations].sort((a, b) => b.priorityScore - a.priorityScore).map((a) => (
                  <tr key={a.id} className="border-b border-navy-800/60 last:border-0">
                    <td className="table-td font-medium text-slate-200">{a.zoneName}</td>
                    <td className="table-td">{SUPPLY_LABEL[a.supplyKind]}</td>
                    <td className="table-td tabular-nums">{a.unitsRequested.toLocaleString()}</td>
                    <td className="table-td tabular-nums text-cyan-300">{a.unitsAllocated.toLocaleString()}</td>
                    <td className="table-td tabular-nums">{a.priorityScore}</td>
                    <td className="table-td max-w-md text-xs text-slate-400">{a.rationale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
