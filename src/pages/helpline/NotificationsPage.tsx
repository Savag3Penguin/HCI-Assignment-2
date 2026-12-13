import { Bell, CheckCheck, Filter, Inbox } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { Breadcrumbs } from "../../components/helpline/HelplineLayout";
import { Button, Card } from "../../components/ui";
import { useAppState } from "../../state/AppState";

function displayTime(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString("en-MY", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kuala_Lumpur" }) + " MYT";
}

export default function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppState();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const navigate = useNavigate();
  const roleNotifications = notifications.filter((item) => !item.targetRole || item.targetRole === "all" || item.targetRole === "helpline");
  const visible = unreadOnly ? roleNotifications.filter((item) => !item.read) : roleNotifications;
  return (
    <div className="mx-auto max-w-5xl">
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/helpline" }, { label: "Notifications" }]} />
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-bold tracking-tight text-slate-950">Notifications</h1><p className="mt-1 text-sm text-slate-500">Review request, priority, assignment and operational updates.</p></div><div className="flex gap-2"><Button variant={unreadOnly ? "primary" : "secondary"} icon={Filter} onClick={() => setUnreadOnly((value) => !value)}>Unread Only</Button><Button variant="secondary" icon={CheckCheck} onClick={() => markAllNotificationsRead("helpline")}>Mark All as Read</Button></div></div>
      <Card className="mt-5 overflow-hidden">
        {visible.length ? <div className="divide-y divide-slate-100">{visible.map((item) => <button key={item.id} onClick={() => { markNotificationRead(item.id); if (item.requestId) navigate(`/app/helpline/requests/${item.requestId}`); }} className={`flex w-full gap-4 p-4 text-left hover:bg-slate-50 ${item.read ? "bg-white" : "bg-blue-50/50"}`}><span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ${item.level === "Critical" ? "bg-red-100 text-red-600" : item.level === "Warning" ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600"}`}><Bell size={17} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><strong className="text-sm text-slate-800">{item.title}</strong>{!item.read && <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-bold text-white">UNREAD</span>}{item.requestId && <span className="text-xs font-bold text-blue-600">{item.requestId}</span>}</div><p className="mt-1 text-xs leading-5 text-slate-600">{item.message}</p><div className="mt-1 text-[10px] text-slate-400">{displayTime(item.createdAt)}</div></div><span onClick={(event) => { event.stopPropagation(); markNotificationRead(item.id); }} className="text-[11px] font-bold text-blue-600">{item.read ? "Read" : "Mark as Read"}</span></button>)}</div> : <div className="p-12 text-center"><Inbox className="mx-auto text-slate-300" size={34} /><h2 className="mt-3 font-bold text-slate-800">No unread notifications</h2><p className="mt-1 text-sm text-slate-500">You’re up to date with the current operation.</p></div>}
      </Card>
    </div>
  );
}
