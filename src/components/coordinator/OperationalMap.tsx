import { AlertTriangle, Ambulance, Building2, Car, Home, MapPin, Minus, Navigation, Plus, RotateCcw, Search, ShieldAlert, Sparkles, Users, Waves } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useAppState } from "../../state/AppState";
import { Button, PriorityBadge, StatusBadge } from "../ui";
import { responderMonitoringStatus } from "../../wearable/types";

type Layer = "incidents" | "flood" | "predicted" | "routes" | "responders" | "resources" | "shelters" | "roads" | "hazards" | "wearable";
type Selected = { type: "incident" | "responder" | "shelter" | "route"; id: string } | null;

const positions = [
  ["18%", "57%"], ["38%", "31%"], ["62%", "58%"], ["77%", "28%"], ["48%", "74%"],
  ["27%", "18%"], ["70%", "77%"], ["87%", "51%"],
] as const;

export default function OperationalMap({ compact = false, prediction = false, forecastHorizon = "6 Hours" }: { compact?: boolean; prediction?: boolean; forecastHorizon?: string }) {
  const { requests, responders, shelters, resources, approvedRoutes, fieldObservations, lastSyncAt, wearableDevices, safetyEvents } = useAppState();
  const navigate = useNavigate();
  const [layers, setLayers] = useState<Record<Layer, boolean>>({ incidents: true, flood: true, predicted: prediction, routes: true, responders: !compact, resources: !compact, shelters: true, roads: true, hazards: !compact, wearable: !compact });
  const [zoom, setZoom] = useState(compact ? 1 : 1.1);
  const [selected, setSelected] = useState<Selected>(null);
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("All");

  const incidents = useMemo(() => requests.filter((item) => {
    const text = `${item.id} ${item.title} ${item.location}`.toLowerCase();
    return (!query || text.includes(query.toLowerCase())) && (priority === "All" || (item.coordinatorPriority ?? item.priority) === priority);
  }).slice(0, compact ? 7 : 16), [requests, query, priority, compact]);
  const selectedIncident = selected?.type === "incident" ? requests.find((item) => item.id === selected.id) : undefined;
  const selectedResponder = selected?.type === "responder" ? responders.find((item) => item.id === selected.id) : undefined;
  const selectedShelter = selected?.type === "shelter" ? shelters.find((item) => item.id === selected.id) : undefined;
  const selectedRoute = selected?.type === "route" ? approvedRoutes.find((item) => item.id === selected.id) : undefined;

  const markerTone = (priorityValue: string) =>
    priorityValue === "Critical" ? "bg-red-600" : priorityValue === "High" ? "bg-orange-600" : priorityValue === "Medium" ? "bg-yellow-600" : "bg-green-600";

  return (
    <div className={`relative overflow-hidden rounded-xl border border-slate-300 bg-slate-200 ${compact ? "h-[390px]" : "h-[calc(100vh-190px)] min-h-[570px]"}`}>
      <div className="absolute inset-0 transition-transform" style={{ transform: `scale(${zoom})` }}>
        <SelangorSchematicBase showRoads={layers.roads} showFlood={layers.flood} showPredicted={layers.predicted} />
        {layers.predicted && <span className="absolute left-1/2 top-5 -translate-x-1/2 rounded-full border border-teal-200 bg-white/90 px-3 py-1 text-[10px] font-bold text-teal-700 shadow-sm"><Sparkles className="mr-1 inline" size={12} /> ASI predicted extent · {forecastHorizon}</span>}
        {layers.incidents && incidents.map((item, index) => (
          <button key={item.id} title={`${item.id}: ${item.title}`} onClick={() => setSelected({ type: "incident", id: item.id })} className={`absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white text-white shadow-lg ${markerTone(item.coordinatorPriority ?? item.priority)}`} style={{ left: positions[index % positions.length][0], top: positions[index % positions.length][1] }}>
            <ShieldAlert size={16} /><span className="sr-only">{item.priority} incident</span>
          </button>
        ))}
        {layers.responders && responders.filter((item) => item.status !== "Unavailable").slice(0, 8).map((item, index) => { const monitored = wearableDevices.some((device) => device.responderId === item.id); const status = responderMonitoringStatus(safetyEvents, wearableDevices, item.id); return <button key={item.id} onClick={() => setSelected({ type: "responder", id: item.id })} className={`absolute grid size-8 place-items-center rounded-lg border-2 border-white text-white shadow-md ${layers.wearable && monitored ? status === "Urgent Assistance" ? "bg-red-600" : status === "Review Required" ? "bg-orange-500" : status === "Disconnected or Unknown" ? "bg-slate-500" : "bg-teal-600" : "bg-teal-600"}`} style={{ left: positions[(index + 2) % positions.length][0], top: `calc(${positions[(index + 2) % positions.length][1]} + 34px)` }} title={`${item.id}${monitored ? ` · ${status} · simulated location` : ""}`}><Users size={15} /></button>; })}
        {layers.shelters && shelters.slice(0, 6).map((item, index) => <button key={item.id} onClick={() => setSelected({ type: "shelter", id: item.id })} className="absolute grid size-8 place-items-center rounded-lg border-2 border-white bg-blue-700 text-white shadow-md" style={{ left: `calc(${positions[(index + 4) % positions.length][0]} + 28px)`, top: positions[(index + 4) % positions.length][1] }} title={item.name}><Home size={15} /></button>)}
        {layers.resources && resources.slice(0, 4).map((item, index) => <span key={item.id} className="absolute grid size-7 place-items-center rounded-full border-2 border-white bg-slate-700 text-white shadow" style={{ left: positions[(index + 1) % positions.length][0], top: `calc(${positions[(index + 1) % positions.length][1]} - 34px)` }} title={item.name}><Car size={13} /></span>)}
        {layers.roads && <span className="absolute left-[53%] top-[45%] flex items-center gap-1 rounded bg-slate-900 px-2 py-1 text-[9px] font-bold text-white"><Minus size={11} /> ROAD CLOSED</span>}
        {layers.hazards && <span className="absolute left-[72%] top-[64%] grid size-8 place-items-center rounded-full border-2 border-white bg-amber-500 text-white shadow" title="Electrical hazard"><Waves size={14} /></span>}
        {layers.hazards && fieldObservations.filter((item) => item.synchronized).slice(0, 6).map((item, index) => <button key={item.id} onClick={() => navigate(`/app/coordinator/incidents/${item.requestId}`)} className={`absolute grid size-7 place-items-center rounded-full border-2 border-white text-white shadow ${item.verifiedByCoordinator ? "bg-red-700" : "bg-amber-500"}`} style={{ left: positions[(index + 5) % positions.length][0], top: `calc(${positions[(index + 5) % positions.length][1]} - 18px)` }} title={`Responder-reported ${item.category}: ${item.description}`}><AlertTriangle size={12} /></button>)}
        {layers.routes && approvedRoutes.slice(0, 4).map((route, index) => <button key={route.id} onClick={() => setSelected({ type: "route", id: route.id })} className="absolute left-[24%] top-[68%] h-1 w-[48%] origin-left -rotate-[27deg] bg-blue-700 shadow" style={{ transform: `rotate(${-27 + index * 5}deg)` }} title={`${route.id}: approved route`}><span className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-blue-800 text-white"><Navigation size={11} /></span></button>)}
      </div>

      {!compact && <div className="absolute left-3 top-3 flex gap-2"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search location or request ID" className="h-10 w-64 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs shadow-sm outline-none focus:border-blue-500" /></div><select value={priority} onChange={(event) => setPriority(event.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs shadow-sm"><option>All</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></div>}
      <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-lg border border-slate-300 bg-white shadow">
        <button onClick={() => setZoom((value) => Math.min(1.5, value + 0.1))} className="grid size-9 place-items-center hover:bg-slate-50" aria-label="Zoom in"><Plus size={16} /></button>
        <button onClick={() => setZoom((value) => Math.max(0.8, value - 0.1))} className="grid size-9 place-items-center border-t border-slate-200 hover:bg-slate-50" aria-label="Zoom out"><Minus size={16} /></button>
        <button onClick={() => setZoom(1)} className="grid size-9 place-items-center border-t border-slate-200 hover:bg-slate-50" aria-label="Reset map"><RotateCcw size={15} /></button>
      </div>
      {!compact && <div className="absolute bottom-3 left-3 max-w-[680px] rounded-lg border border-slate-200 bg-white/95 p-3 shadow-lg"><div className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">Map layers</div><div className="flex flex-wrap gap-x-4 gap-y-2">{(Object.keys(layers) as Layer[]).map((layer) => <label key={layer} className="flex items-center gap-1.5 text-[11px] font-medium capitalize text-slate-600"><input type="checkbox" checked={layers[layer]} onChange={() => setLayers((current) => ({ ...current, [layer]: !current[layer] }))} className="accent-blue-600" /> {layer === "predicted" ? "ASI Predicted Flood Extent" : layer}</label>)}</div>{layers.predicted && <button onClick={() => navigate("/app/coordinator/predictive")} className="mt-2 text-[10px] font-bold text-indigo-700 hover:underline">Open Predictive Flood Analysis</button>}<div className="mt-2 text-[9px] text-slate-400">Simulated geographic visualization · Predicted boundaries are not confirmed observations · Updated {new Date(lastSyncAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div>}
      {(selectedIncident || selectedResponder || selectedShelter || selectedRoute) && <div className="absolute bottom-3 right-3 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
        {selectedIncident && <><div className="flex items-center justify-between"><strong className="text-sm text-slate-900">{selectedIncident.id}</strong><PriorityBadge priority={selectedIncident.coordinatorPriority ?? selectedIncident.priority} /></div><div className="mt-2 text-sm font-bold text-slate-800">{selectedIncident.title}</div><div className="mt-1 text-xs text-slate-500">{selectedIncident.location}</div><div className="mt-3"><StatusBadge status={selectedIncident.status} /></div><p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-600">{selectedIncident.description}</p><Button className="mt-3 w-full" onClick={() => navigate(`/app/coordinator/incidents/${selectedIncident.id}`)}>View Incident Details</Button></>}
        {selectedResponder && <><div className="text-xs font-bold uppercase text-teal-600">Responder</div><div className="mt-1 text-sm font-bold">{selectedResponder.callSign} · {selectedResponder.id}</div><div className="mt-2 text-xs text-slate-500">{selectedResponder.specialization} · {selectedResponder.status}</div><div className="mt-1 text-xs text-slate-500">Last known simulated location: {selectedResponder.latitude.toFixed(3)}, {selectedResponder.longitude.toFixed(3)}</div>{wearableDevices.some((item) => item.responderId === selectedResponder.id) && <div className="mt-2 rounded-lg bg-teal-50 p-2 text-[10px] font-bold text-teal-800">Wearable: {responderMonitoringStatus(safetyEvents, wearableDevices, selectedResponder.id)} · {wearableDevices.filter((item) => item.responderId === selectedResponder.id && item.connectionStatus === "Connected").length} connected device(s)</div>}<Button variant="secondary" className="mt-3 w-full" onClick={() => navigate(wearableDevices.some((item) => item.responderId === selectedResponder.id) ? `/app/coordinator/responder-monitoring?responder=${selectedResponder.id}` : "/app/coordinator/responders")}>View Responder Details</Button></>}
        {selectedShelter && <><div className="text-xs font-bold uppercase text-blue-600">Emergency shelter</div><div className="mt-1 text-sm font-bold">{selectedShelter.name}</div><div className="mt-2 text-xs text-slate-500">{selectedShelter.occupancy} / {selectedShelter.capacity} occupants</div><div className="mt-1 text-xs text-slate-500">{Math.max(0, selectedShelter.capacity - selectedShelter.occupancy)} spaces available · {selectedShelter.status}</div><Button variant="secondary" className="mt-3 w-full" onClick={() => navigate("/app/coordinator/shelters")}>View Shelter Details</Button></>}
        {selectedRoute && <><div className="text-xs font-bold uppercase text-blue-600">Approved operational route</div><div className="mt-1 text-sm font-bold">{selectedRoute.id}</div><div className="mt-2 text-xs text-slate-500">{selectedRoute.origin} → {selectedRoute.destination}</div><div className="mt-1 text-xs text-slate-500">{selectedRoute.distanceKm} km · ~{selectedRoute.minutes} min · {selectedRoute.mode}</div><div className="mt-1 text-xs text-slate-500">Status: {selectedRoute.status} · Reviewed {new Date(selectedRoute.approvedAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div><Button variant="secondary" className="mt-3 w-full" onClick={() => navigate(`/app/coordinator/evacuation-routes?incident=${selectedRoute.incidentId}`)}>Open Route Optimization</Button></>}
      </div>}
      {compact && <div className="absolute bottom-3 left-3 flex flex-wrap gap-3 rounded-lg bg-white/95 px-3 py-2 text-[10px] font-semibold text-slate-600 shadow"><span className="flex items-center gap-1"><ShieldAlert size={12} className="text-red-600" /> Incident</span><span className="flex items-center gap-1"><Home size={12} className="text-blue-700" /> Shelter</span><span className="flex items-center gap-1"><Waves size={12} className="text-blue-500" /> Flood area</span></div>}
      <div className="absolute right-3 bottom-3 rounded-md border border-slate-200 bg-white/90 px-2 py-1 text-[8px] font-semibold text-slate-500 shadow-sm">Detailed local schematic · Shah Alam–Klang, Selangor · Simulated conditions</div>
    </div>
  );
}

export function SelangorSchematicBase({ showRoads = true, showFlood = true, showPredicted = false }: { showRoads?: boolean; showFlood?: boolean; showPredicted?: boolean }) {
  return (
    <svg className="absolute inset-0 size-full" viewBox="0 0 1000 650" preserveAspectRatio="none" aria-label="Detailed schematic map of Shah Alam, Klang and surrounding Selangor areas">
      <defs>
        <pattern id="residentialBlocks" width="28" height="24" patternUnits="userSpaceOnUse">
          <rect width="28" height="24" className="fill-slate-100" />
          <rect x="3" y="4" width="8" height="6" rx="1" className="fill-slate-300" />
          <rect x="16" y="12" width="9" height="7" rx="1" className="fill-slate-300" />
        </pattern>
        <pattern id="predictedHatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="12" className="stroke-teal-500" strokeWidth="3" opacity="0.24" />
        </pattern>
      </defs>
      <rect width="1000" height="650" className="fill-emerald-50" />
      <path d="M0 42 C170 12 305 42 420 95 C570 162 740 122 1000 58 L1000 0 L0 0Z" className="fill-emerald-100" />
      <path d="M58 130 L390 92 L525 238 L390 370 L92 330Z" fill="url(#residentialBlocks)" className="stroke-slate-300" />
      <path d="M505 86 L892 102 L950 292 L655 340 L512 238Z" fill="url(#residentialBlocks)" className="stroke-slate-300" />
      <path d="M112 390 L438 350 L566 610 L65 620Z" fill="url(#residentialBlocks)" className="stroke-slate-300" />
      <path d="M600 365 L945 310 L982 608 L545 610Z" fill="url(#residentialBlocks)" className="stroke-slate-300" />
      <path d="M-20 180 C115 205 194 244 274 302 C357 362 434 402 514 417 C630 438 736 407 1025 475" fill="none" className="stroke-blue-400" strokeWidth="24" opacity="0.75" />
      <path d="M-20 180 C115 205 194 244 274 302 C357 362 434 402 514 417 C630 438 736 407 1025 475" fill="none" className="stroke-blue-100" strokeWidth="7" opacity="0.8" />
      <path d="M725 -20 C690 108 670 210 708 307 C747 408 795 489 770 680" fill="none" className="stroke-blue-400" strokeWidth="18" opacity="0.7" />
      {showRoads && <>
        <path d="M10 520 C196 458 334 446 520 468 C718 492 850 548 1000 582" fill="none" className="stroke-white" strokeWidth="22" />
        <path d="M10 520 C196 458 334 446 520 468 C718 492 850 548 1000 582" fill="none" className="stroke-slate-500" strokeWidth="7" />
        <path d="M35 104 C245 164 403 178 598 158 C744 142 858 166 982 224" fill="none" className="stroke-white" strokeWidth="18" />
        <path d="M35 104 C245 164 403 178 598 158 C744 142 858 166 982 224" fill="none" className="stroke-slate-400" strokeWidth="6" />
        <path d="M203 22 C242 180 258 314 241 640 M462 18 C445 178 470 326 540 648 M835 15 C808 185 831 343 900 636" fill="none" className="stroke-white" strokeWidth="14" />
        <path d="M203 22 C242 180 258 314 241 640 M462 18 C445 178 470 326 540 648 M835 15 C808 185 831 343 900 636" fill="none" className="stroke-slate-400" strokeWidth="4" />
        <path d="M76 274 L912 390 M130 572 L894 91" fill="none" className="stroke-amber-100" strokeWidth="12" />
        <path d="M76 274 L912 390 M130 572 L894 91" fill="none" className="stroke-amber-500" strokeWidth="3" />
      </>}
      {showFlood && <>
        <path d="M86 354 C132 318 188 326 226 348 C270 374 300 407 292 447 C284 486 236 503 187 490 C138 476 77 471 62 426 C53 398 63 373 86 354Z" className="fill-blue-500 stroke-blue-700" fillOpacity="0.3" strokeWidth="3" />
        <path d="M585 316 C620 278 684 276 722 304 C761 333 789 369 772 405 C757 437 704 450 657 435 C612 422 562 398 558 360 C556 342 568 330 585 316Z" className="fill-blue-500 stroke-blue-700" fillOpacity="0.26" strokeWidth="3" />
        <path d="M744 445 C790 422 849 432 879 466 C905 497 898 535 866 552 C829 573 767 557 735 526 C710 502 714 462 744 445Z" className="fill-blue-500 stroke-blue-700" fillOpacity="0.22" strokeWidth="3" />
      </>}
      {showPredicted && <>
        <path d="M35 325 C102 274 197 283 278 321 C348 355 376 440 324 505 C271 568 150 548 78 503 C18 465 -5 369 35 325Z" fill="url(#predictedHatch)" className="stroke-teal-600" strokeWidth="4" strokeDasharray="12 9" />
        <path d="M528 270 C594 224 711 230 788 286 C850 333 859 416 806 469 C748 526 625 496 566 449 C511 405 480 304 528 270Z" fill="url(#predictedHatch)" className="stroke-teal-600" strokeWidth="4" strokeDasharray="12 9" />
      </>}
      <g className="fill-slate-700 font-sans" fontSize="16" fontWeight="700">
        <text x="120" y="210">SHAH ALAM</text><text x="120" y="230" fontSize="11" fontWeight="500">Seksyen 13–24</text>
        <text x="115" y="412">TAMAN SRI MUDA</text><text x="680" y="245">KLANG</text>
        <text x="745" y="116">MERU</text><text x="825" y="520">KAPAR</text>
        <text x="405" y="436" className="fill-blue-700" fontSize="12">Sungai Klang</text>
      </g>
      {showRoads && <g className="fill-slate-600 font-sans" fontSize="10" fontWeight="600"><text x="320" y="145">Federal Highway · Route 2</text><text x="585" y="508">KESAS · E5</text><text x="246" y="92" transform="rotate(78 246 92)">Persiaran Kayangan</text><text x="835" y="165" transform="rotate(78 835 165)">Jalan Meru</text></g>}
      <g><circle cx="695" cy="321" r="5" className="fill-blue-800" /><circle cx="203" cy="385" r="5" className="fill-blue-800" /><circle cx="806" cy="468" r="5" className="fill-blue-800" /></g>
    </svg>
  );
}
