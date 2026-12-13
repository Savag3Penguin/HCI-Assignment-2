import { Activity, AlertTriangle, Battery, Bell, Check, ChevronLeft, ChevronRight, HeartPulse, MapPin, MessageSquare, ShieldAlert, Smartphone, Volume2, VolumeX, Watch, Wifi, WifiOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button, Modal } from "../../components/ui";
import { useResponderData } from "../../mobile/useResponder";
import { deviceFreshness, latestReading, readingSeries } from "../../wearable/utils";
import { responderMonitoringStatus } from "../../wearable/types";
import type { ResponderSafetyEvent, WearableDevice, WearableReading } from "../../wearable/types";

const views = ["Health", "Assignment", "Notifications", "SOS"] as const;

export default function SmartwatchInterface() {
  const { user, responder, state, activeAssignment, notifications, operationalState } = useResponderData();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [view, setView] = useState<(typeof views)[number]>("Health");
  const [muted, setMuted] = useState(true);
  const [confirmSos, setConfirmSos] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const assignment = activeAssignment;
  const request = state.requests.find((item) => item.id === assignment?.requestId);
  const watch = state.wearableDevices.find((item) => item.responderId === responder?.id && item.type === "Smartwatch");
  const heart = responder ? latestReading(state.wearableReadings, responder.id, "Heart rate") : undefined;
  const oxygen = responder ? latestReading(state.wearableReadings, responder.id, "Blood oxygen") : undefined;
  const temperature = responder ? latestReading(state.wearableReadings, responder.id, "Skin temperature") : undefined;
  const confirmation = state.responderStatusConfirmations.find((item) => item.responderId === responder?.id && !item.respondedAt);
  const activeSos = state.safetyEvents.find((item) => item.responderId === responder?.id && item.category === "Manual SOS" && item.reviewStatus !== "Resolved");
  const status = responder ? responderMonitoringStatus(state.safetyEvents, state.wearableDevices, responder.id) : "Disconnected or Unknown";
  const recent = notifications.slice(0, 5);

  useEffect(() => () => { if (holdTimer.current) window.clearTimeout(holdTimer.current); }, []);
  if (!user || !responder) return null;

  const startHold = () => {
    setHolding(true);
    holdTimer.current = window.setTimeout(() => { setHolding(false); setConfirmSos(true); }, 2000);
  };
  const stopHold = () => {
    setHolding(false);
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
  };
  const submitSos = () => {
    const result = state.submitWearableSos(responder.id);
    setFeedback(result.message);
    setConfirmSos(false);
  };
  const answerCheck = (response: "I am okay" | "Need assistance") => {
    const result = state.submitStatusConfirmation(responder.id, response);
    setFeedback(result.message);
  };
  const move = (direction: number) => {
    const index = views.indexOf(view);
    setView(views[(index + direction + views.length) % views.length]);
  };

  return (
    <main className="fixed inset-0 z-50 overflow-auto bg-slate-950 p-4 text-white">
      <div className="mx-auto flex min-h-full max-w-4xl flex-col items-center justify-center">
        <div className="mb-4 flex w-full max-w-md items-center justify-between"><Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" icon={ChevronLeft} onClick={() => navigate(params.get("origin") ?? "/responder/dashboard")}>Return to mobile</Button><button onClick={() => setMuted((value) => !value)} className="grid size-10 place-items-center rounded-full border border-white/10" aria-label="Toggle simulated audio">{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button></div>
        <div className="relative w-full max-w-[24.75rem] rounded-[4.5rem] border-[0.8rem] border-slate-700 bg-black p-5 shadow-2xl ring-4 ring-slate-800">
          <div className="absolute -right-5 top-28 h-16 w-4 rounded-r-lg bg-slate-600" />
          <div className="flex min-h-[30.25rem] flex-col overflow-hidden rounded-[3rem] bg-gradient-to-b from-slate-900 to-black">
            <header className="flex items-center justify-between px-6 pt-5 text-[10px] text-slate-300"><span>{new Date().toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" })}</span><span className="flex items-center gap-1">{watch?.connectionStatus === "Connected" ? <Wifi size={12} /> : <WifiOff size={12} />}{watch?.batteryLevel ?? "—"}% <Battery size={12} /></span></header>
            <div className="flex-1 px-5 py-4">
              {view === "Health" && <HealthView heart={heart} oxygen={oxygen} temperature={temperature} status={status} watch={watch} values={readingSeries(state.wearableReadings, responder.id, "Heart rate").map((item) => Number(item.value))} />}
              {view === "Assignment" && <AssignmentView assignment={assignment} request={request} role={assignment?.operationalRoles?.[responder.id] ?? responder.specialization} progress={state.responderProgress.find((item) => item.responderId === responder.id && item.assignmentId === assignment?.id)?.stage ?? (assignment?.acknowledgements?.some((item) => item.responderId === responder.id) ? "Acknowledged" : "Assigned")} onAcknowledge={() => assignment && setFeedback(state.acknowledgeAssignment(assignment.id, responder.id).message)} onOpen={() => navigate(assignment ? `/responder/assignments/${assignment.id}` : "/responder/dashboard")} onStatus={() => navigate(assignment ? `/responder/status?assignment=${assignment.id}` : "/responder/status")} />}
              {view === "Notifications" && <NotificationsView notifications={recent} confirmation={Boolean(confirmation)} onRead={(id) => state.markNotificationRead(id)} onOkay={() => answerCheck("I am okay")} onAssist={() => answerCheck("Need assistance")} onOpen={() => navigate("/responder/messages?tab=notifications")} />}
              {view === "SOS" && <SosView responder={responder.callSign} assignment={assignment?.id} connection={operationalState?.connectivity ?? "Connected"} activeSos={activeSos} holding={holding} onStart={startHold} onStop={stopHold} onConfirm={() => setConfirmSos(true)} onCancel={() => { if (activeSos) setFeedback(state.reviewSafetyEvent(activeSos.id, "Resolved", "Responder cancelled the undelivered SOS before synchronization. Original event retained for audit.").message); }} />}
              {feedback && <div className={`mt-3 rounded-xl border p-3 text-center text-[10px] leading-4 ${feedback.includes("not delivered") ? "border-amber-400/40 bg-amber-500/10 text-amber-200" : "border-cyan-400/30 bg-cyan-400/10 text-cyan-100"}`}>{feedback}</div>}
            </div>
            <footer className="px-5 pb-5"><div className="flex items-center justify-between"><button onClick={() => move(-1)} className="grid size-11 place-items-center rounded-full bg-white/10" aria-label="Previous watch view"><ChevronLeft size={20} /></button><div className="flex gap-1.5">{views.map((item) => <button key={item} onClick={() => setView(item)} aria-label={`Open ${item}`} className={`h-2 rounded-full transition-all ${view === item ? "w-6 bg-cyan-400" : "w-2 bg-slate-600"}`} />)}</div><button onClick={() => move(1)} className="grid size-11 place-items-center rounded-full bg-white/10" aria-label="Next watch view"><ChevronRight size={20} /></button></div><div className="mt-3 text-center text-[9px] text-slate-500">{views.indexOf(view) + 1} / 4 · Tap arrows or page indicators</div></footer>
          </div>
        </div>
        <div className="mt-4 max-w-lg text-center text-[10px] leading-5 text-slate-400">S30 · Browser smartwatch simulation. All readings are fictional. No Wear OS app, Bluetooth pairing, medical sensor, GPS, haptic motor, or emergency service is connected.</div>
      </div>
      <Modal open={confirmSos} title="Confirm simulated SOS request" onClose={() => setConfirmSos(false)}><div className="flex gap-3 rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-800"><ShieldAlert className="shrink-0" size={18} /> This will create a shared safety event and notify the simulated Command Centre. It will not contact emergency services.</div><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirmSos(false)}>Cancel</Button><Button variant="danger" onClick={submitSos}>Submit SOS</Button></div></Modal>
    </main>
  );
}

