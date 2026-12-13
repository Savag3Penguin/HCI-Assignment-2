import { AlertTriangle, Bell, Eye, EyeOff, Glasses, HeartPulse, MessageSquare, Mic, Navigation, Route, Send, ShieldAlert, Watch, Volume2, Wifi, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { XRFrame } from "../../components/xr/XRFrame";
import { Button, Card, Modal, PriorityBadge, SelectField } from "../../components/ui";
import { useResponderData } from "../../mobile/useResponder";
import { latestReading } from "../../wearable/utils";
import arEnvironment from "../../assets/xr/ar-frontline.webp";

const commands = ["Show assignment", "Hide assignment", "Show route", "Show hazards", "Show device status", "Read latest safety notification", "Show monitoring summary", "Confirm status", "Repeat instruction", "Contact coordinator", "Report obstruction", "Request assistance", "Exit AR"];

export default function ARFrontlineAssistance() {
  const { user, responder, state, assignments, activeAssignment, notifications, operationalState } = useResponderData();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const assignment = assignments.find((item) => item.id === params.get("assignment")) ?? activeAssignment;
  const request = state.requests.find((item) => item.id === assignment?.requestId);
  const route = state.approvedRoutes.find((item) => item.id === assignment?.routeId || item.incidentId === assignment?.requestId);
  const progress = route ? Math.min(1, (operationalState?.currentRouteSegment ?? 0) / Math.max(1, route.segmentIds.length)) : 0;
  const [muted, setMuted] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [paused, setPaused] = useState(false);
  const [assignmentOpen, setAssignmentOpen] = useState(true);
  const [overlays, setOverlays] = useState(true);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [action, setAction] = useState<"obstruction" | "assistance" | null>(null);
  const [category, setCategory] = useState("Flooded road");
  const [description, setDescription] = useState("");
  const [feedback, setFeedback] = useState("");
  const hazards = useMemo(() => state.fieldObservations.filter((item) => item.requestId === request?.id && item.synchronized), [state.fieldObservations, request?.id]);
  const wearableDevices = state.wearableDevices.filter((item) => item.responderId === responder?.id);
  const watch = wearableDevices.find((item) => item.type === "Smartwatch");
  const heart = responder ? latestReading(state.wearableReadings, responder.id, "Heart rate") : undefined;
  const oxygen = responder ? latestReading(state.wearableReadings, responder.id, "Blood oxygen") : undefined;
  const safetyEvent = state.safetyEvents.find((item) => item.responderId === responder?.id && item.reviewStatus !== "Resolved");
  const safetyConfirmation = state.responderStatusConfirmations.find((item) => item.responderId === responder?.id && !item.respondedAt);

  if (!user || !responder) return null;
  if (!assignment || !request) return (
    <XRFrame title="AR Frontline Assistance" label="S28 · Responder assistance" fallbackPath="/responder/dashboard">
      <div className="grid min-h-[calc(100vh-7rem)] place-items-center p-5"><Card className="max-w-lg border-white/10 bg-white/5 p-8 text-center text-white"><Glasses className="mx-auto text-cyan-300" size={36} /><h1 className="mt-4 text-xl font-bold">Awaiting active assignment</h1><p className="mt-2 text-sm leading-6 text-slate-300">AR assistance only uses an assignment linked to your authenticated responder profile. No route or incident is fabricated.</p><Button className="mt-5" onClick={() => navigate("/responder/dashboard")}>Return to dashboard</Button></Card></div>
    </XRFrame>
  );

  const sendAction = () => {
    if (!description.trim()) { setFeedback("Add a description before submitting."); return; }
    const result = action === "obstruction" && route
      ? state.addFieldObservation({ assignmentId: assignment.id, requestId: request.id, responderId: responder.id, routeId: route.id, routeSegmentId: route.segmentIds[Math.min(operationalState?.currentRouteSegment ?? 0, route.segmentIds.length - 1)], category, description, severity: "High", latitude: operationalState?.latitude ?? responder.latitude, longitude: operationalState?.longitude ?? responder.longitude })
      : state.submitAssistanceRequest({ assignmentId: assignment.id, requestId: request.id, responderId: responder.id, category: action === "assistance" ? "AR assistance request" : "Route issue", urgency: "Urgent", description, requiredSupport: "Coordinator review and response", location: request.location });
    setFeedback(result.message);
    if (result.ok) { setDescription(""); setAction(null); }
  };
  const contact = () => {
    const conversation = state.mobileConversations.find((item) => item.participantIds.includes(user.id) && (item.relatedAssignmentId === assignment.id || item.channelType === "Command Centre"));
    if (conversation) state.sendMobileMessage(conversation.id, user.id, `AR assistance check-in for ${assignment.id}: responder requests coordinator contact.`);
    setFeedback(conversation ? "Contact request sent through the existing command channel." : "Open Messages to contact Command Centre.");
  };
  const command = (value: string) => {
    if (value === "Show assignment") setAssignmentOpen(true);
    if (value === "Hide assignment") setAssignmentOpen(false);
    if (value === "Show route" || value === "Show hazards") setOverlays(true);
    if (value === "Repeat instruction") setFeedback(assignment.instructions || "Proceed according to Command Centre instructions.");
    if (value === "Read notification") setFeedback(notifications.find((item) => !item.read)?.message ?? "No unread urgent notification.");
    if (value === "Show device status") setFeedback(watch ? `${watch.name}: ${watch.connectionStatus}, ${watch.batteryLevel}% battery.` : "No simulated smartwatch is available.");
    if (value === "Read latest safety notification") setFeedback(safetyEvent?.description ?? "No active safety notification.");
    if (value === "Show monitoring summary") setFeedback(`Simulated summary: heart rate ${heart ? `${heart.value} ${heart.unit}` : "unavailable"}, SpO₂ ${oxygen ? `${oxygen.value}${oxygen.unit}` : "unavailable"}. Not medical guidance.`);
    if (value === "Confirm status" && responder) setFeedback(state.submitStatusConfirmation(responder.id, "I am okay").message);
    if (value === "Contact coordinator") contact();
    if (value === "Report obstruction") setAction("obstruction");
    if (value === "Request assistance") setAction("assistance");
    if (value === "Exit AR") navigate(params.get("origin") ?? `/responder/map?assignment=${assignment.id}`);
    setControlsOpen(false);
  };

  return (
    <XRFrame title={`${assignment.id} · ${request.area}`} label="S28 · AR frontline assistance" fallbackPath={`/responder/map?assignment=${assignment.id}`} paused={paused} onPause={() => setPaused((value) => !value)} muted={muted} onMute={() => setMuted((value) => !value)} reducedMotion={reducedMotion} onReducedMotion={() => setReducedMotion((value) => !value)}>
      <div className="relative min-h-[calc(100vh-7rem)] overflow-hidden bg-slate-950">
        <img src={arEnvironment} alt="Illustrative flooded Malaysian residential street viewed through simulated AR smart glasses" className="absolute inset-0 size-full object-cover object-center" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/10 via-transparent to-slate-950/45" />
        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_8rem_theme(colors.slate.950)]" />
        {overlays && route && <div className="absolute bottom-[22%] left-1/2 z-10 flex -translate-x-1/2 flex-col-reverse items-center gap-4 [perspective:35rem]">{[0, 1, 2, 3].map((index) => <span key={index} className={`h-8 border-x-[2rem] border-b-[1.25rem] border-x-transparent border-b-cyan-300/80 drop-shadow-[0_0_0.75rem_theme(colors.cyan.300)] ${reducedMotion ? "" : "animate-pulse"}`} style={{ transform: `scale(${1 - index * 0.14}) translateY(${-index * 3}px)` }} />)}</div>}
        {overlays && hazards.slice(0, 3).map((hazard, index) => <div key={hazard.id} className={`absolute z-10 rounded-xl border px-3 py-2 text-xs font-bold shadow-2xl backdrop-blur-md ${hazard.verificationStatus === "Coordinator Confirmed" ? "border-red-200 bg-red-950/88 text-red-50" : "border-amber-200 bg-amber-950/88 text-amber-50"}`} style={{ left: `${62 + index * 8}%`, top: `${36 + index * 8}%` }}><AlertTriangle className="mr-1 inline" size={15} /> {hazard.category}<div className="mt-1 text-[9px] font-normal">{hazard.verificationStatus}</div></div>)}
        {overlays && request.immediateHazards?.slice(0, 2).map((hazard, index) => <div key={hazard} className="absolute right-4 rounded-lg border border-violet-300 bg-violet-800/85 px-3 py-2 text-[10px] font-bold" style={{ top: `${26 + index * 12}%` }}><ShieldAlert className="mr-1 inline" size={13} /> Predicted/incident hazard · {hazard}</div>)}
        <div className="absolute left-3 top-3 z-20 flex flex-wrap gap-2"><div className="rounded-lg border border-white/20 bg-slate-950/90 px-3 py-2 shadow-xl backdrop-blur-md"><div className="text-[9px] uppercase text-slate-300">Assignment</div><div className="text-xs font-bold text-white">{assignment.id} · {request.id}</div></div><PriorityBadge priority={request.coordinatorPriority ?? request.priority} /><div className="rounded-lg border border-white/20 bg-slate-950/90 px-3 py-2 text-[10px] text-white shadow-xl backdrop-blur-md"><strong>{operationalState?.connectivity ?? "Connected"}</strong> · Simulated glasses</div></div>
        <div className="absolute right-16 top-3 z-20 max-w-52 rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-[9px]"><div className="flex items-center gap-2 font-bold">{watch?.connectionStatus === "Connected" ? <Wifi size={12} className="text-teal-300" /> : <WifiOff size={12} className="text-slate-400" />} {watch ? `${watch.connectionStatus} · ${watch.batteryLevel}%` : "Watch unavailable"}</div>{heart && <div className="mt-1 flex items-center gap-1 text-slate-300"><HeartPulse size={11} /> {heart.value} {heart.unit} · simulated</div>}{safetyEvent && <div className={`mt-1 font-bold ${safetyEvent.urgency === "Urgent Assistance" ? "text-red-300" : "text-orange-300"}`}>{safetyEvent.category} · {safetyEvent.reviewStatus}</div>}{safetyConfirmation && <button onClick={() => setFeedback(state.submitStatusConfirmation(responder.id, "I am okay").message)} className="mt-2 rounded bg-teal-600 px-2 py-1 font-bold text-white">Confirm status</button>}</div>
        <button onClick={() => setOverlays((value) => !value)} className="absolute right-3 top-3 z-20 grid size-11 place-items-center rounded-full border border-white/20 bg-slate-950/80" aria-label="Toggle overlays">{overlays ? <Eye size={18} /> : <EyeOff size={18} />}</button>
        {assignmentOpen && <Card className="absolute left-3 top-24 z-20 w-[min(22rem,calc(100%-1.5rem))] border-white/25 bg-slate-950/92 p-4 text-white shadow-2xl backdrop-blur-xl"><div className="flex justify-between gap-2"><div><div className="text-[10px] font-bold uppercase text-cyan-200">Active assignment</div><div className="mt-1 text-sm font-bold text-white">{request.title}</div></div><button onClick={() => setAssignmentOpen(false)} aria-label="Hide assignment"><EyeOff size={16} /></button></div><p className="mt-3 text-xs font-medium leading-5 text-slate-100">{assignment.instructions || request.description}</p><div className="mt-3 text-[10px] text-slate-200">{request.peopleAffected} people · {request.requiredResources.join(", ")}</div></Card>}
        <div className="absolute bottom-4 left-1/2 z-20 w-[calc(100%-1.5rem)] max-w-5xl -translate-x-1/2 rounded-2xl border border-cyan-200/25 bg-slate-950/88 p-3 shadow-2xl backdrop-blur-xl">
          <div className="grid grid-cols-3 gap-3 text-center"><div><div className="text-xl font-bold">{route ? (route.distanceKm * (1 - progress)).toFixed(1) : "—"}</div><div className="text-[9px] text-slate-400">km remaining</div></div><div><div className="text-xl font-bold">{route ? Math.round(route.minutes * (1 - progress)) : "—"}</div><div className="text-[9px] text-slate-400">min estimate</div></div><div><div className="text-sm font-bold">{route?.status ?? "Route pending"}</div><div className="text-[9px] text-slate-400">approved route state</div></div></div>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-white/5 p-3 text-xs"><Route size={17} className="text-cyan-300" /><span className="flex-1">{route ? `${route.origin} → ${route.destination}` : "No approved route. AR route guidance is unavailable."}</span><Volume2 size={15} /></div>
          <div className="mt-3 grid grid-cols-4 gap-2"><Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" icon={Mic} onClick={() => setControlsOpen(true)}>Commands</Button><Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" icon={AlertTriangle} onClick={() => setAction("obstruction")}>Obstruction</Button><Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" icon={Bell} onClick={() => setAction("assistance")}>Assistance</Button><Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" icon={MessageSquare} onClick={contact}>Command</Button></div>
          {feedback && <div className="mt-3 text-[10px] text-cyan-200">{feedback}</div>}
        </div>
        <div className="absolute bottom-1 right-3 z-20 text-[8px] font-medium text-white/70">Illustrative environment · operational overlays use shared simulated records</div>
        {paused && <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/80"><div className="text-center"><div className="text-2xl font-bold">AR overlay paused</div><p className="mt-2 text-sm text-slate-300">Operational state remains unchanged.</p><Button className="mt-4" onClick={() => setPaused(false)}>Resume overlay</Button></div></div>}
      </div>
      <Modal open={controlsOpen} title="Selectable voice command simulation" onClose={() => setControlsOpen(false)}><p className="text-xs leading-5 text-slate-500">No microphone is recording. Select a command to simulate the visual and operational response.</p><div className="mt-4 grid grid-cols-2 gap-2">{commands.map((item) => <Button key={item} variant="secondary" onClick={() => command(item)}>{item}</Button>)}</div></Modal>
      <Modal open={Boolean(action)} title={action === "obstruction" ? "Confirm route obstruction report" : "Confirm assistance request"} onClose={() => setAction(null)}>{action === "obstruction" && <SelectField label="Reported category" value={category} onChange={(event) => setCategory(event.target.value)}><option>Flooded road</option><option>Road closure</option><option>Debris</option><option>Damaged infrastructure</option><option>Equipment issue</option></SelectField>}<label className="mt-3 block text-sm font-semibold">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1.5 h-24 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" /></label><p className="mt-2 text-xs text-amber-700">This sends a shared record to Command Centre. It does not create or approve a replacement route.</p><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setAction(null)}>Cancel</Button><Button icon={Send} onClick={sendAction}>Confirm & send</Button></div></Modal>
    </XRFrame>
  );
}
