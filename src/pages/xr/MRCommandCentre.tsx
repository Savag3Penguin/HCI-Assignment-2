import { Activity, AlertTriangle, Bot, Box, Building2, ChevronRight, Layers3, MapPin, MessageSquare, Minus, Navigation, Plus, Radio, RotateCcw, Route, Send, ShieldAlert, Sparkles, Users, Warehouse, Waves } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { XRFrame } from "../../components/xr/XRFrame";
import { Button, Card, PriorityBadge, SelectField } from "../../components/ui";
import { operation } from "../../data/mockData";
import { analyseSituation, generateForecast, type ForecastHorizon } from "../../services/asi";
import { useAppState } from "../../state/AppState";
import { latestReading, latestSafetyEvent } from "../../wearable/utils";
import { responderMonitoringStatus } from "../../wearable/types";
import commandRoomEnvironment from "../../assets/xr/mr-command-room.webp";

type Layer = "incidents" | "responders" | "responder safety" | "resources" | "shelters" | "current flood" | "predicted flood" | "hazards" | "confirmed restrictions" | "approved routes" | "optimization recommendations";
const layerList: Layer[] = ["incidents", "responders", "responder safety", "resources", "shelters", "current flood", "predicted flood", "hazards", "confirmed restrictions", "approved routes", "optimization recommendations"];

