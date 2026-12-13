import { Atom, CheckCircle2, History, MapPin, Navigation, Play, Save, ShieldCheck, XCircle } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { ConstraintPanel, OptimizationHistory, ProcessingPanel, QuantumLabel, SimulationNotice } from "../../components/coordinator/OptimizationShared";
import { Button, Card, Modal, SelectField } from "../../components/ui";
import { SelangorSchematicBase } from "../../components/coordinator/OperationalMap";
import {
  isRunOutdated,
  optimizeRoutes,
  routeSegments,
  type ApprovedRouteRecord,
  type OptimizationContext,
  type OptimizationRun,
  type TransportMode,
} from "../../services/optimization";
import { useAppState } from "../../state/AppState";

const modes = ["Responder Deployment", "Civilian Evacuation", "Resource Transportation"];
const transportModes: TransportMode[] = ["Rescue vehicle", "Standard vehicle", "Rescue boat", "On-foot evacuation"];

export default function EvacuationRouteOptimization() {
  const state = useAppState();
  const [params] = useSearchParams();
  const initialIncident = params.get("incident") ?? state.requests.find((item) => !["Resolved", "Closed", "Cancelled"].includes(item.status))?.id ?? "";
  const [planningMode, setPlanningMode] = useState("Responder Deployment");
  const [incidentId, setIncidentId] = useState(initialIncident);
  const [origin, setOrigin] = useState("Shah Alam Operations Base");
  const [destination, setDestination] = useState(initialIncident);
  const [transportMode, setTransportMode] = useState<TransportMode>("Rescue vehicle");
  const [objectives, setObjectives] = useState({ travelTime: 4, distance: 3, hazardAvoidance: 5, recentVerification: 4, shelterSuitability: 3 });
  const [forecastLayer, setForecastLayer] = useState(false);
  const [run, setRun] = useState<OptimizationRun | null>(null);
  const [selectedSolution, setSelectedSolution] = useState("");
  const [step, setStep] = useState(-1);
  const [notes, setNotes] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const timer = useRef<number | null>(null);
  const incident = state.requests.find((item) => item.id === incidentId);

  const context: OptimizationContext = useMemo(() => ({
    requests: state.requests,
    resources: state.resources,
    responders: state.responders,
    teams: state.teams,
    shelters: state.shelters,
    assignmentIds: state.assignments.map((item) => item.id),
    forecastScenario: state.forecastScenario,
    forecastHorizon: state.forecastHorizon,
  }), [state.requests, state.resources, state.responders, state.teams, state.shelters, state.assignments, state.forecastScenario, state.forecastHorizon]);
  const candidate = run?.candidates.find((item) => item.id === selectedSolution);
  const route = candidate?.routeProposal;
  const selectedShelter = state.shelters.find((item) => item.id === destination);
  const shelterInvalid = planningMode === "Civilian Evacuation" && (!selectedShelter || ["Closed", "Temporarily Unavailable"].includes(selectedShelter.status) || selectedShelter.capacity - selectedShelter.occupancy < (incident?.peopleAffected ?? 1));
  const routeInvalid = !route || route.accessibility === "Excluded" || candidate?.constraints.some((item) => item.type === "Hard" && item.status === "Failed") || shelterInvalid;

  const runOptimization = () => {
    setFeedback("");
    if (!incident) { setFeedback("Select an incident context."); return; }
    if (!origin || !destination) { setFeedback("Select an origin and destination."); return; }
    setStep(0);
    let current = 0;
    timer.current = window.setInterval(() => {
      current += 1;
      setStep(current);
      if (current >= 5) {
        if (timer.current) window.clearInterval(timer.current);
        const destinationLabel = state.shelters.find((item) => item.id === destination)?.name ?? state.requests.find((item) => item.id === destination)?.location ?? destination;
        const generated = optimizeRoutes(`QRT-${Date.now()}`, incident, origin, destinationLabel, transportMode, objectives, context);
        state.saveOptimizationRun(generated);
        setRun(generated);
        setSelectedSolution(generated.selectedSolutionId ?? generated.candidates.find((item) => item.routeProposal?.accessibility !== "Excluded")?.id ?? generated.candidates[0]?.id ?? "");
        setStep(-1);
      }
    }, 260);
  };
  const cancel = () => { if (timer.current) window.clearInterval(timer.current); setStep(-1); setFeedback("Route optimization cancelled. No route record was created."); };
  const approve = () => {
    if (!run || !route || !incident) return;
    if (isRunOutdated(run, context)) { setFeedback("Accessibility or operational inputs changed. Regenerate routes before approval."); setApproveOpen(false); return; }
    if (routeInvalid) { setFeedback("The selected route violates a mandatory closure, compatibility or destination constraint."); setApproveOpen(false); return; }
    const assignment = state.assignments.find((item) => item.requestId === incident.id && ["Approved", "En route", "On scene"].includes(item.status));
    const record: ApprovedRouteRecord = {
      id: `APR-${route.routeId}-${Date.now()}`,
      runId: run.id,
      incidentId: incident.id,
      assignmentId: assignment?.id,
      origin,
      destination: state.shelters.find((item) => item.id === destination)?.name ?? destination,
      mode: transportMode,
      segmentIds: route.segmentIds,
      distanceKm: route.distanceKm,
      minutes: route.minutes,
      restrictions: route.hazards,
      forecastContext: forecastLayer ? `${state.forecastScenario} · ${state.forecastHorizon}` : undefined,
      notes,
      approvedBy: "USR-002",
      approvedAt: new Date().toISOString(),
      status: "Approved",
    };
    state.approveRoute(record);
    state.updateOptimizationRun(run.id, { status: "Approved", selectedSolutionId: selectedSolution, responsibleCoordinator: "USR-002", approvedAt: record.approvedAt });
    setRun({ ...run, status: "Approved", selectedSolutionId: selectedSolution });
    setFeedback(`Route ${record.id} approved and linked to ${incident.id}.`);
    setApproveOpen(false);
  };

  const originOptions = [
    "Shah Alam Operations Base",
    ...state.responders.filter((item) => item.status === "Available").slice(0, 8).map((item) => `${item.id} · ${item.callSign} location`),
    ...[...new Set(state.resources.map((item) => item.location))],
  ];

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Evacuation Routes" }]} />
      <div className="flex flex-wrap items-start justify-between gap-4"><div><QuantumLabel /><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Evacuation Route Optimization</h1><p className="mt-1 text-sm text-slate-500">Identify suitable operational routes while considering flood conditions and access restrictions.</p></div><div className="flex gap-2"><Button variant="secondary" icon={History} onClick={() => setHistoryOpen(true)}>Saved Route Plans</Button><Button icon={Play} onClick={runOptimization}>New Route Plan</Button></div></div>
      <SimulationNotice />
      {feedback && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm font-semibold text-blue-700">{feedback}</div>}
      {step >= 0 ? <ProcessingPanel step={step} onCancel={cancel} /> : <>
        <Card className="p-5"><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5"><SelectField label="Planning mode" value={planningMode} onChange={(event) => { setPlanningMode(event.target.value); if (event.target.value === "Civilian Evacuation") setDestination(state.shelters[0]?.id ?? ""); }}>{modes.map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField label="Incident context" value={incidentId} onChange={(event) => { setIncidentId(event.target.value); if (planningMode !== "Civilian Evacuation") setDestination(event.target.value); }}>{state.requests.filter((item) => !["Closed", "Cancelled"].includes(item.status)).map((item) => <option key={item.id} value={item.id}>{item.id} · {item.area}</option>)}</SelectField><SelectField label="Origin" value={origin} onChange={(event) => setOrigin(event.target.value)}>{originOptions.map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField label="Destination" value={destination} onChange={(event) => setDestination(event.target.value)}>{planningMode === "Civilian Evacuation" ? state.shelters.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.capacity - item.occupancy} spaces</option>) : state.requests.filter((item) => !["Closed", "Cancelled"].includes(item.status)).map((item) => <option key={item.id} value={item.id}>{item.id} · {item.location}</option>)}</SelectField><SelectField label="Transport mode" value={transportMode} onChange={(event) => setTransportMode(event.target.value as TransportMode)}>{transportModes.map((item) => <option key={item}>{item}</option>)}</SelectField></div>{shelterInvalid && <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">The selected shelter is unavailable or does not have capacity for {incident?.peopleAffected ?? 1} evacuees.</div>}</Card>
        <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <Card className="relative h-[430px] overflow-hidden bg-slate-100">
            <SelangorSchematicBase showFlood showPredicted={forecastLayer} />
            <div className="absolute left-[12%] top-[62%] grid size-10 place-items-center rounded-full bg-slate-900 text-white shadow-lg"><Navigation size={18} /></div>
            <div className="absolute right-[12%] top-[22%] grid size-10 place-items-center rounded-full bg-blue-600 text-white shadow-lg"><MapPin size={18} /></div>
            <div className={`absolute left-[19%] top-[55%] h-1 w-[63%] origin-left -rotate-[28deg] ${route?.accessibility === "Excluded" ? "border-t-4 border-dashed border-red-500 bg-transparent" : selectedSolution.includes("DIRECT") ? "border-t-4 border-dashed border-teal-600 bg-transparent" : "bg-blue-600"}`} />
            <div className="absolute left-[42%] top-[28%] h-1 w-[34%] rotate-[16deg] border-t-4 border-dashed border-red-400" />
            {forecastLayer && <span className="absolute right-4 top-4 rounded-full border border-teal-200 bg-white/90 px-3 py-1 text-[9px] font-bold text-teal-700">ASI predicted extent · {state.forecastHorizon}</span>}
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-3 rounded-lg bg-white/95 p-3 text-[10px] shadow"><span className="font-bold text-blue-700">━━ Recommended</span><span className="font-bold text-teal-700">┅┅ Alternative</span><span className="font-bold text-red-700">┅✕ Blocked</span><span className="font-bold text-indigo-700">▧ Predicted condition</span></div>
            <div className="absolute left-4 top-4 rounded-lg bg-white/95 p-3 text-[10px] shadow"><strong>Shah Alam–Klang route schematic</strong><br />Simulated conditions · not verified field navigation</div>
          </Card>
          <Card className="p-5"><div className="text-sm font-bold">Route objectives and scenario layers</div><div className="mt-5 space-y-4">{Object.entries(objectives).map(([key, value]) => <label key={key} className="block"><span className="flex justify-between text-xs font-semibold"><span>{key.replace(/([A-Z])/g, " $1")}</span><span>{value}/5</span></span><input type="range" min="1" max="5" value={value} onChange={(event) => setObjectives((current) => ({ ...current, [key]: Number(event.target.value) }))} className="mt-2 w-full accent-blue-600" /></label>)}</div><label className="mt-5 flex items-start gap-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs"><input type="checkbox" checked={forecastLayer} onChange={(event) => setForecastLayer(event.target.checked)} className="mt-0.5 accent-indigo-600" /><span><strong>ASI Predicted Flood Extent</strong><br />Compare against {state.forecastScenario}, {state.forecastHorizon}. Predicted restrictions are not confirmed closures.</span></label><Button variant="ghost" className="mt-3 w-full" onClick={() => setObjectives({ travelTime: 4, distance: 3, hazardAvoidance: 5, recentVerification: 4, shelterSuitability: 3 })}>Reset Defaults</Button></Card>
        </div>
        <div className="flex justify-end"><Button icon={Play} onClick={runOptimization}>Optimize Routes</Button></div>
      </>}

      {run && step < 0 && <div className="space-y-5">
        {isRunOutdated(run, context) && run.status !== "Approved" && <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-800">Route inputs have changed. Refresh and regenerate before approval.</div>}
        <div className="grid gap-4 xl:grid-cols-3">{run.candidates.map((item) => { const proposal = item.routeProposal!; const excluded = proposal.accessibility === "Excluded"; return <button key={item.id} disabled={excluded} onClick={() => setSelectedSolution(item.id)} className={`rounded-xl border bg-white p-4 text-left ${selectedSolution === item.id ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"} ${excluded ? "cursor-not-allowed opacity-65" : ""}`}><div className="flex justify-between gap-2"><div><div className="text-[10px] font-bold uppercase text-blue-600">{proposal.routeId}</div><div className="mt-1 text-sm font-bold">{proposal.name}</div></div>{excluded ? <XCircle size={18} className="text-red-600" /> : <CheckCircle2 size={18} className="text-green-600" />}</div><div className="mt-3 grid grid-cols-2 gap-2 text-xs"><span>{proposal.distanceKm} km</span><span>~{proposal.minutes} min</span><span>{proposal.mode}</span><span>{proposal.accessibility}</span></div><div className="mt-3 text-[10px] text-slate-500">{proposal.hazards.length ? `Hazards: ${proposal.hazards.join(", ")}` : "No recorded hazards"}{proposal.violations.length ? ` · ${proposal.violations.join(", ")}` : ""}</div></button>; })}</div>
        {candidate && route && <>
          <div className="grid gap-4 xl:grid-cols-2"><ConstraintPanel run={run} candidateId={selectedSolution} /><Card className="p-5"><div className="text-sm font-bold">Route details and baseline comparison</div><p className="mt-3 text-xs leading-5 text-slate-600">{route.rationale}</p><div className="mt-4 space-y-2">{route.segmentIds.map((id, index) => { const segment = routeSegments.find((item) => item.id === id); return <div key={id} className="flex gap-3 rounded-lg bg-slate-50 p-3 text-xs"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-100 font-bold text-blue-700">{index + 1}</span><div><strong>{segment?.name}</strong><div className="mt-1 text-[10px] text-slate-500">{segment?.distanceKm} km · {segment?.minutes} min · {segment?.accessibility} · observed {segment?.observedAt.slice(11, 16)} MYT</div></div></div>; })}</div><div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"><strong>Shortest-distance baseline:</strong> RTE-SHORTEST-EXCLUDED is 6.8 km but crosses a confirmed closed segment, so it is displayed as excluded and cannot be approved.</div></Card></div>
          <label className="block rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700">Coordinator route notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-2 h-20 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" placeholder="Staging, verification or handover instructions" /></label>
          <div className="flex justify-end gap-2"><Button variant="secondary" icon={Save} onClick={() => { state.updateOptimizationRun(run.id, { selectedSolutionId: selectedSolution }); setFeedback("Route draft saved for review."); }}>Save Draft</Button><Button variant="danger" onClick={() => { state.updateOptimizationRun(run.id, { status: "Rejected" }); setRun({ ...run, status: "Rejected" }); setFeedback("Route plan rejected."); }}>Reject Plan</Button><Button icon={ShieldCheck} disabled={Boolean(routeInvalid) || run.status === "Approved"} onClick={() => setApproveOpen(true)}>Approve Route</Button></div>
        </>}
      </div>}

      <Modal open={approveOpen} title="Approve operational route?" onClose={() => setApproveOpen(false)}><p className="text-sm leading-6 text-slate-600">The selected route will be revalidated and linked to {incident?.id}. This creates an operational route record but does not start mobile navigation or deploy responders.</p><div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{route?.name} · {route?.distanceKm} km · ~{route?.minutes} min · {route?.mode}<br />Restrictions: {route?.hazards.join(", ") || "None recorded"}<br />Forecast context: {forecastLayer ? `${state.forecastScenario}, ${state.forecastHorizon}` : "Current simulated conditions only"}</div><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setApproveOpen(false)}>Continue Reviewing</Button><Button onClick={approve}>Confirm Route Approval</Button></div></Modal>
      <OptimizationHistory open={historyOpen} onClose={() => setHistoryOpen(false)} runs={state.optimizationRuns.filter((item) => item.category === "Route Planning")} context={context} onDuplicate={(previous) => { setIncidentId(previous.incidentIds[0] ?? incidentId); setObjectives(previous.objectives as typeof objectives); if (previous.context?.mode) setTransportMode(previous.context.mode as TransportMode); setHistoryOpen(false); setFeedback("Route configuration restored. Generate fresh candidates using current restrictions."); }} />
    </div>
  );
}