function HealthView({ heart, oxygen, temperature, status, watch, values }: { heart?: WearableReading; oxygen?: WearableReading; temperature?: WearableReading; status: ReturnType<typeof responderMonitoringStatus>; watch?: WearableDevice; values: number[] }) {
  const max = Math.max(...values, 1); const min = Math.min(...values, 0);
  return <div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-300"><HeartPulse size={16} /> Health overview</div><div className="mt-4 text-center"><div className="text-5xl font-bold tracking-tight">{heart?.value ?? "—"}</div><div className="text-xs text-slate-400">{heart ? heart.unit : "Heart rate unavailable"}</div></div><div className="mt-4 flex h-14 items-end gap-1 rounded-xl bg-white/5 p-2">{values.map((value, index) => <span key={index} className="flex-1 rounded-full bg-cyan-400" style={{ height: `${30 + (value - min) / Math.max(1, max - min) * 70}%` }} />)}</div><div className="mt-4 grid grid-cols-2 gap-2"><Metric label="SpO₂" value={oxygen ? `${oxygen.value}%` : "Unavailable"} /><Metric label="Skin temp." value={temperature ? `${temperature.value}°C` : "Unavailable"} /></div><div className="mt-4 rounded-xl bg-white/5 p-3 text-xs"><div className="flex justify-between"><span>Monitoring</span><strong className={status === "Monitoring" ? "text-teal-300" : status === "Urgent Assistance" ? "text-red-300" : "text-orange-300"}>{status}</strong></div><div className="mt-2 flex justify-between text-[10px] text-slate-400"><span>Last sync</span><span>{watch ? `${deviceFreshness(watch)} · ${new Date(watch.lastSyncAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })}` : "Unavailable"}</span></div></div><p className="mt-3 text-center text-[9px] leading-4 text-slate-500">Fictional indicators only. Not medical diagnosis or clearance.</p></div>;
}

