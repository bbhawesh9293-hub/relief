import type { Priority, Severity } from '@/engine/types';

export const severityColor: Record<Severity, string> = {
  LOW: '#34d399',
  MODERATE: '#fbbf24',
  HIGH: '#fb923c',
  CRITICAL: '#f87171',
};

export const priorityColor: Record<Priority, string> = {
  LOW: '#94a3b8',
  MEDIUM: '#38bdf8',
  HIGH: '#fb923c',
  CRITICAL: '#f87171',
};

export const phaseColor: Record<string, string> = {
  DETECT: '#38bdf8',
  ANALYSE: '#a78bfa',
  COORDINATE: '#fbbf24',
  OPTIMISE: '#34d399',
  DISPATCH: '#fb923c',
  VERIFY: '#22d3ee',
};

export function badgeClass(priority: Priority): string {
  switch (priority) {
    case 'CRITICAL':
      return 'badge bg-red-500/15 text-red-300 border border-red-500/30';
    case 'HIGH':
      return 'badge bg-orange-500/15 text-orange-300 border border-orange-500/30';
    case 'MEDIUM':
      return 'badge bg-sky-500/15 text-sky-300 border border-sky-500/30';
    default:
      return 'badge bg-slate-500/15 text-slate-300 border border-slate-500/30';
  }
}

export function severityBadge(sev: Severity): string {
  switch (sev) {
    case 'CRITICAL':
      return 'badge bg-red-500/15 text-red-300 border border-red-500/30';
    case 'HIGH':
      return 'badge bg-orange-500/15 text-orange-300 border border-orange-500/30';
    case 'MODERATE':
      return 'badge bg-amber-500/15 text-amber-300 border border-amber-500/30';
    default:
      return 'badge bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
  }
}

export function statusBadge(status: string): string {
  switch (status) {
    case 'completed':
      return 'badge bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
    case 'failed':
    case 'breakdown':
      return 'badge bg-red-500/15 text-red-300 border border-red-500/30';
    case 'en_route':
    case 'dispatched':
      return 'badge bg-cyan-500/15 text-cyan-300 border border-cyan-500/30';
    case 'loading':
    case 'approved':
      return 'badge bg-sky-500/15 text-sky-300 border border-sky-500/30';
    case 'pending_approval':
      return 'badge bg-amber-500/15 text-amber-300 border border-amber-500/30';
    case 'rejected':
      return 'badge bg-slate-500/15 text-slate-400 border border-slate-500/30';
    case 'idle':
      return 'badge bg-emerald-500/10 text-emerald-300 border border-emerald-500/25';
    default:
      return 'badge bg-navy-700/40 text-slate-300 border border-navy-600';
  }
}

export function timeAgo(ts: number): string {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  return `${m}m ago`;
}

export const SUPPLY_LABEL: Record<string, string> = {
  food: 'Food',
  water: 'Drinking Water',
  medicine: 'Medicines',
  blankets: 'Blankets',
  kits: 'Emergency Kits',
};
