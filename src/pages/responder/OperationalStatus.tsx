import { AlertTriangle, Camera, CheckCircle2, ClipboardCheck, Send, Siren } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { MobileEmptyState, MobilePageHeader, SyncLabel } from "../../components/mobile/MobileUI";
import { Button, Card, Modal, PriorityBadge, SelectField } from "../../components/ui";
import { useResponderData } from "../../mobile/useResponder";
import type { ProgressStage } from "../../mobile/types";

const stages: ProgressStage[] = ["Assigned", "Acknowledged", "En Route", "Arrived on Scene", "Response in Progress", "Task Completed"];

export default function OperationalStatus() {
  const { responder, state, activeAssignments, assignments } = useResponderData();
  const [params] = useSearchParams();
  const initialId = params.get("assignment") ?? activeAssignments[0]?.id ?? "";
  const [assignmentId, setAssignmentId] = useState(initialId);
  const [note, setNote] = useState("");
  const [exception, setException] = useState("");
  const [feedback, setFeedback] = useState("");
  const [observationOpen, setObservationOpen] = useState(false);
  const [assistanceOpen, setAssistanceOpen] = useState(params.get("assistance") === "1");
  const [completionOpen, setCompletionOpen] = useState(false);
  const [obsCategory, setObsCategory] = useState("Flood condition");
  const [obsSeverity, setObsSeverity] = useState("Moderate");
  const [obsDescription, setObsDescription] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [assistanceCategory, setAssistanceCategory] = useState("Additional responders");
  const [assistanceUrgency, setAssistanceUrgency] = useState("Urgent");
  const [assistanceDescription, setAssistanceDescription] = useState("");
  const [support, setSupport] = useState("");
  const [summary, setSummary] = useState("");
  const [peopleAssisted, setPeopleAssisted] = useState("");
  const [remaining, setRemaining] = useState("");
  const [hazards, setHazards] = useState("");
  const [equipment, setEquipment] = useState("Operational");
  if (!responder) return null;
  const assignment = assignments.find((item) => item.id === assignmentId);
  const request = state.requests.find((item) => item.id === assignment?.requestId);
  const history = state.responderProgress.filter((item) => item.assignmentId === assignmentId && item.responderId === responder.id).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  const acknowledged = assignment?.acknowledgements?.some((item) => item.responderId === responder.id);
  const currentStage: ProgressStage = history.at(-1)?.stage ?? (acknowledged ? "Acknowledged" : "Assigned");
  const nextStage = stages[stages.indexOf(currentStage) + 1];
  const safetyConfirmation = state.responderStatusConfirmations.find((item) => item.responderId === responder.id && !item.respondedAt);

  const submitProgress = () => {
    if (!assignment) return;
    if (!acknowledged) {
      const result = state.acknowledgeAssignment(assignment.id, responder.id);
      setFeedback(result.message);
      return;
    }
    if (!nextStage) { setFeedback("No further responder transition is available. Await coordinator review."); return; }
    if (nextStage === "Task Completed") { setCompletionOpen(true); return; }
    const result = state.submitResponderProgress(assignment.id, responder.id, nextStage, note, exception ? exception as "Delayed" | "Assistance Required" | "Unable to Proceed" : undefined);
    setFeedback(result.message); if (result.ok) { setNote(""); setException(""); }
  };
  const submitObservation = () => {
    if (!assignment || !request || !obsDescription.trim()) { setFeedback("Enter an observation description."); return; }
    const result = state.addFieldObservation({ assignmentId: assignment.id, requestId: request.id, responderId: responder.id, category: obsCategory, description: obsDescription, severity: obsSeverity as "Low" | "Moderate" | "High" | "Critical", latitude: responder.latitude, longitude: responder.longitude, imageName: photoName || undefined });
    setFeedback(result.message); if (result.ok) { setObservationOpen(false); setObsDescription(""); }
  };
  const submitAssistance = () => {
    if (!assignment || !request || !assistanceDescription.trim()) { setFeedback("Describe the assistance required."); return; }
    const result = state.submitAssistanceRequest({ assignmentId: assignment.id, requestId: request.id, responderId: responder.id, category: assistanceCategory, urgency: assistanceUrgency as "Routine" | "Urgent" | "Immediate", description: assistanceDescription, requiredSupport: support, location: request.location });
    setFeedback(result.message); if (result.ok) setAssistanceOpen(false);
  };
  const submitCompletion = () => {
    if (!assignment || !request) return;
    const result = state.submitCompletionReport({ assignmentId: assignment.id, requestId: request.id, responderId: responder.id, summary, peopleAssisted: peopleAssisted ? Number(peopleAssisted) : undefined, remainingRequirements: remaining, unresolvedHazards: hazards, equipmentCondition: equipment, notes: note });
    setFeedback(result.message); if (result.ok) setCompletionOpen(false);
  };

  if (!assignment || !request) return <div><MobilePageHeader title="Operational Status" eyebrow="S24 · Progress reporting" /><div className="p-4"><MobileEmptyState title="No active assignment" description="A current assignment is required before operational progress can be submitted." /></div></div>;

  return (
    <div>
      <MobilePageHeader title="Operational Status" eyebrow="S24 · Structured field updates" />
      <div className="space-y-4 p-4 pb-24">
        {assignments.length > 1 && <SelectField label="Assignment" value={assignmentId} onChange={(event) => setAssignmentId(event.target.value)}>{assignments.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.requestId}</option>)}</SelectField>}
        {feedback && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-700">{feedback}</div>}
        {safetyConfirmation && <Card className="border-orange-300 bg-orange-50 p-4"><div className="flex items-center gap-2 text-xs font-bold text-orange-900"><AlertTriangle size={16} /> Command Centre safety check</div><p className="mt-2 text-[10px] leading-4 text-orange-800">Provide a self-reported status confirmation. This does not establish medical fitness or change your assignment.</p><div className="mt-3 grid grid-cols-2 gap-2"><Button onClick={() => setFeedback(state.submitStatusConfirmation(responder.id, "I am okay").message)}>I am okay</Button><Button variant="danger" onClick={() => setFeedback(state.submitStatusConfirmation(responder.id, "Need assistance").message)}>Need assistance</Button></div></Card>}
        <Card className="p-4"><div className="flex items-start justify-between"><div><div className="text-[10px] font-bold text-blue-600">{request.id} · {assignment.id}</div><div className="mt-1 text-sm font-bold">{request.title}</div><div className="mt-1 text-xs text-slate-500">{request.area}</div></div><PriorityBadge priority={request.coordinatorPriority ?? request.priority} /></div><div className="mt-3 text-[10px] text-slate-500">Current responder stage: <strong className="text-slate-800">{currentStage}</strong><br />Last update: {history.at(-1) ? new Date(history.at(-1)!.timestamp).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }) : "No responder update"}</div></Card>

        <Card className="p-4"><div className="text-xs font-bold">Progress timeline</div><div className="mt-4 space-y-0">{stages.map((stage, index) => { const done = index <= stages.indexOf(currentStage); const record = history.find((item) => item.stage === stage); return <div key={stage} className="flex gap-3"><div className="flex flex-col items-center"><span className={`grid size-6 place-items-center rounded-full border text-[9px] font-bold ${done ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 bg-white text-slate-400"}`}>{done ? "✓" : index + 1}</span>{index < stages.length - 1 && <span className={`h-7 w-0.5 ${done ? "bg-blue-300" : "bg-slate-200"}`} />}</div><div className="pb-4"><div className={`text-xs font-semibold ${done ? "text-slate-800" : "text-slate-400"}`}>{stage}</div>{record && <div className="mt-0.5 flex items-center gap-2 text-[9px] text-slate-400">{new Date(record.timestamp).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })}<SyncLabel synchronized={record.synchronized} /></div>}</div></div>; })}</div></Card>

        <Card className="p-4"><div className="text-xs font-bold">Next operational update</div><div className="mt-2 rounded-lg bg-blue-50 p-3 text-sm font-bold text-blue-800">{!acknowledged ? "Acknowledge Assignment" : nextStage ?? "Await Coordinator Review"}</div><SelectField className="mt-3" label="Exceptional condition (optional)" value={exception} onChange={(event) => setException(event.target.value)}><option value="">No exception</option><option>Delayed</option><option>Assistance Required</option><option>Unable to Proceed</option></SelectField><label className="mt-3 block text-xs font-semibold">Operational note<textarea value={note} onChange={(event) => setNote(event.target.value)} className="mt-1.5 h-20 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" placeholder="Optional concise field note" /></label><Button className="mt-3 h-12 w-full" icon={Send} disabled={!nextStage && acknowledged} onClick={submitProgress}>{nextStage === "Task Completed" ? "Open Completion Report" : !acknowledged ? "Acknowledge Assignment" : `Submit ${nextStage}`}</Button></Card>

        <div className="grid grid-cols-2 gap-2"><Button variant="secondary" icon={Camera} className="min-h-14" onClick={() => setObservationOpen(true)}>Field Observation</Button><Button variant="danger" icon={Siren} className="min-h-14" onClick={() => setAssistanceOpen(true)}>Request Assistance</Button></div>
      </div>

      <Modal open={observationOpen} title="Submit Field Observation" onClose={() => setObservationOpen(false)}><SelectField label="Category" value={obsCategory} onChange={(event) => setObsCategory(event.target.value)}>{["Flood condition", "Access restriction", "Affected individuals", "Equipment issue", "Medical assistance requirement", "Environmental hazard", "General operational observation"].map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField className="mt-3" label="Reported severity" value={obsSeverity} onChange={(event) => setObsSeverity(event.target.value)}><option>Low</option><option>Moderate</option><option>High</option><option>Critical</option></SelectField><label className="mt-3 block text-sm font-semibold">Description<textarea value={obsDescription} onChange={(event) => setObsDescription(event.target.value)} className="mt-1.5 h-24 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" /></label><label className="mt-3 block text-sm font-semibold">Optional image<input type="file" accept="image/*" onChange={(event) => setPhotoName(event.target.files?.[0]?.name ?? "")} className="mt-1.5 block w-full text-xs" /></label>{photoName && <div className="mt-2 text-[10px] text-amber-700">Temporary local preview only: {photoName}</div>}<div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setObservationOpen(false)}>Cancel</Button><Button onClick={submitObservation}>Submit Observation</Button></div></Modal>
      <Modal open={assistanceOpen} title="Request Additional Assistance" onClose={() => setAssistanceOpen(false)}><SelectField label="Assistance category" value={assistanceCategory} onChange={(event) => setAssistanceCategory(event.target.value)}>{["Additional responders", "Additional rescue equipment", "Medical assistance", "Transportation support", "Route reassessment", "Responder safety concern", "Other operational support"].map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField className="mt-3" label="Urgency" value={assistanceUrgency} onChange={(event) => setAssistanceUrgency(event.target.value)}><option>Routine</option><option>Urgent</option><option>Immediate</option></SelectField><label className="mt-3 block text-sm font-semibold">Description<textarea value={assistanceDescription} onChange={(event) => setAssistanceDescription(event.target.value)} className="mt-1.5 h-24 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" /></label><label className="mt-3 block text-sm font-semibold">Required resources or personnel<input value={support} onChange={(event) => setSupport(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setAssistanceOpen(false)}>Cancel</Button><Button variant="danger" onClick={submitAssistance}>Submit Request</Button></div></Modal>
      <Modal open={completionOpen} title="Submit Task Completion" onClose={() => setCompletionOpen(false)}><div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800"><AlertTriangle className="shrink-0" size={16} /> Completion is sent for coordinator review and does not resolve the incident.</div><label className="mt-3 block text-sm font-semibold">Actions performed<textarea value={summary} onChange={(event) => setSummary(event.target.value)} className="mt-1.5 h-24 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" /></label><label className="mt-3 block text-sm font-semibold">Individuals assisted<input type="number" min="0" value={peopleAssisted} onChange={(event) => setPeopleAssisted(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label><label className="mt-3 block text-sm font-semibold">Remaining assistance requirements<input value={remaining} onChange={(event) => setRemaining(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label><label className="mt-3 block text-sm font-semibold">Unresolved hazards<input value={hazards} onChange={(event) => setHazards(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" /></label><SelectField className="mt-3" label="Equipment condition" value={equipment} onChange={(event) => setEquipment(event.target.value)}><option>Operational</option><option>Requires inspection</option><option>Damaged</option><option>Missing item</option></SelectField><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setCompletionOpen(false)}>Cancel</Button><Button icon={CheckCircle2} disabled={!summary.trim()} onClick={submitCompletion}>Confirm Completion</Button></div></Modal>
    </div>
  );
}
