# RELIEF-X — Autonomous Emergency Response & Supply Chain Logistics Swarm

RELIEF-X is a working multi-agent disaster coordination platform. Seven specialised AI
agents detect disasters, audit supply, manage fleet readiness, plan safe routes,
auction scarce resources, issue coordinated relief missions and verify deliveries —
all through a central orchestrator with explainable reasoning on every decision.

## Core principle

Detect → Analyse → Coordinate → Optimise → Dispatch → Verify

## What actually runs

- **Agent swarm** — seven modular agents in `src/engine/agents.ts` exchange structured
  messages (agent, task, phase, decision, reasoning, priority, confidence, payload)
  through `src/engine/orchestrator.ts`, an event-driven simulation engine with a
  configurable tick loop. Agents run with or without any external AI API: decisions
  are produced by transparent rule-based reasoning, so the demo never depends on an
  unavailable key.
- **Four scenarios** — Major Flood, Cyclone Emergency, Supply Chain Failure and Live
  Mission Failure. Each mutates the world state (zones, roads, warehouses, vehicles)
  and forces genuine re-planning, not canned animations.
- **Mid-run fault injection** — break an en-route vehicle or close a road while the
  swarm is live; watch breakdown detection, autonomous reassignment and dynamic route
  recovery happen without human input.
- **What-If Predictor** — adjust severity, population, fleet size and road availability;
  the world rebuilds and a full agent assessment cycle re-runs immediately.
- **Human-in-the-loop** — Mission Control lets a commander approve, reject or reassign
  missions. This is a simulated dispatch only: no real orders are placed anywhere.
- **Persistence** — every agent message, mission and simulation run is logged to
  Supabase (tables `agent_events`, `missions`, `simulation_runs`) for post-demo audit.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Command Centre — live operational overview |
| `/map` | Live Disaster Map — digital twin with zones, routes, blocked roads, moving vehicles |
| `/agents` | AI Agent Control Room — all seven agents plus the live event timeline |
| `/supply` | Supply Chain Management — inventory, suppliers, shortages, allocations |
| `/fleet` | Fleet Management — readiness, fuel, assignments, progress |
| `/missions` | Mission Control — approve / reject / reassign with decision reasoning |
| `/simulation` | Simulation Lab — scenarios, What-If predictor, fault injection |
| `/analytics` | Analytics & Impact — swarm vs baseline, outcomes, coordination load |

## Demo Mode

Press the **Demo Mode** button (bottom-right) for a guided ~4-minute judge walkthrough:
baseline → flood launch → agent negotiation → mission routing → vehicle breakdown →
road closure recovery → verification and analytics.

## Stack

React 18 + Vite + TypeScript, Tailwind CSS, Framer Motion, React Router, Recharts,
Leaflet with OpenStreetMap tiles, Supabase for persistence.

## Running

The dev server starts automatically in Bolt. All data is simulation data; no API keys
are required. Map tiles load from OpenStreetMap.
