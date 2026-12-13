import { AlertTriangle, CheckCircle2, ChevronRight, Glasses, GraduationCap, MapPin, MessageSquare, PackageCheck, Route, ShieldCheck, Users } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { MobileEmptyState, MobilePageHeader } from "../../components/mobile/MobileUI";
import { Button, Card, Modal, PriorityBadge, SelectField } from "../../components/ui";
import { useResponderData } from "../../mobile/useResponder";

export default function AssignmentsPage() {
  const { assignmentId } = useParams();
  const { responder, state, assignments } = useResponderData();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [feedback, setFeedback] = useState("");
  const [issueOpen, setIssueOpen] = useState(false);
  const [issue, setIssue] = useState("");
  if (!responder) return null;
  const assignment = assignmentId ? assignments.find((item) => item.id === assignmentId) : undefined;

  if (!assignmentId) {
    const filtered = assignments.filter((item) => {
      const request = state.requests.find((entry) => entry.id === item.requestId);
      return (statusFilter === "All" || item.status === statusFilter) && (priorityFilter === "All" || (request?.coordinatorPriority ?? request?.priority) === priorityFilter);
    });
    const groups = [
      { label: "New", items: filtered.filter((item) => !item.acknowledgements?.some((ack) => ack.responderId === responder.id) && item.status === "Approved") },
      { label: "Active", items: filtered.filter((item) => !["Approved", "Completed"].includes(item.status) || (item.status === "Approved" && item.acknowledgements?.some((ack) => ack.responderId === responder.id))) },
      { label: "Completed", items: filtered.filter((item) => item.status === "Completed" || state.completionReports.some((report) => report.assignmentId === item.id && report.responderId === responder.id)) },
    ];
    return (
      <div>
        <MobilePageHeader title="Assignments" eyebrow="S22 · My operational tasks" />
        <div className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-2"><SelectField value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option><option>Approved</option><option>Acknowledged</option><option>En route</option><option>On scene</option><option>Response in progress</option><option>Completed</option></SelectField><SelectField value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option>All</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></SelectField></div>
          {assignments.length === 0 && <MobileEmptyState title="No assignments" description="Approved assignments for you or your team will appear here." />}
          {groups.map((group) => group.items.length > 0 && <section key={group.label}><div className="mb-2 flex items-center justify-between"><div className="text-xs font-bold text-slate-700">{group.label}</div><span className="text-[10px] text-slate-400">{group.items.length}</span></div><div className="space-y-2">{group.items.map((item) => { const request = state.requests.find((entry) => entry.id === item.requestId); if (!request) return null; return <button key={item.id} onClick={() => navigate(`/responder/assignments/${item.id}`)} className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm"><div className="flex items-start justify-between gap-2"><div><div className="text-[10px] font-bold text-blue-600">{request.id} · {item.id}</div><div className="mt-1 text-sm font-bold text-slate-900">{request.title}</div></div><PriorityBadge priority={request.coordinatorPriority ?? request.priority} /></div><div className="mt-2 flex items-center gap-1 text-[10px] text-slate-500"><MapPin size={12} /> {request.area}</div><div className="mt-3 flex items-center justify-between"><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-600">{item.status}</span><ChevronRight size={17} className="text-slate-400" /></div></button>; })}</div></section>)}
        </div>
      </div>
    );
  }

  if (!assignment) return <div><MobilePageHeader title="Assignment unavailable" back /><div className="p-4"><MobileEmptyState title="Access restricted" description="This assignment is not linked to your responder profile or team." /></div></div>;
  const request = state.requests.find((item) => item.id === assignment.requestId);
  if (!request) return null;
  const acknowledged = assignment.acknowledgements?.find((item) => item.responderId === responder.id);
  const equipmentAcknowledged = assignment.equipmentAcknowledgedBy?.includes(responder.id);
  const allocations = state.resourceAllocations.filter((item) => item.requestId === request.id && item.status === "Active");
  const team = state.teams.find((item) => item.id === assignment.teamId);
  const route = state.approvedRoutes.find((item) => item.id === assignment.routeId || item.incidentId === request.id);
  const strategy = state.decisionRecords.find((item) => item.requestId === request.id && item.status === "Confirmed");
  const completion = state.completionReports.find((item) => item.assignmentId === assignment.id && item.responderId === responder.id);

  const acknowledge = () => {
    const result = state.acknowledgeAssignment(assignment.id, responder.id);
    setFeedback(result.message);
  };
  const reportIssue = () => {
    if (!issue.trim()) { setFeedback("Describe why you cannot perform the assignment."); return; }
    const result = state.submitAssistanceRequest({ assignmentId: assignment.id, requestId: request.id, responderId: responder.id, category: "Assignment issue", urgency: "Urgent", description: issue, requiredSupport: "Coordinator review", location: request.location });
    setFeedback(result.message); if (result.ok) setIssueOpen(false);
  };

  return (
    <div>
      <MobilePageHeader title="Assignment Details" eyebrow={`${request.id} · ${assignment.id}`} back />
      <div className="space-y-4 p-4 pb-24">
        {feedback && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-700">{feedback}</div>}
        <Card className="p-4"><div className="flex items-start justify-between gap-2"><div><div className="text-sm font-bold">{request.title}</div><div className="mt-1 text-xs text-slate-500">{request.category} · {request.location}</div></div><PriorityBadge priority={request.coordinatorPriority ?? request.priority} /></div><div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">{request.description}</div><div className="mt-3 grid grid-cols-2 gap-2 text-[10px]"><div><span className="text-slate-400">Affected people</span><div className="font-bold">{request.peopleAffected}</div></div><div><span className="text-slate-400">Assignment status</span><div className="font-bold">{assignment.status}</div></div></div><div className="mt-3 flex flex-wrap gap-1">{request.immediateHazards?.map((item) => <span key={item} className="rounded-full bg-red-50 px-2 py-1 text-[9px] font-bold text-red-700">{item}</span>)}</div></Card>

        <Card className="p-4"><div className="flex items-center gap-2 text-xs font-bold"><ShieldCheck size={16} className="text-blue-600" /> Approved operational instructions</div><p className="mt-3 text-xs leading-5 text-slate-600">{assignment.instructions || "Proceed according to Command Centre instructions and maintain team communication."}</p>{strategy && <div className="mt-3 rounded-lg bg-blue-50 p-3"><div className="text-[9px] font-bold uppercase text-blue-700">Approved response strategy</div><div className="mt-1 text-xs font-bold">{strategy.selectedStrategyTitle}</div></div>}<div className="mt-3 text-[10px] text-slate-500"><strong>Your role:</strong> {assignment.operationalRoles?.[responder.id] ?? responder.specialization}</div></Card>

        <Card className="p-4"><div className="flex items-center justify-between"><div className="flex items-center gap-2 text-xs font-bold"><PackageCheck size={16} /> Assigned resources</div>{allocations.length > 0 && <button onClick={() => { const result = state.acknowledgeEquipment(assignment.id, responder.id); setFeedback(result.message); }} disabled={equipmentAcknowledged} className="text-[10px] font-bold text-blue-600 disabled:text-green-600">{equipmentAcknowledged ? "Receipt recorded" : "Acknowledge receipt"}</button>}</div><div className="mt-3 space-y-2">{allocations.length ? allocations.map((item) => { const resource = state.resources.find((entry) => entry.id === item.resourceId); return <div key={item.id} className="rounded-lg bg-slate-50 p-3 text-xs"><div className="font-bold">{resource?.name} × {item.quantity}</div><div className="mt-1 text-[10px] text-slate-500">{resource?.location} · {resource?.condition}</div></div>; }) : <div className="text-xs text-slate-500">No resource allocation is linked to this incident.</div>}</div>{allocations.length > 0 && <Button variant="secondary" className="mt-3 w-full" onClick={() => { setIssue("Assigned equipment is missing or unavailable: "); setIssueOpen(true); }}>Report Equipment Issue</Button>}</Card>

        <Card className="p-4"><div className="flex items-center gap-2 text-xs font-bold"><Users size={16} /> Assigned response team</div><div className="mt-3 text-xs font-bold">{team?.name ?? "Individual assignment"}</div><div className="mt-2 space-y-2">{assignment.responderIds?.map((id) => { const member = state.responders.find((item) => item.id === id); const progress = state.responderProgress.find((item) => item.assignmentId === assignment.id && item.responderId === id); return <div key={id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 text-[10px]"><span><strong>{member?.callSign ?? id}</strong><br />{member?.skills?.slice(0, 2).join(", ")}</span><span className="text-right text-slate-500">{progress?.stage ?? "Assigned"}</span></div>; })}</div><Button variant="secondary" icon={MessageSquare} className="mt-3 w-full" onClick={() => navigate("/responder/messages")}>Open Team Channel</Button></Card>

        <Card className="p-4"><div className="flex items-center gap-2 text-xs font-bold"><Route size={16} /> Approved route</div>{route ? <><div className="mt-3 text-sm font-bold">{route.id}</div><div className="mt-1 text-xs text-slate-500">{route.origin} → {route.destination}</div><div className="mt-2 text-[10px] text-slate-500">{route.distanceKm} km · ~{route.minutes} min · {route.mode}<br />Status: {route.status}</div><Button className="mt-3 w-full" onClick={() => navigate(`/responder/map?assignment=${assignment.id}`)}>View Approved Route</Button></> : <div className="mt-3 text-xs leading-5 text-slate-500">Route planning is pending. Do not begin navigation using an unapproved route.</div>}</Card>

        {completion && <Card className="border-green-200 bg-green-50 p-4"><div className="text-xs font-bold text-green-800">Completion report</div><p className="mt-2 text-xs text-slate-600">{completion.summary}</p><div className="mt-2 text-[10px] font-bold text-green-700">{completion.reviewStatus}</div></Card>}
        <div className="grid grid-cols-2 gap-2"><Button icon={Glasses} onClick={() => navigate(`/xr/ar?assignment=${assignment.id}&origin=${encodeURIComponent(`/responder/assignments/${assignment.id}`)}`)}>Open AR</Button><Button variant="secondary" icon={GraduationCap} onClick={() => navigate(`/xr/training?origin=${encodeURIComponent(`/responder/assignments/${assignment.id}`)}`)}>VR Training</Button></div>
        {!acknowledged ? <div className="sticky bottom-2 space-y-2 rounded-xl border border-amber-200 bg-white p-3 shadow-xl"><Button className="h-12 w-full" onClick={acknowledge}>Acknowledge Assignment</Button><Button variant="secondary" className="w-full" onClick={() => setIssueOpen(true)}>Report Assignment Issue</Button></div> : <div className="grid grid-cols-2 gap-2"><Button onClick={() => navigate(`/responder/status?assignment=${assignment.id}`)}>Update Status</Button><Button variant="secondary" onClick={() => navigate("/responder/messages")}>Message Coordinator</Button></div>}
      </div>

      <Modal open={issueOpen} title="Report Assignment Issue" onClose={() => setIssueOpen(false)}><p className="text-xs leading-5 text-slate-500">This sends a review request to Command Centre. It does not remove you from the assignment.</p><label className="mt-4 block text-sm font-semibold">Reason<textarea value={issue} onChange={(event) => setIssue(event.target.value)} className="mt-1.5 h-28 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" /></label><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setIssueOpen(false)}>Cancel</Button><Button onClick={reportIssue}>Send to Coordinator</Button></div></Modal>
    </div>
  );
}
