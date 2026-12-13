import { Activity, AlertTriangle, BatteryLow, BellRing, Bot, ChevronRight, CircleDot, Cuboid, HeartPulse, MapPin, Pause, Play, RefreshCw, RotateCcw, Search, ShieldAlert, SlidersHorizontal, Users, Volume2, VolumeX, Watch, WifiOff } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, Modal, SelectField, TextInput } from "../../components/ui";
import { SelangorSchematicBase } from "../../components/coordinator/OperationalMap";
import { operation, users } from "../../data/mockData";
import { useAppState } from "../../state/AppState";
import SensorCanvasChart from "../../components/coordinator/SensorCanvasChart";
import { useSafetyAudio } from "../../hooks/useSafetyAudio";
import { deviceFreshness, latestReading, latestSafetyEvent, readingSeries } from "../../wearable/utils";
import { responderMonitoringStatus, type ResponderSafetyEvent, type SafetyEventStatus, type WearableDevice, type WearableScenario, type WearableSensorType } from "../../wearable/types";

const scenarios: WearableScenario[] = ["Routine Monitoring", "Safety Review Required", "Environmental Risk Review", "Device Disconnection", "Low Device Battery"];
const sensorLabels: Array<[WearableSensorType, string]> = [["Heart rate", "bpm"], ["Blood oxygen", "%"], ["Skin temperature", "°C"], ["Physical activity", "movement index"]];
const positions = [["18%", "62%"], ["43%", "33%"], ["70%", "55%"], ["82%", "24%"]] as const;

