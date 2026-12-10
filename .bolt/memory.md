# Project memory

## Product intent & audience

- **RELIEF-X**: hackathon project simulating a collaborative autonomous AI ecosystem for disaster relief coordination — not just a dashboard. Seven specialised agents (Disaster Intelligence, Supply Chain, Fleet, Route, Resource Negotiation, Mission Commander, Delivery Verification) coordinated via a central orchestrator across six phases: Detect → Analyse → Coordinate → Optimise → Dispatch → Verify.
- Audience: hackathon judges (dedicated ~4-minute scripted Demo Mode) and evaluators of technical depth, genuine multi-agent collaboration, explainability, and social impact.
- Four launch scenarios: Major Flood, Cyclone, Supply Chain Failure, Live Mission Failure (fault injection: vehicle breakdown, road closure, warehouse offline). Plus What-If Predictor sliders that rebuild world state and re-run assessment.
- Strict separation: simulated autonomous dispatch vs real-world dispatch — never place real orders or issue real instructions without explicit authorisation; human-in-the-loop approve/reject/reassign in Mission Control.
- Must work fully without Gemini API or external API keys: decisions use transparent rule-based reasoning, with optional Gemini for reasoning; external APIs (OSRM, Open-Meteo) fall back to clearly labelled simulated data.

## Brand personality & voice

- Professional, mission-control tone: calm, precise, credible — like an aerospace operations system.
- Every major decision must be explainable in plain language (e.g., "Zone A received priority because severity is CRITICAL, water stock insufficient, 2,400 people affected").

## Visual design & UX direction

- Emergency operations command-centre aesthetic: dark navy background, deep charcoal panels; cyan/electric-blue highlights; orange = warnings, red = critical, green = success.
- Clean typography (Inter), subtle animations, smooth transitions, responsive layout. Avoid: gradients, glow effects, generic AI landing-page looks, overloaded dashboards, fake stats, non-functional buttons, placeholder charts.
- Live map: dark-themed Leaflet with severity-based zone markers, distinct marker styles per category (zones, warehouses, suppliers, vehicles, destinations), moving vehicles, blue recommended routes, orange blocked roads.
- Analytics uses Recharts (swarm-vs-baseline comparisons). Eight routed pages: Command Centre, Live Map, Agent Control Room (agent cards + live event timeline), Supply Chain (resource-auction scoreboard), Fleet, Mission Control, Simulation Lab, Analytics, plus Demo Mode overlay (bottom-right button).

## Decisions, constraints & rationale

- Framework: Vite + React, JSX, Tailwind, lucide-react icons; `@/` path alias for imports. Deployed as a web app — backend simulation engine (agents, orchestrator, event stream) runs client-side instead of a separate Node/Socket.IO server, with Supabase persisting agent messages, missions, and simulation runs (keeps architecture equivalent, demo inspectable post-run).
- Agents emit structured messages (task, decision, reasoning, priority, confidence); simulation logic separated from AI reasoning; agents modular/independently testable.
- Sample world data: 5 emergency zones, 4 warehouses, 6 suppliers, 10 vehicles, multiple missions, varied severity levels — realistic and internally consistent.
- Security/reliability: input validation, API error handling, env vars for secrets (never exposed client-side), basic commander auth, loading/error states, decision logging.
- Build was debugged through cascading TypeScript issues (WorldState type moved to shared `types.ts` to fix implicit-any errors); mission-status persistence wired into orchestrator callbacks.

## Open questions & assumptions

- If the project later moves to a real backend, Socket.IO and server-side orchestration may replace the in-app engine — architecture should stay portable.
- Gemini integration is optional/degradeable; confirm judges' environment has no API keys.
- Exact agent reasoning rules may need tuning against scenario outcomes so decisions look convincing in the Demo Mode script (breakdown → auto reassignment → route recovery → verification → analytics).