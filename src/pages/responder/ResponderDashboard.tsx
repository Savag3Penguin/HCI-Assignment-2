import { AlertTriangle, Battery, Bell, ChevronRight, ClipboardCheck, Glasses, GraduationCap, MessageSquare, Radio, RefreshCw, Route, Watch, Wifi, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { MobileEmptyState } from "../../components/mobile/MobileUI";
import { Button, Card, Modal, PriorityBadge, SelectField } from "../../components/ui";
import { useResponderData } from "../../mobile/useResponder";

const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };

export default function ResponderDashboard() {
  const { user, responder, state, activeAssignments, assignments, notifications, operationalState } = useResponderData();
  const navigate = useNavigate();
  const [dutyOpen, setDutyOpen] = useState(false);
  const [duty, setDuty] = useState(responder?.status ?? "Available");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState("");
  const current = useMemo(() => [...activeAssignments].sort((a, b) => {
    const ar = state.requests.find((item) => item.id === a.requestId)?.coordinatorPriority ?? state.requests.find((item) => item.id === a.requestId)?.priority ?? "Low";
    const br = state.requests.find((item) => item.id === b.requestId)?.coordinatorPriority ?? state.requests.find((item) => item.id === b.requestId)?.priority ?? "Low";
    return rank[ar] - rank[br];
  })[0], [activeAssignments, state.requests]);
  const incident = state.requests.find((item) => item.id === current?.requestId);
  const acknowledged = current?.acknowledgements?.some((item) => item.responderId === responder?.id);
  const completed = assignments.filter((item) => item.status === "Completed" || state.completionReports.some((report) => report.assignmentId === item.id && report.responderId === responder?.id)).length;
  const personalActivity = state.activities.filter((item) => item.actorId === responder?.id || item.actorId === user?.id).slice(0, 5);
  const wearableDevices = state.wearableDevices.filter((item) => item.responderId === responder?.id);
  const watch = wearableDevices.find((item) => item.type === "Smartwatch");
  const activeSafetyEvent = state.safetyEvents.find((item) => item.responderId === responder?.id && item.reviewStatus !== "Resolved");

  if (!user || !responder) return null;
  const saveDuty = () => {
    const result = state.requestResponderStatus(responder.id, duty, reason);
    setFeedback(result.message);
    if (result.ok) window.setTimeout(() => setDutyOpen(false), 700);
  };

  return (
    <div className="space-y-4 p-4">
      <div><div className="text-[10px] font-bold uppercase tracking-[0.13em] text-blue-600">S21 · Frontline operations</div><h1 className="mt-1 text-xl font-bold tracking-tight text-slate-950">Good morning, {user.name.split(" ")[1] ?? user.name.split(" ")[0]}</h1><p className="mt-1 text-xs text-slate-500">Selangor Flood Response Operation</p></div>
      <button onClick={() => setDutyOpen(true)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm"><div><div className="text-[10px] uppercase tracking-wide text-slate-400">Duty and connection</div><div className="mt-1 text-sm font-bold text-slate-800">{responder.status} · {operationalState?.connectivity ?? "Connected"}</div></div><Radio size={21} className="text-teal-600" /></button>
      <div className="grid grid-cols-4 gap-2">{[["Active", activeAssignments.length], ["To acknowledge", activeAssignments.filter((item) => !item.acknowledgements?.some((ack) => ack.responderId === responder.id)).length], ["Completed", completed], ["Unread", notifications.filter((item) => !item.read).length]].map(([label, value]) => <div key={label} className="rounded-lg border border-slate-200 bg-white p-2.5 text-center"><div className="text-lg font-bold text-slate-900">{value}</div><div className="text-[9px] text-slate-500">{label}</div></div>)}</div>

      {current && incident ? <Card className={`overflow-hidden ${!acknowledged ? "border-amber-300" : ""}`}><div className="border-b border-slate-100 p-4"><div className="flex items-start justify-between gap-2"><div><div className="text-[10px] font-bold uppercase text-blue-600">Current assignment · {current.id}</div><div className="mt-1 text-sm font-bold">{incident.title}</div></div><PriorityBadge priority={incident.coordinatorPriority ?? incident.priority} /></div><div className="mt-2 text-xs text-slate-500">{incident.id} · {incident.area}</div>{!acknowledged && <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 p-2 text-[10px] font-bold text-amber-800"><AlertTriangle size={14} /> Acknowledgement required</div>}</div><div className="p-4"><p className="line-clamp-2 text-xs leading-5 text-slate-600">{incident.description}</p><div className="mt-3 grid grid-cols-2 gap-2 text-[10px]"><div className="rounded-lg bg-slate-50 p-2"><span className="text-slate-400">Status</span><div className="font-bold">{current.status}</div></div><div className="rounded-lg bg-slate-50 p-2"><span className="text-slate-400">Assigned by</span><div className="font-bold">Command Centre</div></div></div><Button className="mt-4 w-full" onClick={() => navigate(`/responder/assignments/${current.id}`)}>View Assignment <ChevronRight size={15} /></Button></div></Card> : <MobileEmptyState title="Awaiting assignment" description="No active assignment is currently linked to your responder profile. Command Centre can assign a task through the coordinator workflow." />}

      <section><div className="mb-2 text-xs font-bold text-slate-800">Quick actions</div><div className="grid grid-cols-2 gap-2">{([
        ["Open Route", Route, current ? `/responder/map?assignment=${current.id}` : ""],
        ["Update Status", ClipboardCheck, current ? `/responder/status?assignment=${current.id}` : ""],
        ["Message Command", MessageSquare, "/responder/messages"],
        ["Request Assistance", AlertTriangle, current ? `/responder/status?assignment=${current.id}&assistance=1` : ""],
      ] as Array<[string, typeof Route, string]>).map(([label, Icon, path]) => <button key={label} disabled={!path} onClick={() => path && navigate(path)} className="min-h-20 rounded-xl border border-slate-200 bg-white p-3 text-left disabled:opacity-45"><Icon size={19} className="text-blue-600" /><div className="mt-2 text-xs font-bold text-slate-700">{label}</div></button>)}</div></section>
      <div className="grid grid-cols-2 gap-2"><Button icon={Glasses} disabled={!current} onClick={() => current && navigate(`/xr/ar?assignment=${current.id}&origin=${encodeURIComponent("/responder/dashboard")}`)}>Open AR</Button><Button variant="secondary" icon={GraduationCap} onClick={() => navigate(`/xr/training?origin=${encodeURIComponent("/responder/dashboard")}`)}>VR Training</Button></div>
      <Card className="p-4"><div className="flex items-start justify-between gap-3"><div><div className="text-xs font-bold">Wearable safety summary</div><div className="mt-1 text-[10px] text-slate-500">Prototype connections · no actual Bluetooth pairing</div></div><Button className="px-3" icon={Watch} onClick={() => navigate(`/wearable/watch?origin=${encodeURIComponent("/responder/dashboard")}`)}>Open Watch</Button></div><div className="mt-3 grid grid-cols-2 gap-2">{wearableDevices.map((device) => <div key={device.id} className="rounded-lg bg-slate-50 p-3"><div className="flex items-center justify-between">{device.type === "Smartwatch" ? <Watch size={16} /> : device.type === "AR smart glasses" ? <Glasses size={16} /> : <Radio size={16} />}{device.connectionStatus === "Connected" ? <Wifi size={13} className="text-teal-600" /> : <WifiOff size={13} className="text-slate-500" />}</div><div className="mt-2 text-[10px] font-bold">{device.name}</div><div className="mt-1 flex items-center gap-1 text-[9px] text-slate-500"><Battery size={11} /> {device.batteryLevel}% · {device.connectionStatus}</div><div className="mt-2 flex gap-2"><button onClick={() => state.updateWearableDevice(device.id, { connectionStatus: device.connectionStatus === "Connected" ? "Disconnected" : "Connected" })} className="text-[9px] font-bold text-blue-600">{device.connectionStatus === "Connected" ? "Simulate disconnect" : "Simulate connect"}</button>{device.connectionStatus !== "Disconnected" && <button onClick={() => state.updateWearableDevice(device.id, { connectionStatus: "Synchronizing" })} className="text-[9px] font-bold text-slate-600">Sync</button>}</div></div>)}</div>{activeSafetyEvent && <div className={`mt-3 rounded-lg p-3 text-[10px] ${activeSafetyEvent.urgency === "Urgent Assistance" ? "bg-red-50 text-red-800" : "bg-orange-50 text-orange-800"}`}><strong>{activeSafetyEvent.category}</strong> · {activeSafetyEvent.reviewStatus}<br />{activeSafetyEvent.description}</div>}</Card>

      {notifications.filter((item) => !item.read).slice(0, 2).map((item) => <button key={item.id} onClick={() => navigate("/responder/messages?tab=notifications")} className="flex w-full gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left"><Bell size={17} className="shrink-0 text-amber-700" /><div><div className="text-xs font-bold text-amber-900">{item.title}</div><div className="mt-1 text-[10px] leading-4 text-amber-800">{item.message}</div></div></button>)}

      <Card className="p-4"><div className="text-xs font-bold">Recent personal activity</div><div className="mt-3 space-y-3">{personalActivity.length ? personalActivity.map((item) => <div key={item.id} className="flex gap-2"><span className="mt-1 size-2 shrink-0 rounded-full bg-blue-600" /><div><div className="text-[11px] font-semibold text-slate-700">{item.action}</div><div className="text-[9px] text-slate-400">{new Date(item.timestamp).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div></div>) : <div className="text-xs text-slate-400">No personal activity recorded yet.</div>}</div></Card>
      <div className="grid grid-cols-2 gap-2"><div className="rounded-xl border border-slate-200 bg-white p-3 text-center"><Glasses className="mx-auto text-cyan-600" size={20} /><div className="mt-2 text-[10px] font-bold">AR browser simulation</div><div className="text-[9px] text-slate-400">No glasses connected</div></div><div className="rounded-xl border border-slate-200 bg-white p-3 text-center"><Watch className="mx-auto text-slate-400" size={20} /><div className="mt-2 text-[10px] font-bold">Smartwatch</div><div className="text-[9px] text-slate-400">Not connected</div></div></div>

      <Modal open={dutyOpen} title="Duty status request" onClose={() => setDutyOpen(false)}><SelectField label="Requested status" value={duty} onChange={(event) => setDuty(event.target.value as typeof responder.status)}><option>Available</option><option>Off Duty</option><option>Unavailable</option></SelectField>{activeAssignments.length > 0 && <label className="mt-4 block text-sm font-semibold text-slate-700">Reason for coordinator<textarea value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1.5 h-20 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal" /></label>}{feedback && <div className="mt-3 text-xs font-semibold text-blue-700">{feedback}</div>}<div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setDutyOpen(false)}>Cancel</Button><Button onClick={saveDuty}>Submit</Button></div></Modal>
    </div>
  );
}
