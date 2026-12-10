import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import CommandCentre from '@/pages/CommandCentre';
import LiveMap from '@/pages/LiveMap';
import AgentRoom from '@/pages/AgentRoom';
import SupplyChain from '@/pages/SupplyChain';
import Fleet from '@/pages/Fleet';
import MissionControl from '@/pages/MissionControl';
import SimulationLab from '@/pages/SimulationLab';
import Analytics from '@/pages/Analytics';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<CommandCentre />} />
        <Route path="map" element={<LiveMap />} />
        <Route path="agents" element={<AgentRoom />} />
        <Route path="supply" element={<SupplyChain />} />
        <Route path="fleet" element={<Fleet />} />
        <Route path="missions" element={<MissionControl />} />
        <Route path="simulation" element={<SimulationLab />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
