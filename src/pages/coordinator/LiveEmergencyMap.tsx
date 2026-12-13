import { Activity, Cuboid, Maximize2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import OperationalMap from "../../components/coordinator/OperationalMap";
import { Button } from "../../components/ui";
import { operation } from "../../data/mockData";
import { useAppState } from "../../state/AppState";

export default function LiveEmergencyMap() {
  const { lastSyncAt, forecastHorizon } = useAppState();
  const [full, setFull] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();
  return (
    <div className={full ? "fixed inset-0 z-50 bg-slate-100 p-4" : ""}>
      {!full && <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Live Emergency Map" }]} />}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-950">Live Emergency Map</h1><p className="mt-1 text-sm text-slate-500">{operation.name} · Simulated geographical and emergency information</p><div className="mt-1 text-xs text-slate-400">Last updated {new Date(lastSyncAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div><div className="flex gap-2"><Button variant="secondary" icon={Activity} onClick={() => navigate("/app/coordinator/responder-monitoring")}>Wearable Monitoring</Button><Button icon={Cuboid} onClick={() => navigate("/xr/mr?origin=%2Fapp%2Fcoordinator%2Fmap")}>Open MR</Button><Button variant="secondary" icon={RefreshCw} disabled={refreshing} onClick={() => { setRefreshing(true); window.setTimeout(() => setRefreshing(false), 600); }}>{refreshing ? "Refreshing…" : "Refresh Map"}</Button><Button icon={Maximize2} onClick={() => setFull((value) => !value)}>{full ? "Exit Full Screen" : "Full Screen"}</Button></div></div>
      <OperationalMap forecastHorizon={forecastHorizon} />
    </div>
  );
}