export default function MRCommandCentre() {
  const state = useAppState();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [layers, setLayers] = useState<Record<Layer, boolean>>(Object.fromEntries(layerList.map((item) => [item, true])) as Record<Layer, boolean>);
  const [zoom, setZoom] = useState(1);
  const [angle, setAngle] = useState(-6);
  const [selected, setSelected] = useState<{ type: "incident" | "responder" | "resource" | "shelter"; id: string } | null>(null);
  const [horizon, setHorizon] = useState<ForecastHorizon>(state.forecastHorizon);
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  const [muted, setMuted] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const context = { requests: state.requests, resources: state.resources, responders: state.responders, shelters: state.shelters, activities: state.activities };
  const forecast = useMemo(() => generateForecast(context, state.forecastScenario, horizon), [state.requests, state.resources, state.responders, state.shelters, state.activities, state.forecastScenario, horizon]);
  const situation = useMemo(() => analyseSituation(context, state.forecastScenario), [state.requests, state.resources, state.responders, state.shelters, state.activities, state.forecastScenario]);
  const selectedIncident = selected?.type === "incident" ? state.requests.find((item) => item.id === selected.id) : undefined;
  const selectedResponder = selected?.type === "responder" ? state.responders.find((item) => item.id === selected.id) : undefined;
  const selectedResource = selected?.type === "resource" ? state.resources.find((item) => item.id === selected.id) : undefined;
  const selectedShelter = selected?.type === "shelter" ? state.shelters.find((item) => item.id === selected.id) : undefined;
  const selectedDevices = state.wearableDevices.filter((item) => item.responderId === selectedResponder?.id);
  const selectedSafetyEvent = selectedResponder ? latestSafetyEvent(state.safetyEvents, selectedResponder.id) : undefined;
  const selectedHeart = selectedResponder ? latestReading(state.wearableReadings, selectedResponder.id, "Heart rate") : undefined;

  const send = () => {
    const channel = state.mobileConversations.find((item) => item.channelType === "Command Centre");
    if (!channel || !message.trim()) return;
    const result = state.sendMobileMessage(channel.id, "USR-002", message);
    setFeedback(result.message);
    if (result.ok) setMessage("");
  };
  const navigateSelected = () => {
    if (selectedIncident) navigate(`/app/coordinator/incidents/${selectedIncident.id}`);
    else if (selectedResponder) navigate("/app/coordinator/responders");
    else if (selectedResource) navigate("/app/coordinator/resources");
    else if (selectedShelter) navigate("/app/coordinator/shelters");
  };

  return (
    <XRFrame title="Selangor Emergency Command Environment" label="S29 · MR command centre" fallbackPath={params.get("origin") ?? "/app/coordinator"} muted={muted} onMute={() => setMuted((value) => !value)} reducedMotion={reducedMotion} onReducedMotion={() => setReducedMotion((value) => !value)}>
      <div className="relative min-h-[calc(100vh-7rem)] overflow-hidden bg-slate-950">
        <img src={commandRoomEnvironment} alt="Illustrative physical emergency operations room with a tabletop digital twin" className="absolute inset-0 size-full object-cover object-center" />
        <div className="absolute inset-0 bg-slate-950/25" />
        <div className="absolute inset-0 shadow-[inset_0_0_10rem_theme(colors.slate.950)]" />
        <div className="relative grid min-h-[calc(100vh-7rem)] gap-3 p-3 xl:grid-cols-[18rem_1fr_21rem]">
        <aside className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-2 shadow-2xl backdrop-blur-xl">
          <Card className="border-white/10 bg-white/5 p-4 text-white"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-300"><Radio size={15} /> Operation live view</div><div className="mt-3 text-sm font-bold">{operation.name}</div><div className="mt-1 text-[10px] leading-5 text-slate-400">{operation.id} · Sync {new Date(state.lastSyncAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div><div className="mt-4 grid grid-cols-2 gap-2">{[[state.requests.filter((item) => !["Resolved", "Closed"].includes(item.status)).length, "Active incidents"], [state.responders.filter((item) => item.status === "Deployed").length, "Deployed"], [state.approvedRoutes.length, "Approved routes"], [state.fieldObservations.filter((item) => item.synchronized).length, "Field reports"]].map(([value, label]) => <div key={String(label)} className="rounded-lg bg-white/5 p-2 text-center"><div className="text-lg font-bold">{value}</div><div className="text-[9px] text-slate-400">{label}</div></div>)}</div></Card>
          <Card className="border-white/10 bg-white/5 p-4 text-white"><div className="flex items-center gap-2 text-xs font-bold"><Layers3 size={15} /> Spatial layers</div><div className="mt-3 space-y-1">{layerList.map((layer) => <label key={layer} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[10px] capitalize text-slate-300 hover:bg-white/5"><input type="checkbox" checked={layers[layer]} onChange={() => setLayers((current) => ({ ...current, [layer]: !current[layer] }))} className="accent-cyan-400" /> {layer}</label>)}</div></Card>
          <Card className="border-white/10 bg-white/5 p-4 text-white"><div className="text-xs font-bold">Wearable monitoring</div><div className="mt-3 grid grid-cols-2 gap-2 text-center"><div className="rounded-lg bg-white/5 p-2"><div className="text-lg font-bold">{state.wearableDevices.filter((item) => item.connectionStatus === "Connected").length}</div><div className="text-[9px] text-slate-400">Connected devices</div></div><div className="rounded-lg bg-white/5 p-2"><div className="text-lg font-bold">{state.safetyEvents.filter((item) => item.reviewStatus !== "Resolved").length}</div><div className="text-[9px] text-slate-400">Active events</div></div></div><Button variant="ghost" className="mt-3 w-full border-white/10 text-white hover:bg-white/10" onClick={() => navigate("/app/coordinator/responder-monitoring")}>Open Live Monitoring</Button><div className="mt-3 rounded-lg border border-dashed border-white/10 p-3 text-[9px] leading-4 text-slate-400">All readings fictional · no connected wearable hardware or medical interpretation.</div></Card>
        </aside>
        <section className="space-y-3">
          <div className="relative min-h-[35rem] overflow-hidden rounded-2xl border border-cyan-200/25 bg-slate-950/15 shadow-[inset_0_0_4rem_theme(colors.cyan.950)] backdrop-blur-[1px]">
            <div className="absolute left-4 top-4 z-30 rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-[10px]"><strong className="text-cyan-300">SIMPLIFIED FICTIONAL DIGITAL TWIN</strong><br />Shared S09 geography and operational records</div>
            <div className="absolute right-4 top-4 z-30 flex overflow-hidden rounded-lg border border-white/10 bg-slate-950/80"><button onClick={() => setZoom((value) => Math.min(1.5, value + 0.1))} className="grid size-10 place-items-center"><Plus size={16} /></button><button onClick={() => setZoom((value) => Math.max(0.7, value - 0.1))} className="grid size-10 place-items-center border-l border-white/10"><Minus size={16} /></button><button onClick={() => setAngle((value) => value - 8)} className="grid size-10 place-items-center border-l border-white/10"><RotateCcw size={16} /></button><button onClick={() => { setZoom(1); setAngle(-6); }} className="px-3 text-[10px] font-bold">Reset</button></div>
            <div className="absolute left-[7%] right-[7%] top-[17%] h-[66%] transition-transform duration-300 [transform-style:preserve-3d]" style={{ transform: `perspective(50rem) rotateX(48deg) rotateZ(${angle}deg) scale(${zoom})` }}>
              <div className="absolute inset-0 rounded-[3rem] border border-cyan-200/35 bg-cyan-950/15 shadow-[0_0_3rem_theme(colors.cyan.400)]" />
              <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 800 460" preserveAspectRatio="none" aria-hidden="true">
                <path d="M5 330 C160 270 255 298 350 245 C460 184 545 246 795 126" fill="none" className="stroke-cyan-200/60" strokeWidth="9" />
                <path d="M10 110 L770 390 M120 450 L680 15 M30 240 L790 250" fill="none" className="stroke-slate-200/40" strokeWidth="5" />
                {layers["current flood"] && <><path d="M74 240 C130 196 229 204 272 248 C306 282 272 337 204 348 C130 360 46 310 74 240Z" className="fill-blue-400/35 stroke-blue-200/70" strokeWidth="3" /><path d="M454 138 C520 100 634 117 664 177 C690 230 614 263 540 247 C472 233 414 182 454 138Z" className="fill-blue-400/30 stroke-blue-200/70" strokeWidth="3" /></>}
                {layers["predicted flood"] && <path d="M37 194 C120 126 266 150 330 228 C392 303 312 398 188 408 C78 417 0 311 37 194Z" className="fill-violet-400/15 stroke-violet-300" strokeWidth="4" strokeDasharray="12 9" />}
              </svg>
              {Array.from({ length: 14 }, (_, index) => <span key={index} className="absolute w-5 border border-cyan-100/50 bg-cyan-300/30 shadow-[0_0_0.75rem_theme(colors.cyan.300)] [transform:translateZ(1.5rem)]" style={{ left: `${12 + index % 5 * 17}%`, top: `${16 + Math.floor(index / 5) * 27}%`, height: `${24 + index % 4 * 8}px` }} />)}
              {layers.incidents && state.requests.slice(0, 9).map((item, index) => <TwinMarker key={item.id} className="" x={12 + index % 3 * 31} y={24 + Math.floor(index / 3) * 24} icon={ShieldAlert} tone={(item.coordinatorPriority ?? item.priority) === "Critical" ? "red" : "amber"} label={item.id} onClick={() => setSelected({ type: "incident", id: item.id })} />)}
              {layers.responders && state.responders.slice(0, 6).map((item, index) => { const monitor = responderMonitoringStatus(state.safetyEvents, state.wearableDevices, item.id); return <TwinMarker key={item.id} className="" x={20 + index * 12} y={72 - index % 2 * 18} icon={Users} tone={layers["responder safety"] ? monitor === "Urgent Assistance" ? "red" : monitor === "Review Required" ? "amber" : monitor === "Disconnected or Unknown" ? "slate" : "cyan" : "cyan"} label={`${item.callSign} · ${monitor}`} onClick={() => setSelected({ type: "responder", id: item.id })} />; })}
              {layers.resources && state.resources.slice(0, 4).map((item, index) => <TwinMarker key={item.id} className="" x={14 + index * 22} y={12} icon={Box} tone="slate" label={item.id} onClick={() => setSelected({ type: "resource", id: item.id })} />)}
              {layers.shelters && state.shelters.slice(0, 4).map((item, index) => <TwinMarker key={item.id} className="" x={26 + index * 20} y={88} icon={Warehouse} tone="blue" label={item.name} onClick={() => setSelected({ type: "shelter", id: item.id })} />)}
              {layers.hazards && state.fieldObservations.filter((item) => item.synchronized).slice(0, 5).map((item, index) => <TwinMarker key={item.id} className="" x={18 + index * 16} y={46} icon={AlertTriangle} tone={item.verifiedByCoordinator ? "red" : "amber"} label={item.verificationStatus} onClick={() => setSelected({ type: "incident", id: item.requestId })} />)}
              {layers["approved routes"] && state.approvedRoutes.slice(0, 4).map((item, index) => <button key={item.id} onClick={() => navigate(`/app/coordinator/evacuation-routes?incident=${item.incidentId}`)} className="absolute left-[15%] h-1 w-[62%] origin-left bg-cyan-300 shadow-[0_0_1rem_theme(colors.cyan.300)]" style={{ top: `${44 + index * 5}%`, transform: `rotate(${-18 + index * 7}deg)` }}><Navigation className="absolute -right-2 -top-2" size={18} /></button>)}
            </div>
            <div className="absolute bottom-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/85 p-3"><div className="text-xs"><strong>Forecast:</strong> {state.forecastScenario} · <span className="text-violet-300">{horizon}</span> · uncertainty remains high</div><SelectField value={horizon} onChange={(event) => setHorizon(event.target.value as ForecastHorizon)}><option>Current</option><option>3 Hours</option><option>6 Hours</option><option>12 Hours</option><option>24 Hours</option></SelectField></div>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <Card className="border-white/10 bg-white/5 p-4 text-white"><div className="flex items-center gap-2 text-xs font-bold"><Bot size={16} className="text-cyan-300" /> Spatial ASI advisory</div><p className="mt-3 text-xs leading-5 text-slate-300">{situation.summary}</p><div className="mt-3 rounded-lg bg-violet-400/10 p-3 text-[10px] leading-4 text-violet-200">{forecast.overallRisk} forecast · {forecast.additionalRequests} potential additional requests · {forecast.shelterDemand} indicative shelter spaces. Advisory only.</div><Button variant="ghost" className="mt-3 border-white/10 text-white hover:bg-white/10" onClick={() => navigate("/app/coordinator/assistant")}>Open shared ASI Assistant <ChevronRight size={14} /></Button></Card>
            <Card className="border-white/10 bg-white/5 p-4 text-white"><div className="flex items-center gap-2 text-xs font-bold"><Sparkles size={16} className="text-cyan-300" /> Optimization space</div><div className="mt-3 grid grid-cols-3 gap-2 text-center">{[["Runs", state.optimizationRuns.length], ["Approved", state.optimizationRuns.filter((item) => item.status === "Approved").length], ["Routes", state.approvedRoutes.length]].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-white/5 p-2"><div className="font-bold">{value}</div><div className="text-[9px] text-slate-400">{label}</div></div>)}</div><p className="mt-3 text-[10px] leading-4 text-slate-400">Proposed recommendations remain distinct from approved records. MR never auto-approves a plan.</p><Button variant="ghost" className="mt-3 border-white/10 text-white hover:bg-white/10" onClick={() => navigate("/app/coordinator/decision-support")}>Review decision support</Button></Card>
          </div>
        </section>
        <aside className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-2 shadow-2xl backdrop-blur-xl">
          <Card className="border-white/10 bg-white/5 p-4 text-white"><div className="text-xs font-bold uppercase tracking-widest text-cyan-300">Selected object</div>{selectedIncident ? <><div className="mt-3 flex items-start justify-between gap-2"><div><div className="text-sm font-bold">{selectedIncident.id}</div><div className="text-xs text-slate-300">{selectedIncident.title}</div></div><PriorityBadge priority={selectedIncident.coordinatorPriority ?? selectedIncident.priority} /></div><p className="mt-3 text-[10px] leading-4 text-slate-400">{selectedIncident.location} · {selectedIncident.status}</p></> : selectedResponder ? <><ObjectDetail title={`${selectedResponder.callSign} · ${selectedResponder.id}`} detail={`${selectedResponder.specialization} · ${selectedResponder.status}`} /><div className="mt-3 rounded-lg bg-white/5 p-3 text-[10px] leading-5 text-slate-300"><strong>Safety:</strong> {responderMonitoringStatus(state.safetyEvents, state.wearableDevices, selectedResponder.id)}<br /><strong>Heart rate:</strong> {selectedHeart ? `${selectedHeart.value} ${selectedHeart.unit} · ${selectedHeart.quality}` : "Unavailable"}<br /><strong>Devices:</strong> {selectedDevices.length ? selectedDevices.map((item) => `${item.type} ${item.connectionStatus}`).join(", ") : "Unavailable"}<br /><strong>Latest event:</strong> {selectedSafetyEvent ? `${selectedSafetyEvent.category} · ${selectedSafetyEvent.reviewStatus}` : "None active"}<br /><strong>ASI:</strong> {selectedSafetyEvent ? "Contact responder and verify context before operational changes." : "Continue routine monitoring."}</div><div className="mt-3 grid grid-cols-2 gap-2"><Button variant="ghost" className="border-white/10 text-white" onClick={() => state.requestSafetyCheck(selectedResponder.id, selectedSafetyEvent?.id)}>Safety Check</Button><Button variant="ghost" className="border-white/10 text-white" onClick={() => navigate(`/app/coordinator/responder-monitoring?responder=${selectedResponder.id}`)}>Live Monitoring</Button></div></> : selectedResource ? <ObjectDetail title={`${selectedResource.name} · ${selectedResource.id}`} detail={`${selectedResource.available} available · ${selectedResource.location}`} /> : selectedShelter ? <ObjectDetail title={selectedShelter.name} detail={`${selectedShelter.occupancy}/${selectedShelter.capacity} occupants · ${selectedShelter.status}`} /> : <div className="mt-3 text-xs leading-5 text-slate-400">Select an incident, responder, resource or shelter in the digital twin.</div>}{selected && <Button className="mt-4 w-full" onClick={navigateSelected}>Open existing record</Button>}</Card>
          <Card className="border-white/10 bg-white/5 p-4 text-white"><div className="flex items-center gap-2 text-xs font-bold"><Activity size={15} /> Operational timeline</div><div className="mt-3 space-y-3">{state.activities.slice(0, 6).map((item) => <div key={item.id} className="border-l border-cyan-400/30 pl-3"><div className="text-[10px] font-bold text-slate-200">{item.action}</div><div className="mt-1 text-[9px] text-slate-500">{item.entityId} · {new Date(item.timestamp).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div>)}</div></Card>
          <Card className="border-white/10 bg-white/5 p-4 text-white"><div className="flex items-center gap-2 text-xs font-bold"><MessageSquare size={15} /> Command communication</div><textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Message assigned responders…" className="mt-3 h-20 w-full rounded-lg border border-white/10 bg-slate-950 p-3 text-xs text-white outline-none focus:border-cyan-400" /><Button className="mt-2 w-full" icon={Send} onClick={send}>Send via shared channel</Button>{feedback && <div className="mt-2 text-[10px] text-cyan-200">{feedback}</div>}</Card>
          <Card className="border-white/10 bg-white/5 p-4 text-white"><div className="text-xs font-bold">Selectable voice alternatives</div><div className="mt-3 flex flex-wrap gap-2">{["Focus critical incidents", "Show approved routes", "Open ASI", "Reset view"].map((item) => <button key={item} onClick={() => item === "Reset view" ? (setZoom(1), setAngle(-6)) : item === "Open ASI" ? navigate("/app/coordinator/assistant") : setFeedback(`${item} applied visually.`)} className="rounded-full border border-white/10 px-3 py-1.5 text-[9px] text-slate-300">{item}</button>)}</div><p className="mt-3 text-[9px] text-slate-500">No continuous recording or microphone access.</p></Card>
        </aside>
        </div>
      </div>
    </XRFrame>
  );
}

function TwinMarker({ x, y, icon: Icon, tone, label, onClick }: { className: string; x: number; y: number; icon: typeof MapPin; tone: "red" | "amber" | "cyan" | "slate" | "blue"; label: string; onClick: () => void }) {
  const colors = { red: "bg-red-600", amber: "bg-amber-500", cyan: "bg-cyan-500", slate: "bg-slate-600", blue: "bg-blue-600" };
  return <button onClick={onClick} title={label} className={`absolute z-10 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-lg border-2 border-white text-white shadow-xl ${colors[tone]}`} style={{ left: `${x}%`, top: `${y}%` }}><Icon size={14} /></button>;
}

function ObjectDetail({ title, detail }: { title: string; detail: string }) {
  return <div className="mt-3"><div className="text-sm font-bold">{title}</div><div className="mt-2 text-xs leading-5 text-slate-400">{detail}</div></div>;
}