function AssignmentView({ assignment, request, role, progress, onAcknowledge, onOpen, onStatus }: { assignment: ReturnType<typeof useResponderData>["activeAssignment"]; request: ReturnType<typeof useResponderData>["state"]["requests"][number] | undefined; role: string; progress: string; onAcknowledge: () => void; onOpen: () => void; onStatus: () => void }) {
  if (!assignment || !request) return <div className="grid min-h-80 place-items-center text-center"><div><MapPin className="mx-auto text-slate-500" size={32} /><div className="mt-3 text-lg font-bold">Waiting for assignment</div><p className="mt-2 text-xs text-slate-400">Command Centre assignments will appear here.</p></div></div>;
  return <div><div className="text-xs font-bold uppercase tracking-widest text-cyan-300">Current assignment</div><div className="mt-3 text-[10px] text-cyan-200">{request.id} · {assignment.id}</div><div className="mt-1 text-xl font-bold leading-tight">{request.title}</div><span className="mt-3 inline-block rounded-full bg-red-500/20 px-3 py-1 text-[10px] font-bold text-red-200">{request.coordinatorPriority ?? request.priority}</span><div className="mt-4 space-y-2 text-xs"><div className="rounded-xl bg-white/5 p-3"><span className="text-slate-400">Destination</span><div className="mt-1 font-bold">{request.area}</div></div><div className="grid grid-cols-2 gap-2"><Metric label="Role" value={role} /><Metric label="Progress" value={progress} /></div></div><div className="mt-4 grid grid-cols-2 gap-2"><button onClick={onAcknowledge} disabled={Boolean(assignment.acknowledgements?.length)} className="min-h-12 rounded-xl bg-cyan-500 text-xs font-bold text-slate-950 disabled:bg-teal-900 disabled:text-teal-200">{assignment.acknowledgements?.length ? "Acknowledged" : "Acknowledge"}</button><button onClick={onStatus} className="min-h-12 rounded-xl bg-white/10 text-xs font-bold">Confirm status</button><button onClick={onOpen} className="col-span-2 min-h-12 rounded-xl border border-white/10 text-xs font-bold">Open mobile details</button></div></div>;
}

