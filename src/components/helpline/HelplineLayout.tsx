import {
  Bot,
  ChevronRight,
  ExternalLink,
  LoaderCircle,
  LogOut,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../auth/AuthContext";
import { DesktopShell } from "../shells";
import { Button, Modal } from "../ui";
import { useAppState } from "../../state/AppState";
import { answerQuery } from "../../services/asi";

interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  requestId?: string;
}

const suggestedQuestions = [
  "What is the current status of REQ-001?",
  "Show critical emergency requests in Klang.",
  "How many requests are awaiting assignment?",
  "Summarize the emergency at Taman Sri Muda.",
  "Which requests were received today?",
];

export function AssistantPanel({ open, onClose, requestBasePath = "/app/helpline/requests" }: { open: boolean; onClose: () => void; requestBasePath?: string }) {
  const state = useAppState();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "I can retrieve request details and summarize helpline information. This is a simulated future ASI service.",
    },
  ]);

  const answer = (question: string): AssistantMessage => {
    const response = answerQuery(
      question,
      { requests: state.requests, resources: state.resources, responders: state.responders, shelters: state.shelters, activities: state.activities },
      user?.role === "coordinator" ? "coordinator" : "helpline",
    );
    const incidentReference = response.references?.find((item) => item.type === "incident");
    return {
      id: response.id,
      role: "assistant",
      requestId: incidentReference?.id,
      text: response.text,
    };
  };

  const send = (question: string) => {
    if (!question.trim() || thinking) return;
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", text: question.trim() },
    ]);
    setInput("");
    setThinking(true);
    window.setTimeout(() => {
      setMessages((current) => [...current, answer(question)]);
      setThinking(false);
    }, 450);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(input);
  };

  return (
    <aside className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 ${open ? "translate-x-0" : "translate-x-full"}`} aria-hidden={!open}>
      <header className="flex items-center gap-3 border-b border-slate-200 bg-[#142B49] px-5 py-4 text-white">
        <span className="grid size-10 place-items-center rounded-xl bg-blue-600"><Sparkles size={20} /></span>
        <div className="flex-1"><div className="font-bold">ResQ ASI Assistant</div><div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-teal-300"><span className="size-1.5 rounded-full bg-teal-400" /> Simulated service available</div></div>
        <button className="grid size-9 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white" onClick={onClose} aria-label="Close assistant"><X size={19} /></button>
      </header>
      <div className="border-b border-slate-100 p-4">
        <div className="flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Suggested questions</span><button onClick={() => setMessages([])} className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-red-600"><Trash2 size={13} /> Clear</button></div>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">{suggestedQuestions.slice(0, 3).map((question) => <button key={question} onClick={() => send(question)} className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:text-blue-700">{question}</button>)}</div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
        {messages.map((message) => (
          <div key={message.id} className={`max-w-[88%] rounded-xl px-3 py-2.5 text-sm leading-5 ${message.role === "user" ? "ml-auto bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>
            {message.text}
            {message.requestId && <button onClick={() => { navigate(`${requestBasePath}/${message.requestId}`); onClose(); }} className="mt-2 flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline">Open {message.requestId} <ExternalLink size={12} /></button>}
          </div>
        ))}
        {thinking && <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500"><LoaderCircle className="animate-spin" size={14} /> Retrieving shared records…</div>}
      </div>
      <form onSubmit={submit} className="border-t border-slate-200 bg-white p-4">
        <div className="flex gap-2"><input value={input} onChange={(event) => setInput(event.target.value)} className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="Ask about an emergency request…" /><Button type="submit" aria-label="Send message" className="px-3"><Send size={18} /></Button></div>
        <div className="mt-2 text-[10px] text-slate-400">Simulated ASI · Information support only · No coordinator actions</div>
      </form>
    </aside>
  );
}

export default function HelplineLayout() {
  const { user, logout } = useAuth();
  const { notifications, lastSyncAt } = useAppState();
  const location = useLocation();
  const navigate = useNavigate();
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  if (!user) return null;
  const helplineNotifications = notifications.filter((item) => !item.targetRole || item.targetRole === "all" || item.targetRole === "helpline");

  const activeItem = location.pathname.includes("/create")
    ? "Create Request"
    : location.pathname.includes("/notifications")
      ? "Notifications"
      : location.pathname.includes("/requests")
        ? "Emergency Requests"
        : "Dashboard";
  const paths: Record<string, string> = {
    Dashboard: "/app/helpline",
    "Emergency Requests": "/app/helpline/requests",
    "Create Request": "/app/helpline/requests/create",
    Notifications: "/app/helpline/notifications",
  };
  const navigateItem = (label: string) => {
    if (label === "ASI Assistant") setAssistantOpen(true);
    else navigate(paths[label] ?? "/app/helpline");
  };

  return (
    <>
      <DesktopShell
        role="helpline"
        fullPage
        activeItem={activeItem}
        onNavigate={navigateItem}
        unreadCount={helplineNotifications.filter((item) => !item.read).length}
        onNotifications={() => navigate("/app/helpline/notifications")}
        lastSyncText={`${new Date(lastSyncAt).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kuala_Lumpur" })} MYT`}
        profile={{ name: user.name, title: user.title, department: user.department, initials: user.avatar, email: user.email }}
        onRequestLogout={() => setLogoutOpen(true)}
      >
        <Outlet context={{ openAssistant: () => setAssistantOpen(true) }} />
      </DesktopShell>
      <button onClick={() => setAssistantOpen(true)} className="fixed bottom-5 right-5 z-30 flex h-12 items-center gap-2 rounded-full bg-blue-600 px-4 text-sm font-bold text-white shadow-lg hover:bg-blue-700" aria-label="Open ASI assistant"><Bot size={19} /> <span className="hidden sm:inline">Ask ASI</span></button>
      <AssistantPanel open={assistantOpen} onClose={() => setAssistantOpen(false)} />
      <Modal open={logoutOpen} title="Sign out of ResQ?" onClose={() => setLogoutOpen(false)}>
        <p className="text-sm leading-6 text-slate-600">Your session will end. Shared emergency records, drafts and activity history will remain available.</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setLogoutOpen(false)}>Continue Working</Button><Button variant="danger" icon={LogOut} onClick={() => { logout(); navigate("/login", { replace: true }); }}>Sign Out</Button></div>
      </Modal>
    </>
  );
}

export function Breadcrumbs({ items }: { items: Array<{ label: string; path?: string }> }) {
  const navigate = useNavigate();
  return (
    <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-slate-500" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-1">
          {index > 0 && <ChevronRight size={13} className="text-slate-300" />}
          {item.path ? <button onClick={() => navigate(item.path!)} className="hover:text-blue-600 hover:underline">{item.label}</button> : <span className="font-semibold text-slate-700">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}
