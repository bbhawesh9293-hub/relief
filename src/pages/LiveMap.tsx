import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import { divIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { useRelief } from '@/state/ReliefContext';
import { PageHeader } from '@/components/ui';
import { severityColor } from '@/lib/format';
import type { GeoPoint } from '@/engine/types';

function pinIcon(color: string, glyph: string, size = 26): ReturnType<typeof divIcon> {
  return divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:${size / 2}px;background:${color}22;border:2px solid ${color};display:flex;align-items:center;justify-content:center;font-size:11px;color:${color};font-weight:700;box-shadow:0 0 8px ${color}55">${glyph}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function Recenter({ center }: { center: GeoPoint }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], 8.5);
  }, [center, map]);
  return null;
}

const COLORS = {
  zone: '#f87171',
  warehouse: '#22d3ee',
  supplier: '#a78bfa',
  vehicle: '#34d399',
  route: '#38bdf8',
  blocked: '#fb923c',
};

export default function LiveMap() {
  const { world } = useRelief();
  const routes = world.missions
    .filter((m) => m.status === 'en_route' || m.status === 'approved' || m.status === 'dispatched' || m.status === 'completed')
    .map((m) => ({ id: m.id, pts: m.route.map((p) => [p.lat, p.lng] as [number, number]), name: m.id, eta: m.etaMinutes, status: m.status }));

  const blockedRoads = world.roads.filter((r) => r.status !== 'open');

  return (
    <div>
      <PageHeader
        title="Live Disaster Map"
        description="The emergency digital twin. Disaster zones scale with severity, vehicles move along their assigned routes, and blocked roads are drawn in orange. Route lines are the swarm's recommended safe corridors."
      />

      <div className="mb-4 flex flex-wrap gap-4 text-xs text-slate-400">
        {(
          ['Disaster zone', 'Warehouse', 'Supplier', 'Vehicle', 'Route', 'Blocked road'] as const
        ).map((label, i) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: Object.values(COLORS)[i] }}
            />
            {label}
          </span>
        ))}
      </div>

      <div className="panel overflow-hidden">
        <MapContainer
          center={[6.9, 80.2]}
          zoom={8.5}
          scrollWheelZoom
          style={{ height: 560, width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Recenter center={{ lat: 6.9, lng: 80.2 }} />

          {world.zones.map((z) => (
            <Circle
              key={`zc-${z.id}`}
              center={[z.position.lat, z.position.lng]}
              radius={12000 + z.riskScore * 250}
              pathOptions={{ color: severityColor[z.severity], fillColor: severityColor[z.severity], fillOpacity: 0.14, weight: 1.5 }}
            />
          ))}

          {world.zones.map((z) => (
            <Marker key={z.id} position={[z.position.lat, z.position.lng]} icon={pinIcon(severityColor[z.severity], z.severity[0])}>
              <Popup>
                <strong>{z.name}</strong><br />
                Severity: {z.severity} · risk {z.riskScore}<br />
                Affected: {z.populationAffected.toLocaleString()}<br />
                Camp: {z.campName}<br />
                Rainfall: {z.rainfallMm} mm
              </Popup>
            </Marker>
          ))}

          {world.warehouses.map((w) => (
            <Marker key={w.id} position={[w.position.lat, w.position.lng]} icon={pinIcon(w.operational ? COLORS.warehouse : '#64748b', 'W')}>
              <Popup>
                <strong>{w.name}</strong><br />
                {w.operational ? 'Operational' : 'OFFLINE'}<br />
                Stock: {w.inventory.reduce((a, i) => a + i.units, 0).toLocaleString()} units
              </Popup>
            </Marker>
          ))}

          {world.suppliers.map((s) => (
            <Marker key={s.id} position={[s.position.lat, s.position.lng]} icon={pinIcon(COLORS.supplier, 'S', 22)}>
              <Popup>
                <strong>{s.name}</strong><br />
                Lead time: {s.leadTimeHours} h · reliability {Math.round(s.reliability * 100)}%<br />
                Catalogue: {s.catalogue.join(', ')}
              </Popup>
            </Marker>
          ))}

          {world.vehicles.map((v) => {
            const mission = world.missions.find((m) => m.id === v.missionId);
            const dest = mission ? world.zones.find((z) => z.id === mission.zoneId) : null;
            const pos = v.status === 'en_route' && dest && mission
              ? {
                  lat: mission.route[0].lat + (dest.position.lat - mission.route[0].lat) * (v.progress / 100),
                  lng: mission.route[0].lng + (dest.position.lng - mission.route[0].lng) * (v.progress / 100),
                }
              : v.position;
            const color = v.status === 'breakdown' ? '#f87171' : v.status === 'en_route' ? '#34d399' : '#475569';
            return (
              <Marker key={v.id} position={[pos.lat, pos.lng]} icon={pinIcon(color, 'V', 20)}>
                <Popup>
                  <strong>{v.name}</strong> ({v.kind})<br />
                  Status: {v.status.replace('_', ' ')}<br />
                  Fuel: {v.fuelPct}% · capacity {v.capacityUnits}<br />
                  {mission ? `Mission ${mission.id} → ${mission.zoneName} (${v.progress}% travelled)` : 'Unassigned'}
                </Popup>
              </Marker>
            );
          })}

          {routes.map((r) => (
            <Polyline key={r.id} positions={r.pts} pathOptions={{ color: COLORS.route, weight: 3, dashArray: r.status === 'completed' ? '4 8' : undefined, opacity: 0.85 }}>
              <Popup>Mission {r.name} · ETA {r.eta} min · {r.status.replace('_', ' ')}</Popup>
            </Polyline>
          ))}

          {blockedRoads.map((r) => (
            <Polyline key={r.id} positions={[[r.from.lat, r.from.lng], [r.to.lat, r.to.lng]]} pathOptions={{ color: COLORS.blocked, weight: 4, dashArray: '2 8', opacity: 0.9 }}>
              <Popup><strong>{r.name}</strong><br />{r.status.toUpperCase()} — excluded from routing</Popup>
            </Polyline>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
