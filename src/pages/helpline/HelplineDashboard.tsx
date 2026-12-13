import {
  Activity,
  AlertTriangle,
  Bell,
  Bot,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ExternalLink,
  PhoneCall,
  Plus,
  Search,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router";
import { useAuth } from "../../auth/AuthContext";
import { Button, Card, PriorityBadge, StatCard, StatusBadge } from "../../components/ui";
import { operation, requestSources } from "../../data/mockData";
import { useAppState } from "../../state/AppState";

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-MY", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kuala_Lumpur",
  });
}

export default function HelplineDashboard() {
  const { user } = useAuth();
  const { requests, activities } = useAppState();
  const navigate = useNavigate();
  const { openAssistant } = useOutletContext<{ openAssistant: () => void }>();
  const [range, setRange] = useState("Today");
  const active = requests.filter((item) => !["Resolved", "Closed", "Cancelled"].includes(item.status));
  const stats = [
    { label: "Active Emergency Requests", value: active.length, detail: "Across all reporting sources", icon: ClipboardList, filter: "" },
    { label: "Critical Requests", value: requests.filter((item) => item.priority === "Critical").length, detail: "Require immediate review", icon: AlertTriangle, tone: "red" as const, filter: "priority=Critical" },
    { label: "Pending Review", value: requests.filter((item) => item.status === "Pending Review").length, detail: "Awaiting initial verification", icon: Clock3, tone: "amber" as const, filter: "status=Pending+Review" },
    { label: "Requests Created by Me", value: requests.filter((item) => item.createdBy === "USR-001").length, detail: "Helpline records", icon: UserRound, tone: "teal" as const, filter: "mine=true" },
    { label: "Resolved Today", value: requests.filter((item) => item.status === "Resolved").length, detail: "Current operation", icon: CheckCircle2, tone: "teal" as const, filter: "status=Resolved" },
  ];
  const sourceCounts = requestSources.map((source) => ({
    ...source,
    count: requests.filter((item) => item.sourceId === source.id).length,
  }));
  const maxSource = Math.max(...sourceCounts.map((item) => item.count), 1);
  const priorities = (["Critical", "High", "Medium", "Low"] as const).map((priority) => ({
    priority,
    count: requests.filter((item) => item.priority === priority).length,
  }));

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">S02 · Helpline operations</div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Helpline Agent Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Monitor emergency requests and manage incoming calls.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden text-right md:block"><div className="text-xs font-bold text-slate-700">{operation.name}</div><div className="mt-0.5 text-[11px] text-slate-500">{new Date().toLocaleString("en-MY", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div>
          <Button icon={Plus} onClick={() => navigate("/app/helpline/requests/create")}>Create Request</Button>
        </div>
      </div>

      <Card className="mt-5 flex flex-col gap-3 border-l-4 border-l-blue-600 p-4 sm:flex-row sm:items-center">
        <div className="flex-1"><div className="font-bold text-slate-900">Good morning, {user?.name.split(" ")[0]}</div><p className="mt-1 text-sm text-slate-500">Monitor incoming emergency requests and assist affected communities during the current flood response operation.</p></div>
        <span className="flex items-center gap-2 text-xs font-semibold text-green-700"><span className="size-2 rounded-full bg-green-500" /> Helpline systems connected</span>
      </Card>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((item) => <button key={item.label} onClick={() => navigate(`/app/helpline/requests${item.filter ? `?${item.filter}` : ""}`)} className="text-left"><StatCard {...item} /></button>)}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr_280px]">
        <Card className="p-5">
          <div className="flex items-center justify-between"><div><h2 className="text-sm font-bold text-slate-800">Incoming requests by source</h2><p className="mt-0.5 text-xs text-slate-500">Simulated reporting volume</p></div><select value={range} onChange={(event) => setRange(event.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600"><option>Today</option><option>Last 24 Hours</option><option>Last 7 Days</option></select></div>
          <div className="mt-5 space-y-4">{sourceCounts.map((source) => <div key={source.id}><div className="mb-1.5 flex justify-between text-xs"><span className="font-semibold text-slate-600">{source.name}</span><strong className="text-slate-800">{source.count}</strong></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.max((source.count / maxSource) * 100, 4)}%` }} /></div></div>)}</div>
          <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500"><Activity size={14} /> Range: {range} · Values reflect available prototype records</div>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-bold text-slate-800">Emergency priority distribution</h2>
          <p className="mt-0.5 text-xs text-slate-500">Current request workload</p>
          <div className="mt-5 flex h-4 overflow-hidden rounded-full">{priorities.map(({ priority, count }) => <div key={priority} title={`${priority}: ${count}`} className={{ Critical: "bg-red-600", High: "bg-orange-600", Medium: "bg-yellow-600", Low: "bg-green-600" }[priority]} style={{ width: `${(count / requests.length) * 100}%` }} />)}</div>
          <div className="mt-5 grid grid-cols-2 gap-3">{priorities.map(({ priority, count }) => <div key={priority} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"><PriorityBadge priority={priority} /><strong className="text-sm text-slate-800">{count}</strong></div>)}</div>
        </Card>
        <Card className="p-4">
          <h2 className="text-sm font-bold text-slate-800">Quick actions</h2>
          <div className="mt-3 space-y-2">
            {[
              { label: "Create Emergency Request", icon: PhoneCall, action: () => navigate("/app/helpline/requests/create") },
              { label: "Search Existing Request", icon: Search, action: () => navigate("/app/helpline/requests") },
              { label: "Ask ASI Assistant", icon: Bot, action: openAssistant },
              { label: "View Notifications", icon: Bell, action: () => navigate("/app/helpline/notifications") },
            ].map(({ label, icon: Icon, action }) => <button key={label} onClick={action} className="flex min-h-11 w-full items-center gap-3 rounded-lg border border-slate-200 px-3 text-left text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50"><Icon size={17} className="text-blue-600" />{label}<ExternalLink size={13} className="ml-auto text-slate-300" /></button>)}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><div><h2 className="text-sm font-bold text-slate-800">Recent emergency requests</h2><p className="text-xs text-slate-500">Most recently received records</p></div><button onClick={() => navigate("/app/helpline/requests")} className="text-xs font-bold text-blue-600 hover:underline">View All Requests</button></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead><tr className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><th className="px-4 py-3">Request</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Source</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Received</th><th className="px-4 py-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{[...requests].sort((a, b) => b.reportedAt.localeCompare(a.reportedAt)).slice(0, 6).map((request) => <tr key={request.id} onClick={() => navigate(`/app/helpline/requests/${request.id}`)} className="cursor-pointer text-xs hover:bg-blue-50/50"><td className="px-4 py-3"><strong className="text-slate-800">{request.id}</strong><div className="mt-0.5 max-w-[170px] truncate text-slate-500">{request.title}</div></td><td className="px-4 py-3 text-slate-600">{request.area}</td><td className="px-4 py-3 text-slate-600">{requestSources.find((source) => source.id === request.sourceId)?.name}</td><td className="px-4 py-3"><PriorityBadge priority={request.priority} /></td><td className="px-4 py-3"><StatusBadge status={request.status} /></td><td className="px-4 py-3 text-slate-500">{formatTime(request.reportedAt)} MYT</td><td className="px-4 py-3"><button className="font-bold text-blue-600 hover:underline">View Details</button></td></tr>)}</tbody></table></div>
        </Card>
        <Card className="p-4">
          <h2 className="text-sm font-bold text-slate-800">Recent activity</h2>
          <div className="mt-4 space-y-4">{activities.slice(0, 6).map((activity) => <div key={activity.id} className="flex gap-3"><span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600"><Activity size={14} /></span><div><div className="text-xs font-semibold text-slate-700">{activity.action}</div><div className="mt-0.5 text-[11px] text-slate-500">{activity.entityId} · {formatTime(activity.timestamp)} MYT</div></div></div>)}</div>
        </Card>
      </div>
    </div>
  );
}
