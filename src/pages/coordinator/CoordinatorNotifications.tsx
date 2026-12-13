import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card } from "../../components/ui";
import { useAppState } from "../../state/AppState";

export default function CoordinatorNotifications() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppState();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const navigate = useNavigate();
  const relevant = notifications.filter((item) => (!item.targetRole || item.targetRole === "all" || item.targetRole === "coordinator") && (!unreadOnly || !item.read));
  const open = (id: string) => {
    const item = notifications.find((entry) => entry.id === id);
    if (!item) return;
    markNotificationRead(id);
    if (item.relatedEntityId?.startsWith("FORECAST")) navigate("/app/coordinator/predictive");
    else if (item.requestId) navigate(`/app/coordinator/incidents/${item.requestId}`);
    else if (item.entityType === "resource") navigate("/app/coordinator/resources");
    else if (item.entityType === "responder") navigate("/app/coordinator/responders");
    else if (item.entityType === "shelter") navigate("/app/coordinator/shelters");
  };
  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: "Notifications" }]} />
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-950">Coordinator Notifications</h1><p className="mt-1 text-sm text-slate-500">Operational alerts, assignments and capacity warnings.</p></div><Button variant="secondary" icon={CheckCheck} onClick={() => markAllNotificationsRead("coordinator")}>Mark All as Read</Button></div>
      <div className="flex items-center justify-between"><div className="text-xs text-slate-500">{relevant.length} notifications · {relevant.filter((item) => !item.read).length} unread</div><label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="accent-blue-600" /> Unread only</label></div>
      <Card className="overflow-hidden"><div className="divide-y divide-slate-100">{relevant.map((item) => <button key={item.id} onClick={() => open(item.id)} className={`flex w-full gap-3 p-4 text-left hover:bg-slate-50 ${!item.read ? "bg-blue-50/40" : "bg-white"}`}><span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ${item.level === "Critical" ? "bg-red-100 text-red-700" : item.level === "Warning" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}><Bell size={16} /></span><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><div className="text-sm font-bold text-slate-800">{item.title}</div>{!item.read && <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-bold text-white">Unread</span>}</div><div className="mt-1 text-xs leading-5 text-slate-500">{item.message}</div><div className="mt-1 text-[10px] text-slate-400">{item.requestId ?? item.relatedEntityId ?? "System"} · {item.createdAt.includes("T") ? new Date(item.createdAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }) : item.createdAt}</div></div></button>)}</div>{relevant.length === 0 && <div className="p-10 text-center text-sm text-slate-500">No matching coordinator notifications.</div>}</Card>
    </div>
  );
}
