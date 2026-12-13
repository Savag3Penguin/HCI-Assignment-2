import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock3,
  Edit3,
  FileText,
  History,
  MapPin,
  MessageSquarePlus,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { useAuth } from "../../auth/AuthContext";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, Modal, PriorityBadge, SelectField, StatusBadge, TextInput } from "../../components/ui";
import { requestSources, type EmergencyRequest, type Priority } from "../../data/mockData";
import { useAppState } from "../../state/AppState";
import { analyseIncident } from "../../services/asi";

function formatDate(value?: string) {
  if (!value) return "Not available";
  return new Date(value).toLocaleString("en-MY", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kuala_Lumpur" }) + " MYT";
}

function DetailRow({ label, value }: { label: string; value?: ReactNode }) {
  return <div className="grid gap-1 border-b border-slate-100 py-3 last:border-0 sm:grid-cols-[170px_1fr]"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="text-sm text-slate-800">{value || <span className="text-slate-400">Not available</span>}</dd></div>;
}

function TagList({ items }: { items?: string[] }) {
  return items?.length ? <div className="flex flex-wrap gap-2">{items.map((item) => <span key={item} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600">{item}</span>)}</div> : <span className="text-sm text-slate-400">None reported</span>;
}

function ChoiceGroup({ options, values, onChange }: { options: string[]; values: string[]; onChange: (values: string[]) => void }) {
  return <div className="flex flex-wrap gap-2">{options.map((option) => { const selected = values.includes(option); return <button type="button" key={option} onClick={() => onChange(selected ? values.filter((item) => item !== option) : [...values, option])} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${selected ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-300 text-slate-600"}`}>{selected && <Check className="mr-1 inline" size={12} />}{option}</button>; })}</div>;
}

export default function RequestDetails() {
  const { requestId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const state = useAppState();
  const { requests, activities, updateRequest, addActivity, addNotification } = state;
  const request = requests.find((item) => item.id === requestId);
  const [editOpen, setEditOpen] = useState(params.get("edit") === "1");
  const [noteOpen, setNoteOpen] = useState(params.get("note") === "1");
  const [success, setSuccess] = useState(params.get("created") === "1" ? "Emergency request submitted successfully and sent for coordinator review." : "");
  const [note, setNote] = useState("");
  const [noteCategory, setNoteCategory] = useState("Caller Update");
  const [edit, setEdit] = useState<Partial<EmergencyRequest>>(request ?? {});

  if (!request) {
    return <div className="mx-auto max-w-xl py-16 text-center"><AlertTriangle className="mx-auto text-amber-500" size={36} /><h1 className="mt-4 text-xl font-bold text-slate-900">Request not found</h1><p className="mt-2 text-sm text-slate-500">The requested record is not available in the shared dataset.</p><Button className="mt-5" onClick={() => navigate("/app/helpline/requests")}>Back to Requests</Button></div>;
  }
  const source = requestSources.find((item) => item.id === request.sourceId);
  const requestActivities = activities.filter((item) => item.entityId === request.id).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const progress = ["Pending Review", "Pending Assignment", "Assigned", "In Progress", "Resolved"];
  const normalizedStatus = request.status === "Pending assignment" ? "Pending Assignment" : request.status === "In progress" ? "In Progress" : request.status;
  const progressIndex = progress.indexOf(normalizedStatus);
  const mobileAssignment = state.assignments.find((item) => item.requestId === request.id);
  const mobileProgress = mobileAssignment ? state.responderProgress.filter((item) => item.assignmentId === mobileAssignment.id) : [];
  const generatedAnalysis = analyseIncident(request, { requests, resources: state.resources, responders: state.responders, shelters: state.shelters, activities });
  const savedAnalysis = state.asiAnalyses.find((item) => item.requestId === request.id);
  const sharedAnalysis = savedAnalysis ? { ...generatedAnalysis, reviewStatus: savedAnalysis.reviewStatus } : generatedAnalysis;

  const closeQueryModal = (type: "edit" | "note") => {
    if (type === "edit") setEditOpen(false); else setNoteOpen(false);
    params.delete(type);
    setParams(params, { replace: true });
  };
  const saveEdit = (event: FormEvent) => {
    event.preventDefault();
    updateRequest(request.id, edit, { actorId: user?.id ?? "USR-001", action: "Request information updated", detail: "Helpline agent updated caller or incident information." });
    addNotification({ title: "Request information updated", message: `${request.id} information was updated by the helpline team.`, level: "Info", read: false, requestId: request.id });
    closeQueryModal("edit");
    setSuccess("Request information updated successfully.");
  };
  const saveNote = (event: FormEvent) => {
    event.preventDefault();
    if (!note.trim()) return;
    const combined = [request.additionalNotes, `[${noteCategory}] ${note.trim()}`].filter(Boolean).join("\n");
    updateRequest(request.id, { additionalNotes: combined });
    addActivity({ actorId: user?.id ?? "USR-001", action: `${noteCategory} note added`, entityId: request.id, detail: note.trim(), category: noteCategory });
    setNote("");
    closeQueryModal("note");
    setSuccess("Supplementary note added to the activity history.");
  };
  const reassess = () => {
    const analysis = analyseIncident(request, { requests, resources: state.resources, responders: state.responders, shelters: state.shelters, activities });
    updateRequest(request.id, { asiPriority: analysis.suggestedPriority, asiAssessedAt: analysis.generatedAt, asiExplanation: analysis.summary, asiRiskFactors: analysis.riskFactors });
    state.saveAsiAnalysis(analysis);
    addActivity({ actorId: "ASI-SIMULATION", action: "ASI priority reassessment generated", entityId: request.id, detail: `Suggested priority: ${analysis.suggestedPriority}. Coordinator review required.` });
    setSuccess("Simulated ASI reassessment completed. Coordinator-confirmed priority was not changed.");
  };

  return (
    <div className="mx-auto max-w-[1400px]">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/helpline" }, { label: "Emergency Requests", path: "/app/helpline/requests" }, { label: request.id }]} />
      {success && <div className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700"><CheckCircle2 size={18} />{success}<button onClick={() => setSuccess("")} className="ml-auto text-xs underline">Dismiss</button></div>}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">{request.id}</span><StatusBadge status={request.status} /><PriorityBadge priority={request.priority} /></div><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{request.title}</h1><p className="mt-1 text-sm text-slate-500">{request.category} · {source?.name}</p><div className="mt-2 text-xs text-slate-400">Submitted {formatDate(request.reportedAt)} · Updated {formatDate(request.lastUpdatedAt)}</div></div>
        <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => navigate("/app/helpline/requests")}>Back to Requests</Button><Button variant="secondary" icon={Edit3} onClick={() => { setEdit(request); setEditOpen(true); }}>Edit Information</Button><Button icon={MessageSquarePlus} onClick={() => setNoteOpen(true)}>Add Note</Button></div>
      </div>

      {mobileAssignment && <Card className="mt-5 p-4"><div className="text-xs font-bold text-slate-900">Frontline response progress</div><div className="mt-3 flex flex-wrap gap-2">{(mobileAssignment.responderIds ?? []).map((responderId) => { const acknowledged = mobileAssignment.acknowledgements?.some((item) => item.responderId === responderId); const latest = mobileProgress.find((item) => item.responderId === responderId); return <span key={responderId} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[10px] font-semibold text-slate-700">{responderId}: {latest?.stage ?? (acknowledged ? "Acknowledged" : "Assigned")}</span>; })}</div><div className="mt-2 text-[10px] text-slate-400">High-level operational progress only. Detailed responder communications remain restricted.</div></Card>}
      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.75fr)]">
        <div className="space-y-4">
          <Card className={`p-4 ${sharedAnalysis.reviewStatus === "Potentially outdated" ? "border-amber-300 bg-amber-50" : "border-blue-200 bg-blue-50/40"}`}><div className="flex items-center justify-between"><div className="text-xs font-bold text-slate-800">Shared ASI analysis status</div><span className="text-[10px] font-bold text-amber-700">{sharedAnalysis.reviewStatus}</span></div><div className="mt-2 text-xs leading-5 text-slate-600"><strong>Missing information:</strong> {sharedAnalysis.missingInformation.length ? sharedAnalysis.missingInformation.join(", ") : "No key information gaps identified."}</div><div className="mt-2 text-[10px] text-slate-400">Generated {formatDate(request.asiAssessedAt ?? sharedAnalysis.generatedAt)} · Coordinator-confirmed priority remains unchanged.</div></Card>
          <Card className="p-5"><div className="flex items-center gap-2"><FileText size={18} className="text-blue-600" /><h2 className="text-sm font-bold text-slate-900">Request Overview</h2></div><p className="mt-4 text-sm leading-6 text-slate-700">{request.description}</p><dl className="mt-3"><DetailRow label="Affected individuals" value={`${request.peopleAffected || "Unknown"}`} /><DetailRow label="Vulnerable individuals" value={request.vulnerableCount ? `${request.vulnerableCount}` : "None or unknown"} /><DetailRow label="Vulnerability indicators" value={<TagList items={request.vulnerabilities} />} /><DetailRow label="Immediate hazards" value={<TagList items={request.immediateHazards} />} /><DetailRow label="Requested assistance" value={<TagList items={request.assistanceTypes ?? request.requiredResources} />} /><DetailRow label="Information status" value={request.informationConfidence} /></dl></Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5"><div className="flex items-center gap-2"><UserRound size={18} className="text-blue-600" /><h2 className="text-sm font-bold text-slate-900">Requester Information</h2></div><dl className="mt-3"><DetailRow label="Requester name" value={request.requesterName} /><DetailRow label="Contact number" value={request.contactNumber ? <a href={`tel:${request.contactNumber}`} className="font-semibold text-blue-600">{request.contactNumber}</a> : undefined} /><DetailRow label="Alternative contact" value={request.alternativeContactNumber} /><DetailRow label="Relationship" value={request.relationship} /></dl></Card>
            <Card className="p-5"><div className="flex items-center gap-2"><MapPin size={18} className="text-blue-600" /><h2 className="text-sm font-bold text-slate-900">Incident Location</h2></div><dl className="mt-3"><DetailRow label="Affected area" value={request.area} /><DetailRow label="Address" value={request.address ?? request.location} /><DetailRow label="Landmark" value={request.landmark} /><DetailRow label="Coordinates" value={request.latitude && request.longitude ? `${request.latitude}, ${request.longitude}` : undefined} /></dl><div className="relative mt-3 h-40 overflow-hidden rounded-lg border border-slate-200 bg-slate-100"><div className="absolute inset-0 opacity-50 [background-image:linear-gradient(#cbd5e1_1px,transparent_1px),linear-gradient(90deg,#cbd5e1_1px,transparent_1px)] [background-size:24px_24px]" /><span className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-blue-600 text-white"><MapPin size={18} /></span><span className="absolute bottom-2 left-2 rounded bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 shadow">Simulated map · {request.area}</span></div></Card>
          </div>
          <Card className="p-5"><div className="flex items-center gap-2"><History size={18} className="text-blue-600" /><h2 className="text-sm font-bold text-slate-900">Activity History</h2></div><div className="mt-5 space-y-0">{requestActivities.length ? requestActivities.map((item, index) => <div key={item.id} className="relative flex gap-3 pb-5 last:pb-0">{index < requestActivities.length - 1 && <span className="absolute left-3.5 top-7 h-full w-px bg-slate-200" />}<span className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full border border-blue-200 bg-blue-50 text-blue-600"><Activity size={13} /></span><div><div className="text-sm font-semibold text-slate-700">{item.action}</div>{item.detail && <div className="mt-1 text-xs leading-5 text-slate-500">{item.detail}</div>}<div className="mt-1 text-[10px] text-slate-400">{item.actorId === "USR-001" ? "Nur Aisyah Rahman" : item.actorId === "ASI-SIMULATION" ? "ResQ ASI Simulation" : item.actorId} · {formatDate(item.timestamp)}</div></div></div>) : <p className="text-sm text-slate-500">No activity has been recorded.</p>}</div></Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><Bot size={18} className="text-blue-600" /><h2 className="text-sm font-bold text-slate-900">ASI Priority Assessment</h2></div>{request.asiPriority && <PriorityBadge priority={request.asiPriority} />}</div><div className="mt-4 space-y-3 rounded-lg bg-slate-50 p-3 text-xs"><div className="flex justify-between"><span className="text-slate-500">Agent-reported urgency</span><strong>{request.agentUrgency ?? "Unable to determine"}</strong></div><div className="flex justify-between"><span className="text-slate-500">ASI recommendation</span><strong>{request.asiPriority ?? "Not generated"}</strong></div><div className="flex justify-between"><span className="text-slate-500">Coordinator-confirmed</span><strong>{request.coordinatorPriority ?? "Awaiting review"}</strong></div></div><p className="mt-4 text-xs leading-5 text-slate-600">{request.asiExplanation ?? "No simulated assessment explanation is currently available."}</p><div className="mt-3"><TagList items={request.asiRiskFactors} /></div><div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5 text-amber-800">Simulated recommendation only. Final operational priority remains coordinator-controlled.</div><Button variant="secondary" icon={RefreshCw} className="mt-3 w-full" onClick={reassess}>Request Reassessment</Button></Card>
          <Card className="p-5"><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-blue-600" /><h2 className="text-sm font-bold text-slate-900">Operational Status</h2></div><div className="mt-5 space-y-0">{progress.map((step, index) => <div key={step} className="relative flex items-center gap-3 pb-4 last:pb-0">{index < progress.length - 1 && <span className={`absolute left-2.5 top-5 h-full w-px ${index < progressIndex ? "bg-blue-500" : "bg-slate-200"}`} />}<span className={`relative z-10 size-5 rounded-full border-4 ${index <= progressIndex ? "border-blue-600 bg-white" : "border-slate-300 bg-white"}`} /><span className={`text-xs font-semibold ${index <= progressIndex ? "text-slate-800" : "text-slate-400"}`}>{step}</span></div>)}</div><div className="mt-5 border-t border-slate-100 pt-4"><DetailRow label="Assigned team" value={request.assignedTeam ?? "Awaiting coordinator assignment."} /><DetailRow label="Allocated resources" value={request.allocatedResources?.join(", ") ?? "None allocated"} /><DetailRow label="Assignment time" value={formatDate(request.assignmentTimestamp)} /></div><div className="mt-2 text-[10px] text-slate-400">Assignment information is read-only for helpline agents.</div></Card>
          <Card className="p-5"><div className="flex items-center gap-2"><FileText size={18} className="text-blue-600" /><h2 className="text-sm font-bold text-slate-900">Source Information</h2></div><dl className="mt-3"><DetailRow label="Original source" value={source?.name} /><DetailRow label="External reference" value={request.externalReferenceId} /><DetailRow label="Original submission" value={formatDate(request.reportedAt)} /><DetailRow label="Created or imported by" value={request.createdBy === "SYSTEM-INTEGRATION" ? "Third-party integration" : "Nur Aisyah Rahman"} /><DetailRow label="Last synchronization" value={request.sourceId === "SRC-002" ? formatDate(request.lastUpdatedAt) : "Not applicable"} /></dl></Card>
        </div>
      </div>

      <Modal open={editOpen} title={`Edit ${request.id} information`} onClose={() => closeQueryModal("edit")}>
        <form onSubmit={saveEdit} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">Original source, request ID, coordinator decisions, assignments and deployment status cannot be edited by helpline agents.</div>
          <TextInput label="Requester name" value={edit.requesterName ?? ""} onChange={(event) => setEdit((current) => ({ ...current, requesterName: event.target.value }))} />
          <div className="grid grid-cols-2 gap-3"><TextInput label="Contact number" value={edit.contactNumber ?? ""} onChange={(event) => setEdit((current) => ({ ...current, contactNumber: event.target.value }))} /><TextInput label="Alternative contact" value={edit.alternativeContactNumber ?? ""} onChange={(event) => setEdit((current) => ({ ...current, alternativeContactNumber: event.target.value }))} /></div>
          <TextInput label="Incident location" value={edit.location ?? ""} onChange={(event) => setEdit((current) => ({ ...current, location: event.target.value, address: event.target.value }))} />
          <label><span className="mb-1.5 block text-sm font-semibold text-slate-700">Emergency description</span><textarea rows={4} value={edit.description ?? ""} onChange={(event) => setEdit((current) => ({ ...current, description: event.target.value }))} className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-blue-500" /></label>
          <div className="grid grid-cols-2 gap-3"><TextInput type="number" min="0" label="Affected individuals" value={String(edit.peopleAffected ?? 0)} onChange={(event) => setEdit((current) => ({ ...current, peopleAffected: Number(event.target.value) }))} /><TextInput type="number" min="0" label="Vulnerable individuals" value={String(edit.vulnerableCount ?? 0)} onChange={(event) => setEdit((current) => ({ ...current, vulnerableCount: Number(event.target.value) }))} /></div>
          <SelectField label="Agent-reported urgency" value={edit.agentUrgency ?? "Unable to determine"} onChange={(event) => setEdit((current) => ({ ...current, agentUrgency: event.target.value as EmergencyRequest["agentUrgency"] }))}>{["Unable to determine", "Critical", "High", "Medium", "Low"].map((item) => <option key={item}>{item}</option>)}</SelectField>
          <div><div className="mb-2 text-sm font-semibold text-slate-700">Immediate hazards</div><ChoiceGroup options={["Rising floodwater", "Strong water currents", "Medical emergency", "Electrical hazard", "Blocked access route", "Structural damage"]} values={edit.immediateHazards ?? []} onChange={(values) => setEdit((current) => ({ ...current, immediateHazards: values }))} /></div>
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white pt-4"><Button type="button" variant="secondary" onClick={() => closeQueryModal("edit")}>Cancel</Button><Button type="submit">Save Changes</Button></div>
        </form>
      </Modal>
      <Modal open={noteOpen} title={`Add note to ${request.id}`} onClose={() => closeQueryModal("note")}>
        <form onSubmit={saveNote}><SelectField label="Note category" value={noteCategory} onChange={(event) => setNoteCategory(event.target.value)}><option>Caller Update</option><option>Additional Information</option><option>Follow-up</option></SelectField><label className="mt-4 block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Note content</span><textarea required rows={5} value={note} onChange={(event) => setNote(event.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-blue-500" placeholder="Record new information or follow-up context…" /></label><div className="mt-5 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => closeQueryModal("note")}>Cancel</Button><Button type="submit">Save Note</Button></div></form>
      </Modal>
    </div>
  );
}
