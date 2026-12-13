import { AlertTriangle, Bell, CheckCheck, ChevronRight, MessageSquare, Paperclip, Send } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { MobileEmptyState, MobilePageHeader, SyncLabel } from "../../components/mobile/MobileUI";
import { Button, Card } from "../../components/ui";
import { useResponderData } from "../../mobile/useResponder";

const quickResponses = [
  "Assignment acknowledged.",
  "En route.",
  "Arrived on scene.",
  "Equipment received.",
  "Additional assistance required.",
  "Please review route conditions.",
];

export default function Communications() {
  const { user, state, assignments, notifications } = useResponderData();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState(params.get("tab") === "notifications" ? "Notifications" : "Messages");
  const [selectedId, setSelectedId] = useState(params.get("conversation") ?? "");
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  if (!user) return null;
  const conversations = state.mobileConversations.filter((item) => item.participantIds.includes(user.id));
  const selected = conversations.find((item) => item.id === selectedId);
  const relevantIds = new Set(assignments.map((item) => item.requestId));
  const relevantNotifications = notifications.filter((item) => !item.requestId || relevantIds.has(item.requestId));

  const openConversation = (id: string) => {
    setSelectedId(id);
    state.markConversationRead(id, user.id);
  };
  const send = () => {
    if (!selected || !message.trim()) return;
    const result = state.sendMobileMessage(selected.id, user.id, message);
    setFeedback(result.message);
    if (result.ok) setMessage("");
  };
  const openNotification = (id: string) => {
    const item = relevantNotifications.find((entry) => entry.id === id);
    if (!item) return;
    state.markNotificationRead(id);
    const assignment = assignments.find((entry) => entry.requestId === item.requestId);
    if (assignment) navigate(`/responder/assignments/${assignment.id}`);
  };

  if (selected && tab === "Messages") {
    const assignment = assignments.find((item) => item.id === selected.relatedAssignmentId);
    return (
      <div className="flex min-h-full flex-col">
        <MobilePageHeader title={selected.name} eyebrow={`${selected.channelType}${selected.relatedRequestId ? ` · ${selected.relatedRequestId}` : ""}`} back={false} action={<button onClick={() => setSelectedId("")} className="text-xs font-bold text-blue-600">Channels</button>} />
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {selected.messages.map((item) => { const outgoing = item.senderId === user.id; const sender = item.senderId === "USR-002" ? "Command Centre" : item.senderId === user.id ? "You" : item.senderId; return <div key={item.id} className={`flex ${outgoing ? "justify-end" : "justify-start"}`}><div className={`max-w-[84%] rounded-xl p-3 ${outgoing ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-700"}`}><div className={`text-[9px] font-bold ${outgoing ? "text-blue-200" : "text-slate-400"}`}>{sender}{item.fictionalSeed ? " · Fictional seeded message" : ""}</div><div className="mt-1 text-xs leading-5">{item.content}</div><div className="mt-2 flex items-center justify-between gap-3 text-[8px] opacity-70"><span>{new Date(item.timestamp).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" })} MYT</span>{outgoing && <SyncLabel synchronized={item.syncStatus === "Synchronized"} />}</div></div></div>; })}
          {assignment && <div className="text-center text-[9px] text-slate-400">Messages do not automatically change assignment status. Use Operational Status for structured updates.</div>}
        </div>
        <div className="shrink-0 border-t border-slate-200 bg-white p-3">
          <select onChange={(event) => setMessage(event.target.value)} value="" className="mb-2 h-9 w-full rounded-lg border border-slate-300 px-2 text-[10px] text-slate-600"><option value="">Insert a quick response…</option>{quickResponses.map((item) => <option key={item} value={item}>{item}</option>)}</select>
          <div className="flex gap-2"><button className="grid size-11 shrink-0 place-items-center rounded-lg border border-slate-300 text-slate-500" aria-label="Prototype attachment"><Paperclip size={17} /></button><textarea value={message} onChange={(event) => setMessage(event.target.value)} className="h-12 flex-1 resize-none rounded-lg border border-slate-300 p-2 text-xs" placeholder="Message authorized channel…" /><Button className="size-12 px-0" disabled={!message.trim()} onClick={send}><Send size={17} /></Button></div>
          {feedback && <div className="mt-2 text-[9px] font-semibold text-blue-700">{feedback}</div>}
        </div>
      </div>
    );
  }

  return (
    <div>
      <MobilePageHeader title="Communication" eyebrow="S25 · Operational channels" />
      <div className="p-4">
        <div className="grid grid-cols-2 rounded-lg bg-slate-200 p-1">{["Messages", "Notifications"].map((item) => <button key={item} onClick={() => { setTab(item); setParams(item === "Notifications" ? { tab: "notifications" } : {}); }} className={`min-h-10 rounded-md text-xs font-bold ${tab === item ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>{item}</button>)}</div>
        {tab === "Messages" ? (
          <div className="mt-4 space-y-2">
            {conversations.length ? conversations.map((conversation) => { const latest = conversation.messages.at(-1); const unread = conversation.messages.filter((item) => !item.readBy.includes(user.id)).length; return <button key={conversation.id} onClick={() => openConversation(conversation.id)} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600"><MessageSquare size={18} /></span><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><div className="truncate text-xs font-bold">{conversation.name}</div>{unread > 0 && <span className="rounded-full bg-blue-600 px-1.5 text-[8px] font-bold text-white">{unread}</span>}</div><div className="mt-1 truncate text-[10px] text-slate-500">{latest?.content ?? "No messages"}</div><div className="mt-1 text-[9px] text-slate-400">{conversation.relatedRequestId ?? conversation.channelType} · {latest ? new Date(latest.timestamp).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }) : ""}</div></div><ChevronRight size={16} className="text-slate-400" /></button>; }) : <MobileEmptyState title="No authorized channels" description="Assignment and team channels will appear when you are included as a participant." />}
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between"><div className="text-[10px] text-slate-500">{relevantNotifications.filter((item) => !item.read).length} unread operational alerts</div><button onClick={() => state.markAllNotificationsRead("responder")} className="flex min-h-10 items-center gap-1 text-[10px] font-bold text-blue-600"><CheckCheck size={14} /> Mark all read</button></div>
            {relevantNotifications.length ? relevantNotifications.map((item) => <div key={item.id} className={`w-full rounded-xl border p-4 text-left ${item.level === "Critical" ? "border-red-200 bg-red-50" : !item.read ? "border-blue-200 bg-blue-50" : "border-slate-200 bg-white"}`}><button onClick={() => openNotification(item.id)} className="w-full text-left"><div className="flex gap-3"><span className={`grid size-9 shrink-0 place-items-center rounded-full ${item.level === "Critical" ? "bg-red-100 text-red-700" : item.level === "Warning" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>{item.level === "Critical" ? <AlertTriangle size={16} /> : <Bell size={16} />}</span><div><div className="flex items-center gap-2"><div className="text-xs font-bold">{item.title}</div>{!item.read && <span className="rounded-full bg-blue-600 px-1.5 text-[8px] font-bold text-white">Unread</span>}</div><p className="mt-1 text-[10px] leading-4 text-slate-600">{item.message}</p><div className="mt-2 text-[9px] text-slate-400">{item.requestId ?? "System"} · {new Date(item.createdAt).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</div></div></div></button>{item.title.includes("Safety status") && state.responderStatusConfirmations.some((entry) => entry.responderId === state.responders.find((entry) => entry.userId === user.id)?.id && !entry.respondedAt) ? <div className="mt-3 grid grid-cols-2 gap-2"><Button onClick={() => { const responder = state.responders.find((entry) => entry.userId === user.id); if (responder) setFeedback(state.submitStatusConfirmation(responder.id, "I am okay").message); }}>I am okay</Button><Button variant="danger" onClick={() => { const responder = state.responders.find((entry) => entry.userId === user.id); if (responder) setFeedback(state.submitStatusConfirmation(responder.id, "Need assistance").message); }}>Need assistance</Button></div> : item.acknowledgementRequired && !item.acknowledgedAt && <button onClick={() => state.acknowledgeNotification(item.id)} className="mt-2 min-h-9 rounded-lg border border-blue-300 px-3 text-[10px] font-bold text-blue-700">Acknowledge Instruction</button>}</div>) : <MobileEmptyState title="No notifications" description="Operational alerts and assignment updates will appear here." />}
          </div>
        )}
      </div>
    </div>
  );
}
