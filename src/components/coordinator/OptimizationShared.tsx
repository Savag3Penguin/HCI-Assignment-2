import { Atom, CheckCircle2, Clock3, History, LoaderCircle, RefreshCw, ShieldAlert, XCircle } from "lucide-react";
import { Button, Card, Modal } from "../ui";
import type { OptimizationContext, OptimizationRun } from "../../services/optimization";
import { isRunOutdated } from "../../services/optimization";

export const processingSteps = [
  "Preparing operational inputs",
  "Retrieving current availability",
  "Formulating objectives and constraints",
  "Generating candidate solutions",
  "Validating mandatory constraints",
  "Preparing coordinator recommendation",
];

export function QuantumLabel() {
  return <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-blue-600"><Atom size={16} /> Simulated hybrid optimization</div>;
}

export function ProcessingPanel({ step, onCancel }: { step: number; onCancel: () => void }) {
  return (
    <Card className="border-blue-200 p-6">
      <div className="flex items-center gap-3"><LoaderCircle className="animate-spin text-blue-600" size={22} /><div><div className="font-bold text-slate-900">Generating and validating candidates</div><div className="text-xs text-slate-500">Local deterministic simulation — no quantum hardware connection</div></div></div>
      <div className="mt-5 space-y-2">{processingSteps.map((item, index) => <div key={item} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${index <= step ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-400"}`}>{index < step ? <CheckCircle2 size={15} /> : index === step ? <LoaderCircle className="animate-spin" size={15} /> : <Clock3 size={15} />}{item}</div>)}</div>
      <Button variant="secondary" className="mt-5" onClick={onCancel}>Cancel Optimization</Button>
    </Card>
  );
}

export function ConstraintPanel({ run, candidateId }: { run: OptimizationRun; candidateId: string }) {
  const candidate = run.candidates.find((item) => item.id === candidateId);
  if (!candidate) return null;
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-sm font-bold"><ShieldAlert size={18} className="text-blue-600" /> Constraint validation</div>
      <div className="mt-4 space-y-2">{candidate.constraints.map((item) => <div key={item.label} className="flex items-start gap-3 rounded-lg border border-slate-200 p-3"><span className={`mt-0.5 ${item.status === "Passed" ? "text-green-600" : item.status === "Failed" ? "text-red-600" : "text-amber-600"}`}>{item.status === "Passed" ? <CheckCircle2 size={16} /> : item.status === "Failed" ? <XCircle size={16} /> : <ShieldAlert size={16} />}</span><div><div className="text-xs font-bold text-slate-800">{item.label} · {item.type}</div><div className="mt-1 text-xs text-slate-500">{item.detail}</div></div></div>)}</div>
    </Card>
  );
}

export function OptimizationHistory({
  open,
  onClose,
  runs,
  context,
  onDuplicate,
}: {
  open: boolean;
  onClose: () => void;
  runs: OptimizationRun[];
  context: OptimizationContext;
  onDuplicate: (run: OptimizationRun) => void;
}) {
  return (
    <Modal open={open} title="Optimization history" onClose={onClose}>
      <div className="max-h-[520px] space-y-3 overflow-y-auto">
        {runs.length === 0 && <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No optimization runs have been saved for this module.</div>}
        {runs.map((run) => {
          const outdated = isRunOutdated(run, context);
          return <div key={run.id} className="rounded-lg border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><div className="text-xs font-bold text-slate-900">{run.id}</div><div className="mt-1 text-[10px] text-slate-500">{run.category} · {new Date(run.generatedAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${outdated ? "bg-amber-50 text-amber-700" : run.status === "Approved" ? "bg-green-50 text-green-700" : "bg-blue-50 text-blue-700"}`}>{outdated && run.status !== "Approved" ? "Outdated" : run.status}</span></div><div className="mt-3 grid grid-cols-2 gap-2 text-[10px] text-slate-500"><span>{run.incidentIds.length} incident(s)</span><span>{run.candidates.length} candidate(s)</span><span>Selected: {run.selectedSolutionId ?? "None"}</span><span>{run.responsibleCoordinator ?? "Awaiting review"}</span></div><Button variant="secondary" icon={RefreshCw} className="mt-3 w-full" onClick={() => onDuplicate(run)}>Use Current Data with This Configuration</Button></div>;
        })}
      </div>
    </Modal>
  );
}

export function SimulationNotice() {
  return <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800"><strong>Simulation notice:</strong> Candidate plans are generated locally using deterministic heuristics and classical constraint checks. No actual quantum hardware is connected, and no operational record changes until coordinator approval.</div>;
}
