import { Atom, CheckCircle2, History, Play, Save, ShieldCheck, SlidersHorizontal, Users, XCircle } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { ConstraintPanel, OptimizationHistory, ProcessingPanel, QuantumLabel, SimulationNotice } from "../../components/coordinator/OptimizationShared";
import { Button, Card, Modal, PriorityBadge, SelectField } from "../../components/ui";
import {
  isRunOutdated,
  optimizeResponders,
  type OptimizationContext,
  type OptimizationRun,
  type ResponderProposal,
} from "../../services/optimization";
import { useAppState } from "../../state/AppState";

export default function QuantumResponderAssignment() {
  const state = useAppState();
  const [params] = useSearchParams();
  const contextIncident = params.get("incident");
  const eligible = state.requests.filter((item) => !item.assignedTeam && !["Resolved", "Closed", "Cancelled"].includes(item.status));
  const [mode, setMode] = useState(contextIncident ? "Single Incident Assignment" : "Multiple Incident Assignment");
  const [selectedIds, setSelectedIds] = useState<string[]>(contextIncident ? [contextIncident] : eligible.slice(0, 3).map((item) => item.id));
  const [objectives, setObjectives] = useState({ criticalCoverage: 5, skillCoverage: 5, responseEfficiency: 4, workloadBalance: 3, teamCohesion: 3, reserveAvailability: 2 });
  const [run, setRun] = useState<OptimizationRun | null>(null);
  const [selectedSolution, setSelectedSolution] = useState("");
  const [targetOverrides, setTargetOverrides] = useState<Record<string, string>>({});
  const [instructions, setInstructions] = useState("");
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
  const selectedRequests = eligible.filter((item) => selectedIds.includes(item.id));
  const candidate = run?.candidates.find((item) => item.id === selectedSolution);
  const availableResponders = state.responders.filter((item) => item.status === "Available" && !item.currentAssignmentId);
  const availableTeams = state.teams.filter((team) => team.responderIds.length > 0 && team.responderIds.every((id) => availableResponders.some((item) => item.id === id)));
  const targets = [...availableTeams.map((item) => ({ id: item.id, label: item.name, ids: item.responderIds })), ...availableResponders.map((item) => ({ id: item.id, label: item.callSign, ids: [item.id] }))];

  const displayedProposals = (candidate?.responderProposals ?? []).map((proposal): ResponderProposal => {
    const targetId = targetOverrides[proposal.requestId] ?? proposal.targetId;
    if (targetId === proposal.targetId) return proposal;
    const target = targets.find((item) => item.id === targetId);
    const members = target?.ids.map((id) => state.responders.find((item) => item.id === id)).filter(Boolean) ?? [];
    const skills = [...new Set(members.flatMap((item) => item!.skills ?? [item!.specialization]).map((item) => item.toLowerCase()))];
    const coveredSkills = proposal.requiredSkills.filter((skill) => skills.some((entry) => entry.includes(skill.toLowerCase()) || skill.toLowerCase().includes(entry)));
    return { ...proposal, targetId, targetLabel: target?.label ?? targetId, responderIds: target?.ids ?? [], coveredSkills, missingSkills: proposal.requiredSkills.filter((skill) => !coveredSkills.includes(skill)) };
  });
  const duplicateResponder = new Set(displayedProposals.flatMap((item) => item.responderIds)).size !== displayedProposals.flatMap((item) => item.responderIds).length;
  const hardInvalid = duplicateResponder || displayedProposals.some((item) => item.missingSkills.length || item.responderIds.length === 0);

  const runOptimization = () => {
    setFeedback("");
    if (!selectedRequests.length) { setFeedback("Select at least one unassigned incident."); return; }
    setStep(0);
    let current = 0;
    timer.current = window.setInterval(() => {
      current += 1;
      setStep(current);
      if (current >= 5) {
        if (timer.current) window.clearInterval(timer.current);
        const generated = optimizeResponders(`QRS-${Date.now()}`, [...selectedRequests], context, objectives, mode);
        state.saveOptimizationRun(generated);
        setRun(generated);
        setSelectedSolution(generated.selectedSolutionId ?? generated.candidates[0]?.id ?? "");
        setTargetOverrides({});
        setStep(-1);
      }
    }, 260);
  };
  const cancel = () => { if (timer.current) window.clearInterval(timer.current); setStep(-1); setFeedback("Optimization cancelled. Responder availability was not changed."); };
  const approve = () => {
    if (!run || !candidate) return;
    if (isRunOutdated(run, context)) { setFeedback("Responder or incident inputs changed. Generate a fresh plan before approval."); setApproveOpen(false); return; }
    if (hardInvalid || candidate.constraints.some((item) => item.type === "Hard" && item.status === "Failed")) { setFeedback("Mandatory availability or capability constraints are not satisfied."); setApproveOpen(false); return; }
    const result = state.applyResponderOptimization(run.id, displayedProposals, instructions);
    setFeedback(result.message);
    if (result.ok) { setRun({ ...run, status: "Approved", selectedSolutionId: selectedSolution, responsibleCoordinator: "USR-002", approvedAt: new Date().toISOString() }); setApproveOpen(false); }
  };

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Responder Assignment" }]} />
      <div className="flex flex-wrap items-start justify-between gap-4"><div><QuantumLabel /><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Quantum-Assisted Responder Assignment</h1><p className="mt-1 text-sm text-slate-500">Identify suitable responder combinations based on incident requirements and operational constraints.</p></div><div className="flex gap-2"><Button variant="secondary" icon={History} onClick={() => setHistoryOpen(true)}>Optimization History</Button><Button icon={Play} onClick={runOptimization}>New Optimization</Button></div></div>
      <SimulationNotice />
      {feedback && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm font-semibold text-blue-700">{feedback}</div>}
      {step >= 0 ? <ProcessingPanel step={step} onCancel={cancel} /> : <>
        <Card className="p-5"><div className="grid gap-4 lg:grid-cols-[280px_1fr]"><SelectField label="Assignment scope" value={mode} onChange={(event) => setMode(event.target.value)}><option>Single Incident Assignment</option><option>Multiple Incident Assignment</option></SelectField><div><div className="text-sm font-bold">Candidate pool</div><div className="mt-1 text-xs text-slate-500">{availableResponders.length} available individual responders · {availableTeams.length} fully available teams · assigned and unavailable responders excluded</div></div></div></Card>
        <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <Card className="p-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold">Incident requirements</h2><p className="text-xs text-slate-500">Select unresolved incidents without active assignments.</p></div><span className="text-xs font-bold text-blue-600">{selectedRequests.length} selected</span></div><div className="mt-4 max-h-72 space-y-2 overflow-y-auto">{eligible.slice(0, 24).map((item) => <label key={item.id} className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${selectedIds.includes(item.id) ? "border-blue-300 bg-blue-50" : "border-slate-200"}`}><input type="checkbox" checked={selectedIds.includes(item.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? (mode.startsWith("Single") ? [item.id] : [...current, item.id]) : current.filter((id) => id !== item.id))} className="mt-1 accent-blue-600" /><div className="flex-1"><div className="flex items-center gap-2 text-xs font-bold">{item.id}<PriorityBadge priority={item.coordinatorPriority ?? item.asiPriority ?? item.priority} /></div><div className="mt-1 text-xs text-slate-600">{item.title}</div><div className="mt-1 text-[10px] text-slate-400">{item.area} · Required: {/medical/i.test(item.category) ? "Emergency medical assistance, First aid" : "Flood rescue, Water rescue"} · Resources: {item.allocatedResources?.join(", ") || "No confirmed allocations"}</div></div></label>)}</div></Card>
          <Card className="p-5"><div className="flex items-center gap-2 text-sm font-bold"><SlidersHorizontal size={17} /> Optimization objectives</div><div className="mt-5 space-y-4">{Object.entries(objectives).map(([key, value]) => <label key={key} className="block"><span className="flex justify-between text-xs font-semibold text-slate-700"><span>{key.replace(/([A-Z])/g, " $1")}</span><span>{value}/5</span></span><input type="range" min="1" max="5" value={value} onChange={(event) => setObjectives((current) => ({ ...current, [key]: Number(event.target.value) }))} className="mt-2 w-full accent-blue-600" /></label>)}</div><Button variant="ghost" className="mt-4 w-full" onClick={() => setObjectives({ criticalCoverage: 5, skillCoverage: 5, responseEfficiency: 4, workloadBalance: 3, teamCohesion: 3, reserveAvailability: 2 })}>Reset Defaults</Button></Card>
        </div>
        <div className="flex justify-end"><Button icon={Play} onClick={runOptimization}>Optimize Responder Assignment</Button></div>
      </>}

      {run && step < 0 && <div className="space-y-5">
        {isRunOutdated(run, context) && run.status !== "Approved" && <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-800">Availability or incident inputs changed after generation. Run again before approval.</div>}
        <div className="grid gap-4 xl:grid-cols-3">{run.candidates.map((item) => <button key={item.id} onClick={() => { setSelectedSolution(item.id); setTargetOverrides({}); }} className={`rounded-xl border bg-white p-4 text-left ${selectedSolution === item.id ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"}`}><div className="flex justify-between gap-2"><div><div className="text-[10px] font-bold uppercase text-blue-600">{item.id}</div><div className="mt-1 text-sm font-bold">{item.title}</div></div>{item.constraints.some((entry) => entry.status === "Failed") ? <XCircle size={18} className="text-red-600" /> : <CheckCircle2 size={18} className="text-green-600" />}</div><p className="mt-2 text-xs leading-5 text-slate-500">{item.description}</p><div className="mt-3 text-[10px] text-slate-400">{item.responderProposals?.length ?? 0} proposed assignments</div></button>)}</div>
        {candidate && <>
          <Card className="overflow-hidden"><div className="border-b border-slate-200 p-4"><h2 className="text-sm font-bold">Recommended responder plan · {candidate.title}</h2><p className="text-xs text-slate-500">Replace a candidate to test collective capability and conflict validation.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead><tr className="bg-slate-50 text-[10px] uppercase text-slate-500"><th className="px-4 py-3">Incident</th><th>Recommended team / responder</th><th>Members</th><th>Required capabilities</th><th>Coverage</th><th>Travel</th></tr></thead><tbody className="divide-y divide-slate-100">{displayedProposals.map((proposal) => <tr key={proposal.requestId}><td className="px-4 py-3 font-bold">{proposal.requestId}</td><td><select value={proposal.targetId} onChange={(event) => setTargetOverrides((current) => ({ ...current, [proposal.requestId]: event.target.value }))} className="h-9 max-w-52 rounded border border-slate-300 px-2">{targets.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></td><td>{proposal.responderIds.join(", ")}</td><td>{proposal.requiredSkills.join(", ")}</td><td><span className={`font-bold ${proposal.missingSkills.length ? "text-red-600" : "text-green-700"}`}>{proposal.missingSkills.length ? `Missing: ${proposal.missingSkills.join(", ")}` : "Collectively covered"}</span></td><td>{proposal.distanceKm} km illustrative</td></tr>)}</tbody></table></div></Card>
          <Card className="p-5"><div className="flex items-center gap-2 text-sm font-bold"><Users size={18} /> Capability coverage matrix</div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead><tr className="border-b border-slate-200 text-[10px] uppercase text-slate-400"><th className="py-2">Incident</th><th>Capability</th><th>Proposed target</th><th>Collective coverage</th></tr></thead><tbody>{displayedProposals.flatMap((proposal) => proposal.requiredSkills.map((skill) => <tr key={`${proposal.requestId}-${skill}`} className="border-b border-slate-100"><td className="py-2 font-bold">{proposal.requestId}</td><td>{skill}</td><td>{proposal.targetLabel}</td><td>{proposal.coveredSkills.includes(skill) ? <span className="font-bold text-green-700">Covered</span> : <span className="font-bold text-red-600">Missing mandatory skill</span>}</td></tr>))}</tbody></table></div></Card>
          <div className="grid gap-4 xl:grid-cols-2"><ConstraintPanel run={run} candidateId={selectedSolution} /><Card className="p-5"><div className="text-sm font-bold">Baseline comparison</div><p className="mt-2 text-xs leading-5 text-slate-600">The Response-Efficiency Team is the transparent nearest-eligible baseline. Results use actual candidate availability and listed skills.</p><div className="mt-4 grid grid-cols-2 gap-3">{[candidate, run.candidates.find((item) => item.id === "SOL-DISTANCE")!].filter(Boolean).map((item) => <div key={item.id} className="rounded-lg bg-slate-50 p-3 text-[10px] text-slate-500"><strong className="text-xs text-slate-800">{item.title}</strong><br />Incidents assigned: {item.responderProposals?.length ?? 0}<br />Missing skills: {item.responderProposals?.reduce((sum, entry) => sum + entry.missingSkills.length, 0) ?? 0}<br />Responders used: {new Set(item.responderProposals?.flatMap((entry) => entry.responderIds)).size}</div>)}</div></Card></div>
          {duplicateResponder && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">A responder is selected for conflicting assignments.</div>}
          {displayedProposals.some((proposal) => !state.requests.find((item) => item.id === proposal.requestId)?.allocatedResources?.length) && <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Equipment dependency warning: one or more incidents have no confirmed resource allocations. Review equipment readiness before deployment.</div>}
          <label className="block rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700">Operational instructions<textarea value={instructions} onChange={(event) => setInstructions(event.target.value)} className="mt-2 h-24 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" placeholder="Staging, communications and safety instructions" /></label>
          <div className="flex flex-wrap justify-end gap-2"><Button variant="secondary" icon={Save} onClick={() => { state.updateOptimizationRun(run.id, { selectedSolutionId: selectedSolution }); setFeedback("Assignment draft saved."); }}>Save Draft</Button><Button variant="danger" onClick={() => { state.updateOptimizationRun(run.id, { status: "Rejected" }); setRun({ ...run, status: "Rejected" }); setFeedback("Plan rejected. No responder status changed."); }}>Reject</Button><Button icon={ShieldCheck} disabled={hardInvalid || run.status === "Approved"} onClick={() => setApproveOpen(true)}>Review and Approve</Button></div>
        </>}
      </div>}

      <Modal open={approveOpen} title="Approve responder assignment plan?" onClose={() => setApproveOpen(false)}><p className="text-sm leading-6 text-slate-600">{displayedProposals.length} assignment(s) will be revalidated atomically against current responder availability, active commitments and mandatory capability coverage.</p><div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">Responders: {new Set(displayedProposals.flatMap((item) => item.responderIds)).size} · Missing mandatory capabilities: {displayedProposals.reduce((sum, item) => sum + item.missingSkills.length, 0)} · Conflict status: {duplicateResponder ? "Failed" : "Passed"}</div><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setApproveOpen(false)}>Continue Reviewing</Button><Button onClick={approve}>Confirm Assignments</Button></div></Modal>
      <OptimizationHistory open={historyOpen} onClose={() => setHistoryOpen(false)} runs={state.optimizationRuns.filter((item) => item.category === "Responder Assignment")} context={context} onDuplicate={(previous) => { setMode(previous.mode); setSelectedIds(previous.incidentIds); setObjectives(previous.objectives as typeof objectives); setHistoryOpen(false); setFeedback("Configuration restored. Run again using current availability."); }} />
    </div>
  );
}
