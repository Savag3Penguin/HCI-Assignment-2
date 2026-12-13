import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Filter,
  LoaderCircle,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UploadCloud,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card, PriorityBadge, SelectField, StatusBadge } from "../../components/ui";
import { requestSources, type Priority } from "../../data/mockData";
import { useAppState } from "../../state/AppState";

const categories = ["Rescue and Evacuation", "Medical Assistance", "Food and Water Supply", "Temporary Shelter", "Transportation Assistance", "Infrastructure and Access Issues", "Other Emergency Assistance"];
const statuses = ["Pending Review", "Pending Assignment", "Assigned", "In Progress", "Resolved", "Closed", "Cancelled"];
const priorityRank: Record<Priority, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-MY", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" });
}

export default function RequestManagement() {
  const { requests, simulateThirdPartySync, lastSyncAt } = useAppState();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState(params.get("priority") ?? "");
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [source, setSource] = useState("");
  const [area, setArea] = useState("");
  const [dateRange, setDateRange] = useState("");
  const [sort, setSort] = useState("received-desc");
  const [page, setPage] = useState(1);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const pageSize = 8;

  const clear = () => {
    setSearch(""); setCategory(""); setPriority(""); setStatus(""); setSource(""); setArea(""); setDateRange(""); setParams({}); setPage(1);
  };
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = requests.filter((item) => {
      const searchable = [item.id, item.title, item.requesterName, item.contactNumber, item.location, item.area].filter(Boolean).join(" ").toLowerCase();
      if (term && !searchable.includes(term)) return false;
      if (category && item.category !== category) return false;
      if (priority && item.priority !== priority) return false;
      if (status && item.status.toLowerCase() !== status.toLowerCase()) return false;
      if (source && item.sourceId !== source) return false;
      if (area && item.area !== area) return false;
      if (params.get("mine") === "true" && item.createdBy !== "USR-001") return false;
      if (dateRange === "today" && new Date(item.reportedAt).toDateString() !== new Date().toDateString()) return false;
      return true;
    });
    return result.sort((a, b) => {
      if (sort === "priority") return priorityRank[b.priority] - priorityRank[a.priority];
      if (sort === "id") return a.id.localeCompare(b.id);
      if (sort === "updated") return (b.lastUpdatedAt ?? b.reportedAt).localeCompare(a.lastUpdatedAt ?? a.reportedAt);
      return sort === "received-asc" ? a.reportedAt.localeCompare(b.reportedAt) : b.reportedAt.localeCompare(a.reportedAt);
    });
  }, [requests, search, category, priority, status, source, area, dateRange, sort, params]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const filterCount = [search, category, priority, status, source, area, dateRange, params.get("mine")].filter(Boolean).length;

  const sync = async (simulate = false) => {
    setSyncing(true);
    const added = await simulateThirdPartySync();
    setSyncing(false);
    setSyncMessage(added ? "Synchronization complete. One new third-party request was imported." : simulate ? "Prototype request already imported; no duplicate was created." : "Synchronization complete. All integrated records are current.");
    window.setTimeout(() => setSyncMessage(""), 4000);
  };

  return (
    <div className="mx-auto max-w-[1500px]">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/helpline" }, { label: "Emergency Requests" }]} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-2xl font-bold tracking-tight text-slate-950">Emergency Requests</h1><p className="mt-1 text-sm text-slate-500">View and manage emergency requests from all reporting sources. <strong className="text-slate-700">{requests.length} total</strong></p></div>
        <div className="flex flex-wrap gap-2"><Button variant="secondary" icon={RefreshCw} onClick={() => sync(false)} disabled={syncing}>{syncing ? "Synchronizing…" : "Refresh Requests"}</Button><Button icon={Plus} onClick={() => navigate("/app/helpline/requests/create")}>Create Request</Button></div>
      </div>
      {syncMessage && <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{syncMessage}</div>}
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ["All Requests", requests.length, ""],
          ["Pending Review", requests.filter((item) => item.status === "Pending Review").length, "Pending Review"],
          ["Critical Requests", requests.filter((item) => item.priority === "Critical").length, "Critical"],
          ["In Progress", requests.filter((item) => item.status.toLowerCase() === "in progress").length, "In Progress"],
          ["Resolved", requests.filter((item) => item.status === "Resolved").length, "Resolved"],
        ].map(([label, value, filter]) => <button key={label} onClick={() => { if (label === "Critical Requests") setPriority(String(filter)); else setStatus(String(filter)); setPage(1); }} className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-blue-300"><div className="text-2xl font-bold text-slate-900">{value}</div><div className="mt-1 text-xs font-semibold text-slate-500">{label}</div></button>)}
      </div>

      <Card className="mt-4 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="relative block xl:col-span-2"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="h-10 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="Search ID, title, requester, contact or location…" /></label>
          <SelectField value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</SelectField>
          <SelectField value={priority} onChange={(event) => setPriority(event.target.value)}><option value="">All priorities</option>{["Critical", "High", "Medium", "Low"].map((item) => <option key={item}>{item}</option>)}</SelectField>
          <SelectField value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map((item) => <option key={item}>{item}</option>)}</SelectField>
          <SelectField value={source} onChange={(event) => setSource(event.target.value)}><option value="">All sources</option>{requestSources.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectField>
          <SelectField value={area} onChange={(event) => setArea(event.target.value)}><option value="">All affected areas</option>{[...new Set(requests.map((item) => item.area))].sort().map((item) => <option key={item}>{item}</option>)}</SelectField>
          <SelectField value={dateRange} onChange={(event) => setDateRange(event.target.value)}><option value="">Any date</option><option value="today">Today</option></SelectField>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3"><span className="flex items-center gap-1 text-xs font-semibold text-slate-500"><Filter size={14} /> {filtered.length} matching results</span>{filterCount > 0 && <span className="rounded-full bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700">{filterCount} active filters</span>}<button onClick={clear} className="ml-auto flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-red-600"><X size={14} /> Clear Filters</button><SelectField value={sort} onChange={(event) => setSort(event.target.value)} className="w-44"><option value="received-desc">Newest received</option><option value="received-asc">Oldest received</option><option value="priority">Priority</option><option value="updated">Last updated</option><option value="id">Request ID</option></SelectField></div>
      </Card>

      <Card className="mt-4 overflow-hidden">
        {syncing ? <div className="flex h-64 items-center justify-center gap-2 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={20} /> Synchronizing authorized platforms…</div> : visible.length === 0 ? <div className="p-12 text-center"><SlidersHorizontal className="mx-auto text-slate-300" size={30} /><h2 className="mt-3 font-bold text-slate-800">No matching requests</h2><p className="mt-1 text-sm text-slate-500">Adjust or clear the active filters to see more results.</p><Button variant="secondary" className="mt-4" onClick={clear}>Clear Filters</Button></div> : <div className="overflow-x-auto"><table className="w-full min-w-[1180px] text-left"><thead><tr className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><th className="px-4 py-3">Request</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Source</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Received</th><th className="px-4 py-3">Last Updated</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{visible.map((request) => <tr key={request.id} className="text-xs hover:bg-blue-50/40"><td className="px-4 py-3"><button onClick={() => navigate(`/app/helpline/requests/${request.id}`)} className="text-left"><strong className="text-slate-800">{request.id}</strong><div className="mt-0.5 max-w-[190px] truncate text-slate-500">{request.title}</div></button></td><td className="px-4 py-3 text-slate-600">{request.area}</td><td className="px-4 py-3 text-slate-600">{request.category}</td><td className="px-4 py-3"><span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">{requestSources.find((item) => item.id === request.sourceId)?.name}</span></td><td className="px-4 py-3"><PriorityBadge priority={request.priority} /></td><td className="px-4 py-3"><StatusBadge status={request.status} /></td><td className="px-4 py-3 text-slate-500">{formatDate(request.reportedAt)}</td><td className="px-4 py-3 text-slate-500">{formatDate(request.lastUpdatedAt ?? request.reportedAt)}</td><td className="px-4 py-3"><div className="flex gap-1"><button onClick={() => navigate(`/app/helpline/requests/${request.id}`)} className="rounded-md p-2 text-blue-600 hover:bg-blue-50" title="View Details"><Eye size={16} /></button><button onClick={() => navigate(`/app/helpline/requests/${request.id}?edit=1`)} className="rounded-md p-2 text-slate-500 hover:bg-slate-100" title="Edit Request Information"><Edit3 size={16} /></button><button onClick={() => navigate(`/app/helpline/requests/${request.id}?note=1`)} className="rounded-md p-2 text-slate-500 hover:bg-slate-100" title="Add Note"><MessageSquarePlus size={16} /></button></div></td></tr>)}</tbody></table></div>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3"><div className="text-xs text-slate-500">Showing {visible.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}</div><div className="flex items-center gap-2"><Button variant="secondary" className="px-2" disabled={page === 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={16} /></Button><span className="text-xs font-semibold text-slate-600">Page {page} of {pages}</span><Button variant="secondary" className="px-2" disabled={page === pages} onClick={() => setPage((value) => value + 1)}><ChevronRight size={16} /></Button></div></div>
      </Card>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 bg-white p-3"><div><div className="text-xs font-bold text-slate-700">Prototype integration control</div><div className="mt-0.5 text-[11px] text-slate-500">Last synchronized {formatDate(lastSyncAt)} MYT · Duplicate external references are ignored.</div></div><Button variant="secondary" icon={UploadCloud} onClick={() => sync(true)} disabled={syncing}>Simulate Third-Party Request</Button></div>
    </div>
  );
}
