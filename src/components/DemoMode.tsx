import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, FlaskConical, Play, X } from 'lucide-react';
import { useRelief } from '@/state/ReliefContext';

interface Step {
  title: string;
  script: string;
  action?: () => void;
  delayMs?: number;
}

export function DemoMode() {
  const { launchScenario, breakVehicle, blockRoad, finishRun, world, running } = useRelief();
  const [open, setOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'running'>('idle');
  const firedRef = useRef<string | null>(null);

  const steps: Step[] = [
    {
      title: '1 · Command Centre baseline',
      script:
        'The Command Centre shows the standby world: five zones, four warehouses, ten vehicles. Nothing here is hard-coded — every number below comes from live agent state.',
    },
    {
      title: '2 · Launch the Major Flood scenario',
      script:
        'Launch Scenario A. Three districts escalate to CRITICAL, two major roads block, and the Central Relief Depot loses most of its drinking water.',
      action: () => launchScenario('flood'),
      delayMs: 2500,
    },
    {
      title: '3 · Agents detect and negotiate',
      script:
        'Watch the Agent Control Room: the Disaster Agent grades severity, the Supply Agent finds the water shortage, the Negotiation Agent auctions the constrained pool by priority score, and the Mission Commander issues missions with full reasoning.',
    },
    {
      title: '4 · Missions and safe routing',
      script:
        'Open Mission Control and the Live Map. Every mission shows why it was planned that way — nearest warehouse, fuel-qualified vehicle, and routes that avoid both blocked roads.',
    },
    {
      title: '5 · Inject a live failure',
      script:
        'Break an en-route vehicle. The Fleet Agent flags the breakdown, and a replacement vehicle is dispatched automatically with a recalculated route — no human input.',
      action: () => {
        const v = world.vehicles.find((x) => x.status === 'en_route');
        if (v) breakVehicle(v.id);
      },
      delayMs: 3000,
    },
    {
      title: '6 · Dynamic route recovery',
      script:
        'Close a road segment. The Route Agent rebuilds the graph, and active missions are reassessed immediately.',
      action: () => {
        const r = world.roads.find((x) => x.status === 'open');
        if (r) blockRoad(r.id);
      },
      delayMs: 2500,
    },
    {
      title: '7 · Verification and impact',
      script:
        'End the run: the Verification Agent confirms simulated deliveries and Analytics shows swarm versus baseline delivery times, success rate and population reached.',
      action: () => finishRun(),
      delayMs: 2000,
    },
  ];

  const runStepAction = useCallback((idx: number) => {
    const step = steps[idx];
    if (!step?.action) return;
    step.action();
  }, [world, launchScenario, breakVehicle, blockRoad, finishRun]);

  useEffect(() => {
    if (phase !== 'running') return;
    const step = steps[stepIdx];
    if (!step?.action) return;
    const key = `${stepIdx}`;
    if (firedRef.current === key) return;
    firedRef.current = key;
    const t = window.setTimeout(() => step.action?.(), 400);
    return () => window.clearTimeout(t);
  }, [stepIdx, phase, running, world.vehicles, world.roads]);

  const go = (dir: 1 | -1) => {
    firedRef.current = null;
    setStepIdx((i) => Math.min(steps.length - 1, Math.max(0, i + dir)));
  };

  const startDemo = () => {
    firedRef.current = null;
    setStepIdx(0);
    setPhase('running');
  };

  const step = steps[stepIdx];

  return (
    <>
      <button
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-cyan-500 px-4 py-3 text-sm font-semibold text-navy-950 shadow-lg shadow-cyan-500/25 transition hover:bg-cyan-400"
        onClick={() => { setOpen(true); startDemo(); }}
      >
        <Play className="h-4 w-4" /> Demo Mode
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-5 left-1/2 z-50 w-[min(560px,calc(100vw-2rem))] -translate-x-1/2"
          >
            <div className="panel border-cyan-500/30 bg-navy-900/95 p-4 shadow-2xl">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-cyan-300" />
                <p className="text-sm font-semibold text-slate-100">{step.title}</p>
                <button className="ml-auto text-slate-500 hover:text-slate-300" onClick={() => setOpen(false)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{step.script}</p>
              <div className="mt-3 flex items-center gap-2">
                <button className="btn-ghost !px-2.5" onClick={() => go(-1)} disabled={stepIdx === 0}>
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  className="btn-primary flex-1"
                  onClick={() => (stepIdx < steps.length - 1 ? (runStepAction(stepIdx), go(1)) : (runStepAction(stepIdx), setOpen(false)))}
                >
                  {stepIdx < steps.length - 1 ? 'Run this step & continue' : 'Finish demo'}
                </button>
                <button className="btn-ghost !px-2.5" onClick={() => go(1)} disabled={stepIdx === steps.length - 1}>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded bg-navy-700">
                <div
                  className="h-full rounded bg-cyan-400 transition-all duration-300"
                  style={{ width: `${((stepIdx + 1) / steps.length) * 100}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
