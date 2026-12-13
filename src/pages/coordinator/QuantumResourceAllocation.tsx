import { Atom, CheckCircle2, History, Play, RotateCcw, Save, ShieldCheck, SlidersHorizontal, XCircle } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import {
  ConstraintPanel,
  OptimizationHistory,
  ProcessingPanel,
  QuantumLabel,
  SimulationNotice,
} from "../../components/coordinator/OptimizationShared";
import { Button, Card, Modal, PriorityBadge, SelectField, TextInput } from "../../components/ui";
import {
  inputSignature,
  isRunOutdated,
  optimizeResources,
  type OptimizationContext,
  type OptimizationRun,
  type ResourceProposal,
} from "../../services/optimization";
import { useAppState } from "../../state/AppState";

const modes = ["Single Incident", "Multiple Incidents", "Area-Based Allocation", "Forecast Preparedness Planning"];

export default function QuantumResourceAllocation() {
  const state = useAppState();
  const [params] = useSearchParams();
  const contextIncident = params.get("incident");
  const initialMode = params.get("mode") === "forecast" || params.has("scenario") ? modes[3] : contextIncident ? modes[0] : modes[1];
  const eligible = state.requests.filter((item) => !["Resolved", "Closed", "Cancelled"].includes(item.status));
  const [mode, setMode] = useState(initialMode);
  const [selectedIds, setSelectedIds] = useState<string[]>(contextIncident ? [contextIncident] : eligible.slice(0, 3).map((item) => item.id));
  const [resourceIds, setResourceIds] = useState<string[]>(state.resources.filter((item) => item.available > 0 && item.condition === "Operational").map((item) => item.id));
  const [area, setArea] = useState(params.get("area") ?? "All");
  const [reserves, setReserves] = useState<Record<string, number>>({});
  const [objectives, setObjectives] = useState({ criticalCoverage: 5, incidentCoverage: 4, utilization: 3, transportEfficiency: 3, reservePreservation: 2 });
  const [run, setRun] = useState<OptimizationRun | null>(null);
  const [selectedSolution, setSelectedSolution] = useState("");
  const [modified, setModified] = useState<Record<string, number>>({});
  const [step, setStep] = useState(-1);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const timer = useRef<number | null>(null);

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

  const selectedRequests = eligible.filter((item) => selectedIds.includes(item.id) && (area === "All" || item.area === area));
  const selectedResources = state.resources.filter((item) => resourceIds.includes(item.id));
  const candidate = run?.candidates.find((item) => item.id === selectedSolution);
  const displayedProposals = (candidate?.resourceProposals ?? []).map((item) => ({ ...item, proposed: modified[`${item.requestId}-${item.resourceId}`] ?? item.proposed, unmet: Math.max(0, item.required - item.existing - (modified[`${item.requestId}-${item.resourceId}`] ?? item.proposed)) }));
  const hardInvalid = displayedProposals.some((proposal) => proposal.proposed < 0) || Object.entries(displayedProposals.reduce<Record<string, number>>((acc, item) => ({ ...acc, [item.resourceId]: (acc[item.resourceId] ?? 0) + item.proposed }), {})).some(([id, quantity]) => quantity > (state.resources.find((item) => item.id === id)?.available ?? 0));

  const runOptimization = () => {
    setFeedback("");
    if (mode !== modes[3] && selectedRequests.length === 0) { setFeedback("Select at least one eligible incident."); return; }
    if (!selectedResources.length) { setFeedback("Select at least one available resource category."); return; }
    if (selectedResources.some((resource) => (reserves[resource.id] ?? 0) < 0 || (reserves[resource.id] ?? 0) > resource.available)) { setFeedback("Reserve quantities must be between zero and current availability."); return; }
    setStep(0);
    let current = 0;
    timer.current = window.setInterval(() => {
      current += 1;
      setStep(current);
      if (current >= 5) {
        if (timer.current) window.clearInterval(timer.current);
        const requests = mode === modes[3] ? eligible.filter((item) => ["Critical", "High"].includes(item.coordinatorPriority ?? item.asiPriority ?? item.priority)).slice(0, 4) : selectedRequests;
        const generated = optimizeResources(`QRA-${Date.now()}`, requests, selectedResources, reserves, objectives, context, mode);
        state.saveOptimizationRun(generated);
        setRun(generated);
        setSelectedSolution(generated.selectedSolutionId ?? generated.candidates[0]?.id ?? "");
        setModified({});
        setStep(-1);
      }
    }, 260);
  };

  const cancel = () => {
    if (timer.current) window.clearInterval(timer.current);
    setStep(-1);
    setFeedback("Optimization cancelled. No operational records were modified.");
  };

  const approve = () => {
    if (!run || !candidate) return;
    if (mode === modes[3]) {
      state.updateOptimizationRun(run.id, { status: "Approved", selectedSolutionId: selectedSolution, responsibleCoordinator: "USR-002", approvedAt: new Date().toISOString() });
      setFeedback("Forecast preparedness plan saved. Inventory was not allocated.");
      setApproveOpen(false);
      return;
    }
    if (isRunOutdated(run, context)) { setFeedback("Inputs changed after generation. Run the optimization again before approval."); setApproveOpen(false); return; }
    if (hardInvalid || candidate.constraints.some((item) => item.type === "Hard" && item.status === "Failed")) { setFeedback("The modified plan violates a mandatory constraint and cannot be approved."); setApproveOpen(false); return; }
    const result = state.applyResourceOptimization(run.id, displayedProposals);
    setFeedback(result.message);
    if (result.ok) {
      setRun({ ...run, status: "Approved", selectedSolutionId: selectedSolution, responsibleCoordinator: "USR-002", approvedAt: new Date().toISOString() });
      setApproveOpen(false);
    }
  };

  const resetObjectives = () => setObjectives({ criticalCoverage: 5, incidentCoverage: 4, utilization: 3, transportEfficiency: 3, reservePreservation: 2 });

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Resource Allocation" }]} />
      <div className="flex flex-wrap items-start justify-between gap-4"><div><QuantumLabel /><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Quantum-Assisted Resource Allocation</h1><p className="mt-1 text-sm text-slate-500">Optimize the distribution of emergency resources across competing operational needs.</p><div className="mt-2 text-xs text-slate-400">Last run: {state.optimizationRuns.find((item) => item.category === "Resource Allocation") ? new Date(state.optimizationRuns.find((item) => item.category === "Resource Allocation")!.generatedAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }) + " MYT" : "No previous run"}</div></div><div className="flex gap-2"><Button variant="secondary" icon={History} onClick={() => setHistoryOpen(true)}>Optimization History</Button><Button icon={Play} onClick={runOptimization}>New Optimization</Button></div></div>
      <SimulationNotice />
      {feedback && <div className={`rounded-lg border p-3 text-sm font-semibold ${feedback.includes("approved") || feedback.includes("saved") ? "border-green-200 bg-green-50 text-green-700" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{feedback}</div>}
      {step >= 0 ? <ProcessingPanel step={step} onCancel={cancel} /> : (
        <>
          <Card className="p-5"><div className="grid gap-4 lg:grid-cols-4"><SelectField label="Optimization scope" value={mode} onChange={(event) => setMode(event.target.value)}>{modes.map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField label="Affected area" value={area} onChange={(event) => setArea(event.target.value)}><option>All</option>{[...new Set(eligible.map((item) => item.area))].map((item) => <option key={item}>{item}</option>)}</SelectField><div className="lg:col-span-2"><div className="text-sm font-semibold text-slate-700">Selected scope</div><div className="mt-2 text-xs text-slate-500">{mode === modes[3] ? `${state.forecastScenario} · ${state.forecastHorizon} · forecast demand remains advisory` : `${selectedRequests.length} incident(s) · ${selectedResources.length} resource category records`}</div></div></div></Card>

          {mode !== modes[3] && <Card className="p-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold">Eligible incidents</h2><p className="text-xs text-slate-500">Resolved, closed and cancelled incidents are excluded.</p></div><span className="text-xs font-bold text-blue-600">{selectedRequests.length} selected</span></div><div className="mt-4 grid max-h-64 gap-2 overflow-y-auto lg:grid-cols-2">{eligible.filter((item) => area === "All" || item.area === area).slice(0, 20).map((item) => <label key={item.id} className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${selectedIds.includes(item.id) ? "border-blue-300 bg-blue-50" : "border-slate-200"}`}><input type="checkbox" checked={selectedIds.includes(item.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} className="mt-1 accent-blue-600" /><div><div className="flex items-center gap-2 text-xs font-bold">{item.id}<PriorityBadge priority={item.coordinatorPriority ?? item.asiPriority ?? item.priority} /></div><div className="mt-1 text-xs text-slate-600">{item.title}</div><div className="mt-1 text-[10px] text-slate-400">{item.area} · {(item.assistanceTypes ?? item.requiredResources).join(", ")}</div></div></label>)}</div></Card>}

          <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
            <Card className="p-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold">Resource pool and reserves</h2><p className="text-xs text-slate-500">Already allocated inventory is not available to the solver.</p></div><Atom size={20} className="text-blue-600" /></div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead><tr className="border-b border-slate-200 text-[10px] uppercase text-slate-400"><th className="py-2">Use</th><th>Resource</th><th>Available</th><th>Allocated</th><th>Location</th><th>Minimum reserve</th></tr></thead><tbody className="divide-y divide-slate-100">{state.resources.map((item) => <tr key={item.id}><td className="py-3"><input type="checkbox" checked={resourceIds.includes(item.id)} disabled={item.condition !== "Operational"} onChange={(event) => setResourceIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} className="accent-blue-600" /></td><td><strong>{item.name}</strong><div className="text-[10px] text-slate-400">{item.id}</div></td><td>{item.available}</td><td>{item.allocated ?? 0}</td><td>{item.location}</td><td><input type="number" min="0" max={item.available} value={reserves[item.id] ?? 0} onChange={(event) => setReserves((current) => ({ ...current, [item.id]: Number(event.target.value) }))} className="h-8 w-20 rounded border border-slate-300 px-2" /></td></tr>)}</tbody></table></div></Card>
            <Card className="p-5"><div className="flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-bold"><SlidersHorizontal size={17} /> Optimization objectives</div><button onClick={resetObjectives} className="text-xs font-bold text-blue-600">Reset defaults</button></div><div className="mt-5 space-y-5">{Object.entries(objectives).map(([key, value]) => <label key={key} className="block"><span className="flex justify-between text-xs font-semibold text-slate-700"><span>{key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())}</span><span>{value}/5</span></span><input type="range" min="1" max="5" value={value} title="Soft preference only; mandatory constraints cannot be overridden" onChange={(event) => setObjectives((current) => ({ ...current, [key]: Number(event.target.value) }))} className="mt-2 w-full accent-blue-600" /></label>)}</div></Card>
          </div>
          <div className="flex justify-end"><Button icon={Play} onClick={runOptimization}>Run Optimization</Button></div>
        </>
      )}

      {run && step < 0 && <div className="space-y-5">
        {isRunOutdated(run, context) && run.status !== "Approved" && <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-800">Inputs have changed since this result was generated. Refresh inputs and run again before approval.</div>}
        <div className="grid gap-4 xl:grid-cols-3">{run.candidates.map((item) => <button key={item.id} onClick={() => { setSelectedSolution(item.id); setModified({}); }} className={`rounded-xl border bg-white p-4 text-left shadow-sm ${selectedSolution === item.id ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"}`}><div className="flex items-start justify-between gap-2"><div><div className="text-[10px] font-bold uppercase text-blue-600">{item.id}</div><div className="mt-1 text-sm font-bold text-slate-900">{item.title}</div></div>{item.constraints.some((constraint) => constraint.status === "Failed") ? <XCircle className="text-red-600" size={18} /> : <CheckCircle2 className="text-green-600" size={18} />}</div><p className="mt-2 text-xs leading-5 text-slate-500">{item.description}</p><div className="mt-3 text-[10px] text-slate-400">{item.resourceProposals?.filter((proposal) => proposal.unmet === 0).length ?? 0} mapped requirements fully supplied</div></button>)}</div>
        {candidate && <>
          <Card className="overflow-hidden"><div className="border-b border-slate-200 p-4"><h2 className="text-sm font-bold">Recommended allocation matrix · {candidate.title}</h2><p className="text-xs text-slate-500">Proposed quantities can be modified; changes are revalidated before approval.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[860px] text-left text-xs"><thead><tr className="bg-slate-50 text-[10px] uppercase text-slate-500"><th className="px-4 py-3">Incident</th><th>Resource</th><th>Required</th><th>Existing</th><th>Proposed</th><th>Unmet</th><th>Source</th></tr></thead><tbody className="divide-y divide-slate-100">{displayedProposals.map((proposal) => <tr key={`${proposal.requestId}-${proposal.resourceId}`}><td className="px-4 py-3 font-bold">{proposal.requestId}</td><td>{proposal.resourceName}</td><td>{proposal.required}</td><td>{proposal.existing}</td><td><input type="number" min="0" value={proposal.proposed} onChange={(event) => setModified((current) => ({ ...current, [`${proposal.requestId}-${proposal.resourceId}`]: Number(event.target.value) }))} className="h-8 w-20 rounded border border-slate-300 px-2" /></td><td className={proposal.unmet ? "font-bold text-amber-700" : "text-green-700"}>{proposal.unmet}</td><td>{proposal.source}</td></tr>)}</tbody></table></div></Card>
          <div className="grid gap-4 xl:grid-cols-2"><ConstraintPanel run={run} candidateId={selectedSolution} /><Card className="p-5"><div className="text-sm font-bold">Illustrative baseline comparison</div><p className="mt-2 text-xs leading-5 text-slate-600">The Balanced Coverage Plan is the transparent first-eligible baseline. Compare actual supplied requirements and unmet units rather than assuming an advantage.</p><div className="mt-4 grid grid-cols-2 gap-3">{[candidate, run.candidates.find((item) => item.id === "SOL-BALANCED")!].filter(Boolean).map((item) => <div key={item.id} className="rounded-lg bg-slate-50 p-3"><div className="text-xs font-bold">{item.title}</div><div className="mt-2 text-[10px] text-slate-500">Fully supplied: {item.resourceProposals?.filter((entry) => entry.unmet === 0).length ?? 0}<br />Unmet units: {item.resourceProposals?.reduce((sum, entry) => sum + entry.unmet, 0) ?? 0}<br />Proposed units: {item.resourceProposals?.reduce((sum, entry) => sum + entry.proposed, 0) ?? 0}</div></div>)}</div></Card></div>
          {hardInvalid && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">Modified quantities exceed current inventory. Reduce the plan before approval.</div>}
          <div className="flex flex-wrap justify-end gap-2"><Button variant="secondary" icon={Save} onClick={() => { state.updateOptimizationRun(run.id, { selectedSolutionId: selectedSolution, status: "Awaiting Review" }); setFeedback("Draft review selection saved."); }}>Save Draft</Button><Button variant="danger" onClick={() => { state.updateOptimizationRun(run.id, { status: "Rejected" }); setRun({ ...run, status: "Rejected" }); setFeedback("Optimization plan rejected. No inventory changed."); }}>Reject Plan</Button><Button icon={ShieldCheck} disabled={hardInvalid || run.status === "Approved"} onClick={() => setApproveOpen(true)}>Review and Approve</Button></div>
        </>}
      </div>}

      <Modal open={approveOpen} title="Approve resource allocation plan?" onClose={() => setApproveOpen(false)}><p className="text-sm leading-6 text-slate-600">{mode === modes[3] ? "This saves an advisory forecast preparedness plan and will not allocate inventory." : `${displayedProposals.filter((item) => item.proposed > 0).length} allocations across ${new Set(displayedProposals.map((item) => item.requestId)).size} incident(s) will be revalidated and committed atomically.`}</p><div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">Unmet requirement units: {displayedProposals.reduce((sum, item) => sum + item.unmet, 0)} · Hard constraint status: {hardInvalid ? "Failed" : "Ready for final validation"}</div><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setApproveOpen(false)}>Continue Reviewing</Button><Button onClick={approve}>Confirm Approval</Button></div></Modal>
      <OptimizationHistory open={historyOpen} onClose={() => setHistoryOpen(false)} runs={state.optimizationRuns.filter((item) => item.category === "Resource Allocation")} context={context} onDuplicate={(previous) => { setObjectives(previous.objectives as typeof objectives); setMode(previous.mode); setSelectedIds(previous.incidentIds); setHistoryOpen(false); setFeedback("Configuration restored with current operational data. Run optimization to generate fresh results."); }} />
    </div>
  );
}
