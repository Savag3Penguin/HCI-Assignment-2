import { AlertTriangle, Glasses, LocateFixed, MapPin, Navigation, Pause, Play, Plus, RotateCcw, SkipForward, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { MobileEmptyState, MobilePageHeader } from "../../components/mobile/MobileUI";
import { Button, Card, Modal, SelectField } from "../../components/ui";
import { useResponderData } from "../../mobile/useResponder";
import { SelangorSchematicBase } from "../../components/coordinator/OperationalMap";

export default function RouteGuidance() {
  const { responder, state, assignments, activeAssignment, operationalState } = useResponderData();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const assignment = assignments.find((item) => item.id === params.get("assignment")) ?? activeAssignment;
  const request = state.requests.find((item) => item.id === assignment?.requestId);
  const route = state.approvedRoutes.find((item) => item.id === assignment?.routeId || item.incidentId === assignment?.requestId);
  const [segment, setSegment] = useState(operationalState?.currentRouteSegment ?? 0);
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [category, setCategory] = useState("Flooded road");
  const [severity, setSeverity] = useState("High");
  const [description, setDescription] = useState("");
  const [imageName, setImageName] = useState("");
  const [feedback, setFeedback] = useState("");
  const timer = useRef<number | null>(null);
  const totalSegments = Math.max(1, route?.segmentIds.length ?? 1);
  const progress = Math.min(1, segment / totalSegments);
  const invalid = route?.status === "Requires Review";

  const advance = () => {
    if (!responder || !route || invalid) return;
    setSegment((current) => {
      const next = Math.min(totalSegments, current + 1);
      state.updateResponderLocation(responder.id, 3.02 + next * 0.009, 101.52 + next * 0.012, next);
      if (next >= totalSegments) setPlaying(false);
      return next;
    });
  };

  useEffect(() => {
    if (playing && !invalid) timer.current = window.setInterval(advance, 1100);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [playing, invalid, totalSegments]);

  if (!responder) return null;
  if (!assignment || !request) return <div><MobilePageHeader title="Route Guidance" eyebrow="S23 · Simulated navigation" /><div className="p-4"><MobileEmptyState title="No active assignment" description="Route guidance becomes available when an approved assignment is linked to your profile." /></div></div>;
  if (!route) return <div><MobilePageHeader title="Route Guidance" eyebrow={assignment.id} /><div className="p-4"><MobileEmptyState title="Approved route pending" description="Command Centre has not approved an operational route for this assignment. Do not use an unapproved route." /></div></div>;

  const remainingDistance = Math.max(0, route.distanceKm * (1 - progress));
  const remainingMinutes = Math.max(0, Math.round(route.minutes * (1 - progress)));
  const submitObstruction = () => {
    if (!description.trim()) { setFeedback("Describe the reported obstruction."); return; }
    const result = state.addFieldObservation({ assignmentId: assignment.id, requestId: request.id, responderId: responder.id, routeId: route.id, routeSegmentId: route.segmentIds[Math.min(segment, route.segmentIds.length - 1)], category, description, severity: severity as "Low" | "Moderate" | "High" | "Critical", latitude: responder.latitude, longitude: responder.longitude, imageName: imageName || undefined });
    setFeedback(result.message);
    if (result.ok) { setPlaying(false); window.setTimeout(() => setReportOpen(false), 700); }
  };
  const requestReview = () => {
    const result = state.submitAssistanceRequest({ assignmentId: assignment.id, requestId: request.id, responderId: responder.id, category: "Route reassessment", urgency: "Urgent", description: "Responder requested coordinator review of the approved route.", requiredSupport: "Replacement or reconfirmed route", location: request.location });
    setFeedback(result.message);
  };

  return (
    <div className="flex min-h-full flex-col bg-slate-950">
      <MobilePageHeader title="Route Guidance" eyebrow={`${assignment.id} · ${request.area}`} action={<span className="text-[9px] font-bold text-green-600">SIMULATED</span>} />
      {invalid && <div className="flex items-start gap-2 border-b border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-800"><AlertTriangle className="shrink-0" size={17} /><span>This route requires coordinator reassessment. Route preview is paused.</span></div>}
      <div className="relative min-h-[430px] flex-1 overflow-hidden bg-slate-200">
        <SelangorSchematicBase showFlood />
        <div className="absolute inset-0 transition-transform" style={{ transform: `scale(${zoom})` }}>
          <div className="absolute left-[18%] top-[70%] h-1.5 w-[64%] origin-left -rotate-[35deg] rounded-full bg-blue-700 shadow-md" />
          <div className="absolute left-[22%] top-[62%] h-0.5 w-[55%] origin-left -rotate-[18deg] border-t-2 border-dashed border-teal-600" />
          <div className="absolute left-[44%] top-[38%] h-0.5 w-[35%] rotate-[20deg] border-t-2 border-dashed border-red-600 opacity-70" />
          <span className="absolute left-[45%] top-[39%] flex items-center gap-1 rounded bg-white px-2 py-1 text-[8px] font-bold text-red-700 shadow"><XCircle size={10} /> Blocked segment</span>
          <span className="absolute left-[16%] top-[66%] grid size-9 place-items-center rounded-full border-2 border-white bg-teal-600 text-white shadow-lg"><LocateFixed size={17} /></span>
          <span className="absolute right-[12%] top-[24%] grid size-10 place-items-center rounded-full border-2 border-white bg-red-600 text-white shadow-lg"><MapPin size={18} /></span>
          <span className="absolute grid size-8 place-items-center rounded-full border-2 border-white bg-blue-700 text-white shadow-lg transition-all" style={{ left: `${18 + progress * 64}%`, top: `${70 - progress * 46}%` }}><Navigation size={14} /></span>
        </div>
        <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-lg border border-slate-300 bg-white shadow"><button onClick={() => setZoom((value) => Math.min(1.5, value + 0.1))} className="grid size-10 place-items-center"><Plus size={17} /></button><button onClick={() => setZoom(1)} className="grid size-10 place-items-center border-t border-slate-200"><RotateCcw size={16} /></button><button onClick={() => setZoom(1.15)} className="grid size-10 place-items-center border-t border-slate-200"><LocateFixed size={16} /></button></div>
        <div className="absolute left-3 top-3 rounded-lg bg-white/95 p-2 text-[9px] font-semibold text-slate-600 shadow"><div>━ Approved route</div><div className="text-teal-700">┄ Alternative</div><div className="text-red-700">┄ Blocked</div></div>
        <div className="absolute bottom-3 left-3 right-3 flex gap-2 rounded-xl border border-slate-200 bg-white/95 p-2 shadow-xl"><Button className="flex-1" disabled={invalid || segment >= totalSegments} onClick={() => setPlaying((value) => !value)}>{playing ? <><Pause size={16} /> Pause</> : <><Play size={16} /> Start Preview</>}</Button><Button variant="secondary" disabled={invalid || segment >= totalSegments} onClick={advance}><SkipForward size={16} /></Button><Button variant="secondary" onClick={() => { setPlaying(false); setSegment(0); state.updateResponderLocation(responder.id, responder.latitude, responder.longitude, 0); }}><RotateCcw size={16} /></Button></div>
      </div>

      <div className="bg-slate-100 p-3">
        <button onClick={() => setSheetOpen((value) => !value)} className="flex w-full items-center justify-between rounded-t-xl bg-white px-4 py-3 text-left"><span className="text-xs font-bold">Route information</span><span className="text-[10px] text-slate-400">{sheetOpen ? "Minimize" : "Expand"}</span></button>
        {sheetOpen && <Card className="rounded-t-none p-4"><div className="grid grid-cols-3 gap-2 text-center"><div><div className="text-lg font-bold">{remainingDistance.toFixed(1)}</div><div className="text-[9px] text-slate-500">km remaining</div></div><div><div className="text-lg font-bold">{remainingMinutes}</div><div className="text-[9px] text-slate-500">min estimate</div></div><div><div className="text-sm font-bold">{route.mode}</div><div className="text-[9px] text-slate-500">transport</div></div></div><div className="mt-3 text-[10px] leading-5 text-slate-500"><strong>{route.id}</strong> · {route.origin} → {route.destination}<br />Reviewed {new Date(route.approvedAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT<br />Restrictions: {route.restrictions.join(", ") || "No confirmed restrictions on approved segments"}</div><div className="mt-3 grid grid-cols-2 gap-2"><Button variant="secondary" onClick={() => setReportOpen(true)}>Report Obstruction</Button><Button variant="secondary" onClick={requestReview}>Request Reassessment</Button></div><Button icon={Glasses} className="mt-2 w-full" onClick={() => navigate(`/xr/ar?assignment=${assignment.id}&origin=${encodeURIComponent(`/responder/map?assignment=${assignment.id}`)}`)}>Open AR Frontline Assistance</Button>{segment >= totalSegments && <Button className="mt-2 w-full" onClick={() => navigate(`/responder/status?assignment=${assignment.id}`)}>Continue to Arrival Confirmation</Button>}{feedback && <div className="mt-2 rounded-lg bg-blue-50 p-2 text-[10px] text-blue-700">{feedback}</div>}</Card>}
      </div>

      <Modal open={reportOpen} title="Report Route Obstruction" onClose={() => setReportOpen(false)}><SelectField label="Obstruction category" value={category} onChange={(event) => setCategory(event.target.value)}><option>Flooded road</option><option>Road closure</option><option>Debris</option><option>Damaged infrastructure</option><option>Inaccessible destination</option><option>Other reported hazard</option></SelectField><SelectField className="mt-3" label="Reported severity" value={severity} onChange={(event) => setSeverity(event.target.value)}><option>Low</option><option>Moderate</option><option>High</option><option>Critical</option></SelectField><label className="mt-3 block text-sm font-semibold">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1.5 h-24 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" /></label><label className="mt-3 block text-sm font-semibold">Optional photo<input type="file" accept="image/*" onChange={(event) => setImageName(event.target.files?.[0]?.name ?? "")} className="mt-1.5 block w-full text-xs" /></label>{imageName && <div className="mt-2 text-[10px] text-amber-700">{imageName} selected for temporary prototype preview only.</div>}{feedback && <div className="mt-2 text-xs text-blue-700">{feedback}</div>}<div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setReportOpen(false)}>Cancel</Button><Button onClick={submitObstruction}>Submit Report</Button></div></Modal>
    </div>
  );
}