function NotificationsView({ notifications, confirmation, onRead, onOkay, onAssist, onOpen }: { notifications: ReturnType<typeof useResponderData>["notifications"]; confirmation: boolean; onRead: (id: string) => void; onOkay: () => void; onAssist: () => void; onOpen: () => void }) {
  return <div><div className="flex items-center justify-between"><div className="text-xs font-bold uppercase tracking-widest text-cyan-300">Notifications</div><Bell size={16} /></div>{confirmation && <div className="mt-3 rounded-xl border border-orange-400/30 bg-orange-400/10 p-3"><div className="text-xs font-bold text-orange-200">Safety check requested</div><div className="mt-3 grid grid-cols-2 gap-2"><button onClick={onOkay} className="min-h-12 rounded-xl bg-teal-600 text-[10px] font-bold">I am okay</button><button onClick={onAssist} className="min-h-12 rounded-xl bg-red-600 text-[10px] font-bold">Need assistance</button></div><p className="mt-2 text-[9px] text-slate-400">Self-report only; not medical clearance.</p></div>}<div className="mt-3 max-h-64 space-y-2 overflow-y-auto">{notifications.map((item) => <button key={item.id} onClick={() => onRead(item.id)} className={`w-full rounded-xl border p-3 text-left ${item.level === "Critical" ? "border-red-400/30 bg-red-500/10" : "border-white/10 bg-white/5"}`}><div className="flex items-start justify-between gap-2"><div className="text-xs font-bold">{item.title}</div>{!item.read && <span className="size-2 rounded-full bg-cyan-400" />}</div><div className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-400">{item.message}</div></button>)}</div><button onClick={onOpen} className="mt-3 min-h-11 w-full rounded-xl border border-white/10 text-xs font-bold">Open all on mobile</button></div>;
}

function SosView({ responder, assignment, connection, activeSos, holding, onStart, onStop, onConfirm, onCancel }: { responder: string; assignment?: string; connection: string; activeSos?: ResponderSafetyEvent; holding: boolean; onStart: () => void; onStop: () => void; onConfirm: () => void; onCancel: () => void }) {
  return <div className="text-center"><div className="text-xs font-bold uppercase tracking-widest text-red-300">Emergency assistance</div><div className="mt-3 text-lg font-bold">Manual SOS</div><div className="mt-1 text-[10px] text-slate-400">{responder} · {assignment ?? "No active assignment"}<br />Gateway: {connection}</div>{activeSos ? <div className="mt-8 rounded-2xl border border-red-400/30 bg-red-500/10 p-5"><Check className="mx-auto text-red-300" size={32} /><div className="mt-3 font-bold text-red-200">SOS active</div><div className="mt-2 text-[10px] leading-4 text-slate-300">{activeSos.delivered ? `Delivered · ${activeSos.reviewStatus}` : "Not delivered · mobile is offline"}</div><p className="mt-3 text-[9px] text-slate-500">The original event is preserved for coordinator review.</p>{!activeSos.delivered && <button onClick={onCancel} className="mt-4 min-h-11 w-full rounded-xl border border-white/20 text-xs font-bold">Cancel unsent request</button>}<button onClick={() => history.back()} className="mt-2 min-h-11 w-full rounded-xl border border-white/10 text-xs font-bold text-slate-300">Open mobile for follow-up</button></div> : <><button onPointerDown={onStart} onPointerUp={onStop} onPointerLeave={onStop} className={`mx-auto mt-8 grid size-40 place-items-center rounded-full border-8 border-red-950 bg-red-600 text-2xl font-black shadow-[0_0_3rem_theme(colors.red.900)] ${holding ? "scale-95 animate-pulse" : ""}`}>SOS</button><div className="mt-3 text-[10px] text-slate-400">{holding ? "Keep holding…" : "Press and hold for 2 seconds"}</div><button onClick={onConfirm} className="mt-4 min-h-12 w-full rounded-xl border border-red-400/40 text-xs font-bold text-red-200">Accessible confirmation alternative</button></>}<p className="mt-4 text-[9px] leading-4 text-slate-500">Not connected to emergency services. Command Centre notification is simulated.</p></div>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-white/5 p-3"><div className="text-[9px] text-slate-400">{label}</div><div className="mt-1 text-xs font-bold">{value}</div></div>;
}
