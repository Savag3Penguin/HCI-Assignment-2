import { Filter, RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, PriorityBadge, SelectField, StatusBadge } from "../../components/ui";
import { requestSources } from "../../data/mockData";
import { useAppState } from "../../state/AppState";

const summary = ["All Incidents", "Pending Review", "Critical Incidents", "Pending Assignment", "In Progress", "Resolved"];

export default function IncidentManagement() {
  const { requests, lastSyncAt } = useAppState();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [priority, setPriority] = useState(params.get("priority") ?? "All");
  const [status, setStatus] = useState(params.get("status") ?? "All");
  const [source, setSource] = useState("All");
  const [area, setArea] = useState("All");
  const [assignment, setAssignment] = useState("All");
  const [sort, setSort] = useState("newest");
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => requests.filter((item) => {
    const text = `${item.id} ${item.title} ${item.location} ${item.requesterName}`.toLowerCase();
    const currentPriority = item.coordinatorPriority ?? item.priority;
    return (!search || text.includes(search.toLowerCase())) && (category === "All" || item.category === category) && (priority === "All" || currentPriority === priority) && (status === "All" || item.status.toLowerCase() === status.toLowerCase()) && (source === "All" || item.sourceId === source) && (area === "All" || item.area === area) && (assignment === "All" || (assignment === "Assigned" ? Boolean(item.assignedTeam) : !item.assignedTeam));
  }).sort((a, b) => sort === "priority" ? ["Critical", "High", "Medium", "Low"].indexOf(a.coordinatorPriority ?? a.priority) - ["Critical", "High", "Medium", "Low"].indexOf(b.coordinatorPriority ?? b.priority) : sort === "id" ? a.id.localeCompare(b.id) : new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime()), [requests, search, category, priority, status, source, area, assignment, sort]);

  const applySummary = (label: string) => {
    setPriority(label === "Critical Incidents" ? "Critical" : "All");
    setStatus(["Pending Review", "Pending Assignment", "In Progress", "Resolved"].includes(label) ? label : "All");
  };
  const count = (label: string) => label === "All Incidents" ? requests.length : label === "Critical Incidents" ? requests.filter((item) => (item.coordinatorPriority ?? item.priority) === "Critical").length : requests.filter((item) => item.status.toLowerCase() === label.toLowerCase()).length;
  const clear = () => { setSearch(""); setCategory("All"); setPriority("All"); setStatus("All"); setSource("All"); setArea("All"); setAssignment("All"); setParams({}); };

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Emergency Incidents" }]} />
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight text-slate-950">Emergency Incidents</h1><p className="mt-1 text-sm text-slate-500">Review, prioritize and coordinate emergency incidents.</p><div className="mt-2 text-xs text-slate-400">{requests.length} total incidents · Last sync {new Date(lastSyncAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div><Button variant="secondary" icon={RefreshCw} disabled={refreshing} onClick={() => { setRefreshing(true); window.setTimeout(() => setRefreshing(false), 700); }}>{refreshing ? "Refreshing…" : "Refresh Incidents"}</Button></div>
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">{summary.map((label) => <button key={label} onClick={() => applySummary(label)} className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-blue-300"><div className="text-2xl font-bold text-slate-900">{count(label)}</div><div className="mt-1 text-xs font-semibold text-slate-600">{label}</div></button>)}</div>
      <Card className="p-4">
        <div className="grid gap-3 lg:grid-cols-[1.5fr_repeat(6,1fr)]"><label className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search incidents…" className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-blue-500" /></label><SelectField aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}><option value="All">All Categories</option>{[...new Set(requests.map((item) => item.category))].map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)}><option value="All">All Priorities</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></SelectField><SelectField aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="All">All Statuses</option>{[...new Set(requests.map((item) => item.status))].map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField aria-label="Filter by source" value={source} onChange={(e) => setSource(e.target.value)}><option value="All">All Sources</option>{requestSources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectField><SelectField aria-label="Filter by area" value={area} onChange={(e) => setArea(e.target.value)}><option value="All">All Areas</option>{[...new Set(requests.map((item) => item.area))].map((item) => <option key={item}>{item}</option>)}</SelectField><SelectField aria-label="Filter by assignment" value={assignment} onChange={(e) => setAssignment(e.target.value)}><option value="All">All Teams</option><option>Assigned</option><option>Unassigned</option></SelectField></div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><div className="text-xs text-slate-500"><strong className="text-slate-700">{filtered.length}</strong> matching incidents</div><div className="flex gap-2"><SelectField value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest received</option><option value="priority">Priority</option><option value="id">Request ID</option></SelectField><Button variant="ghost" icon={Filter} onClick={clear}>Clear Filters</Button></div></div>
      </Card>
      <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[1160px] text-left"><thead><tr className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><th className="px-4 py-3">Incident</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Source</th><th className="px-4 py-3">ASI priority</th><th className="px-4 py-3">Confirmed priority</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Assigned</th><th className="px-4 py-3">Received</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((item) => <tr key={item.id} className="text-xs hover:bg-blue-50/30"><td className="px-4 py-3"><button onClick={() => navigate(`/app/coordinator/incidents/${item.id}`)} className="font-bold text-blue-700 hover:underline">{item.id}</button><div className="mt-1 max-w-52 truncate text-slate-500">{item.title}</div></td><td className="px-4 py-3 text-slate-600">{item.area}</td><td className="px-4 py-3 text-slate-600">{item.category}</td><td className="px-4 py-3 text-slate-600">{requestSources.find((sourceItem) => sourceItem.id === item.sourceId)?.name}</td><td className="px-4 py-3">{item.asiPriority ? <PriorityBadge priority={item.asiPriority} /> : "Not assessed"}</td><td className="px-4 py-3">{item.coordinatorPriority ? <PriorityBadge priority={item.coordinatorPriority} /> : <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">Awaiting Confirmation</span>}</td><td className="px-4 py-3"><StatusBadge status={item.status} /></td><td className="px-4 py-3 text-slate-600">{item.assignedTeam ?? "Unassigned"}</td><td className="px-4 py-3 text-slate-500">{new Date(item.reportedAt).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" })}</td><td className="px-4 py-3"><div className="flex gap-2"><button onClick={() => navigate(`/app/coordinator/incidents/${item.id}`)} className="font-bold text-blue-600 hover:underline">View</button><button onClick={() => navigate(`/app/coordinator/incidents/${item.id}?action=priority`)} className="font-bold text-slate-600 hover:underline">Review</button><button onClick={() => navigate(`/app/coordinator/incidents/${item.id}?action=assign`)} className="font-bold text-slate-600 hover:underline">Assign</button><button onClick={() => navigate(`/app/coordinator/map?incident=${item.id}`)} className="font-bold text-slate-600 hover:underline">Map</button></div></td></tr>)}</tbody></table></div>{filtered.length === 0 && <div className="p-10 text-center text-sm text-slate-500">No incidents match the selected filters. <button onClick={clear} className="font-bold text-blue-600">Clear filters</button></div>}</Card>
    </div>
  );
}