export default function LiveResponderMonitoring() {
  const state = useAppState();
  const audio = useSafetyAudio(state.safetyEvents, state.responders);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const monitoredIds = [...new Set(state.wearableDevices.map((item) => item.responderId))];
  const [selectedId, setSelectedId] = useState(params.get("responder") ?? monitoredIds[0] ?? "");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(params.get("filter") ?? "All");
  const [teamFilter, setTeamFilter] = useState("All");
  const [deviceFilter, setDeviceFilter] = useState("All");
  const [simulationOpen, setSimulationOpen] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(params.get("events") === "1");
  const [selectedEventId, setSelectedEventId] = useState("");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState("");
  const [timeRange, setTimeRange] = useState("30 minutes");
  const selected = state.responders.find((item) => item.id === selectedId);
  const devices = state.wearableDevices.filter((item) => item.responderId === selectedId);
  const activeEvent = latestSafetyEvent(state.safetyEvents, selectedId);
  const assignment = state.assignments.find((item) => (item.responderIds?.includes(selectedId) || item.teamId === selected?.teamId) && item.status !== "Completed");
  const incident = state.requests.find((item) => item.id === assignment?.requestId);
  const progress = state.responderProgress.find((item) => item.responderId === selectedId && item.assignmentId === assignment?.id);
  const confirmation = state.responderStatusConfirmations.find((item) => item.responderId === selectedId);
  const selectedEvent = state.safetyEvents.find((item) => item.id === selectedEventId);
  const monitoringStatus = responderMonitoringStatus(state.safetyEvents, state.wearableDevices, selectedId);
  const chartCount = timeRange === "30 minutes" ? 6 : timeRange === "1 hour" ? 12 : 240;
  const simulationResponderIds = compatibleSimulationResponders(state.wearableDevices, state.wearableSimulation.scenario);

  useEffect(() => {
    if (!state.wearableSimulation.running) return;
    const timer = window.setInterval(() => state.advanceWearableSimulation(), 3500);
    return () => window.clearInterval(timer);
  }, [state.wearableSimulation.running, state.wearableSimulation.selectedResponderId, state.wearableSimulation.scenario]);

  const directory = useMemo(() => state.responders.filter((responder) => monitoredIds.includes(responder.id)).filter((responder) => {
    const team = state.teams.find((item) => item.id === responder.teamId);
    const status = responderMonitoringStatus(state.safetyEvents, state.wearableDevices, responder.id);
    const responderDevices = state.wearableDevices.filter((item) => item.responderId === responder.id);
    const text = `${responder.id} ${responder.callSign} ${team?.name}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (statusFilter === "All" || status === statusFilter) && (teamFilter === "All" || responder.teamId === teamFilter) && (deviceFilter === "All" || responderDevices.some((item) => item.type === deviceFilter));
  }), [state.responders, state.teams, state.safetyEvents, state.wearableDevices, monitoredIds.join(","), search, statusFilter, teamFilter, deviceFilter]);

  const activeEvents = state.safetyEvents.filter((item) => item.reviewStatus !== "Resolved");
  const summary = [
    { label: "Monitored responders", value: monitoredIds.length, icon: Users, filter: "All", tone: "blue" },
    { label: "Connected devices", value: state.wearableDevices.filter((item) => item.connectionStatus === "Connected").length, icon: Watch, filter: "All", tone: "teal" },
    { label: "Safety review", value: monitoredIds.filter((id) => responderMonitoringStatus(state.safetyEvents, state.wearableDevices, id) === "Review Required").length, icon: AlertTriangle, filter: "Review Required", tone: "amber" },
    { label: "Active SOS", value: activeEvents.filter((item) => item.category === "Manual SOS").length, icon: BellRing, filter: "Urgent Assistance", tone: "red" },
    { label: "Disconnected devices", value: state.wearableDevices.filter((item) => item.connectionStatus === "Disconnected").length, icon: WifiOff, filter: "Disconnected or Unknown", tone: "slate" },
    { label: "Low battery devices", value: state.wearableDevices.filter((item) => item.batteryLevel <= 20).length, icon: BatteryLow, filter: "All", tone: "amber" },
  ] as const;

  const review = (status: SafetyEventStatus) => {
    if (!selectedEvent) return;
    const result = status === "Acknowledged" ? state.acknowledgeSafetyEvent(selectedEvent.id) : state.reviewSafetyEvent(selectedEvent.id, status, notes);
    setFeedback(result.message);
    if (result.ok && status === "Acknowledged") audio.playAcknowledgement();
    if (result.ok && status === "Resolved") { setSelectedEventId(""); setNotes(""); }
  };
  const openSimulation = () => {
    const responderId = simulationResponderIds.includes(state.wearableSimulation.selectedResponderId)
      ? state.wearableSimulation.selectedResponderId
      : simulationResponderIds[0];
    if (responderId) {
      state.configureWearableSimulation({ selectedResponderId: responderId });
      setSelectedId(responderId);
    }
    setSimulationOpen(true);
  };
  const chooseScenario = (scenario: WearableScenario) => {
    const compatibleIds = compatibleSimulationResponders(state.wearableDevices, scenario);
    const responderId = compatibleIds.includes(state.wearableSimulation.selectedResponderId)
      ? state.wearableSimulation.selectedResponderId
      : compatibleIds[0] ?? state.wearableSimulation.selectedResponderId;
    state.configureWearableSimulation({ scenario, selectedResponderId: responderId, step: 0 });
    setSelectedId(responderId);
  };

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Live Responder Monitoring" }]} />
      <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-teal-700"><HeartPulse size={15} /> S19 · Simulated wearable monitoring</div><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Live Responder Monitoring</h1><p className="mt-1 text-sm text-slate-500">{operation.name} · Coordinator Ahmad Hakim Ismail</p><div className="mt-2 text-xs text-slate-400">Last synchronization {new Date(state.lastSyncAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT · Prototype telemetry only</div></div><div className="flex flex-wrap gap-2"><Button variant="secondary" icon={RefreshCw} onClick={() => { const result = state.advanceWearableSimulation(); setFeedback(result.message); }}>Refresh</Button><Button variant="secondary" icon={SlidersHorizontal} onClick={openSimulation}>Simulation Controls</Button><Button variant="secondary" icon={BellRing} onClick={() => setEventsOpen(true)}>Safety Events</Button><Button variant="danger" icon={ShieldAlert} onClick={() => { const result = state.submitWearableSos(selectedId); setFeedback(result.message); if (result.ok) setEventsOpen(true); }}>Trigger Simulated SOS</Button><Button icon={Cuboid} onClick={() => navigate(`/xr/mr?origin=${encodeURIComponent("/app/coordinator/responder-monitoring")}&responder=${selectedId}`)}>Open MR View</Button></div></div>
      <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs leading-5 text-teal-900"><strong>Simulated monitoring notice:</strong> all wearable, environmental, location, and alert data are fictional prototype data. Demonstration thresholds are not medically validated and do not provide diagnosis or clearance. No emergency service is connected.</div>
      {feedback && <div aria-live="polite" className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-700">{feedback}</div>}
      <Card className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-52">
            <div className="flex items-center gap-2 text-sm font-bold"><Volume2 size={17} /> Safety audio</div>
            <div className="mt-1 flex items-center gap-2 text-xs" aria-live="polite">
              <span className={`size-2 rounded-full ${audio.status === "Enabled" && !audio.muted ? "bg-teal-600" : audio.status === "Unavailable" ? "bg-red-600" : "bg-amber-500"}`} />
              <strong>{audio.status === "Enabled" && !audio.muted ? "Audio enabled" : audio.status === "Unavailable" ? "Audio unavailable" : audio.status === "Muted" ? "Tone alerts muted" : "Audio not enabled"}</strong>
              <span className="text-slate-500">{audio.message}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {audio.status !== "Enabled" && audio.status !== "Muted" && <Button variant="primary" icon={Volume2} onClick={() => void audio.enable()}>Enable Audio</Button>}
            <Button variant="secondary" icon={audio.muted ? Volume2 : VolumeX} disabled={audio.status === "Not enabled" || audio.status === "Unavailable"} onClick={audio.toggleMute}>{audio.muted ? "Unmute tones" : "Mute tones"}</Button>
            <Button variant="secondary" disabled={audio.status !== "Enabled" || audio.muted} onClick={audio.testSound}>Test sound</Button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3">
          <label className="flex min-w-56 flex-1 items-center gap-3 text-xs font-semibold text-slate-700">
            <span>Alert volume</span>
            <input aria-label="Alert volume" type="range" min="0" max="1" step="0.05" value={audio.volume} onChange={(event) => audio.changeVolume(Number(event.target.value))} className="min-w-24 flex-1 accent-teal-700" />
            <span className="w-9 text-right tabular-nums">{Math.round(audio.volume * 100)}%</span>
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={audio.voiceEnabled} onChange={audio.toggleVoice} disabled={!audio.voiceAvailable} className="size-4 accent-teal-700" />
            Voice announcements {!audio.voiceAvailable && <span className="font-normal text-slate-500">(unsupported)</span>}
          </label>
        </div>
        <p className="mt-3 text-[10px] leading-4 text-slate-500">Safety events sound only after audio is enabled. Tone alerts are distinct from optional spoken announcements. Every alert also appears in the safety event queue.</p>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">{summary.map(({ label, value, icon: Icon, filter, tone }) => <button key={label} onClick={() => { setStatusFilter(filter); if (label === "Active SOS") setEventsOpen(true); }} className={`rounded-xl border bg-white p-4 text-left shadow-sm ${tone === "red" ? "border-red-200" : tone === "amber" ? "border-amber-200" : tone === "teal" ? "border-teal-200" : "border-slate-200"}`}><span className={`grid size-9 place-items-center rounded-lg ${tone === "red" ? "bg-red-50 text-red-700" : tone === "amber" ? "bg-amber-50 text-amber-700" : tone === "teal" ? "bg-teal-50 text-teal-700" : "bg-blue-50 text-blue-700"}`}><Icon size={18} /></span><div className="mt-3 text-2xl font-bold">{value}</div><div className="mt-1 text-xs font-semibold text-slate-600">{label}</div></button>)}</div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.75fr]">
        <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3"><div><div className="text-sm font-bold">Interactive responder monitoring map</div><div className="text-xs text-slate-500">Shared simulated locations · last known positions may be stale</div></div><div className="flex gap-2"><SelectField value={teamFilter} onChange={(event) => setTeamFilter(event.target.value)}><option>All</option>{state.teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectField><Button variant="secondary" onClick={() => setSelectedId(monitoredIds[0] ?? "")}>Fit Responders</Button></div></div><div className="relative h-[31rem] overflow-hidden bg-slate-200"><SelangorSchematicBase showFlood />{directory.map((responder, index) => { const status = responderMonitoringStatus(state.safetyEvents, state.wearableDevices, responder.id); const disconnected = status === "Disconnected or Unknown"; return <button key={responder.id} onClick={() => setSelectedId(responder.id)} title={`${responder.callSign} · ${status}`} className={`absolute z-10 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white text-white shadow-lg ${status === "Urgent Assistance" ? "bg-red-600" : status === "Review Required" ? "bg-orange-500" : disconnected ? "bg-slate-500" : "bg-teal-600"} ${selectedId === responder.id ? "ring-4 ring-blue-500/30" : ""}`} style={{ left: positions[index % positions.length][0], top: positions[index % positions.length][1] }}><Users size={17} /></button>; })}{state.fieldObservations.filter((item) => item.synchronized).slice(0, 4).map((item, index) => <span key={item.id} className="absolute z-10 grid size-7 place-items-center rounded-full bg-amber-500 text-white" style={{ left: `${28 + index * 15}%`, top: `${42 + index % 2 * 18}%` }} title={`${item.verificationStatus}: ${item.category}`}><AlertTriangle size={13} /></span>)}<div className="absolute bottom-3 left-3 rounded-lg bg-white/95 p-3 text-[10px] shadow"><div className="flex flex-wrap gap-3"><span className="text-teal-700">● Monitoring</span><span className="text-orange-600">● Review Required</span><span className="text-red-700">● Urgent Assistance</span><span className="text-slate-600">● Disconnected / last known</span></div><div className="mt-2 text-slate-400">Detailed local schematic · No actual GPS tracking · environmental observations are simulated or responder-reported</div></div></div></Card>
        <Card className="p-5">{selected ? <><div className="flex items-start justify-between gap-3"><div><div className="text-[10px] font-bold uppercase text-teal-700">Selected responder</div><div className="mt-1 text-lg font-bold">{users.find((item) => item.id === selected.userId)?.name ?? selected.callSign}</div><div className="text-xs text-slate-500">{selected.id} · {state.teams.find((item) => item.id === selected.teamId)?.name ?? "No team"}</div></div><MonitoringBadge status={responderMonitoringStatus(state.safetyEvents, state.wearableDevices, selected.id)} /></div><div className="mt-4 grid grid-cols-2 gap-2 text-xs">{[["Role", selected.specialization], ["Assignment", assignment?.id ?? "None"], ["Incident", incident?.id ?? "None"], ["Progress", progress?.stage ?? "Assigned"], ["Location", `${selected.latitude.toFixed(3)}, ${selected.longitude.toFixed(3)}`], ["Last update", selected.lastUpdatedAt ? new Date(selected.lastUpdatedAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }) : "Unavailable"]].map(([label, value]) => <div key={label} className="rounded-lg bg-slate-50 p-2"><div className="text-[9px] uppercase text-slate-400">{label}</div><div className="mt-1 font-bold">{value}</div></div>)}</div><div className="mt-4 text-xs font-bold">Connected devices</div><div className="mt-2 space-y-2">{devices.map((device) => <div key={device.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-2 text-[10px]"><span><strong>{device.name}</strong><br />{device.connectionStatus} · {device.batteryLevel}%</span><span className={deviceFreshness(device) === "Current" ? "text-teal-700" : "text-amber-700"}>{deviceFreshness(device)}</span></div>)}</div>{activeEvent && <button onClick={() => { setSelectedEventId(activeEvent.id); setEventsOpen(true); }} className="mt-3 flex w-full items-center justify-between rounded-lg border border-orange-200 bg-orange-50 p-3 text-left text-xs"><span><strong>{activeEvent.category}</strong><br /><span className="text-[10px] text-orange-700">{activeEvent.reviewStatus}</span></span><ChevronRight size={15} /></button>}<div className="mt-4 grid grid-cols-2 gap-2"><Button variant="secondary" disabled={!assignment} onClick={() => navigate(`/app/coordinator/incidents/${incident?.id}`)}>View Assignment</Button><Button variant="secondary" onClick={() => state.requestSafetyCheck(selected.id, activeEvent?.id)}>Request Safety Check</Button><Button variant="secondary" onClick={() => navigate("/app/coordinator/assistant?type=responder&context=" + selected.id)}>Contact / Ask ASI</Button><Button onClick={() => navigate(`/xr/mr?origin=${encodeURIComponent("/app/coordinator/responder-monitoring")}&responder=${selected.id}`)}>Open MR</Button></div>{confirmation && <div className="mt-3 text-[10px] text-slate-500">Latest safety check: {confirmation.response ?? "Awaiting response"} · {new Date(confirmation.requestedAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })}</div>}</> : <div className="text-sm text-slate-500">Select a monitored responder.</div>}</Card>
      </div>

      <Card className="overflow-hidden"><div className="border-b border-slate-200 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-sm font-bold">Responder monitoring directory</div><div className="text-xs text-slate-500">{directory.length} responders match the current filters</div></div><div className="flex flex-wrap gap-2"><TextInput icon={Search} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search monitored responder…" /><SelectField value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option><option>Monitoring</option><option>Review Required</option><option>Urgent Assistance</option><option>Disconnected or Unknown</option></SelectField><SelectField value={deviceFilter} onChange={(event) => setDeviceFilter(event.target.value)}><option>All</option><option>Smartwatch</option><option>AR smart glasses</option><option>Environmental sensor</option><option>Mobile location device</option></SelectField></div></div></div><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left"><thead><tr className="bg-slate-50 text-[10px] uppercase text-slate-500"><th className="px-4 py-3">Responder</th><th className="px-4 py-3">Team / assignment</th><th className="px-4 py-3">Progress</th><th className="px-4 py-3">Heart rate</th><th className="px-4 py-3">SpO2</th><th className="px-4 py-3">Watch</th><th className="px-4 py-3">Safety status</th><th className="px-4 py-3">Last reading</th></tr></thead><tbody className="divide-y divide-slate-100">{directory.map((responder) => { const heart = latestReading(state.wearableReadings, responder.id, "Heart rate"); const oxygen = latestReading(state.wearableReadings, responder.id, "Blood oxygen"); const watch = state.wearableDevices.find((item) => item.responderId === responder.id && item.type === "Smartwatch"); const rowAssignment = state.assignments.find((item) => item.responderIds?.includes(responder.id) || item.teamId === responder.teamId); const rowProgress = state.responderProgress.find((item) => item.responderId === responder.id && item.assignmentId === rowAssignment?.id); const status = responderMonitoringStatus(state.safetyEvents, state.wearableDevices, responder.id); return <tr key={responder.id} onClick={() => setSelectedId(responder.id)} className={`cursor-pointer text-xs hover:bg-blue-50/40 ${selectedId === responder.id ? "bg-blue-50/50" : ""}`}><td className="px-4 py-3"><div className="font-bold">{responder.callSign}</div><div className="text-slate-400">{responder.id}</div></td><td className="px-4 py-3">{state.teams.find((item) => item.id === responder.teamId)?.name}<div className="text-[10px] text-slate-400">{rowAssignment?.id ?? "No assignment"}</div></td><td className="px-4 py-3">{rowProgress?.stage ?? "Assigned"}</td><td className="px-4 py-3">{heart ? `${heart.value} ${heart.unit}` : "Unavailable"}</td><td className="px-4 py-3">{oxygen ? `${oxygen.value} ${oxygen.unit}` : "Unavailable"}</td><td className="px-4 py-3">{watch ? `${watch.batteryLevel}% · ${watch.connectionStatus}` : "Unavailable"}</td><td className="px-4 py-3"><MonitoringBadge status={status} /></td><td className="px-4 py-3 text-slate-500">{heart ? new Date(heart.recordedAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }) : "Unavailable"}</td></tr>; })}</tbody></table></div></Card>

      {selected && <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]"><Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><div className="text-sm font-bold">Responder safety visualization</div><div className="text-xs text-slate-500">Simulated time-series readings · no diagnosis or medically validated thresholds</div></div>
          <SelectField aria-label="Chart time range" value={timeRange} onChange={(event) => setTimeRange(event.target.value)}><option>30 minutes</option><option>1 hour</option><option>Current session</option></SelectField>
        </div>
        <div aria-live={monitoringStatus === "Urgent Assistance" ? "assertive" : "polite"} className={`mt-4 flex items-center gap-2 rounded-lg border p-3 text-xs font-semibold ${monitoringStatus === "Urgent Assistance" ? "animate-pulse border-red-300 bg-red-50 text-red-800" : monitoringStatus === "Review Required" || monitoringStatus === "Disconnected or Unknown" ? "border-amber-300 bg-amber-50 text-amber-900" : "border-teal-200 bg-teal-50 text-teal-900"}`}>
          <ShieldAlert size={16} aria-hidden="true" />
          <span>Responder status: {monitoringStatus}.</span>
          {activeEvent && <span className="font-normal">{activeEvent.category} · {activeEvent.reviewStatus}. Open Safety Events to review.</span>}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">{sensorLabels.map(([sensorType, unit]) => { const latest = latestReading(state.wearableReadings, selected.id, sensorType); const series = readingSeries(state.wearableReadings, selected.id, sensorType, chartCount); return <section key={sensorType} className="rounded-xl border border-slate-200 p-4" aria-label={`${sensorType} simulated sensor graph`}><div className="flex items-start justify-between"><div><h3 className="text-xs font-bold">{sensorType}</h3><div className="mt-1 text-2xl font-bold">{latest ? latest.value : "Unavailable"} <span className="text-xs font-normal text-slate-400">{latest ? latest.unit : unit}</span></div></div><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${latest?.quality === "Good" ? "bg-teal-50 text-teal-700" : "bg-slate-100 text-slate-600"}`}>{latest?.quality ?? "Unavailable"}</span></div><SensorCanvasChart sensorName={sensorType} readings={series} status={monitoringStatus} /><div className="mt-1 text-[9px] text-slate-400">{latest ? `${latest.source} · ${new Date(latest.recordedAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT` : "No compatible simulated sensor reading"}</div></section>; })}</div>
      </Card><div className="space-y-4"><Card className="p-5"><div className="text-sm font-bold">Environmental context</div><div className="mt-3 space-y-3">{(["Ambient temperature", "Environmental humidity", "Water level"] as WearableSensorType[]).map((sensorType) => { const reading = latestReading(state.wearableReadings, selected.id, sensorType); return <div key={sensorType} className="rounded-lg bg-slate-50 p-3"><div className="flex justify-between text-xs"><strong>{sensorType}</strong><span>{reading ? `${reading.value} ${reading.unit}` : "Unavailable"}</span></div><div className="mt-1 text-[9px] text-slate-400">{reading ? `${reading.source} · ${new Date(reading.recordedAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })}` : "No compatible source"}</div></div>; })}{state.fieldObservations.filter((item) => item.responderId === selected.id).slice(0, 2).map((item) => <div key={item.id} className="rounded-lg border border-amber-200 p-3 text-xs"><strong>{item.verificationStatus}</strong> · {item.category}<div className="mt-1 text-[10px] text-slate-500">{item.description}</div></div>)}</div></Card><Card className="border-indigo-200 bg-indigo-50 p-5"><div className="flex items-center gap-2 text-sm font-bold"><Bot size={17} className="text-indigo-700" /> ASI safety analysis</div><p className="mt-3 text-xs leading-5 text-slate-600">{activeEvent?.description ?? "Current stored readings and operational context do not contain an unresolved safety review event."}</p><div className="mt-3 text-[10px] leading-4 text-indigo-800"><strong>Suggested action:</strong> {activeEvent ? "Contact the responder and request a status confirmation before making operational changes." : "Continue routine monitoring."}<br /><strong>Uncertainty:</strong> fictional readings may be incomplete, delayed, or unavailable and cannot establish medical fitness.</div></Card></div></div>}

      <Modal open={simulationOpen} title="Wearable Prototype Simulation Controls" onClose={() => setSimulationOpen(false)}><div className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">Deterministic fictional telemetry only. Responders are limited to compatible simulated devices for each scenario. Reset restores baseline simulated devices and readings; safety events remain available for coordinator review.</div><SelectField className="mt-4" label="Responder" value={state.wearableSimulation.selectedResponderId} onChange={(event) => { state.configureWearableSimulation({ selectedResponderId: event.target.value }); setSelectedId(event.target.value); }}>{simulationResponderIds.map((id) => <option key={id} value={id}>{id} · {state.responders.find((item) => item.id === id)?.callSign ?? id}</option>)}</SelectField><SelectField className="mt-4" label="Demonstration scenario" value={state.wearableSimulation.scenario} onChange={(event) => chooseScenario(event.target.value as WearableScenario)}>{scenarios.map((item) => <option key={item}>{item}</option>)}</SelectField><div className="mt-4 grid grid-cols-3 gap-2"><Button icon={state.wearableSimulation.running ? Pause : Play} disabled={!simulationResponderIds.length} onClick={() => state.configureWearableSimulation({ running: !state.wearableSimulation.running })}>{state.wearableSimulation.running ? "Pause" : "Start"}</Button><Button variant="secondary" disabled={!simulationResponderIds.length} onClick={() => { const result = state.advanceWearableSimulation(); setFeedback(result.message); }}>Advance Step</Button><Button variant="secondary" icon={RotateCcw} onClick={() => { state.resetWearableSimulation(); const responderId = state.wearableDevices.find((item) => item.type === "Smartwatch")?.responderId; if (responderId) setSelectedId(responderId); setFeedback("Simulation reset to baseline devices and readings. Safety events are retained."); }}>Reset</Button></div><div className="mt-3 text-[10px] text-slate-500">Step {state.wearableSimulation.step} · {state.wearableSimulation.running ? "Running every 3.5 seconds" : "Paused"}</div></Modal>
      <Modal open={eventsOpen} title="Responder Safety Event Queue" onClose={() => { setEventsOpen(false); setSelectedEventId(""); setParams({}); }}><div className="max-h-[28rem] space-y-2 overflow-y-auto">{state.safetyEvents.length ? state.safetyEvents.map((event) => <button key={event.id} onClick={() => { setSelectedEventId(event.id); setSelectedId(event.responderId); }} className={`w-full rounded-lg border p-3 text-left ${event.id === selectedEventId ? "border-blue-500 bg-blue-50" : event.urgency === "Urgent Assistance" ? "border-red-200 bg-red-50" : "border-slate-200"}`}><div className="flex items-start justify-between gap-2"><div><div className="text-xs font-bold">{event.category}</div><div className="mt-1 text-[10px] text-slate-500">{event.responderId} · {event.assignmentId ?? "No assignment"}</div></div><MonitoringBadge status={event.urgency} /></div><p className="mt-2 text-[10px] leading-4 text-slate-600">{event.description}</p><div className="mt-2 text-[9px] text-slate-400">{event.reviewStatus} · {new Date(event.createdAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT · {event.delivered ? "Delivered" : "Not delivered"}</div></button>) : <div className="p-6 text-center text-sm text-slate-500">No safety events have been recorded.</div>}</div>{selectedEvent && <div className="mt-4 border-t border-slate-200 pt-4"><div className="text-xs font-bold">Coordinator review · {selectedEvent.id}</div><TextInput className="mt-3" label="Review or resolution note" value={notes} onChange={(event) => setNotes(event.target.value)} /><div className="mt-3 grid grid-cols-2 gap-2"><Button variant="secondary" onClick={() => review("Acknowledged")}>Acknowledge</Button><Button variant="secondary" onClick={() => review("Under Review")}>Start Review</Button><Button variant="secondary" onClick={() => { const result = state.requestSafetyCheck(selectedEvent.responderId, selectedEvent.id); setFeedback(result.message); }}>Request Status</Button><Button variant="danger" onClick={() => review("Resolved")}>Resolve with Reason</Button></div>{feedback && <div className="mt-2 text-xs text-blue-700">{feedback}</div>}</div>}</Modal>
    </div>
  );
}

function MonitoringBadge({ status }: { status: "Monitoring" | "Review Required" | "Urgent Assistance" | "Disconnected or Unknown" }) {
  return <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold ${status === "Urgent Assistance" ? "bg-red-100 text-red-800" : status === "Review Required" ? "bg-orange-100 text-orange-800" : status === "Disconnected or Unknown" ? "bg-slate-200 text-slate-700" : "bg-teal-100 text-teal-800"}`}><CircleDot size={10} /> {status}</span>;
}

function compatibleSimulationResponders(devices: WearableDevice[], scenario: WearableScenario) {
  const requiredDevice = scenario === "Environmental Risk Review" ? "Environmental sensor" : "Smartwatch";
  return [...new Set(devices.filter((item) => item.type === requiredDevice).map((item) => item.responderId))];
}

