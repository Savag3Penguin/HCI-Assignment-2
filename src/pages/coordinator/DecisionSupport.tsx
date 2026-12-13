import { AlertTriangle, BrainCircuit, CheckCircle2, ChevronDown, ChevronUp, Clock3, RefreshCw, Scale, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, Modal, PriorityBadge, SelectField, StatusBadge } from "../../components/ui";
import { generateStrategies, type DecisionRecord } from "../../services/asi";
import { useAppState } from "../../state/AppState";

export default function DecisionSupport() {
  const state = useAppState();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialId = params.get("incident") ?? state.requests.find((item) => item.id === "REQ-001")?.id ?? state.requests[0]?.id ?? "";
  const [requestId, setRequestId] = useState(initialId);
  const [area, setArea] = useState("All affected areas");
  const [safetyWeight, setSafetyWeight] = useState(4);
  const [speedWeight, setSpeedWeight] = useState(4);
  const [resourceWeight, setResourceWeight] = useState(3);
  const [analysisVersion, setAnalysisVersion] = useState(0);
  const [expanded, setExpanded] = useState("");
  const [selected, setSelected] = useState("");
  const [custom, setCustom] = useState("");
  const [rationale, setRationale] = useState("");
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const request = state.requests.find((item) => item.id === requestId);
  const context = useMemo(() => ({ requests: state.requests, resources: state.resources, responders: state.responders, shelters: state.shelters, activities: state.activities }), [state.requests, state.resources, state.responders, state.shelters, state.activities]);
  const generated = useMemo(() => request ? generateStrategies(request, context, safetyWeight) : null, [request, context, safetyWeight, speedWeight, resourceWeight, analysisVersion]);
  const existingDecision = state.decisionRecords.find((item) => item.requestId === requestId);
  if (!request || !generated) return <Card className="p-8 text-center">Select an available incident to begin decision support.</Card>;
  const preferred = generated.strategies.find((item) => item.id === generated.preferredId)!;
  const selectedStrategy = generated.strategies.find((item) => item.id === selected);
  const availableResources = state.resources.filter((item) => item.available > 0);
  const availableResponders = state.responders.filter((item) => item.status === "Available");

  const confirmDecision = (status: "Confirmed" | "Deferred") => {
    if (status === "Confirmed" && !selected && !custom.trim()) { setFeedback("Select a strategy or enter a custom response strategy."); return; }
    if (status === "Confirmed" && selected && selected !== generated.preferredId && !rationale.trim()) { setFeedback("Explain why an alternative to the ASI-preferred strategy was selected."); return; }
    const record: DecisionRecord = {
      id: `DEC-${Date.now()}`,
      requestId,
      analysisId: generated.analysisId,
      selectedStrategyId: custom.trim() ? "CUSTOM" : selected || generated.preferredId,
      selectedStrategyTitle: custom.trim() || selectedStrategy?.title || preferred.title,
      preferredStrategyId: generated.preferredId,
      rationale: rationale.trim() || (status === "Deferred" ? "Decision deferred pending further information." : "ASI-preferred strategy accepted for operational planning."),
      decidedBy: "USR-002",
      decidedAt: new Date().toISOString(),
      status,
    };
    state.recordDecision(record);
    setDecisionOpen(false);
    setFeedback(status === "Deferred" ? "Decision deferred and recorded." : "Response strategy decision recorded. No deployment action was triggered.");
  };

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "ASI Decision Support" }]} />
      <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-blue-600"><Scale size={15} /> S12 · Simulated decision intelligence</div><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">ASI Decision Support</h1><p className="mt-1 text-sm text-slate-500">Evaluate response strategies and make informed operational decisions.</p><div className="mt-2 text-xs text-slate-400">Analysis generated {new Date().toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div><Button icon={RefreshCw} onClick={() => setAnalysisVersion((value) => value + 1)}>Generate Strategies</Button></div>
      {feedback && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-semibold text-green-700">{feedback}</div>}

      <Card className="p-5"><div className="grid gap-4 md:grid-cols-3"><SelectField label="Emergency incident" value={requestId} onChange={(event) => { setRequestId(event.target.value); setSelected(""); setFeedback(""); }}>{state.requests.filter((item) => !["Closed", "Cancelled"].includes(item.status)).map((item) => <option key={item.id} value={item.id}>{item.id} · {item.title}</option>)}</SelectField><SelectField label="Affected area context" value={area} onChange={(event) => setArea(event.target.value)}><option>All affected areas</option>{[...new Set(state.requests.map((item) => item.area))].map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField label="Forecast scenario" value={state.forecastScenario} onChange={(event) => state.setForecastContext(event.target.value as typeof state.forecastScenario, state.forecastHorizon)}><option>Improving Conditions</option><option>Continued Heavy Rainfall</option><option>Severe Rainfall and Rising Water Levels</option></SelectField></div></Card>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
        <Card className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-xs font-bold uppercase tracking-wide text-blue-600">{request.id}</div><h2 className="mt-1 text-lg font-bold text-slate-900">{request.title}</h2><div className="mt-2 flex flex-wrap gap-2"><StatusBadge status={request.status} /><PriorityBadge priority={request.coordinatorPriority ?? request.asiPriority ?? request.priority} /></div></div><Button variant="secondary" onClick={() => navigate(`/app/coordinator/incidents/${request.id}`)}>View Incident</Button></div><div className="mt-5 grid gap-4 sm:grid-cols-3">{[["Affected individuals", request.peopleAffected], ["Vulnerabilities", request.vulnerabilities?.join(", ") || "None recorded"], ["Hazards", request.immediateHazards?.join(", ") || "Unknown"]].map(([label, value]) => <div key={String(label)}><div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</div><div className="mt-1 text-xs font-semibold text-slate-700">{value}</div></div>)}</div><div className="mt-5 rounded-lg bg-blue-50 p-4"><div className="text-xs font-bold text-blue-800">Decision objective</div><p className="mt-1 text-sm leading-6 text-blue-900">Identify suitable response strategies for assisting {request.peopleAffected} affected individual(s) while considering access restrictions, resource availability and responder capabilities.</p></div><div className="mt-4 text-xs text-slate-500">Current readiness: {availableResources.length} resource categories and {availableResponders.length} responders have recorded availability.</div></Card>
        <Card className="p-5"><div className="text-sm font-bold">Decision objectives and constraints</div><p className="mt-1 text-xs text-slate-500">Illustrative priorities influence strategy ranking, not a real optimization algorithm.</p><div className="mt-5 space-y-5"><Weight label="Affected-person safety" value={safetyWeight} setValue={setSafetyWeight} /><Weight label="Response urgency" value={speedWeight} setValue={setSpeedWeight} /><Weight label="Resource conservation" value={resourceWeight} setValue={setResourceWeight} /></div><div className="mt-5 space-y-2 text-xs text-slate-600">{["Responder safety", "Road accessibility", "Shelter capacity", "Existing operational commitments"].map((item) => <label key={item} className="flex items-center gap-2"><input type="checkbox" defaultChecked className="accent-blue-600" /> {item}</label>)}</div></Card>
      </div>

      <div>
        <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-slate-900">Response strategy comparison</h2><p className="text-xs text-slate-500">Three alternatives generated from current shared operational data.</p></div><span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">Awaiting coordinator decision</span></div>
        <div className="mt-4 grid gap-4 xl:grid-cols-3">{generated.strategies.map((strategy) => <Card key={strategy.id} className={`overflow-hidden ${strategy.id === generated.preferredId ? "border-blue-400 ring-2 ring-blue-100" : ""}`}><div className="p-5"><div className="flex items-start justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{strategy.id}{strategy.id === generated.preferredId ? " · ASI preferred" : ""}</div><h3 className="mt-1 text-base font-bold text-slate-900">{strategy.title}</h3></div><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${strategy.feasibility === "Feasible" ? "bg-green-50 text-green-700" : strategy.feasibility === "Requires additional support" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{strategy.feasibility}</span></div><p className="mt-3 text-xs leading-5 text-slate-600">{strategy.description}</p><div className="mt-4 grid grid-cols-2 gap-3 text-xs"><div><div className="text-[10px] uppercase text-slate-400">Urgency</div><strong>{strategy.urgency}</strong></div><div><div className="text-[10px] uppercase text-slate-400">Complexity</div><strong>{strategy.complexity}</strong></div></div><button onClick={() => setExpanded(expanded === strategy.id ? "" : strategy.id)} className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold text-blue-600">Detailed explanation {expanded === strategy.id ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</button>{expanded === strategy.id && <div className="mt-3 space-y-3 text-xs"><List label="Required resources" values={strategy.resources} /><List label="Capabilities" values={strategy.capabilities} /><List label="Advantages" values={strategy.advantages} tone="text-green-700" /><List label="Disadvantages" values={strategy.disadvantages} tone="text-amber-700" /><List label="Risks and uncertainties" values={[...strategy.risks, ...strategy.uncertainties]} tone="text-red-700" /></div>}</div><div className="border-t border-slate-200 bg-slate-50 p-3"><Button variant={selected === strategy.id ? "primary" : "secondary"} className="w-full" onClick={() => { setSelected(strategy.id); setCustom(""); }}>{selected === strategy.id ? "Selected" : "Select Strategy"}</Button></div></Card>)}</div>
      </div>

      <Card className="p-5"><div className="flex items-start gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><BrainCircuit size={22} /></span><div><div className="text-sm font-bold text-slate-900">ASI-preferred strategy: {preferred.title}</div><p className="mt-2 text-sm leading-6 text-slate-600">This option best balances the selected safety and urgency objectives with currently recorded capability. Alternatives were retained because access conditions and field availability remain uncertain.</p><div className="mt-3 text-xs text-slate-500"><strong>Assumptions requiring verification:</strong> safe access, current responder availability and up-to-date caller information.</div></div></div></Card>
      {state.safetyEvents.some((event) => event.incidentId === request.id && event.reviewStatus !== "Resolved") && <Card className="border-orange-200 bg-orange-50 p-5"><div className="flex items-center gap-2 text-sm font-bold text-orange-900"><AlertTriangle size={18} /> Wearable safety context requires review</div><div className="mt-3 space-y-2">{state.safetyEvents.filter((event) => event.incidentId === request.id && event.reviewStatus !== "Resolved").map((event) => <div key={event.id} className="rounded-lg bg-white p-3 text-xs"><strong>{event.responderId} · {event.category}</strong><p className="mt-1 text-slate-600">{event.description}</p></div>)}</div><p className="mt-3 text-xs leading-5 text-orange-800">Contact affected responders and review backup personnel if appropriate. Wearable information does not authorize reassignment; use the existing responder assignment workflow.</p><Button variant="secondary" className="mt-3" onClick={() => navigate(`/app/coordinator/responder-monitoring?filter=Review+Required`)}>Open Live Monitoring</Button></Card>}

      {existingDecision && <Card className="border-green-200 bg-green-50 p-5"><div className="flex items-center gap-2 text-sm font-bold text-green-800"><CheckCircle2 size={18} /> Recorded coordinator decision</div><div className="mt-3 text-sm font-bold text-slate-900">{existingDecision.selectedStrategyTitle}</div><p className="mt-1 text-xs leading-5 text-slate-600">{existingDecision.rationale}</p><div className="mt-2 text-[10px] text-slate-500">{existingDecision.decidedBy} · {new Date(existingDecision.decidedAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT · {existingDecision.status}</div></Card>}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"><div><div className="text-sm font-bold">Coordinator decision</div><div className="text-xs text-slate-500">Recording a strategy does not allocate resources or deploy responders.</div></div><div className="flex gap-2"><Button variant="secondary" onClick={() => { setSelected(""); setCustom(""); setDecisionOpen(true); }}>Custom Strategy</Button><Button onClick={() => setDecisionOpen(true)}>Review and Confirm</Button></div></div>

      {existingDecision?.status === "Confirmed" && <Card className="p-5"><div className="text-sm font-bold">Next operational actions</div><div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => navigate(`/app/coordinator/incidents/${request.id}?action=resource`)}>Manual Resource Allocation</Button><Button onClick={() => navigate(`/app/coordinator/incidents/${request.id}?action=assign`)}>Manual Responder Assignment</Button><Button variant="secondary" onClick={() => navigate(`/app/coordinator/future/resource-allocation?incident=${request.id}`)}>Quantum Resource Allocation</Button><Button variant="secondary" onClick={() => navigate(`/app/coordinator/future/responder-assignment?incident=${request.id}`)}>Quantum Responder Assignment</Button><Button variant="secondary" onClick={() => navigate(`/app/coordinator/future/evacuation-routes?incident=${request.id}`)}>Evacuation Route Optimization</Button></div></Card>}

      <Modal open={decisionOpen} title="Record coordinator strategy decision" onClose={() => setDecisionOpen(false)}>
        <SelectField label="Selected strategy" value={selected} onChange={(event) => { setSelected(event.target.value); setCustom(""); }}><option value="">Select a strategy</option>{generated.strategies.map((item) => <option key={item.id} value={item.id}>{item.title}{item.id === generated.preferredId ? " · ASI preferred" : ""}</option>)}</SelectField><label className="mt-4 block text-sm font-semibold text-slate-700">Custom strategy<textarea value={custom} onChange={(event) => { setCustom(event.target.value); if (event.target.value) setSelected(""); }} className="mt-1.5 h-20 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal outline-none focus:border-blue-500" placeholder="Optional custom operational planning strategy" /></label><label className="mt-4 block text-sm font-semibold text-slate-700">Decision rationale<textarea value={rationale} onChange={(event) => setRationale(event.target.value)} className="mt-1.5 h-24 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal outline-none focus:border-blue-500" placeholder={selected && selected !== generated.preferredId ? "Required for an alternative strategy" : "Record assumptions and reasoning"} /></label>{feedback && <div className="mt-3 text-xs font-bold text-red-600">{feedback}</div>}<div className="mt-5 flex flex-wrap justify-end gap-2"><Button variant="secondary" onClick={() => confirmDecision("Deferred")}>Defer Decision</Button><Button variant="secondary" onClick={() => setDecisionOpen(false)}>Cancel</Button><Button onClick={() => confirmDecision("Confirmed")}>Confirm Decision</Button></div>
      </Modal>
    </div>
  );
}

function Weight({ label, value, setValue }: { label: string; value: number; setValue: (value: number) => void }) {
  return <label className="block"><span className="flex justify-between text-xs font-semibold text-slate-700"><span>{label}</span><span>{value}/5</span></span><input type="range" min="1" max="5" value={value} onChange={(event) => setValue(Number(event.target.value))} className="mt-2 w-full accent-blue-600" /></label>;
}

function List({ label, values, tone = "text-slate-600" }: { label: string; values: string[]; tone?: string }) {
  return <div><div className="font-bold text-slate-700">{label}</div><ul className={`mt-1 space-y-1 ${tone}`}>{values.map((item) => <li key={item}>• {item}</li>)}</ul></div>;
}
