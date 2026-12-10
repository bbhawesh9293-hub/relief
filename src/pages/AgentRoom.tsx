import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { Bot, CircleDot, Cpu, GitBranch } from 'lucide-react';
import { useRelief } from '@/state/ReliefContext';
import { PageHeader, EmptyHint } from '@/components/ui';
import { badgeClass, phaseColor, timeAgo } from '@/lib/format';

export default function AgentRoom() {
  const { agents, messages } = useRelief();
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    feedRef.current?.scrollTo({ top: 0 });
  }, [messages.length]);

  return (
    <div>
      <PageHeader
        title="AI Agent Control Room"
        description="All seven agents run as one coordinated system through the orchestrator: Detect → Analyse → Coordinate → Optimise → Dispatch → Verify. Each message below is a structured hand-off between agents."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {agents.map((a) => (
          <motion.div
            key={a.id}
            layout
            className={`panel p-4 ${a.status === 'alert' ? 'ring-1 ring-red-500/40' : a.status === 'working' ? 'ring-1 ring-cyan-500/25' : ''}`}
          >
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-800 ring-1 ring-navy-600">
                <Bot className={`h-4 w-4 ${a.status === 'alert' ? 'text-red-300' : a.status === 'working' ? 'text-cyan-300' : 'text-slate-400'}`} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-200">{a.name.replace(' Agent', '')}</p>
                <p className="truncate text-xs text-slate-500">{a.role}</p>
              </div>
              <span
                className={`ml-auto h-2 w-2 rounded-full ${a.status === 'alert' ? 'animate-pulse bg-red-400' : a.status === 'working' ? 'animate-pulse bg-cyan-400' : 'bg-slate-600'}`}
                title={a.status}
              />
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              <p className="text-slate-500">
                <span className="text-slate-400">Task:</span> {a.currentTask}
              </p>
              <p className="text-slate-500">
                <span className="text-slate-400">Latest decision:</span>{' '}
                <span className="text-slate-300">{a.lastDecision}</span>
              </p>
              <p className="flex items-center gap-1.5 text-slate-500">
                <CircleDot className="h-3 w-3 text-emerald-400" /> Online · {a.messages.length} messages
              </p>
            </div>
          </motion.div>
        ))}

        <div className="panel p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 ring-1 ring-cyan-500/30">
              <Cpu className="h-4 w-4 text-cyan-300" />
            </span>
            <div>
              <p className="text-sm font-medium text-slate-200">Orchestrator</p>
              <p className="text-xs text-slate-500">Event bus · phase sequencing</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Sequences the six phases, resolves conflicts between agent recommendations, and records every decision with reasoning and confidence.
          </p>
        </div>
      </div>

      <div className="mt-6 panel">
        <div className="panel-header">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <GitBranch className="h-4 w-4 text-cyan-400" /> Live event timeline
          </h2>
          <span className="text-xs text-slate-500">{messages.length} events</span>
        </div>
        {messages.length === 0 ? (
          <EmptyHint text="The timeline fills as agents report. Launch a scenario in the Simulation Lab to watch the swarm coordinate." />
        ) : (
          <div ref={feedRef} className="max-h-[520px] overflow-y-auto">
            <ul className="divide-y divide-navy-700/50">
              <AnimatePresence initial={false}>
                {[...messages].reverse().map((m) => (
                  <motion.li
                    key={m.id}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-200">{m.agentName}</span>
                      <span
                        className="badge border"
                        style={{
                          color: phaseColor[m.phase],
                          borderColor: `${phaseColor[m.phase]}55`,
                          background: `${phaseColor[m.phase]}14`,
                        }}
                      >
                        {m.phase}
                      </span>
                      <span className={badgeClass(m.priority)}>{m.priority}</span>
                      <span className="ml-auto text-[11px] text-slate-500">
                        confidence {Math.round(m.confidence * 100)}% · {timeAgo(m.ts)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-300">{m.decision}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">{m.reasoning}</p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
